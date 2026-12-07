import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

function cursor(rows) {
  return {
    toArray: () => rows,
    one() {
      if (rows.length !== 1) throw Error('Expected exactly one SQL row');
      return rows[0];
    }
  };
}

export function namespaces(classes, env, root) {
  const alarmObjects = [];
  const all = {};
  for (const [kind, Class] of Object.entries(classes)) {
    const folder = join(root, kind);
    mkdirSync(folder, {recursive: true});
    const singleton = kind !== 'PLAYER_PROFILES';
    const cached = new Map();
    function idFromString(id) {
      if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) throw Error('Invalid storage key');
      return id;
    }
    function get(id) {
      idFromString(id);
      if (cached.has(id)) return cached.get(id);
      const file = join(folder, id + '.sqlite');
      let active;
      function withDb(fn) {
        if (active) return fn(active);
        const db = new DatabaseSync(file);
        try { return fn(db); } finally { db.close(); }
      }
      const storage = {
        sql: {exec(query, ...args) {
          return withDb(db => {
            if (!args.length && query.trim().replace(/;$/, '').includes(';')) {
              db.exec(query);
              return cursor([]);
            }
            const statement = db.prepare(query);
            return statement.columns().length
              ? cursor(statement.all(...args).map(row => Object.assign({}, row)))
              : (statement.run(...args), cursor([]));
          });
        }},
        transactionSync(fn) {
          return withDb(db => {
            db.exec('BEGIN IMMEDIATE');
            active = db;
            try {
              const result = fn();
              db.exec('COMMIT');
              return result;
            } catch (error) {
              db.exec('ROLLBACK');
              throw error;
            } finally { active = null; }
          });
        },
        async getAlarm() {
          return storage.sql.exec('SELECT due FROM local_alarm WHERE id = 1').toArray()[0]?.due ?? null;
        },
        async setAlarm(due) {
          storage.sql.exec('INSERT INTO local_alarm VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET due = excluded.due', due);
        }
      };
      if (singleton && typeof Class.prototype.alarm === 'function') {
        storage.sql.exec('CREATE TABLE IF NOT EXISTS local_alarm (id INTEGER PRIMARY KEY, due INTEGER NOT NULL)');
      }
      const object = new Class({id, storage}, env);
      if (singleton) {
        cached.set(id, object);
        if (typeof object.alarm === 'function') alarmObjects.push({object, storage});
      }
      return object;
    }
    all[kind] = {get, idFromString, idFromName: idFromString, getByName: get};
  }
  return {all, alarmObjects};
}
