import {timingSafeEqual} from 'node:crypto';

export const tables = {
  PLAYER_PROFILES: ['profile', 'ranking_sync', 'admin_progress_events', 'vip_orders', 'vip_renewals', 'vip_access', 'market_journal'],
  PLAYER_MARKET: ['market_cycle', 'listings'],
  RANKINGS: ['scores', 'ranking_cycle', 'archived_player_codes'],
  SEASONS: ['cycle', 'entries', 'medals', 'season_results', 'vip_subscription_checks']
};

export const singletonNames = {PLAYER_MARKET: 'vip-market', RANKINGS: 'all-time', SEASONS: 'biweekly'};
export const pageSize = 100;

export function migrationRows(storage, kind, table, offset) {
  if (!tables[kind].includes(table) || !Number.isSafeInteger(offset) || offset < 0) throw Error('Invalid export page');
  return storage.sql.exec('SELECT * FROM ' + table + ' ORDER BY rowid LIMIT ? OFFSET ?', pageSize, offset).toArray();
}

function authorized(request, token) {
  if (!/^[a-f0-9]{64}$/.test(token ?? '')) return false;
  const header = request.headers.get('Authorization') ?? '';
  return /^Bearer [a-f0-9]{64}$/.test(header) && timingSafeEqual(Buffer.from(header), Buffer.from('Bearer ' + token));
}

export async function migrationRequest(request, env, pathname) {
  const resolve = pathname === '/api/migration/resolve';
  if (!authorized(request, resolve ? env.MIGRATION_RESOLVE_SECRET : env.MIGRATION_EXPORT_SECRET)) {
    return new Response(null, {status: 404});
  }
  if (request.method !== 'POST') return new Response(null, {status: 405});
  const body = await request.text();
  if (body.length > 1024) return new Response(null, {status: 413});
  const {name, kind, id, table, offset} = JSON.parse(body);
  if (resolve) {
    if (typeof name !== 'string' || !/^telegram:[1-9]\d{0,15}$/.test(name)) {
      return new Response(null, {status: 400});
    }
    const id = env.PLAYER_PROFILES.idFromName(name);
    return Response.json({id: id.toString()});
  }
  if (pathname !== '/api/migration/export' || env.AVTODVOR_MIGRATION_FREEZE !== '1') {
    return new Response(null, {status: 409});
  }
  if (!Object.hasOwn(tables, kind) || !tables[kind].includes(table) ||
      !Number.isSafeInteger(offset) || offset < 0 ||
      (kind === 'PLAYER_PROFILES' && !/^[a-f0-9]{64}$/.test(id ?? ''))) {
    return new Response(null, {status: 400});
  }
  const namespace = env[kind];
  const object = kind === 'PLAYER_PROFILES'
    ? namespace.get(namespace.idFromString(id))
    : namespace.getByName(singletonNames[kind]);
  return Response.json({rows: await object.migrationRows(table, offset)});
}
