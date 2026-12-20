import {migrationRows, migrationRequest} from './migration.mjs';
import {resolveProfileId} from './identity.mjs';
import {DurableObject} from '#runtime';
import game from '../site/game.js';
import telegram from './telegram.js';
import {playerCode} from './player-id.mjs';
import {paymentConfig, pendingVipCheckoutError, readyOrder, telegramCall, vipDays, vipInvoiceLifetime, vipPeriodSeconds, vipPrice, vipWebhook} from './vip-payments.mjs';
import {closeRefundedSubscription, initVipAccess, priorVipCheckout, recordVipAccess, subscriptionCheck, subscriptionEnd, subscriptions, updatePaidSubscription} from './vip-access.mjs';
import {settleExhibition, applyPremiumAction, premiumStatus} from './premium.mjs';
import {changeMarketProfile, initMarketJournal} from './market-player.mjs';
export {PlayerMarket} from './player-market.mjs';
export {Rankings} from './rankings.mjs';
export {Seasons} from './seasons.mjs';

const {startingBalance, applyGameAction, syncChats} = game;
const {telegramProfile} = telegram;
const maxBodyBytes = 20000;
const changingVipRenewal = new Set();
const premiumActions = new Set(['activatePremiumTest', 'startExhibition', 'stopExhibition', 'instantBuyout']);

export class PlayerProfile extends DurableObject {
  migrationRows(table, offset) {
    return migrationRows(this.storage, 'PLAYER_PROFILES', table, offset);
  }

