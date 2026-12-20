import {resolveProfileId} from './identity.mjs';
import {createHmac, timingSafeEqual} from 'node:crypto';
import game from '../site/game.js';
import {seasonDuration, rankingRules, maximumSeasonReward} from './season-rules.mjs';

const confirmationWindow = 5 * 60 * 1000;
const playerCodePattern = /^[0-9A-F]{10}$/;
const amountFormat = new Intl.NumberFormat('ru-RU');
const newsUrl = 'https://t.me/avtodvor_game';

function confirmationSignature(env, owner, action, code, target, expires) {
  return createHmac('sha256', env.TELEGRAM_WEBHOOK_SECRET)
    .update(JSON.stringify([owner, action, code, target, expires])).digest('hex').slice(0, 32);
}

function confirmation(env, owner, action, code, target, token) {
  if (!token) {
    const expires = Date.now() + confirmationWindow;
    return expires + '.' + confirmationSignature(env, owner, action, code, target, expires);
  }
  const match = /^(\d{13})\.([0-9a-f]{32})$/.exec(token);
  const expires = Number(match?.[1]);
  if (!match || expires <= Date.now() || expires > Date.now() + confirmationWindow) return null;
  const expected = confirmationSignature(env, owner, action, code, target, expires);
  return timingSafeEqual(Buffer.from(match[2], 'hex'), Buffer.from(expected, 'hex')) ? expires : null;
}

async function findTelegramBuyer(env, call, profileId, charge) {
  for (let offset = 0; offset < 1000; offset += 100) {
    const {transactions} = await call('getStarTransactions', {offset, limit: 100});
    for (const transaction of transactions) {
      const source = transaction.source;
      const user = source?.user?.id;
      if (transaction.id === charge && source?.type === 'user' &&
          source.transaction_type === 'invoice_payment' && Number.isSafeInteger(user) &&
          (await resolveProfileId(env, 'telegram:' + user)).toString() === profileId) {
        return user;
      }
    }
    if (transactions.length < 100) break;
  }
  return null;
}

