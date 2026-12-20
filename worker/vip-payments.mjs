import {resolveProfileId} from './identity.mjs';
import {botCommand} from './bot-commands.mjs';
import {timingSafeEqual} from 'node:crypto';

export const vipPrice = 40;
export const vipDays = 30;
export const vipPeriodSeconds = vipDays * 86400;
export const vipRenewalGrace = 5 * 60000;
const checkoutWaitMinutes = 15;
export const vipInvoiceLifetime = checkoutWaitMinutes * 60000;

export function validWebhookSecret(secret) {
  return typeof secret === 'string' && /^[A-Za-z0-9_-]{32,256}$/.test(secret);
}

export function paymentConfig(env) {
  const support = URL.parse(env.VIP_SUPPORT_URL ?? '');
  const validSupport = support?.origin === 'https://t.me' && !support.username && !support.password &&
    /^\/[A-Za-z0-9_]{5,32}$/.test(support.pathname) &&
    (!support.search || support.search === '?direct') && !support.hash;
  const validSecret = validWebhookSecret(env.TELEGRAM_WEBHOOK_SECRET);
  return {enabled: Boolean(validSupport && validSecret), supportUrl: validSupport ? support.href : null, price: vipPrice, days: vipDays, checkoutWaitMinutes};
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
  if (!validWebhookSecret(expected) || !/^[A-Za-z0-9_-]+$/.test(supplied) || supplied.length !== expected.length) return false;
  const encoder = new TextEncoder();
  return timingSafeEqual(encoder.encode(supplied), encoder.encode(expected));
}

export function readyOrder(sql, now, autoRenew) {
  const prefix = autoRenew ? 'vip3_' : 'vip2_';
  const open = sql.exec(`
    SELECT id, link FROM vip_orders WHERE id GLOB ? AND state = 'open' AND expires > ?
    ORDER BY expires DESC LIMIT 1
  `, prefix + '*', now).toArray()[0];
  if (open) return open;

  const id = prefix + crypto.randomUUID();
  sql.exec("INSERT INTO vip_orders(id, expires, state) VALUES (?, ?, 'open')", id, now + vipInvoiceLifetime);
  return {id, link: null};
}

export function pendingVipCheckoutError(sql, now) {
  const {expires} = sql.exec(`
    SELECT MAX(expires) AS expires FROM vip_orders WHERE state = 'reserved' AND expires > ?
  `, now).one();
  if (expires === null) return null;
  const minutes = Math.ceil((expires - now) / 60000);
  return 'Предыдущий платёж ещё обрабатывается. Если VIP не активируется, попробуй через ' + minutes + ' мин.';
}

function validInvoice(invoice) {
  if (invoice?.currency !== 'XTR' || typeof invoice.invoice_payload !== 'string') return false;
  const version = /^vip([123])_[a-f0-9-]{36}$/.exec(invoice.invoice_payload)?.[1];
  return (version === '1' && invoice.total_amount === 99) ||
    ((version === '2' || version === '3') && invoice.total_amount === vipPrice);
}

export async function vipWebhook(request, env) {
  if (request.method !== 'POST') return new Response(null, {status: 405});
  if (!matchesWebhookSecret(request, env)) return new Response(null, {status: 403});
  const update = await request.json();
  const checkout = update.pre_checkout_query;
  const paid = update.message?.successful_payment;
  const refund = update.message?.refunded_payment;
  const chat = update.message?.chat;
  const text = update.message?.text;
  const supportCommand = typeof text === 'string'
    ? /^\/(paysupport|support|terms)(?:@\w+)?$/i.exec(text.trim())?.[1].toLowerCase()
    : null;
  const userId = checkout?.from?.id ?? (refund && chat?.type === 'private' ? chat.id : update.message?.from?.id);
  if (!Number.isSafeInteger(userId) || userId < 1) return new Response(null, {status: 204});

  if (checkout) {
    const player = env.PLAYER_PROFILES.get(await resolveProfileId(env, 'telegram:' + userId));
    const result = paymentConfig(env).enabled && validInvoice(checkout) && checkout.total_amount === vipPrice
      ? await player.reserveVipOrder(checkout.invoice_payload, checkout.id)
      : {error: 'Счёт устарел или имеет неверную сумму. Открой «Гараж Плюс».'};
    await telegramCall(env.TELEGRAM_BOT_TOKEN, 'answerPreCheckoutQuery', {
      pre_checkout_query_id: checkout.id,
      ok: !result.error,
      ...(result.error ? {error_message: result.error} : {})
    });
  } else if (validInvoice(paid) || validInvoice(refund)) {
    const payment = paid ?? refund;
    if (typeof payment.telegram_payment_charge_id !== 'string' || !Number.isSafeInteger(update.message.date)) {
      return new Response(null, {status: 400});
    }
    const key = await resolveProfileId(env, 'telegram:' + userId);
    const player = env.PLAYER_PROFILES.get(key);
    const recurring = payment.invoice_payload.startsWith('vip3_');
    const subscriptionUntil = paid?.subscription_expiration_date;
    if (paid && recurring && (!(paid.is_recurring || paid.is_first_recurring) ||
        !Number.isSafeInteger(subscriptionUntil) || subscriptionUntil <= update.message.date ||
        subscriptionUntil > update.message.date + vipPeriodSeconds + 86400)) {
      return new Response(null, {status: 400});
    }
    const seasons = env.SEASONS.getByName('biweekly');
    const eventTime = update.message.date * 1000;
    if (refund) {
      await seasons.finishVipRefund(key.toString(), payment.invoice_payload, payment.telegram_payment_charge_id, eventTime, userId);
    } else {
      await player.applyVipReceipt(payment.invoice_payload, payment.telegram_payment_charge_id, eventTime, false,
        recurring ? {until: subscriptionUntil * 1000, first: paid.is_first_recurring === true, userId} : null);
      await seasons.scheduleVipCheck(key.toString());
    }
  } else if (supportCommand) {
    const supportUrl = paymentConfig(env).supportUrl;
    if (chat?.type === 'private' && supportUrl) {
      const terms = supportCommand === 'terms';
      await telegramCall(env.TELEGRAM_BOT_TOKEN, 'sendMessage', {
        chat_id: chat.id,
        text: terms
          ? `Гараж Плюс: ${vipPrice} Telegram Stars за ${vipDays} дней. При покупке можно выбрать разовую оплату или продление каждые 30 дней. Одно место на выставке, 0,5% за полный час (до 6 оплачиваемых часов в сутки UTC) и 2 быстрых выкупа в сутки. Рынок игроков с комиссией продавца 3%, сезонная аналитика сделок. По вопросам доступа и возврата: ${supportUrl}`
          : `По вопросам оплаты и возврата напиши сюда: ${supportUrl}`
      });
    }
  } else {
    await botCommand(request, env, update.message,
      (method, params) => telegramCall(env.TELEGRAM_BOT_TOKEN, method, params));
  }
  return new Response(null, {status: 204});
}