  constructor(ctx, env) {
    super(ctx, env);
    this.storage = ctx.storage;
    this.env = env;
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
        charge TEXT UNIQUE,
        reserved_at INTEGER
      );
      CREATE TABLE IF NOT EXISTS vip_renewals (
        id TEXT PRIMARY KEY, order_id TEXT NOT NULL, charge TEXT NOT NULL UNIQUE,
        paid_at INTEGER NOT NULL, refunded INTEGER NOT NULL DEFAULT 0
      );
    `);
    initMarketJournal(this.storage.sql);
    initVipAccess(this.storage.sql);
    if (!this.storage.sql.exec('PRAGMA table_info(vip_orders)').toArray().some(col => col.name === 'reserved_at')) {
      this.storage.sql.exec('ALTER TABLE vip_orders ADD COLUMN reserved_at INTEGER');
    }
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

  marketCoverage() {
    const premium = this.savedPremium();
    return {starts: premium?.accessStarted ?? 0, until: premium?.until ?? 0};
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

  createVipOrder(autoRenew = false) {
    return this.storage.transactionSync(() => {
      const row = this.storage.sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      if (!row) return {error: 'Сначала открой игру через Telegram.'};
      const premium = JSON.parse(row.data).premium;
      const now = Date.now();
      if (premium?.until > now) return {error: 'VIP уже активен.'};
      const pending = pendingVipCheckoutError(this.storage.sql, now) ?? priorVipCheckout(premium, autoRenew, now);
      return pending ? {error: pending} : readyOrder(this.storage.sql, now, autoRenew);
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
      if (!order || order.expires <= now) return {error: 'Счёт устарел. Открой «Гараж Плюс» и создай новый.'};
      if (order.state === 'reserved' && order.checkout === checkout) return {};
      const pending = pendingVipCheckoutError(sql, now);
      if (pending) return {error: pending};
      const row = sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      const premium = row ? JSON.parse(row.data).premium : null;
      if (order.state !== 'open' || !row || premium?.until > now) {
        return {error: 'Счёт недоступен. Проверь статус VIP в «Гараж Плюс».'};
      }
      const prior = priorVipCheckout(premium, orderId.startsWith('vip3_'), now);
      if (prior) return {error: prior};
      sql.exec("UPDATE vip_orders SET state = 'reserved', checkout = ?, expires = ?, reserved_at = ? WHERE id = ?",
        checkout, now + vipInvoiceLifetime, now, orderId);
      return {};
    });
  }

  paidVipOrder(id = null) {
    const sql = this.storage.sql;
    return sql.exec(`
      SELECT id, order_id AS orderId, charge FROM (
        SELECT id, id AS order_id, charge, expires AS paid_at FROM vip_orders WHERE state = 'paid'
        UNION ALL
        SELECT id, order_id, charge, paid_at FROM vip_renewals WHERE refunded = 0
      )
      WHERE charge IS NOT NULL AND (? IS NULL OR id = ?) ORDER BY paid_at DESC, id LIMIT 1
    `, id, id).toArray()[0] ?? null;
  }

  async adminProgress(action, value, operation, expires) {
    const sql = this.storage.sql;
    const reset = action === 'reset' || action === 'resetAll';
    const updated = this.storage.transactionSync(() => {
      const row = sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      if (!row) return {error: 'Сохранение не найдено.'};
      const profile = JSON.parse(row.data);
      const now = Date.now();
      if (expires <= now) return {error: 'Подтверждение устарело.'};
      if (sql.exec('SELECT operation FROM admin_progress_events WHERE operation = ?', operation).toArray().length) {
        return reset ? {alreadyReset: true} : {error: 'Эта команда уже выполнена.'};
      }
      let result;
      let granted;
      if (reset) {
        if (profile.cars.some(car => car.marketId) ||
            sql.exec("SELECT id FROM market_journal WHERE state = 'debited' LIMIT 1").toArray().length) {
          return {error: 'Сначала сними объявления с рынка игроков или дождись завершения сделки.'};
        }
        const {schema, seed, gameBase, seasonNumber, premium} = profile;
        if (premium) delete premium.exhibition;
        result = {schema, seed, gameBase, seasonNumber, premium, balance: startingBalance, cars: [], chats: []};
        if (action === 'resetAll') {
          result.seed = crypto.getRandomValues(new Uint32Array(1))[0];
        } else {
          game.rememberGarageIndex(profile);
          const {carIndex, indexPlatinum, indexCompletedAt,
            indexCelebrationPending, firstRunGuideSeen} = profile;
          Object.assign(result, {carIndex, indexPlatinum, indexCompletedAt,
            indexCelebrationPending, firstRunGuideSeen});
        }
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
    if (updated.error || updated.alreadyReset) return updated;
    await this.syncRanking(updated.ranking);
    return {balance: updated.balance, granted: updated.granted};
  }

  applyVipReceipt(orderId, charge, paidAt, refunded, recurring = null, refundUserId = null) {
    const sql = this.storage.sql;
    return this.storage.transactionSync(() => {
      const order = sql.exec('SELECT state, charge, expires, reserved_at FROM vip_orders WHERE id = ?', orderId).toArray()[0];
      if (!order) return;
      const row = sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
      if (!row) throw Error('Profile not found');
      const profile = JSON.parse(row.data);
      const premium = profile.premium ?? {};
      const isSubscription = orderId.startsWith('vip3_');
      const knownRenewal = sql.exec('SELECT order_id, refunded FROM vip_renewals WHERE charge = ?', charge).toArray()[0];
      if ((knownRenewal && knownRenewal.order_id !== orderId) ||
          sql.exec('SELECT id FROM vip_orders WHERE charge = ? AND id != ?', charge, orderId).toArray().length) return;

      for (const sub of subscriptions(premium)) {
        sub.orderId ??= premium.paidOrder;
        sub.until ??= premium.until;
      }

      let originalRefunded = false;
      if (refunded) {
        if (!['reserved', 'paid', 'refunded'].includes(order.state) || knownRenewal?.refunded ||
            (order.state === 'refunded' && order.charge === charge)) return;
        if (order.charge === charge || (!isSubscription && !order.charge)) {
          sql.exec("UPDATE vip_orders SET state = 'refunded', charge = ? WHERE id = ?", charge, orderId);
        } else if (isSubscription) {
          if (knownRenewal) sql.exec('UPDATE vip_renewals SET refunded = 1 WHERE charge = ?', charge);
          else sql.exec('INSERT INTO vip_renewals VALUES (?, ?, ?, ?, 1)', 'vip3r_' + crypto.randomUUID(), orderId, charge, paidAt);
        } else {
          return;
        }
        if (isSubscription && Number.isSafeInteger(refundUserId)) {
          // A refund carries a payment ID but does not say whether it was the first or a renewal.
          closeRefundedSubscription(premium, orderId, order.charge, refundUserId);
        }
      } else {
        if (isSubscription !== Boolean(recurring)) return;
        if (recurring && !recurring.first) {
          if (knownRenewal || !['reserved', 'paid', 'refunded'].includes(order.state) || order.charge === charge) return;
          sql.exec('INSERT INTO vip_renewals VALUES (?, ?, ?, ?, 0)', 'vip3r_' + crypto.randomUUID(), orderId, charge, paidAt);
        } else {
          if (knownRenewal && !knownRenewal.refunded) return;
          const previous = subscriptions(premium).find(sub => sub.orderId === orderId);
          // Earlier builds could store a renewal's refund as the first charge before its receipt arrived.
          const misidentifiedOriginal = recurring?.first && order.state === 'refunded' && order.charge !== charge &&
            previous?.endedByRefund && previous.until === 0;
          if (!misidentifiedOriginal && (order.state !== 'reserved' || order.charge)) return;
          if (misidentifiedOriginal) {
            sql.exec(`
              INSERT INTO vip_renewals VALUES (?, ?, ?, ?, 1)
              ON CONFLICT(charge) DO UPDATE SET refunded = 1
            `, 'vip3r_' + crypto.randomUUID(), orderId, order.charge, paidAt);
          }
          originalRefunded = knownRenewal?.refunded === 1;
          if (originalRefunded) sql.exec('DELETE FROM vip_renewals WHERE charge = ?', charge);
          sql.exec('UPDATE vip_orders SET state = ?, charge = ?, expires = ? WHERE id = ?',
            originalRefunded ? 'refunded' : 'paid', charge, paidAt, orderId);
        }
      }

      // Settle exhibition time against the old entitlement before applying the receipt.
      settleExhibition(profile, paidAt);
      if (!originalRefunded) recordVipAccess(sql, premium, charge, paidAt, refunded, recurring);
      if (recurring?.first) {
        const later = sql.exec(`
          SELECT MAX(a.ends) AS ends FROM vip_renewals r JOIN vip_access a ON a.charge = r.charge
          WHERE r.order_id = ? AND r.refunded = 0
        `, orderId).one().ends;
        const until = Math.max(recurring.until, later ?? 0);
        const hadRefund = originalRefunded || subscriptions(premium).some(sub => sub.orderId === orderId && sub.endedByRefund);
        if (hadRefund) {
          closeRefundedSubscription(premium, orderId, charge, recurring.userId).until = until;
        } else {
          const newerCheckout = sql.exec(`
            SELECT 1 FROM vip_orders WHERE id != ? AND state IN ('paid', 'reserved')
            AND COALESCE(reserved_at, expires) > ? LIMIT 1
          `, orderId, order.reserved_at ?? order.expires - vipInvoiceLifetime).toArray().length > 0;
          updatePaidSubscription(premium, orderId, charge, {...recurring, until}, newerCheckout);
        }
      } else if (recurring && order.charge) {
        updatePaidSubscription(premium, orderId, order.charge, recurring);
      }
      if (!refunded && !originalRefunded) {
        premium.paidOrder = orderId;
        premium.paidCharge = charge;
      }
      if (premium.until <= Date.now()) delete premium.exhibition;
      profile.premium = premium;
      sql.exec('UPDATE profile SET data = ? WHERE id = 1', JSON.stringify(profile));
    });
  }

  savedPremium() {
    const row = this.storage.sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
    return row ? JSON.parse(row.data).premium : null;
  }

  nextVipCheck() {
    const premium = this.savedPremium();
    const due = Math.min(...subscriptions(premium).map(sub => subscriptionCheck(sub, premium)));
    return Number.isFinite(due) ? due : null;
  }

  async cancelRefundedVipRenewal(orderId) {
    const sub = subscriptions(this.savedPremium()).find(item => item.orderId === orderId && item.endedByRefund);
    if (!sub) return null;
    if (!sub.charge) return 'awaiting-original';
    if (!sub.cancelRequested) return 'off';
    const result = await this.editVipSubscription(sub, 'cancel');
    return result.error ? 'pending' : 'off';
  }

  async changeVipRenewal(userId, enabled) {
    const premium = this.savedPremium();
    const sub = premium?.subscription;
    if (!sub || sub.userId !== userId) return {error: 'Сначала оформи VIP с автопродлением.'};
    if (enabled && sub.endedByRefund) return {error: 'Эта подписка отменена после возврата Stars.'};
    if (!sub.charge) return {error: 'Ждём сведений о первом платеже от Telegram.'};
    if (enabled && (subscriptionEnd(sub, premium) <= Date.now() || sub.cancelRequested)) {
      return {error: 'Срок подписки уже истёк.'};
    }
    if (enabled && sub.renewal !== 'off') return {};
    return this.editVipSubscription(sub, enabled ? 'allow' : 'manual');
  }

  updateVipSubscription(charge, update) {
    const sql = this.storage.sql;
    return this.storage.transactionSync(() => {
      const profile = JSON.parse(sql.exec('SELECT data FROM profile WHERE id = 1').one().data);
      const sub = subscriptions(profile.premium).find(item => item.charge === charge);
      if (!sub) return {};
      const result = update(sub, profile.premium);
      sql.exec('UPDATE profile SET data = ? WHERE id = 1', JSON.stringify(profile));
      return result ?? {};
    });
  }

  async editVipSubscription(target, action) {
    if (changingVipRenewal.has(this.profileKey)) return {error: 'Изменение продления уже обрабатывается.'};
    const premium = this.savedPremium();
    const sub = subscriptions(premium).find(item => item.charge === target.charge);
    if (!sub) return {};
    const expiry = subscriptionEnd(sub, premium);
    const allow = action === 'allow' || action === 'restore';
    const alreadyOff = sub.renewal === 'off';
    if (action === 'expire' && subscriptionCheck(sub, premium) > Date.now()) return {};
    if (action === 'restore' && (expiry <= Date.now() || sub.cancelRequested)) action = 'forget';

    changingVipRenewal.add(this.profileKey);
    try {
      if (action !== 'forget' && (allow || !alreadyOff || sub.cancelRequested || sub.allowPending)) {
        if (allow) {
          // Persist the in-flight provider change so a refund can require cancellation even while the toggle is still off.
          this.updateVipSubscription(sub.charge, current => { current.allowPending = true; });
        }
        const ok = await telegramCall(this.env.TELEGRAM_BOT_TOKEN, 'editUserStarSubscription', {
          user_id: sub.userId, telegram_payment_charge_id: sub.charge, is_canceled: !allow
        });
        if (ok !== true) throw Error();
      }
      return this.updateVipSubscription(sub.charge, (current, latestPremium) => {
        delete current.restorePending;
        if (action === 'forget') return;
        delete current.allowPending;
        if (current.endedByRefund) {
          current.renewal = 'off';
          delete current.autoCancelled;
          if (allow) {
            current.cancelRequested = true;
            return {error: 'Эта подписка отменена после возврата Stars.'};
          }
          delete current.cancelRequested;
        } else if (action === 'expire') {
          current.renewal = 'off';
          current.autoCancelled = true;
          if (!current.cancelRequested && subscriptionEnd(current, latestPremium) > expiry) {
            current.restorePending = true;
          }
        } else {
          current.renewal = allow ? 'telegram' : 'off';
          delete current.autoCancelled;
          if (!allow) delete current.cancelRequested;
        }
      });
    } catch {
      return {error: 'Telegram не подтвердил изменение автопродления. Проверь подписку в Telegram или попробуй позже.'};
    } finally {
      changingVipRenewal.delete(this.profileKey);
    }
  }

  async checkVipRenewal() {
    const premium = this.savedPremium();
    const now = Date.now();
    const due = subscriptions(premium).filter(sub => subscriptionCheck(sub, premium, now) <= now);
    let retryAt = null;
    for (const sub of due) {
      const action = sub.cancelRequested ? 'cancel' : sub.restorePending ? 'restore' : 'expire';
      const result = await this.editVipSubscription(sub, action);
      if (result.error) retryAt = Math.min(retryAt ?? Infinity, Date.now() + (sub.endedByRefund ? 60000 : 3600000));
    }
    return {retryAt};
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
      const premium = profile.premium;
      if (premium) delete premium.exhibition;
      if (fullReset) sql.exec('DELETE FROM ranking_sync');
      else game.rememberGarageIndex(profile);
      const next = {
        schema, premium, balance, cars: [], chats: [], seasonNumber: number, gameBase,
        seed: crypto.getRandomValues(new Uint32Array(1))[0],
        carIndex: fullReset ? [] : profile.carIndex,
        indexPlatinum: !fullReset && game.hasPlatinumIndex(profile),
        indexCompletedAt: fullReset ? undefined : profile.indexCompletedAt,
        indexCelebrationPending: fullReset ? undefined : profile.indexCelebrationPending,
        firstRunGuideSeen: profile.firstRunGuideSeen,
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
      const now = Date.now();
      const previousDeals = profile.completedDeals ?? profile.history?.length ?? 0;
      const exhibitionUpdated = settleExhibition(profile, now);
      const arrived = syncChats(profile);
      const npcSales = (profile.completedDeals ?? profile.history?.length ?? 0) - previousDeals;
      const indexRestored = game.rememberGarageIndex(profile);
      let result;
      if (action !== null) {
        try {
          if (action === 'activatePremiumTest' && this.storage.sql.exec(
            "SELECT id FROM vip_orders WHERE state = 'reserved' AND expires > ? LIMIT 1", now
          ).toArray().length) throw Error('Сначала дождись завершения оплаты VIP.');
          result = premiumActions.has(action)
            ? applyPremiumAction(profile, action, args, canActivate, now)
            : applyGameAction(profile, action, args);
        } catch (error) {
          return {error: error.message};
        }
      }
      if (npcSales > 0) {
        profile.seasonDeals = (profile.seasonDeals ?? 0) + npcSales;
        profile.seasonLastSale = now;
      }
      if (tracking) {
        const elapsed = now - (profile.lastPlaySample ?? 0);
        if (elapsed > 0 && elapsed <= 75000) profile.playedMs = (profile.playedMs ?? 0) + elapsed;
        profile.lastPlaySample = now;
      }
      const indexUpdated = action !== null && game.rememberGarageIndex(profile);
      if (!row || arrived || exhibitionUpdated || indexRestored || indexUpdated || action !== null || tracking) {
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
    const {tradeAnalytics, premium, purchaseChats, ...visibleProfile} = profile;
    const {subscription, otherSubscriptions, vipLedger, accessStarted, paidCharge, ...publicPremium} = premium ?? {};
    return {profile: {...visibleProfile, premium: premium ? publicPremium : undefined, premiumView,
      purchaseChats: purchaseChats?.map(({terms, ...thread}) => thread), seasonAnalytics: analytics}, result};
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
  return Response.json(body, {status, headers: {'Cache-Control': 'no-store', 'X-Avtodvor-Time': String(Date.now())}});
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
  if (action === 'vipRenewal') {
    if (typeof args.enabled !== 'boolean') return json(400, {error: 'Укажи, включать ли автопродление.'});
    const player = env.PLAYER_PROFILES.get(objectId);
    const result = await player.changeVipRenewal(Number(verified.id.slice(9)), args.enabled);
    await env.SEASONS.getByName('biweekly').scheduleVipCheck(objectId.toString());
    return json(result.error ? 409 : 200, result);
  }
  if (action === 'vipInvoice') {
    if (!billing.enabled) return json(503, {error: 'Оплата VIP ещё не подключена.'});
    if (args.accepted !== true) return json(400, {error: 'Подтверди условия доступа.'});
    const player = env.PLAYER_PROFILES.get(objectId);
    const autoRenew = args.autoRenew === true;
    const order = await player.createVipOrder(autoRenew);
    if (order.error) return json(409, order);
    if (order.link) return json(200, {invoice: order.link});
    const link = await telegramCall(env.TELEGRAM_BOT_TOKEN, 'createInvoiceLink', {
      title: 'Гараж Плюс',
      description: '30 дней VIP. Выставка, быстрый выкуп, рынок игроков и сезонная аналитика.',
      payload: order.id,
      provider_token: '',
      currency: 'XTR',
      ...(autoRenew ? {subscription_period: vipPeriodSeconds} : {}),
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
