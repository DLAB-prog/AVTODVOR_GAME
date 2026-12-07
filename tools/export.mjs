import {open, rename, rm} from 'node:fs/promises';
import {tables, singletonNames, pageSize} from '../worker/migration.mjs';

const {CF_API_TOKEN: cfToken, CF_ACCOUNT_ID: account, CF_WORKER_URL: worker, MIGRATION_EXPORT_SECRET: token} = process.env;
const output = process.argv[2] || 'cloudflare.jsonl';
const temporary = output + '.partial';
if (!cfToken || !/^[a-f0-9]{32}$/.test(account ?? '') || !/^[a-f0-9]{64}$/.test(token ?? '') ||
    URL.parse(worker ?? '')?.protocol !== 'https:') {
  throw Error('Set CF_API_TOKEN, CF_ACCOUNT_ID, CF_WORKER_URL and MIGRATION_EXPORT_SECRET');
}
const base = 'https://api.cloudflare.com/client/v4/accounts/' + account + '/workers/durable_objects/namespaces';
async function cf(path) {
  const response = await fetch(base + path, {redirect:'error', signal:AbortSignal.timeout(20000),
    headers:{Authorization:'Bearer ' + cfToken}});
  if (!response.ok) throw Error('Cloudflare API returned ' + response.status);
  const data = await response.json();
  if (!data.success || !Array.isArray(data.result)) throw Error('Unexpected Cloudflare response');
  return data;
}
async function page(kind, id, table, offset) {
  const response = await fetch(new URL('/api/migration/export', worker), {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(30000),
    headers:{Authorization:'Bearer ' + token, 'Content-Type':'application/json'},
    body:JSON.stringify({kind,id,table,offset})
  });
  if (!response.ok) throw Error('Worker export returned ' + response.status + ' for ' + kind + '/' + table);
  const {rows} = await response.json();
  if (!Array.isArray(rows)) throw Error('Invalid export page');
  return rows;
}
const matches = (await cf('')).result.filter(x => x.class === 'PlayerProfile' &&
  x.script === (process.env.CF_WORKER_NAME || 'avtodvor-game-test'));
const namespace = process.env.CF_PROFILE_NAMESPACE_ID || (matches.length === 1 && matches[0].id);
if (!namespace || !/^[a-f0-9]{32}$/.test(namespace)) throw Error('Set the exact CF_PROFILE_NAMESPACE_ID for PlayerProfile');

const file = await open(temporary, 'wx', 0o600);
let pages = 0, rowsWritten = 0, finished = false;
try {
  const line = data => file.writeFile(JSON.stringify(data) + '\n');
  await line({format:'avtodvor-cloudflare-1'});
  async function save(kind,id) {
    for (const table of tables[kind]) {
      for (let offset = 0;; offset += pageSize) {
        const rows = await page(kind,id,table,offset);
        if (rows.length) {
          await line({kind,id,table,rows});
          pages++;
          rowsWritten += rows.length;
        }
        if (rows.length < pageSize) break;
      }
    }
  }
  for (const [kind,id] of Object.entries(singletonNames)) await save(kind,id);
  const listed = new Set(), cursors = new Set();
  let exported = 0;
  for (let cursor = '';;) {
    const suffix = '?limit=1000' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '');
    const data = await cf('/' + namespace + '/objects' + suffix);
    for (const object of data.result) {
      if (!/^[a-f0-9]{64}$/.test(object.id)) throw Error('Invalid profile object ID');
      if (listed.has(object.id)) continue;
      listed.add(object.id);
      if (object.hasStoredData === false) continue;
      await save('PLAYER_PROFILES',object.id);
      exported++;
    }
    cursor = data.result_info?.cursor || (typeof data.result_info?.cursors?.after === 'string'
      ? data.result_info.cursors.after : '');
    if (!cursor) {
      if (data.result_info?.total_count > listed.size) throw Error('Object listing returned an incomplete page');
      break;
    }
    if (cursors.has(cursor)) throw Error('Cloudflare repeated a pagination cursor');
    cursors.add(cursor);
  }
  await line({complete:true,pages,rows:rowsWritten});
  await file.sync();
  finished = true;
  console.log('Exported', exported, 'profile objects and', rowsWritten, 'rows');
} finally {
  await file.close();
  if (!finished) await rm(temporary, {force:true});
}
await rename(temporary, output);
