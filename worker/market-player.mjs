import game from '../site/game.js';

function withPhotos(car, seed) {
  const [photo, secondPhoto] = game.listingPhotos(car, seed);
  return {...car, photo: photo ?? null, secondPhoto: secondPhoto ?? null};
}

export function initMarketJournal(sql) {
  sql.exec(`
    CREATE TABLE IF NOT EXISTS market_journal (
      id TEXT PRIMARY KEY,
      state TEXT NOT NULL
    )
  `);
}

export function changeMarketProfile(storage, method, data) {
  return storage.transactionSync(() => {
    const sql = storage.sql;
    const saved = sql.exec('SELECT data FROM profile WHERE id = 1').toArray()[0];
    if (!saved) return {error: 'Сначала открой игру.'};
    const profile = JSON.parse(saved.data);
    if (method === 'listingPhotos') return game.listingPhotos(data.car, profile.seed);
    game.rememberGarageIndex(profile);
    const journal = sql.exec('SELECT state FROM market_journal WHERE id = ?', data.id).toArray()[0]?.state;
    const car = profile.cars.find(item => item.id === data.carId);
    let response = {};

    switch (method) {
      case 'hold': {
        if (car?.marketId === data.id) {
          return {car: withPhotos(car, profile.seed), until: profile.premium.until};
        }
        if (!(profile.premium?.until > Date.now())) return {error: 'Для продажи нужен VIP.'};
        if (!car || car.ad || car.marketId || car.limited || profile.premium.exhibition?.carId === car.id) {
          return {error: 'Эту машину сейчас нельзя выставить.'};
        }
        car.marketId = data.id;
        response = {car: withPhotos(car, profile.seed), until: profile.premium.until};
        break;
      }
      case 'release':
        if (car?.marketId === data.id) delete car.marketId;
        break;
      case 'takeFunds':
        if (journal === 'debited' || journal === 'delivered') return {};
        if (!(profile.premium?.until > Date.now())) return {error: 'Для покупки нужен VIP.'};
        if (profile.balance < data.price) return {error: 'Недостаточно денег.'};
        profile.balance -= data.price;
        sql.exec("INSERT INTO market_journal VALUES (?, 'debited')", data.id);
        break;
      case 'deliver':
        if (journal === 'delivered') return {};
        if (journal !== 'debited') throw Error('Missing market debit');
        {
          const next = {...data.car, id: '0-0-0-' + data.id, price: data.price, acquiredAt: Date.now()};
          delete next.marketId;
          delete next.ad;
          profile.cars.push(next);
          game.rememberGarageIndex(profile);
          sql.exec("UPDATE market_journal SET state = 'delivered' WHERE id = ?", data.id);
        }
        break;
      case 'paySeller':
        if (journal === 'paid') return {};
        if (car?.marketId !== data.id) throw Error('Missing listed car');
        game.completeCarSale(profile, car, game.playerMarketNet(data.price));
        sql.exec("INSERT INTO market_journal VALUES (?, 'paid')", data.id);
        break;
      default:
        throw Error('Unexpected market operation');
    }
    sql.exec('UPDATE profile SET data = ? WHERE id = 1', JSON.stringify(profile));
    return response;
  });
}