export async function botCommand(request, env, message, call) {
  const owner = message?.from?.id;
  if (message?.chat?.type !== 'private' || message.chat.id !== owner || typeof message.text !== 'string') return;
  const [name, ...args] = message.text.trim().split(/\s+/);
  const command = name.toLowerCase().replace(/@\w+$/, '');
  const reply = (text, reply_markup) => call('sendMessage', {chat_id: owner, text, reply_markup});
  if (command === '/start') {
    const user = message.from;
    const appUrl = URL.parse(env.PUBLIC_BASE_URL || request.url);
    const launchUrl = appUrl?.protocol === 'https:' && !appUrl.username && !appUrl.password
      ? new URL('/', appUrl).href : null;
    const inlineKeyboard = [[{text: 'Наш канал', url: newsUrl}]];
    if (launchUrl) inlineKeyboard.unshift([{text: 'Начать играть', web_app: {url: launchUrl}}]);
    const name = /^[A-Za-z0-9_]{1,32}$/.test(user.username ?? '')
      ? '@' + user.username
      : (typeof user.first_name === 'string' ? user.first_name.trim().slice(0, 80) : '') || 'автолюбитель';
    const days = seasonDuration / 86400000;
    const prizes = Object.values(rankingRules).map(({label, rewards}) => {
      let previous = 0;
      const lines = rewards.map(([last, medal, amount]) => {
        const first = previous + 1;
        previous = last;
        const range = first === last ? String(last) : first + '–' + last;
        return range + ' · ' + medal + ' · ' + amountFormat.format(amount) + ' ₽';
      });
      return label + '\n' + lines.join('\n');
    });
    await reply([
      'Привет, ' + name + '! Добро пожаловать в Автодвор.',
      '🚗 Покупай машины, торгуйся и перепродавай авто. В сезонный рейтинг идут только завершённые продажи ботам на обычном авторынке.',
      '🔄 Каждые ' + days + ' дней проходит вайп. Баланс, гараж, объявления и чаты сбрасываются. Медали, сделки за всё время и VIP сохраняются.',
      '🏆 В каждом из трёх рейтингов Топ-50 получает медали и стартовые деньги. Награды складываются. Максимум за сезон — ' +
        amountFormat.format(maximumSeasonReward) + ' ₽ на игрока. Стартовый баланс без наград — 100 000 ₽.',
      ...prizes,
      '⏳ /timer покажет время до вайпа. Открой «Профиль», чтобы посмотреть рейтинг и медали.',
      '📣 Подпишись на наш канал, чтобы не пропустить новости и обновления.',
      '🎮 Автодвор — игра-симулятор. Машины, сделки и деньги в игре виртуальные.',
      ...(!launchUrl ? ['Ссылка на игру пока настраивается.'] : [])
    ].join('\n\n'), {inline_keyboard: inlineKeyboard});
    return;
  }
  if (command === '/myid') {
    await reply('Твой Telegram ID: ' + owner);
    return;
  }

  if (command === '/timer') {
    const season = await env.SEASONS.getByName('biweekly').timer();
    const minutes = Math.max(0, Math.ceil((season.ends - season.now) / 60000));
    await reply('Сезон ' + season.number + '\nОсталось: ' + Math.floor(minutes / 1440) + ' д. ' +
      Math.floor(minutes / 60) % 24 + ' ч. ' + minutes % 60 + ' мин.');
    return;
  }
  if (command === '/vipeall' || command === '/resetallgame') {
    if (env.AVTODVOR_ADMIN_ID !== String(owner)) return;
    const seasons = env.SEASONS.getByName('biweekly');
    const season = await seasons.timer();
    const target = String(season.epoch);
    const reset = command === '/resetallgame';
    if (!args.length) {
      const key = confirmation(env, owner, command, 'ALL', target);
      const warning = reset
        ? 'Полный сброс удалит медали, профили, рейтинги и весь игровой прогресс. Игра начнётся с сезона №1. Действующий VIP сохранится.'
        : 'Это завершит сезон, выдаст награды и сбросит сезонный прогресс всех игроков.';
      await reply(warning + ' Подтверди в течение 5 минут:\n' + command + ' ' + key);
    } else if (args.length === 1 && confirmation(env, owner, command, 'ALL', target, args[0])) {
      const result = await seasons.wipe(season.epoch, reset);
      await reply(result.error ?? (reset
        ? 'Игра сброшена. Начался сезон №1. До первого вайпа — 14 дней.'
        : 'Начался сезон ' + result.number + '. До следующего вайпа — 14 дней.'));
    } else {
      await reply('Подтверждение неверное или устарело. Запроси новое.');
    }
    return;
  }

  if (!['/findplayer','/resetprog','/resetallprog','/setmoneybalance','/returnstars','/idcars','/addcar','/addallcars'].includes(command) ||
      !/^\d+$/.test(env.AVTODVOR_ADMIN_ID ?? '') || env.AVTODVOR_ADMIN_ID !== String(owner)) return;
  if (command === '/idcars') {
    const heading = 'ID машин · ' + game.adminCarCatalog.length + ' моделей';
    let page = heading;
    for (const {id, name, year} of game.adminCarCatalog) {
      const row = id + ' · ' + name + ', ' + year;
      if (page.length + 1 + row.length > 3900) {
        await reply(page);
        page = heading;
      }
      page += '\n' + row;
    }
    await reply(page);
    return;
  }
  if (command === '/addcar' || command === '/addallcars') {
    const single = command === '/addcar';
    const code = args[0]?.toUpperCase() ?? '';
    if (args.length !== (single ? 2 : 1) || !playerCodePattern.test(code)) {
      await reply('Формат: ' + command + ' ID_ИГРОКА' + (single ? ' ID_МАШИНЫ' : ''));
      return;
    }
    const model = single && /^\d+$/.test(args[1]) ? game.adminCarCatalog[Number(args[1]) - 1] : null;
    if (single && !model) {
      await reply('Машина с таким ID не найдена. Проверь список /idcars.');
      return;
    }
    const player = await env.RANKINGS.getByName('all-time').findPlayerByCode(code);
    if (!player) {
      await reply('Однозначное сохранение с таким ID не найдено. Проверь ID из гаража.');
      return;
    }
    if (!Number.isSafeInteger(message.message_id) || !Number.isSafeInteger(message.date)) return;
    const seasons = env.SEASONS.getByName('biweekly');
    const result = await seasons.adminProgress(player, single ? 'grantCar' : 'grantAllCars', model?.id ?? null,
      'car:' + owner + ':' + message.message_id, message.date * 1000 + 86400000);
    await reply(result.error ?? (single
      ? 'Игроку ' + code + ' выдано авто: ' + model.name + ', ' + model.year + ' (ID ' + model.id + ').'
      : 'Игроку ' + code + ' добавлено машин: ' + result.granted + ' из каталога на ' +
        game.adminCarCatalog.length + ' моделей. Гараж и индекс обновлены.'));
    return;
  }
  if (command === '/findplayer') {
    if (args.length !== 1 || !/^@?[A-Za-z0-9_]{1,32}$/.test(args[0])) {
      await reply('Формат: /findplayer ID_ИГРОКА или /findplayer @username');
      return;
    }
    const result = await env.SEASONS.getByName('biweekly').findPlayer(args[0]);
    if (result.error) {
      await reply(result.error);
      return;
    }
    const username = result.username ? '@' + result.username : 'не указан при последнем входе';
    await reply([
      'ID игрока · ' + result.id,
      'Юзернейм · ' + username,
      'Баланс · ' + amountFormat.format(result.balance) + ' ₽',
      'Сделок за всё время · ' + amountFormat.format(result.deals),
      'Сделок за сезон · ' + amountFormat.format(result.seasonDeals),
      'Стоимость гаража · ' + amountFormat.format(result.garage) + ' ₽'
    ].join('\n'));
    return;
  }
  const fullReset = command === '/resetallprog';
  const reset = command === '/resetprog' || fullReset;
  const firstArg = args[0] ?? '';
  const code = (fullReset ? firstArg.replace(/^(['"])([0-9a-f]{10})\1$/i, '$2') : firstArg).toUpperCase();
  const token = args.at(-1);
  const validCount = command === '/setmoneybalance' ? args.length === 2
    : reset ? args.length === 1 || args.length === 2
    : args.length === 1 || args.length === 3;
  if (!validCount || !playerCodePattern.test(code)) {
    await reply('Формат: ' + command + ' ID_ИГРОКА' + (command === '/setmoneybalance' ? ' СУММА' : ''));
    return;
  }

  const profileId = await env.RANKINGS.getByName('all-time').findPlayerByCode(code, command === '/returnstars');
  if (!profileId) {
    await reply('Однозначное сохранение с таким ID не найдено. Проверь ID из гаража.');
    return;
  }
  const player = env.PLAYER_PROFILES.get(env.PLAYER_PROFILES.idFromString(profileId));
  if (command === '/setmoneybalance') {
    if (!/^\d{1,15}$/.test(args[1])) {
      await reply('Укажи целую сумму от 0 до 999 999 999 999 999 без пробелов.');
      return;
    }
    if (!Number.isSafeInteger(message.message_id) || !Number.isSafeInteger(message.date)) return;
    const result = await env.SEASONS.getByName('biweekly').adminProgress(profileId, 'balance', Number(args[1]),
      'balance:' + owner + ':' + message.message_id, message.date * 1000 + 86400000);
    await reply(result.error ?? ('Баланс ' + code + ' установлен: ' + amountFormat.format(result.balance) + ' ₽.'));
    return;
  }
  if (reset) {
    const seasons = env.SEASONS.getByName('biweekly');
    const {epoch} = await seasons.timer();
    const target = profileId + ':' + epoch;
    if (args.length === 1) {
      const key = confirmation(env, owner, command, code, target);
      const warning = fullReset
        ? 'Полный сброс вернёт стартовый баланс и удалит гараж, чаты, статистику, индекс и медали. VIP и платежи сохранятся. При следующем входе снова появится обучение.'
        : 'Сброс вернёт стартовый баланс и очистит гараж, чаты и статистику. Индекс, медали, VIP и отметки о показе окон сохранятся.';
      await reply(warning + ' Для подтверждения отправь в течение 5 минут:\n' + command + ' ' + code + ' ' + key);
      return;
    }
    const expires = confirmation(env, owner, command, code, target, token);
    if (!expires) {
      await reply('Подтверждение неверное или устарело. Запроси новое.');
      return;
    }
    const result = await seasons.adminProgress(profileId, fullReset ? 'resetAll' : 'reset', null, token, expires, epoch);
    if (result.error) {
      await reply(result.error);
      return;
    }
    const balance = ' Стартовый баланс: ' + amountFormat.format(result.balance) + ' ₽.';
    await reply(fullReset
      ? 'Профиль ' + code + ' полностью сброшен.' + balance + ' VIP сохранён. При следующем входе появится обучение.'
      : 'Прогресс ' + code + ' сброшен.' + balance + ' Индекс, медали и VIP сохранены.');
    return;
  }

  const orderId = args.length === 3 ? args[1] : null;
  if (orderId && !confirmation(env, owner, command, code, orderId, token)) {
    await reply('Подтверждение неверное или устарело. Запроси новое.');
    return;
  }
  const order = await player.paidVipOrder(orderId);
  if (!order) {
    await reply('Подходящего платежа VIP нет. Возможно, по нему уже выполнен возврат.');
    return;
  }
  const amount = order.id.startsWith('vip1_') ? 99 : 40;
  if (!orderId) {
    const key = confirmation(env, owner, command, code, order.id);
    const cancel = order.orderId.startsWith('vip3_') ? ' Бот также отменит автопродление этой подписки.' : '';
    await reply('Последний подходящий платёж ' + code + ' — ' + amount + ' ⭐. Звёзды вернутся покупателю.' + cancel +
      ' Для подтверждения отправь в течение 5 минут:\n' + command + ' ' + code + ' ' + order.id + ' ' + key);
    return;
  }
  const buyer = await findTelegramBuyer(env, call, profileId, order.charge);
  if (!buyer) {
    await reply('Платёж не найден среди последних 1000 операций Telegram. Возврат не отправлен.');
    return;
  }
  try {
    const returned = await call('refundStarPayment', {
      user_id: buyer,
      telegram_payment_charge_id: order.charge
    });
    if (returned !== true) throw Error();
  } catch {
    await reply('Telegram не подтвердил возврат. Проверь историю операций перед повтором.');
    return;
  }
  const renewal = await env.SEASONS.getByName('biweekly')
    .finishVipRefund(profileId, order.orderId, order.charge, Date.now(), buyer);
  const cancellation = {
    off: ' Автопродление отменено в Telegram.',
    pending: ' Telegram пока не подтвердил отмену автопродления. Бот повторит запрос автоматически.',
    'awaiting-original': ' Бот запросит отмену автопродления, когда Telegram пришлёт сведения о первом платеже.'
  };
  await reply('Возврат подтверждён: ' + amount + ' ⭐ отправлены на аккаунт покупателя.' + (cancellation[renewal] ?? ''));
}
