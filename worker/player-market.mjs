import {migrationRows} from './migration.mjs';
import {DurableObject} from '#runtime';
import game from '../site/game.js';

function liveListingEnd(row, {starts, until}) {
  if (row.until == null) return null;
  return starts <= row.created ? until : Math.min(row.until, starts);
}

export class PlayerMarket extends DurableObject {
  migrationRows(table, offset) {
    return migrationRows(this.storage, 'PLAYER_MARKET', table, offset);
  }

  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    this.players = env.PLAYER_PROFILES;
    this.rankings = env.RANKINGS.getByName('all-time');
    this.inProgress = new Map();
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS market_cycle (id INTEGER PRIMARY KEY, number INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS listings (
        id TEXT PRIMARY KEY,
        seller TEXT NOT NULL,
        carId TEXT NOT NULL,
        buyer TEXT,
        price INTEGER NOT NULL,
        state TEXT NOT NULL,
        car TEXT,
        until INTEGER,
        created INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS active_car ON listings(seller, carId)
      WHERE state IN ('listing','open','buying','cancelling');
      CREATE INDEX IF NOT EXISTS by_listing_state ON listings(state, created DESC);
    `);
  }

  async rotateSeason(number) {
    this.rotating = true;
    try {
      await Promise.allSettled([...this.inProgress.values()]);
      this.storage.transactionSync(() => {
        const prior = this.sql.exec('SELECT number FROM market_cycle WHERE id = 1').toArray()[0]?.number ?? 0;
        if (prior >= number) return;
        this.sql.exec('DELETE FROM listings');
        this.sql.exec('INSERT OR REPLACE INTO market_cycle VALUES (1, ?)', number);
      });
    } finally {
      this.rotating = false;
    }
  }

  getListing(id) {
    return this.sql.exec('SELECT * FROM listings WHERE id = ?', id).toArray()[0];
  }

  profile(id) {
    return this.players.get(this.players.idFromString(id));
  }

  async list(player) {
    const ownCoverage = await this.profile(player).marketCoverage();
    const buyerUntil = ownCoverage.until;
    const access = buyerUntil > Date.now();
    const bySeller = new Map([[player, ownCoverage]]);
    const rows = [];
    const size = 50;
    for (let offset = 0; rows.length < size; offset += size) {
      const candidates = this.sql.exec(`
        SELECT id, seller, price, state, car, until, created FROM listings
        WHERE state IN ('open','buying','listing','cancelling')
          AND (seller = ? OR (state = 'open' AND ? = 1))
        ORDER BY (seller = ?) DESC, created DESC, id LIMIT ? OFFSET ?
      `, player, access ? 1 : 0, player, size, offset).toArray();
      const others = [...new Set(candidates.map(row => row.seller))].filter(seller => !bySeller.has(seller));
      await Promise.all(others.map(async seller => bySeller.set(seller, await this.profile(seller).marketCoverage())));
      const now = Date.now();
      for (const row of candidates) {
        const coverage = bySeller.get(row.seller);
        const expires = liveListingEnd(row, coverage);
        if (row.seller === player || (expires > now && buyerUntil > now)) {
          rows.push({...row, until: expires});
        }
      }
      if (candidates.length < size) break;
    }
    rows.length = Math.min(rows.length, size);
    const sellers = [...new Set(rows.map(row => row.seller))];
    const badges = await this.rankings.profileBadges(sellers);
    const profiles = new Map(badges.map(({player, ...publicProfile}) => [player, publicProfile]));
    const listings = await Promise.all(rows.map(async row => ({
      id:row.id, price:row.price, state:row.state, car:await this.listingCar(row),
      seller:profiles.get(row.seller), mine:row.seller === player, expired:row.until != null && row.until <= Date.now()
    })));
    return {access, listings};
  }

  async listingCar(row) {
    if (!row.car) return null;
    const car = JSON.parse(row.car);
    const {files} = game.catalogPictures(car.name);
    if (!files.length) return {...car, photo: null, secondPhoto: null};
    if (files.includes(car.photo) && files.includes(car.secondPhoto) && car.photo !== car.secondPhoto) return car;
    const photos = await this.profile(row.seller).marketChange('listingPhotos', {car});
    if (Array.isArray(photos)) [car.photo = null, car.secondPhoto = null] = photos;
    else [car.photo = null, car.secondPhoto = null] = game.listingPhotos(car, 0);
    this.sql.exec('UPDATE listings SET car = ? WHERE id = ? AND car = ?', JSON.stringify(car), row.id, row.car);
    return car;
  }

  async publish(player, carId, price) {
    if (typeof carId !== 'string' || !Number.isSafeInteger(price) || price < 1 || price > 1000000000) {
      return {error: 'Введи цену от 1 до 1 000 000 000 ₽.'};
    }
    const previous = this.sql.exec(`
      SELECT id, state, price FROM listings WHERE seller = ? AND carId = ?
      AND state IN ('listing','open','buying','cancelling')
    `, player, carId).toArray()[0];
    if (previous) {
      if (previous.state === 'listing' && previous.price === price) return this.resume(previous.id);
      return {error: 'У машины уже есть объявление.'};
    }
    const id = crypto.randomUUID();
    this.sql.exec(`
      INSERT INTO listings (id,seller,carId,price,state,created) VALUES (?, ?, ?, ?, 'listing', ?)
    `, id, player, carId, price, Date.now());
    return this.resume(id);
  }

  async cancel(player, id) {
    const row = this.getListing(id);
    if (!row || row.seller !== player) return {error: 'Объявление недоступно.'};
    if (row.state === 'cancelled') return {changed:true};
    if (row.state !== 'open' && row.state !== 'cancelling') return {error: 'Объявление сейчас нельзя снять.'};
    this.sql.exec("UPDATE listings SET state = 'cancelling' WHERE id = ?", id);
    return this.resume(id);
  }

  async buy(player, id, price) {
    let row = this.getListing(id);
    if (!row || row.price !== price || row.seller === player) return {error: 'Объявление недоступно.'};
    if (row.buyer === player) {
      if (row.state === 'buying') return this.resume(id);
      if (row.state === 'sold') return {changed:true};
    }
    if (row.state !== 'open' || liveListingEnd(row, await this.profile(row.seller).marketCoverage()) <= Date.now()) {
      return {error: 'Объявление больше недоступно.'};
    }
    row = this.getListing(id);
    if (row?.buyer === player && row.state === 'buying') return this.resume(id);
    if (row?.state !== 'open') return {error: 'Объявление больше недоступно.'};
    this.sql.exec("UPDATE listings SET state = 'buying', buyer = ? WHERE id = ?", player, id);
    return this.resume(id);
  }

  async resume(id) {
    if (this.rotating) return {pending:true};
    const existing = this.inProgress.get(id);
    if (existing) return existing;
    const running = this.process(id);
    this.inProgress.set(id, running);
    try {
      return await running;
    } catch {
      return {pending:true};
    } finally {
      this.inProgress.delete(id);
    }
  }

  async process(id) {
    if ((await this.storage.getAlarm()) === null) await this.storage.setAlarm(Date.now() + 30000);
    const row = this.getListing(id);
    if (!row) return {error: 'Объявление недоступно.'};
    const seller = this.profile(row.seller);
    if (row.state === 'listing') {
      const result = await seller.marketChange('hold', row);
      if (result.error) {
        this.sql.exec("UPDATE listings SET state = 'cancelled' WHERE id = ?", id);
        return result;
      }
      this.sql.exec("UPDATE listings SET car = ?, until = ?, state = 'open' WHERE id = ?",
        JSON.stringify(result.car), result.until, id);
    } else if (row.state === 'cancelling') {
      await seller.marketChange('release', row);
      this.sql.exec("UPDATE listings SET state = 'cancelled' WHERE id = ?", id);
    } else if (row.state === 'buying') {
      const car = await this.listingCar(row);
      const buyer = this.profile(row.buyer);
      const result = await buyer.marketChange('takeFunds', row);
      if (result.error) {
        this.sql.exec("UPDATE listings SET state = 'open', buyer = NULL WHERE id = ?", id);
        return result;
      }
      const sellerResult = await seller.marketChange('paySeller', row);
      if (sellerResult.error) throw Error('Seller transfer is pending');
      const delivery = await buyer.marketChange('deliver', {...row, car});
      if (delivery.error) throw Error('Delivery is pending');
      this.sql.exec("UPDATE listings SET state = 'sold' WHERE id = ?", id);
    }
    return {changed:true};
  }

  async alarm() {
    if (this.env.AVTODVOR_MIGRATION_FREEZE === '1') return;
    const queued = this.sql.exec(`
      SELECT id FROM listings WHERE state IN ('listing','buying','cancelling') ORDER BY created LIMIT 30
    `).toArray();
    for (const {id} of queued) {
      if (this.rotating) return;
      await this.resume(id);
    }
    const pending = this.sql.exec(`
      SELECT 1 FROM listings WHERE state IN ('listing','buying','cancelling') LIMIT 1
    `).toArray().length;
    if (pending && await this.storage.getAlarm() === null) {
      await this.storage.setAlarm(Date.now() + 30000);
    }
  }
}
