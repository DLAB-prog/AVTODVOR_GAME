import {createReadStream, existsSync, mkdirSync, renameSync, writeFileSync, rmSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {join} from 'node:path';
import {tables, singletonNames} from '../worker/migration.mjs';
import {namespaces} from './durable.mjs';
import {PlayerProfile, PlayerMarket, Rankings, Seasons} from '../worker/index.mjs';

export async function importIfPresent(dataDir) {
  const snapshot = join(dataDir, 'cloudflare.jsonl');
  const root = join(dataDir, 'state');
  if (!existsSync(snapshot) || existsSync(root)) return;
  const temporary = join(dataDir, 'import-tmp');
  rmSync(temporary, {recursive: true, force: true});
  mkdirSync(temporary, {recursive: true, mode: 0o700});
  const env = {};
  const {all} = namespaces({
    PLAYER_PROFILES: PlayerProfile, PLAYER_MARKET: PlayerMarket, RANKINGS: Rankings, SEASONS: Seasons
  }, env, temporary);
  Object.assign(env, all);
  const lines = createInterface({input: createReadStream(snapshot), crlfDelay: Infinity});
  let header = false, complete = false, pages = 0, rowsImported = 0;
  try {
    for await (const line of lines) {
      const row = JSON.parse(line);
      if (complete) throw Error('Unexpected data after snapshot footer');
      if (!header) {
        if (row.format !== 'avtodvor-cloudflare-1') throw Error('Invalid snapshot header');
        header = true;
        continue;
      }
      if (row.complete === true) {
        if (row.pages !== pages || row.rows !== rowsImported) throw Error('Snapshot counts do not match');
        complete = true;
        continue;
      }
      const {kind, id, table, rows} = row;
      if (!Object.hasOwn(tables, kind) || !tables[kind].includes(table) || !Array.isArray(rows) ||
          (kind === 'PLAYER_PROFILES' ? !/^[a-f0-9]{64}$/.test(id) : id !== singletonNames[kind])) {
        throw Error('Invalid snapshot object');
      }
      const {storage} = all[kind].get(id);
      storage.transactionSync(() => {
        for (const record of rows) {
          const columns = Object.keys(record);
          if (!columns.length || columns.some(key => !/^[A-Za-z_]+$/.test(key))) throw Error('Invalid snapshot columns');
          storage.sql.exec('INSERT INTO ' + table + ' (' + columns.map(key => '"' + key + '"').join(',') +
            ') VALUES (' + columns.map(() => '?').join(',') + ')', ...Object.values(record));
        }
      });
      pages++;
      rowsImported += rows.length;
    }
    if (!complete) throw Error('Snapshot is incomplete');
    const {storage: seasons} = all.SEASONS.getByName('biweekly');
    const cycle = seasons.sql.exec('SELECT ends FROM cycle WHERE id = 1').toArray()[0];
    if (cycle) await seasons.setAlarm(cycle.ends);
    await all.PLAYER_MARKET.getByName('vip-market').storage.setAlarm(Date.now());
    writeFileSync(join(temporary, 'cloudflare-imported'), '');
    renameSync(temporary, root);
    console.log('Imported', rowsImported, 'rows in', pages, 'pages');
  } finally { lines.close(); }
}
