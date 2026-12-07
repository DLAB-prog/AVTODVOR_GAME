'use strict';

const {createInterface} = require('node:readline/promises');
const {Writable} = require('node:stream');

const vipPriceByVersion = {1: 99, 2: 40};

function isVipTransaction(row) {
  const match = /^vip([12])_[a-f0-9-]{36}$/.exec(row.source?.invoice_payload ?? '');
  return Boolean(match && row.amount === vipPriceByVersion[match[1]]);
}

function recentVipPayments(transactions) {
  const refunded = new Set(transactions.filter(row => row.receiver).map(row => row.id));
  return transactions.filter(row => isVipTransaction(row) && !refunded.has(row.id) &&
    row.source?.type === 'user' && row.source.transaction_type === 'invoice_payment' &&
    Number.isSafeInteger(row.source.user?.id) && row.source.user.id > 0 &&
    typeof row.id === 'string').sort((a, b) => b.date - a.date);
}

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw Error('Запусти скрипт в обычном окне cmd.');
  }
  let hidden = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) process.stdout.write(chunk, encoding);
      done();
    }
  });
  const reader = createInterface({input: process.stdin, output, terminal: true});
  let token = '';
  try {
    process.stdout.write('Вставь токен бота (ввод скрыт) и нажми Enter: ');
    hidden = true;
    token = (await reader.question('')).trim();
    hidden = false;
    process.stdout.write('\n');
    if (!/^\d+:[A-Za-z0-9_-]+$/.test(token)) throw Error('Формат токена неверен.');

    async function call(method, params = {}) {
      let response, body;
      try {
        response = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(params),
          signal: AbortSignal.timeout(15000)
        });
        body = await response.json();
      } catch {
        throw Error('Telegram не подтвердил результат. Проверь историю операций бота перед повтором.');
      }
      if (!response.ok || !body.ok) {
        const description = String(body.description ?? response.status).replaceAll(token, '[скрыто]');
        throw Error('Telegram: ' + description);
      }
      return body.result;
    }

    const bot = await call('getMe');
    if (bot.username?.toLowerCase() !== 'avtodvorgame_bot') {
      throw Error('Этот токен принадлежит другому боту. Нужен токен @AvtoDvorGame_bot.');
    }
    const {transactions} = await call('getStarTransactions', {limit: 100});
    const rows = recentVipPayments(transactions);
    if (!rows.length) {
      console.log('Среди последних 100 операций нет платежей VIP, подходящих для возврата.');
      return;
    }

    for (const [index, row] of rows.entries()) {
      const user = row.source.user;
      const label = user.username ? '@' + user.username : (user.first_name || 'Игрок');
      const time = new Intl.DateTimeFormat('ru-RU', {
        dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Irkutsk'
      }).format(row.date * 1000);
      console.log((index + 1) + '. ' + time + ' (Иркутск) | ' + label + ' | ID ' + user.id + ' | ' + row.amount + ' Stars');
    }
    const choice = (await reader.question('Номер именно твоего платежа или Enter для выхода: ')).trim();
    if (!choice) return;
    const row = /^\d+$/.test(choice) ? rows[Number(choice) - 1] : undefined;
    if (!row) throw Error('Номер платежа неверен.');
    const user = row.source.user;
    const confirmation = await reader.question(
      'Возврат ' + row.amount + ' Stars покупателю с ID ' + user.id + '. Для подтверждения введи REFUND: '
    );
    if (confirmation.trim() !== 'REFUND') {
      console.log('Возврат отменён.');
      return;
    }
    const result = await call('refundStarPayment', {
      user_id: user.id,
      telegram_payment_charge_id: row.id
    });
    if (result !== true) throw Error('Telegram не подтвердил возврат.');
    console.log('Telegram подтвердил возврат ' + row.amount + ' Stars.');
  } finally {
    token = '';
    reader.close();
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
module.exports = {recentVipPayments};
