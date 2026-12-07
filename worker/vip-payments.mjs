import {resolveProfileId} from './identity.mjs';
import {botCommand} from './bot-commands.mjs';
import {timingSafeEqual} from 'node:crypto';

export const vipPrice = 40;
export const vipDays = 30;
const invoiceLifetime = 15 * 60 * 1000;

export function paymentConfig(env) {
  const support = URL.parse(env.VIP_SUPPORT_URL ?? '');
  const validSupport = support?.origin === 'https://t.me' && !support.username && !support.password &&
    /^\/[A-Za-z0-9_]{5,32}$/.test(support.pathname) &&
    (!support.search || support.search === '?direct') && !support.hash;
  const validSecret = /^[A-Za-z0-9_-]{32,256}$/.test(env.TELEGRAM_WEBHOOK_SECRET ?? '');
  return {enabled: Boolean(validSupport && validSecret), supportUrl: validSupport ? support.href : null, price: vipPrice, days: vipDays};
}

export async function telegramCall(token, method, params) {
  const response = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(params),
    signal: AbortSignal.timeout(7000)
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw Error('Telegram временно не отвечает. Попробуй ещё раз.');
  return result.result;
}

export function matchesWebhookSecret(request, env) {
  const supplied = request.headers.get('X-Telegram-Bot-Api-Secret-Token') ?? '';
  const expected = env.TELEGRAM_WEBHOOK_SECRET ?? '';
  if (!/^[A-Za-z0-9_-]{32,256}$/.test(expected) || !/^[A-Za-z0-9_-]+$/.test(supplied) || supplied.length !== expected.length) return false;
  const encoder = new TextEncoder();
  return timingSafeEqual(encoder.encode(supplied), encoder.encode(expected));
}

export function readyOrder(sql, now) {
  const open = sql.exec(`
    SELECT id, link FROM vip_orders WHERE id GLOB 'vip2_*' AND state IN ('open','reserved') AND expires > ?
    ORDER BY expires DESC LIMIT 1
  `, now).toArray()[0];
  if (open) return open;

  const id = 'vip2_' + crypto.randomUUID();
  sql.exec("INSERT INTO vip_orders(id, expires, state) VALUES (?, ?, 'open')", id, now + invoiceLifetime);
  return {id, link: null};
}

function validInvoice(invoice) {
  if (invoice?.currency !== 'XTR' || typeof invoice.invoice_payload !== 'string') return false;
  const version = /^vip([12])_[a-f0-9-]{36}$/.exec(invoice.invoice_payload)?.[1];
  return (version === '1' && invoice.total_amount === 99) ||
    (version === '2' && invoice.total_amount === vipPrice);
}

export async function vipWebhook(request, env) {
  if (request.method !== 'POST') return new Response(null, {status: 405});
  if (!matchesWebhookSecret(request, env)) return new Response(null, {status: 403});
  const update = await request.json();
  const checkout = update.pre_checkout_query;
  const paid = update.message?.successful_payment;
  const refund = update.message?.refunded_payment;
  const user = checkout?.from ?? update.message?.from;
  if (!Number.isSafeInteger(user?.id) || user.id < 1) return new Response(null, {status: 204});

  if (checkout) {
    const player = env.PLAYER_PROFILES.get(await resolveProfileId(env, 'telegram:' + user.id));
    const ok = paymentConfig(env).enabled && validInvoice(checkout) &&
      checkout.total_amount === vipPrice &&
      await player.reserveVipOrder(checkout.invoice_payload, checkout.id);
    await telegramCall(env.TELEGRAM_BOT_TOKEN, 'answerPreCheckoutQuery', {
      pre_checkout_query_id: checkout.id,
      ok,
      ...(!ok ? {error_message: 'Счёт устарел или VIP уже активен. Проверь «Гараж Плюс».'} : {})
    });
  } else if (validInvoice(paid) || validInvoice(refund)) {
    const payment = paid ?? refund;
    if (typeof payment.telegram_payment_charge_id !== 'string' || !Number.isSafeInteger(update.message.date)) {
      return new Response(null, {status: 400});
    }
    const player = env.PLAYER_PROFILES.get(await resolveProfileId(env, 'telegram:' + user.id));
    await player.applyVipReceipt(payment.invoice_payload, payment.telegram_payment_charge_id, update.message.date * 1000, Boolean(refund));
  } else if (/^\/(paysupport|support|terms)(?:@\w+)?$/.test(update.message?.text ?? '')) {
    const chat = update.message.chat;
    const supportUrl = paymentConfig(env).supportUrl;
    if (chat?.type === 'private' && supportUrl) {
      const terms = update.message.text.startsWith('/terms');
      await telegramCall(env.TELEGRAM_BOT_TOKEN, 'sendMessage', {
        chat_id: chat.id,
        text: terms
          ? `Гараж Плюс: ${vipPrice} Telegram Stars за ${vipDays} дней, один платёж без автопродления. Одно место на выставке, 0,5% за полный час (до 6 оплачиваемых часов в сутки UTC) и 2 быстрых выкупа в сутки. Рынок игроков с комиссией продавца 3%, сезонная аналитика сделок. По вопросам доступа и возврата: ${supportUrl}`
          : `По вопросам оплаты и возврата напиши сюда: ${supportUrl}`
      });
    }
  } else {
    await botCommand(request, env, update.message,
      (method, params) => telegramCall(env.TELEGRAM_BOT_TOKEN, method, params));
  }
  return new Response(null, {status: 204});
}
