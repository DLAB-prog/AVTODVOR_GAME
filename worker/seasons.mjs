import {migrationRows} from './migration.mjs';
import {resolveProfileId} from './identity.mjs';
import {DurableObject} from '#runtime';
import game from '../site/game.js';
import {playerCode} from './player-id.mjs';

import {seasonDuration, rankingRules, maximumSeasonReward} from './season-rules.mjs';
export {seasonDuration} from './season-rules.mjs';

export class Seasons extends DurableObject {
  migrationRows(table, offset) {
    return migrationRows(this.storage, 'SEASONS', table, offset);
  }

  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    this.players = env.PLAYER_PROFILES;
    this.market = env.PLAYER_MARKET.getByName('vip-market');
    this.rankings = env.RANKINGS.getByName('all-time');
    this.queue = Promise.resolve();
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS vip_subscription_checks (
        player TEXT PRIMARY KEY, due INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS vip_subscription_checks_due ON vip_subscription_checks (due);
      CREATE TABLE IF NOT EXISTS cycle (
        id INTEGER PRIMARY KEY, number INTEGER NOT NULL, started INTEGER NOT NULL,
        ends INTEGER NOT NULL, pending TEXT
      );
      CREATE TABLE IF NOT EXISTS entries (
        player TEXT PRIMARY KEY, deals INTEGER NOT NULL DEFAULT 0,
        last INTEGER NOT NULL DEFAULT 0, dirty INTEGER NOT NULL DEFAULT 0,
        identity TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS by_season_rank ON entries (deals DESC, last, player);
      CREATE TABLE IF NOT EXISTS medals (
        season INTEGER NOT NULL, player TEXT NOT NULL, rank INTEGER NOT NULL,
        medal TEXT NOT NULL, amount INTEGER NOT NULL, received INTEGER NOT NULL,
        PRIMARY KEY (player, season)
      );
      CREATE TABLE IF NOT EXISTS season_results (
        player TEXT NOT NULL, season INTEGER NOT NULL, category TEXT NOT NULL,
        rank INTEGER NOT NULL, medal TEXT, amount INTEGER NOT NULL, received INTEGER NOT NULL,
        PRIMARY KEY (player, season, category)
      );
    `);
    const cycleColumns = this.sql.exec('PRAGMA table_info(cycle)').toArray();
    if (!cycleColumns.some(column => column.name === 'game_base')) {
      this.sql.exec('ALTER TABLE cycle ADD COLUMN game_base INTEGER NOT NULL DEFAULT 1');
    }
    const columns = this.sql.exec('PRAGMA table_info(entries)').toArray();
    if (!columns.some(column => column.name === 'joined')) {
      this.sql.exec('ALTER TABLE entries ADD COLUMN joined INTEGER NOT NULL DEFAULT 0');
    }
  }

  serial(callback) {
    const next = this.queue.then(callback);
    this.queue = next.catch(() => {});
    return next;
  }

  player(id) {
    return this.players.get(this.players.idFromString(id));
  }

  async current() {
    let cycle = this.sql.exec('SELECT number, started, ends, pending, game_base AS gameBase FROM cycle WHERE id = 1').toArray()[0];
    if (!cycle) {
      const now = Date.now();
      this.sql.exec('INSERT INTO cycle(id, number, started, ends, pending, game_base) VALUES (1, 1, ?, ?, NULL, 1)', now, now + seasonDuration);
      cycle = {number: 1, gameBase: 1, started: now, ends: now + seasonDuration};
    }
    while (cycle.pending || Date.now() >= cycle.ends) {
      cycle = await this.rotate(cycle, cycle.ends);
    }
    await this.updateAlarm(cycle.ends);
    return cycle;
  }

  async rotate(cycle, closed, reset = false) {
    let plan = cycle.pending && JSON.parse(cycle.pending);
    if (!plan && reset) {
      const number = cycle.number + 1;
      plan = {number, gameBase: number, started: closed, ends: closed + seasonDuration,
        closed, winners: [], reset: true};
      this.sql.exec('UPDATE cycle SET pending = ? WHERE id = 1', JSON.stringify(plan));
    }
    if (!plan) {
      await this.reconcileScores(cycle.number);
      const standings = await this.rankings.closingStandings();
      standings.season = this.sql.exec(`SELECT player, rank FROM (${this.seasonStandings()})`).toArray();
      const results = [];
      const totals = new Map();
      for (const [category, placements] of Object.entries(standings)) {
        const {rewards} = rankingRules[category];
        for (const {player, rank} of placements) {
          const [, medal, amount] = rewards.find(([upper]) => rank <= upper) ?? [0, null, 0];
          results.push({player, rank, category, medal, amount});
          if (amount) totals.set(player, Math.min(maximumSeasonReward, (totals.get(player) ?? 0) + amount));
        }
      }
      const winners = [...totals].map(([player, amount]) => ({player, amount}));
      // If the server was down for several periods, only the completed season has winners.
      const skip = Math.max(0, Math.floor((Date.now() - closed) / seasonDuration));
      const started = closed + skip * seasonDuration;
      plan = {number: cycle.number + 1 + skip, gameBase: cycle.gameBase, started, ends: started + seasonDuration, closed, winners, resultsRecorded: true};
      this.storage.transactionSync(() => {
        for (const {player, category, rank, medal, amount} of results) {
          this.sql.exec('INSERT INTO season_results VALUES (?, ?, ?, ?, ?, ?, ?)',
            player, cycle.number, category, rank, medal, amount, plan.closed);
        }
        this.sql.exec('UPDATE cycle SET pending = ? WHERE id = 1', JSON.stringify(plan));
      });
    }
    const gameBase = plan.gameBase ?? cycle.gameBase;
    await this.market.rotateSeason(plan.number);
    await this.rankings.rotateSeason(plan.number, game.startingBalance,
      plan.number === cycle.number + 1 ? plan.winners : [], gameBase, Boolean(plan.reset));
    this.storage.transactionSync(() => {
      if (plan.reset) {
        this.sql.exec('DELETE FROM medals');
        this.sql.exec('DELETE FROM season_results');
      }
      // An interrupted end-of-season operation from an older deployment keeps its original prizes.
      if (!plan.resultsRecorded) {
        for (const {player, rank, medal, amount} of plan.winners) {
          this.sql.exec('INSERT OR IGNORE INTO medals VALUES (?, ?, ?, ?, ?, ?)',
            cycle.number, player, rank, medal, amount, plan.closed);
        }
      }
      this.sql.exec('DELETE FROM entries');
      this.sql.exec('UPDATE cycle SET number = ?, started = ?, ends = ?, game_base = ?, pending = NULL WHERE id = 1',
        plan.number, plan.started, plan.ends, gameBase);
    });
    return {number: plan.number, gameBase, started: plan.started, ends: plan.ends};
  }

  timer() {
    return this.serial(async () => this.describe(await this.current()));
  }

  wipe(expected, reset = false) {
    return this.serial(async () => {
      const cycle = await this.current();
      if (expected !== cycle.number) return {error: 'Сезон уже сменился. Запроси новое подтверждение.'};
      const next = await this.rotate(cycle, Date.now(), reset);
      await this.updateAlarm(next.ends);
      return this.describe(next);
    });
  }

  async updateAlarm(ends = this.sql.exec('SELECT ends FROM cycle WHERE id = 1').toArray()[0]?.ends) {
    const nextVip = this.sql.exec('SELECT MIN(due) AS due FROM vip_subscription_checks').one().due;
    const due = Math.min(ends ?? Infinity, nextVip ?? Infinity);
    if (Number.isFinite(due) && await this.storage.getAlarm() !== due) await this.storage.setAlarm(due);
  }

  saveVipCheck(player, due) {
    if (due === null) this.sql.exec('DELETE FROM vip_subscription_checks WHERE player = ?', player);
    else this.sql.exec(`
      INSERT INTO vip_subscription_checks VALUES (?, ?)
      ON CONFLICT(player) DO UPDATE SET due = excluded.due
    `, player, due);
  }

  scheduleVipCheck(player) {
    return this.serial(async () => {
      this.saveVipCheck(player, await this.player(player).nextVipCheck());
      await this.updateAlarm();
    });
  }

  async finishVipRefund(player, orderId, charge, paidAt, userId) {
    const account = this.player(player);
    await account.applyVipReceipt(orderId, charge, paidAt, true, null, userId);
    await this.scheduleVipCheck(player);
    const renewal = await account.cancelRefundedVipRenewal(orderId);
    if (renewal === 'off') await this.scheduleVipCheck(player);
    return renewal;
  }

  async alarm() {
    if (this.env.AVTODVOR_MIGRATION_FREEZE === '1') return;
    await this.timer();
    const checks = this.sql.exec('SELECT player, due FROM vip_subscription_checks WHERE due <= ? ORDER BY due LIMIT 20', Date.now()).toArray();
    await Promise.all(checks.map(async ({player, due}) => {
      const account = this.player(player);
      const {retryAt} = await account.checkVipRenewal();
      await this.serial(async () => {
        const next = await account.nextVipCheck();
        const scheduled = this.sql.exec('SELECT due FROM vip_subscription_checks WHERE player = ?', player).toArray()[0]?.due;
        this.saveVipCheck(player, retryAt && scheduled === due && next !== null && next <= Date.now() ? retryAt : next);
      });
    }));
    await this.serial(() => this.updateAlarm());
  }

  describe({number, gameBase, started, ends}) {
    return {number: number - gameBase + 1, epoch: number, started, ends, now: Date.now()};
  }

  openingBalance(key, cycle) {
    const reward = this.sql.exec(`
      SELECT MIN(?, SUM(amount)) AS amount FROM season_results WHERE player = ? AND season = ?
      UNION ALL SELECT amount FROM medals WHERE player = ? AND season = ?
    `, maximumSeasonReward, key, cycle.number - 1, key, cycle.number - 1)
      .toArray().find(row => row.amount > 0)?.amount;
    return reward ?? game.startingBalance;
  }

  saveScore(key, score) {
    this.sql.exec('UPDATE entries SET deals = ?, last = ?, dirty = 0 WHERE player = ?',
      score.deals, score.last, key);
  }

  async play(key, action, args, identity, authDate, canActivate, expected, tracking, includeAnalytics) {
    return this.serial(async () => {
      const cycle = await this.current();
      if (action === 'leaderboard') return {leaderboard: await this.tables(key, cycle)};
      if (action === 'publicProfile') return this.publicProfile(args.id, cycle);
      if (action === 'claimIndexCelebration') {
        const celebrate = Number.isSafeInteger(args.completedAt) &&
          await this.player(key).claimIndexCelebration(args.completedAt, cycle.gameBase);
        return {celebrate};
      }
      if (Number.isSafeInteger(expected) && expected !== cycle.number &&
          ![null, 'profile', 'playerMarket'].includes(action)) {
        return {error: 'Сезон завершён. Открой новую подборку и повтори действие.'};
      }
      const player = this.player(key);
      const openingBalance = this.openingBalance(key, cycle);
      if (['playerMarket', 'marketPublish', 'marketCancel', 'marketBuy'].includes(action)) {
        await player.prepareSeason(cycle.number, openingBalance, cycle.gameBase);
      }
      if (action === 'playerMarket') return {market: await this.market.list(key)};
      if (action === 'marketPublish') return this.market.publish(key, args.id, args.price);
      if (action === 'marketCancel') return this.market.cancel(key, args.id);
      if (action === 'marketBuy') return this.market.buy(key, args.id, args.price);

      if (action === 'reply') {
        this.sql.exec(`INSERT INTO entries(player, dirty, identity, joined) VALUES (?, 1, ?, ?)
          ON CONFLICT(player) DO UPDATE SET dirty = 1, identity = excluded.identity`,
          key, JSON.stringify(identity), Date.now());
      }
      const result = await player.update(action === 'profile' ? null : action, args, identity, authDate,
        canActivate, cycle.number, openingBalance, cycle.gameBase, tracking, includeAnalytics);
      const data = result.profile;
      if (data) {
        // A scheduled buyer response can settle a sale during any profile refresh.
        this.sql.exec(`INSERT INTO entries(player, identity, joined, deals, last) VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(player) DO UPDATE SET identity = excluded.identity, deals = excluded.deals,
          last = excluded.last, dirty = 0
          WHERE entries.identity != excluded.identity OR entries.deals != excluded.deals OR
            entries.last != excluded.last OR entries.dirty != 0`,
          key, JSON.stringify(identity), Date.now(), data.seasonDeals ?? 0, data.seasonLastSale ?? 0);
      } else if (action === 'reply') {
        this.saveScore(key, await player.seasonSnapshot(cycle.number));
      }
      if (action === 'profile') {
        result.leaderboard = await this.tables(key, cycle);
        result.achievements = this.achievements(key, cycle);
      }
      result.season = this.describe(cycle);
      return result;
    });
  }

  adminProgress(key, action, value, operation, expires, expected) {
    return this.serial(async () => {
      const player = this.player(key);
      const cycle = await this.current();
      if (expected !== undefined && expected !== cycle.number) return {error: 'Сезон уже сменился.'};
      await player.prepareSeason(cycle.number, this.openingBalance(key, cycle), cycle.gameBase);
      const reset = action === 'reset' || action === 'resetAll';
      if (reset) this.sql.exec('UPDATE entries SET dirty = 1 WHERE player = ?', key);
      const result = await player.adminProgress(action, value, operation, expires);
      if (!reset || result.error) return result;
      const score = await player.seasonSnapshot(cycle.number);
      this.storage.transactionSync(() => {
        this.saveScore(key, score);
        if (action === 'resetAll') {
          this.sql.exec('DELETE FROM medals WHERE player = ?', key);
          this.sql.exec('DELETE FROM season_results WHERE player = ?', key);
        }
      });
      return result.alreadyReset ? {error: 'Эта команда уже выполнена.'} : result;
    });
  }

  findPlayer(query) {
    return this.serial(async () => {
      const cycle = await this.current();
      const code = query.toUpperCase();
      let key = /^[0-9A-F]{10}$/.test(code) ? await this.rankings.findPlayerByCode(code) : null;
      if (!key && /^\d+$/.test(query) && Number.isSafeInteger(Number(query)) && Number(query) > 0) {
        key = (await resolveProfileId(this.env, 'telegram:' + Number(query))).toString();
      } else if (!key && !/^[0-9A-F]{10}$/.test(code)) {
        const matches = await this.rankings.findPlayersByUsername(query.replace(/^@/, ''));
        if (matches.length > 1) return {error: 'Этот юзернейм встречается в нескольких сохранениях. Поиск по ID даст точный результат.'};
        key = matches[0];
      }
      if (!key) return {error: 'Игрок не найден. Проверь ID из гаража или укажи @username.'};
      const player = this.player(key);
      await player.prepareSeason(cycle.number, this.openingBalance(key, cycle), cycle.gameBase);
      const summary = await player.adminPlayerSummary();
      if (!summary) return {error: 'Игровое сохранение не найдено.'};
      const {username} = await this.rankings.identityFor(key);
      return {id: playerCode(key), username, ...summary};
    });
  }

  async reconcileScores(number) {
    const dirty = this.sql.exec('SELECT player FROM entries WHERE dirty = 1').toArray();
    for (const {player} of dirty) {
      this.saveScore(player, await this.player(player).seasonSnapshot(number));
    }
  }

  achievements(key, cycle) {
    return this.sql.exec(`
      SELECT season - ? + 1 AS season, category, rank, medal, amount, received FROM season_results WHERE player = ?
      UNION ALL
      SELECT season - ? + 1 AS season, 'season' AS category, rank, medal, amount, received FROM medals WHERE player = ?
      ORDER BY season DESC
    `, cycle.gameBase, key, cycle.gameBase, key).toArray();
  }

  async publicProfile(code, cycle) {
    if (typeof code !== 'string' || !/^[0-9A-F]{10}$/.test(code)) return {error: 'Профиль не найден.'};
    const key = await this.rankings.findPlayerByCode(code);
    if (!key) return {error: 'Профиль не найден.'};
    const player = this.player(key);
    await player.prepareSeason(cycle.number, this.openingBalance(key, cycle), cycle.gameBase);
    const overview = await player.publicOverview();
    if (!overview) return {error: 'Профиль не найден.'};
    const tables = await this.tables(key, cycle);
    const stats = Object.fromEntries(Object.keys(rankingRules).map(field => [field, tables[field].mine]));
    const identity = await this.rankings.identityFor(key);
    return {publicProfile: {id: code, identity, ...overview, stats, achievements: this.achievements(key, cycle), season: this.describe(cycle).number}};
  }

  seasonStandings() {
    return `
      SELECT player, deals, identity, ROW_NUMBER() OVER
        (ORDER BY deals DESC, CASE WHEN deals > 0 THEN last ELSE joined END, player) AS rank
      FROM entries
    `;
  }

  async tables(key, cycle) {
    await this.reconcileScores(cycle.number);
    const tables = await this.rankings.getTables(key);
    const standings = this.seasonStandings();
    const leaders = this.sql.exec(`SELECT * FROM (${standings}) ORDER BY rank LIMIT 50`).toArray();
    const badges = await this.rankings.profileBadges(leaders.map(row => row.player));
    const platinum = new Set(badges.filter(badge => badge.indexPlatinum).map(badge => badge.player));
    const top = leaders.map(row => ({
        rank: row.rank, alias: playerCode(row.player), code: playerCode(row.player),
        identity: JSON.parse(row.identity), value: row.deals, isYou: row.player === key,
        indexPlatinum: platinum.has(row.player)
      }));
    const own = this.sql.exec(`SELECT rank, deals FROM (${standings}) WHERE player = ?`, key).toArray()[0];
    const mine = own ? {rank: own.rank, value: own.deals} : null;
    tables.season = {top, mine, ...this.describe(cycle)};
    for (const [key, {rewards}] of Object.entries(rankingRules)) tables[key].rewards = rewards;
    tables.maximumReward = maximumSeasonReward;
    return tables;
  }
}
