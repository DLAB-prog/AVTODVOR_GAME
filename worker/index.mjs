import {migrationRows, migrationRequest} from './migration.mjs';
import {resolveProfileId} from './identity.mjs';
import {DurableObject} from '#runtime';
import game from '../site/game.js';
import telegram from './telegram.js';
import {playerCode} from './player-id.mjs';
import {paymentConfig, readyOrder, telegramCall, vipDays, vipPrice, vipWebhook} from './vip-payments.mjs';
import {settleExhibition, applyPremiumAction, premiumStatus} from './premium.mjs';
import {changeMarketProfile, initMarketJournal} from './market-player.mjs';
export {PlayerMarket} from './player-market.mjs';
export {Rankings} from './rankings.mjs';
export {Seasons} from './seasons.mjs';

const {startingBalance, applyGameAction, syncChats} = game;
const {telegramProfile} = telegram;
const maxBodyBytes = 20000;
const premiumActions = new Set(['activatePremiumTest', 'startExhibition', 'stopExhibition', 'instantBuyout']);

export class PlayerProfile extends DurableObject {
  migrationRows(table, offset) {
    return migrationRows(this.storage, 'PLAYER_PROFILES', table, offset);
  }

  constructor(ctx, env) {
    super(ctx, env);
    this.storage = ctx.storage;
    this.ranking = env.RANKINGS.getByName('all-time');
    this.profileKey = ctx.id.toString();
    this.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS profile (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS ranking_sync (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        balance INTEGER NOT NULL,
        garage INTEGER NOT NULL,
        revision INTEGER NOT NULL,
        sent INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS admin_progress_events (
        operation TEXT PRIMARY KEY,
        expires INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS vip_orders (
        id TEXT PRIMARY KEY,
        expires INTEGER NOT NULL,
        state TEXT NOT NULL,
        link TEXT,
        checkout TEXT,
        charge TEXT UNIQUE
      );
    `);
    initMarketJournal(this.storage.sql);
    const columns = this.storage.sql.exec('PRAGMA table_info(ranking_sync)').toArray();
    if (!columns.some(column => column.name === 'deals')) {
      this.storage.sql.exec('ALTER TABLE ranking_sync ADD COLUMN deals INTEGER NOT NULL DEFAULT 0');
    }
    if (!columns.some(column => column.name === 'identity')) {
      this.storage.sql.exec("ALTER TABLE ranking_sync ADD COLUMN identity TEXT NOT NULL DEFAULT '{}'");
    }
    if (!columns.some(column => column.name === 'index_platinum')) {
      this.storage.sql.exec('ALTER TABLE ranking_sync ADD COLUMN index_platinum INTEGER NOT NULL DEFAULT 0');
    }
    if (!columns.some(column => column.name === 'season')) {
      this.storage.sql.exec('ALTER TABLE ranking_sync ADD COLUMN season INTEGER NOT NULL DEFAULT 1');
    }
  }

  marketAccess() {
    const row = this.storage.sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
    return Boolean(row && JSON.parse(row.data).premium?.until > Date.now());
  }

  async marketChange(method, data) {
    const result = changeMarketProfile(this.storage, method, data);
    if (!result?.error && ['takeFunds', 'paySeller', 'deliver'].includes(method)) {
      const ranking = this.storage.transactionSync(() => {
        const sql = this.storage.sql;
        const row = sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
        if (!row) return null;
        const identity = JSON.parse(sql.exec('SELECT identity FROM ranking_sync WHERE id = 1').toArray()[0]?.identity ?? '{}');
        return this.pendingRanking(JSON.parse(row.data), identity.profile ?? {}, identity.authDate ?? 0);
      });
      await this.syncRanking(ranking);
    }
    return result;
  }

  createVipOrder() {
    return this.storage.transactionSync(() => {
      const row = this.storage.sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      if (!row) return {error: 'Сначала открой игру через Telegram.'};
      if (JSON.parse(row.data).premium?.until > Date.now()) return {error: 'VIP уже активен.'};
      return readyOrder(this.storage.sql, Date.now());
    });
  }

  saveVipInvoice(orderId, link) {
    this.storage.sql.exec('UPDATE vip_orders SET link = COALESCE(link, ?) WHERE id = ?', link, orderId);
    return this.storage.sql.exec('SELECT link FROM vip_orders WHERE id = ?', orderId).one().link;
  }

  reserveVipOrder(orderId, checkout) {
    const sql = this.storage.sql;
    return this.storage.transactionSync(() => {
      const now = Date.now();
      const order = sql.exec('SELECT state, expires, checkout FROM vip_orders WHERE id = ?', orderId).toArray()[0];
      if (!order || order.expires <= now) return false;
      if (order.state === 'reserved') return order.checkout === checkout;
      const row = sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      if (order.state !== 'open' || !row || JSON.parse(row.data).premium?.until > now ||
          sql.exec("SELECT id FROM vip_orders WHERE state = 'reserved' AND expires > ? LIMIT 1", now).toArray().length) {
        return false;
      }
      sql.exec("UPDATE vip_orders SET state = 'reserved', checkout = ?, expires = ? WHERE id = ?",
        checkout, now + 15 * 60 * 1000, orderId);
      return true;
    });
  }

  paidVipOrder(id = null) {
    const sql = this.storage.sql;
    return (id
      ? sql.exec("SELECT id, charge FROM vip_orders WHERE state = 'paid' AND charge IS NOT NULL AND id = ?", id)
      : sql.exec("SELECT id, charge FROM vip_orders WHERE state = 'paid' AND charge IS NOT NULL ORDER BY expires DESC, id LIMIT 1")
    ).toArray()[0] ?? null;
  }

  async adminProgress(action, value, operation, expires) {
    const sql = this.storage.sql;
    const updated = this.storage.transactionSync(() => {
      const row = sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      if (!row) return {error: 'Сохранение не найдено.'};
      const profile = JSON.parse(row.data);
      const now = Date.now();
      if (expires <= now) return {error: 'Подтверждение устарело.'};
      if (sql.exec('SELECT operation FROM admin_progress_events WHERE operation = ?', operation).toArray().length) {
        return {error: 'Эта команда уже выполнена.'};
      }
      let result;
      let granted;
      if (action === 'reset') {
        if (profile.cars.some(car => car.marketId) ||
            sql.exec("SELECT id FROM market_journal WHERE state = 'debited' LIMIT 1").toArray().length) {
          return {error: 'Сначала сними объявления с рынка игроков или дождись завершения сделки.'};
        }
        game.rememberGarageIndex(profile);
        const {schema, seed, premium, gameBase, seasonNumber, seasonDeals, seasonLastSale, playedMs, carIndex,
          indexPlatinum, indexCompletedAt, indexCelebrationPending} = profile;
        if (premium) delete premium.exhibition;
        result = {schema, seed, premium, gameBase, seasonNumber, seasonDeals, seasonLastSale, playedMs, carIndex,
          indexPlatinum, indexCompletedAt, indexCelebrationPending,
          completedDeals: profile.completedDeals ?? profile.history?.length ?? 0,
          balance: startingBalance, cars: [], chats: []};
      } else if (action === 'grantCar' || action === 'grantAllCars') {
        if (action === 'grantCar' &&
            (!Number.isSafeInteger(value) || !game.adminCarCatalog[value - 1])) {
          return {error: 'Машина с таким ID не найдена. Проверь список /idcars.'};
        }
        granted = game.grantCatalogCars(profile, action === 'grantCar' ? value : null, now);
        result = profile;
      } else {
        if (action !== 'balance' || !Number.isSafeInteger(value) || value < 0 || value > 999999999999999) {
          return {error: 'Недопустимый баланс.'};
        }
        settleExhibition(profile, now);
        profile.balance = value;
        result = profile;
      }
      sql.exec('UPDATE profile SET data = ? WHERE id = 1', JSON.stringify(result));
      sql.exec('DELETE FROM admin_progress_events WHERE expires <= ?', now);
      sql.exec('INSERT INTO admin_progress_events VALUES (?, ?)', operation, expires);
      const identity = JSON.parse(sql.exec('SELECT identity FROM ranking_sync WHERE id = 1').toArray()[0]?.identity ?? '{}');
      return {balance: result.balance, granted, ranking: this.pendingRanking(result, identity.profile, identity.authDate)};
    });
    if (updated.error) return updated;
    await this.syncRanking(updated.ranking);
    return {balance: updated.balance, granted: updated.granted};
  }

  applyVipReceipt(orderId, charge, paidAt, refunded) {
    const sql = this.storage.sql;
    this.storage.transactionSync(() => {
      const order = sql.exec('SELECT state, charge FROM vip_orders WHERE id = ?', orderId).toArray()[0];
      if (!order || (order.charge && order.charge !== charge) ||
          sql.exec('SELECT id FROM vip_orders WHERE charge = ? AND id != ?', charge, orderId).toArray().length) return;
      const row = sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      if (!row) throw Error('Profile not found');
      const profile = JSON.parse(row.data);

      if (refunded) {
        if (order.state === 'refunded' || !['reserved','paid'].includes(order.state)) return;
        sql.exec("UPDATE vip_orders SET state = 'refunded', charge = ? WHERE id = ?", charge, orderId);
        if (profile.premium?.paidOrder !== orderId) return;
        settleExhibition(profile, paidAt);
        profile.premium.until = Math.min(profile.premium.until, paidAt);
        delete profile.premium.exhibition;
      } else {
        if (order.state !== 'reserved') return;
        settleExhibition(profile, paidAt);
        const until = Math.max(profile.premium?.until ?? 0, paidAt) + vipDays * 86400000;
        profile.premium = {...profile.premium, until, paidOrder: orderId};
        sql.exec("UPDATE vip_orders SET state = 'paid', charge = ? WHERE id = ?", charge, orderId);
      }
      sql.exec('UPDATE profile SET data = ? WHERE id = 1', JSON.stringify(profile));
    });
  }

  prepareSeason(number, balance, gameBase = 1) {
    this.storage.transactionSync(() => {
      const sql = this.storage.sql;
      const row = sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      if (!row) return;
      const profile = JSON.parse(row.data);
      const previousSeason = profile.seasonNumber ?? 1;
      if (previousSeason > number) throw Error('Profile already belongs to a newer season');
      if (previousSeason === number) return;
      const fullReset = (profile.gameBase ?? 1) < gameBase;
      const {schema} = profile;
      let premium = profile.premium;
      if (fullReset) {
        premium = premium?.until > Date.now()
          ? {until: premium.until, ...(premium.paidOrder
            ? {paidOrder: premium.paidOrder} : {testStarted: premium.testStarted})}
          : undefined;
        sql.exec('DELETE FROM ranking_sync');
      } else {
        game.rememberGarageIndex(profile);
        if (premium) delete premium.exhibition;
      }
      const next = {
        schema, premium, balance, cars: [], chats: [], seasonNumber: number, gameBase,
        seed: crypto.getRandomValues(new Uint32Array(1))[0],
        carIndex: fullReset ? [] : profile.carIndex,
        indexPlatinum: !fullReset && game.hasPlatinumIndex(profile),
        indexCompletedAt: fullReset ? undefined : profile.indexCompletedAt,
        indexCelebrationPending: fullReset ? undefined : profile.indexCelebrationPending,
        firstRunGuideSeen: fullReset ? undefined : profile.firstRunGuideSeen,
        firstRunGuideGameBase: fullReset ? undefined : profile.firstRunGuideGameBase,
        playedMs: fullReset ? 0 : (profile.playedMs ?? 0),
        completedDeals: fullReset ? 0 : (profile.completedDeals ?? profile.history?.length ?? 0)
      };
      sql.exec('DELETE FROM market_journal');
      sql.exec('UPDATE profile SET data = ? WHERE id = 1', JSON.stringify(next));
    });
  }

  publicOverview() {
    const row = this.storage.sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
    if (!row) return null;
    const profile = JSON.parse(row.data);
    game.rememberGarageIndex(profile);
    return {
      indexCount: profile.carIndex?.length ?? 0,
      indexPlatinum: game.hasPlatinumIndex(profile),
      playedMs: profile.playedMs ?? 0,
      completedDeals: profile.completedDeals ?? profile.history?.length ?? 0,
      cars: profile.cars.map(car => ({
        name: car.name, year: car.year, mean: car.mean, photo: game.listingPhoto(car, profile.seed)
      }))
    };
  }

  claimIndexCelebration(completedAt, gameBase) {
    return this.storage.transactionSync(() => {
      const sql = this.storage.sql;
      const row = sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      if (!row) return false;
      const profile = JSON.parse(row.data);
      if ((profile.gameBase ?? 1) !== gameBase || !game.claimIndexCelebration(profile, completedAt)) return false;
      sql.exec('UPDATE profile SET data = ? WHERE id = 1', JSON.stringify(profile));
      return true;
    });
  }

  adminPlayerSummary() {
    const row = this.storage.sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
    if (!row) return null;
    const profile = JSON.parse(row.data);
    settleExhibition(profile);
    return {
      balance: profile.balance,
      deals: profile.completedDeals ?? profile.history?.length ?? 0,
      seasonDeals: profile.seasonDeals ?? 0,
      garage: profile.cars.reduce((sum, car) => sum + car.mean, 0)
    };
  }

  seasonSnapshot(number) {
    const row = this.storage.sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
    const profile = row ? JSON.parse(row.data) : null;
    return profile?.seasonNumber === number
      ? {deals: profile.seasonDeals ?? 0, last: profile.seasonLastSale ?? 0}
      : {deals: 0, last: 0};
  }

  async update(action, args, identity, authDate, canActivate, seasonNumber, openingBalance, gameBase = 1, tracking = false, includeAnalytics = false) {
    this.prepareSeason(seasonNumber, openingBalance, gameBase);
    const updated = this.storage.transactionSync(() => {
      const row = this.storage.sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      const profile = row ? JSON.parse(row.data) : {
        schema: 1,
        seed: crypto.getRandomValues(new Uint32Array(1))[0],
        balance: openingBalance,
        cars: []
      };
      profile.seasonNumber = seasonNumber;
      profile.gameBase = gameBase;
      // У старых отметок нет номера игры. После полного сброса даём показать приглашение заново.
      const staleGuide = profile.firstRunGuideSeen && (profile.firstRunGuideGameBase ?? 1) !== gameBase;
      if (staleGuide) {
        delete profile.firstRunGuideSeen;
        delete profile.firstRunGuideGameBase;
      }
      const now = Date.now();
      const exhibitionUpdated = settleExhibition(profile, now);
      const arrived = syncChats(profile);
      const indexRestored = game.rememberGarageIndex(profile);
      let result;
      if (action !== null) {
        try {
          if (action === 'activatePremiumTest' && this.storage.sql.exec(
            "SELECT id FROM vip_orders WHERE state = 'reserved' AND expires > ? LIMIT 1", now
          ).toArray().length) throw Error('Сначала дождись завершения оплаты VIP.');
          const before = profile.completedDeals ?? profile.history?.length ?? 0;
          result = premiumActions.has(action)
            ? applyPremiumAction(profile, action, args, canActivate, now)
            : applyGameAction(profile, action, args);
          if (action === 'claimFirstRunGuide' && result === true) profile.firstRunGuideGameBase = gameBase;
          if (action === 'reply' && profile.completedDeals > before) {
            profile.seasonDeals = (profile.seasonDeals ?? 0) + 1;
            profile.seasonLastSale = now;
          }
        } catch (error) {
          return {error: error.message};
        }
      }
      if (tracking) {
        const elapsed = now - (profile.lastPlaySample ?? 0);
        if (elapsed > 0 && elapsed <= 75000) profile.playedMs = (profile.playedMs ?? 0) + elapsed;
        profile.lastPlaySample = now;
      }
      const indexUpdated = action !== null && game.rememberGarageIndex(profile);
      if (!row || staleGuide || arrived || exhibitionUpdated || indexRestored || indexUpdated || action !== null || tracking) {
        this.storage.sql.exec(
          'INSERT INTO profile VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data',
          JSON.stringify(profile)
        );
      }
      const ranking = this.pendingRanking(profile, identity, authDate);
      return {profile, result, ranking};
    });
    if (updated.error) return updated;
    const {profile, result, ranking} = updated;
    await this.syncRanking(ranking);
    const premiumView = premiumStatus(profile);
    const analytics = includeAnalytics && premiumView.active ? game.seasonTradeAnalytics(profile) : undefined;
    const {tradeAnalytics, ...visibleProfile} = profile;
    return {profile: {...visibleProfile, premiumView, seasonAnalytics: analytics}, result};
  }

  async syncRanking(ranking) {
    if (!ranking) return;
    try {
      await this.ranking.record(
        this.profileKey, ranking.revision, ranking.balance, ranking.garage,
        ranking.deals, JSON.parse(ranking.identity).profile, ranking.gameBase, ranking.season, ranking.index_platinum
      );
      this.storage.sql.exec('UPDATE ranking_sync SET sent = MAX(sent, ?) WHERE id = 1 AND season = ?', ranking.revision, ranking.season);
    } catch {
      // The game transaction is committed. A later request retries the unsent ranking.
    }
  }

  pendingRanking(profile, identity, authDate) {
    const balance = profile.balance;
    const garage = profile.cars.reduce((sum, car) => sum + car.mean, 0);
    const deals = profile.completedDeals ?? profile.history?.length ?? 0;
    const indexPlatinum = Number(game.hasPlatinumIndex(profile));
    const previous = this.storage.sql.exec(
      'SELECT balance, garage, revision, sent, deals, identity, season, index_platinum FROM ranking_sync WHERE id = 1'
    ).toArray()[0];
    const stored = JSON.parse(previous?.identity ?? '{}');
    const currentIdentity = authDate >= (stored.authDate ?? 0) ? {profile: identity, authDate} : stored;
    const publicChanged = JSON.stringify(stored.profile) !== JSON.stringify(currentIdentity.profile);
    const packed = JSON.stringify(currentIdentity);
    const season = profile.seasonNumber ?? 1;
    if (previous?.balance === balance && previous.garage === garage &&
        previous.deals === deals && previous.season === season &&
        previous.index_platinum === indexPlatinum && !publicChanged) {
      if (packed !== previous.identity) {
        this.storage.sql.exec('UPDATE ranking_sync SET identity = ? WHERE id = 1', packed);
      }
      return previous.sent < previous.revision ? {...previous, identity: packed, gameBase: profile.gameBase ?? 1} : null;
    }
    const revision = (previous?.revision ?? 0) + 1;
    this.storage.sql.exec(`
      INSERT INTO ranking_sync (id, balance, garage, revision, sent, deals, identity, season, index_platinum)
      VALUES (1, ?, ?, ?, 0, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET balance = excluded.balance, garage = excluded.garage,
        revision = excluded.revision, deals = excluded.deals, identity = excluded.identity, season = excluded.season,
        index_platinum = excluded.index_platinum
    `, balance, garage, revision, deals, packed, season, indexPlatinum);
    return {balance, garage, revision, deals, identity: packed, season,
      index_platinum: indexPlatinum, gameBase: profile.gameBase ?? 1};
  }
}

function json(status, body) {
  return Response.json(body, {status, headers: {'Cache-Control': 'no-store'}});
}

async function gameRequest(request, env) {
  if (request.method !== 'POST') return json(405, {error: 'Метод не поддерживается.'});
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') ?? '')) {
    return json(415, {error: 'Ожидается JSON.'});
  }
  if (!env.TELEGRAM_BOT_TOKEN) return json(503, {error: 'Сервер игры ещё настраивается.'});
  if (!request.body) return json(400, {error: 'Некорректный запрос.'});

  const decoder = new TextDecoder();
  let body = '', bytes = 0;
  for await (const chunk of request.body) {
    bytes += chunk.byteLength;
    if (bytes > maxBodyBytes) return json(413, {error: 'Слишком большой запрос.'});
    body += decoder.decode(chunk, {stream: true});
  }
  let data;
  try {
    data = JSON.parse(body + decoder.decode());
  } catch {
    return json(400, {error: 'Некорректный запрос.'});
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return json(400, {error: 'Некорректный запрос.'});
  }
  const verified = telegramProfile(data.initData, env.TELEGRAM_BOT_TOKEN);
  if (!verified) return json(401, {error: 'Открой игру заново кнопкой «Играть» в Telegram.'});

  const {action = null, args = {}} = data;
  if ((action !== null && typeof action !== 'string') || !args ||
      typeof args !== 'object' || Array.isArray(args)) {
    return json(400, {error: 'Некорректное действие.'});
  }
  const objectId = await resolveProfileId(env, verified.id);
  if (['marketCancel', 'marketBuy'].includes(action) &&
      (typeof args.id !== 'string' || !/^[a-f0-9-]{36}$/.test(args.id))) {
    return json(409, {error:'Объявление недоступно.'});
  }
  const billing = paymentConfig(env);
  if (action === 'vipInvoice') {
    if (!billing.enabled) return json(503, {error: 'Оплата VIP ещё не подключена.'});
    if (args.accepted !== true) return json(400, {error: 'Подтверди условия доступа.'});
    const player = env.PLAYER_PROFILES.get(objectId);
    const order = await player.createVipOrder();
    if (order.error) return json(409, order);
    if (order.link) return json(200, {invoice: order.link});
    const link = await telegramCall(env.TELEGRAM_BOT_TOKEN, 'createInvoiceLink', {
      title: 'Гараж Плюс',
      description: '30 дней VIP: выставка, быстрый выкуп и рынок игроков и сезонная аналитика. Один платёж без автопродления.',
      payload: order.id,
      provider_token: '',
      currency: 'XTR',
      prices: [{label: 'Гараж Плюс на 30 дней', amount: vipPrice}]
    });
    if (typeof link !== 'string' || !/^https:\/\/t\.me\//.test(link)) {
      throw Error('Telegram did not return an invoice link');
    }
    return json(200, {invoice: await player.saveVipInvoice(order.id, link)});
  }
  const saveCode = playerCode(objectId.toString());
  const allowedCodes = (env.PREMIUM_TEST_SAVE_CODE ?? '').split(',').map(code => code.trim().toUpperCase());
  const canActivate = allowedCodes.includes(saveCode);
  const result = await env.SEASONS.getByName('biweekly').play(
    objectId.toString(), action, args, verified.identity, verified.authDate, canActivate, data.seasonNumber, data.tracking === true, data.analytics === true
  );
  if (result.error) return json(409, result);
  return json(result.pending ? 202 : 200, {...result, saveCode, canActivate, billing});
}

export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);
    if (pathname.startsWith('/api/migration/')) {
      try { return await migrationRequest(request, env, pathname); }
      catch { return new Response(null, {status: 500}); }
    }
    if (env.AVTODVOR_MIGRATION_FREEZE === '1' &&
        (pathname === '/api/game' || pathname === '/api/telegram/payments')) {
      return json(503, {error: 'Автодвор переезжает. Попробуй немного позже.'});
    }
    if (pathname === '/api/telegram/payments') {
      try {
        return await vipWebhook(request, env);
      } catch {
        return new Response(null, {status: 502});
      }
    }
    if (pathname === '/api/game') {
      try {
        return await gameRequest(request, env);
      } catch {
        return json(500, {error: 'Сервер временно недоступен.'});
      }
    }
    if (pathname.startsWith('/api/')) return json(404, {error: 'Страница не найдена.'});
    return env.ASSETS.fetch(request);
  }
};
