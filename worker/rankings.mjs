import {migrationRows} from './migration.mjs';
import {DurableObject} from '#runtime';
import {playerCode} from './player-id.mjs';

export class Rankings extends DurableObject {
  migrationRows(table, offset) {
    return migrationRows(this.storage, 'RANKINGS', table, offset);
  }

  constructor(ctx, env) {
    super(ctx, env);
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS scores (
        player TEXT PRIMARY KEY,
        alias TEXT NOT NULL,
        revision INTEGER NOT NULL,
        balance INTEGER NOT NULL,
        garage INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS ranking_cycle (id INTEGER PRIMARY KEY, number INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS archived_player_codes (player TEXT PRIMARY KEY, code TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS by_archived_code ON archived_player_codes (code);
      CREATE INDEX IF NOT EXISTS by_balance ON scores (balance DESC, player);
      CREATE INDEX IF NOT EXISTS by_garage ON scores (garage DESC, player);
    `);
    const cycleColumns = this.sql.exec('PRAGMA table_info(ranking_cycle)').toArray();
    if (!cycleColumns.some(column => column.name === 'game_base')) {
      this.sql.exec('ALTER TABLE ranking_cycle ADD COLUMN game_base INTEGER NOT NULL DEFAULT 1');
    }
    const columns = this.sql.exec('PRAGMA table_info(scores)').toArray();
    if (!columns.some(column => column.name === 'deals')) {
      this.sql.exec('ALTER TABLE scores ADD COLUMN deals INTEGER NOT NULL DEFAULT 0');
    }
    if (!columns.some(column => column.name === 'identity')) {
      this.sql.exec("ALTER TABLE scores ADD COLUMN identity TEXT NOT NULL DEFAULT '{}'");
    }
    if (!columns.some(column => column.name === 'save_code')) {
      this.sql.exec('ALTER TABLE scores ADD COLUMN save_code TEXT');
    }
    if (!columns.some(column => column.name === 'index_platinum')) {
      this.sql.exec('ALTER TABLE scores ADD COLUMN index_platinum INTEGER NOT NULL DEFAULT 0');
    }
    if (!columns.some(column => column.name === 'played')) {
      this.sql.exec('ALTER TABLE scores ADD COLUMN played INTEGER NOT NULL DEFAULT 1');
    }
    this.sql.exec('CREATE INDEX IF NOT EXISTS by_save_code ON scores (save_code)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS by_deals ON scores (deals DESC, player)');
    this.sql.exec(`CREATE INDEX IF NOT EXISTS by_username ON scores (LOWER(json_extract(identity, '$.username')))`);
  }

  findPlayersByUsername(username) {
    return this.sql.exec(`
      SELECT player FROM scores WHERE LOWER(json_extract(identity, '$.username')) = ? LIMIT 2
    `, username.toLowerCase()).toArray().map(row => row.player);
  }

  async record(player, revision, balance, garage, deals, identity, gameBase = 1, season = 1, indexPlatinum = 0) {
    const digest = new Uint8Array(await crypto.subtle.digest(
      'SHA-256', new TextEncoder().encode('rank:' + player)
    ));
    const alias = Array.from(digest.subarray(0, 5), byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    const cycle = this.sql.exec('SELECT game_base, number FROM ranking_cycle WHERE id = 1').toArray()[0];
    if (gameBase !== (cycle?.game_base ?? 1) || season < (cycle?.number ?? 1)) return;
    this.sql.exec(`
      INSERT INTO scores (player, alias, revision, balance, garage, deals, identity, save_code, played, index_platinum)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(player) DO UPDATE SET revision = excluded.revision,
        balance = excluded.balance, garage = excluded.garage,
        deals = excluded.deals, identity = excluded.identity, save_code = excluded.save_code, played = 1,
        index_platinum = excluded.index_platinum
      WHERE excluded.revision > scores.revision
    `, player, alias, revision, balance, garage, deals, JSON.stringify(identity), playerCode(player), indexPlatinum === 1 ? 1 : 0);
  }

  rotateSeason(number, balance, winners, gameBase = 1, reset = false) {
    this.storage.transactionSync(() => {
      const prior = this.sql.exec('SELECT number FROM ranking_cycle WHERE id = 1').toArray()[0]?.number ?? 0;
      if (prior >= number) return;
      if (reset) {
        this.fillPlayerCodes();
        this.sql.exec('INSERT OR IGNORE INTO archived_player_codes SELECT player, save_code FROM scores');
        this.sql.exec('DELETE FROM scores');
      } else {
        this.sql.exec('UPDATE scores SET balance = ?, garage = 0, played = 0', balance);
        for (const winner of winners) {
          this.sql.exec('UPDATE scores SET balance = ? WHERE player = ?', winner.amount, winner.player);
        }
      }
      this.sql.exec('INSERT OR REPLACE INTO ranking_cycle (id, number, game_base) VALUES (1, ?, ?)', number, gameBase);
    });
  }

  fillPlayerCodes() {
    // Older profiles already have a durable ID in the ranking. Fill their short codes in batches.
    for (;;) {
      const rows = this.sql.exec('SELECT player FROM scores WHERE save_code IS NULL LIMIT 200').toArray();
      if (!rows.length) break;
      for (const {player} of rows) {
        this.sql.exec('UPDATE scores SET save_code = ? WHERE player = ?', playerCode(player), player);
      }
    }
  }

  findPlayerByCode(code, includeArchived = false) {
    this.fillPlayerCodes();
    const matches = (includeArchived
      ? this.sql.exec(`SELECT player FROM scores WHERE save_code = ?
          UNION SELECT player FROM archived_player_codes WHERE code = ? LIMIT 2`, code, code)
      : this.sql.exec('SELECT player FROM scores WHERE save_code = ? LIMIT 2', code)
    ).toArray();
    return matches.length === 1 ? matches[0].player : null;
  }

  identityFor(player) {
    const saved = this.sql.exec('SELECT identity FROM scores WHERE player = ?', player).toArray()[0];
    return saved ? JSON.parse(saved.identity) : {};
  }

  profileBadges(players) {
    return this.sql.exec(`
      SELECT player, identity, index_platinum FROM scores
      WHERE player IN (SELECT value FROM json_each(?))
    `, JSON.stringify(players)).toArray().map(row => ({
      player: row.player, code: playerCode(row.player),
      identity: JSON.parse(row.identity), indexPlatinum: Boolean(row.index_platinum)
    }));
  }

  standings(column) {
    return `SELECT player, alias, identity, index_platinum, ${column} AS value,
      ROW_NUMBER() OVER (ORDER BY ${column} DESC, player) AS rank
      FROM scores WHERE played = 1`;
  }

  closingStandings() {
    return Object.fromEntries(['balance', 'garage'].map(column => [
      column, this.sql.exec(`SELECT player, rank FROM (${this.standings(column)})`).toArray()
    ]));
  }

  getTables(player) {
    return Object.fromEntries(['balance', 'garage'].map(column => {
      const standings = this.standings(column);
      const top = this.sql.exec(`SELECT * FROM (${standings}) ORDER BY rank LIMIT 50`).toArray().map(row => ({
        rank: row.rank, code: playerCode(row.player), alias: row.alias,
        identity: JSON.parse(row.identity), value: row.value, isYou: row.player === player,
        indexPlatinum: Boolean(row.index_platinum)
      }));
      const mine = this.sql.exec(`SELECT rank, value FROM (${standings}) WHERE player = ?`, player).toArray()[0] ?? null;
      return [column, {top, mine}];
    }));
  }
}
