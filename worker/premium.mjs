import game from '../site/game.js';
import {priorVipCheckout, subscriptionEnd} from './vip-access.mjs';

const day = 86400000;
const hour = 3600000;
const exhibitionLimit = 6;
const buyoutLimit = 2;

function utcDay(now) {
  return Math.floor(now / day);
}

function usedToday(quota, now) {
  return quota?.date === utcDay(now) ? quota.used : 0;
}

export function settleExhibition(data, now = Date.now()) {
  const premium = data.premium;
  if (!premium?.exhibition) return false;
  const exhibition = premium.exhibition;
  const car = data.cars.find(item => item.id === exhibition.carId);
  if (!car || car.ad || car.limited) {
    delete premium.exhibition;
    return true;
  }
  const end = Math.min(now, premium.until);
  const oldThrough = exhibition.through;
  const rate = Math.floor(car.mean / 200);
  while (exhibition.through + hour <= end) {
    const next = exhibition.through + hour;
    const date = utcDay(next);
    const used = usedToday(premium.exhibitionQuota, next);
    const endOfDay = (date + 1) * day;
    const intervalEnd = Math.min(end, endOfDay - 1);
    const hoursOnDate = Math.floor((intervalEnd - next) / hour) + 1;
    const paid = Math.min(exhibitionLimit - used, hoursOnDate);
    data.balance += paid * rate;
    premium.exhibitionQuota = {date, used: used + paid};
    exhibition.through += hoursOnDate * hour;
  }
  if (now >= premium.until) {
    delete premium.exhibition;
    return true;
  }
  return exhibition.through !== oldThrough;
}

export function applyPremiumAction(data, action, args, canActivate, now = Date.now()) {
  if (action === 'activatePremiumTest') {
    if (!canActivate) throw Error('Тест подписки для этого профиля пока закрыт.');
    if (data.premium?.testStarted) throw Error('Пробный доступ уже использован.');
    if (data.premium?.until > now) throw Error('У тебя уже есть активный доступ.');
    data.premium = {...data.premium, testStarted: now, accessStarted: now, until: now + 7 * day};
    return 'Пробный доступ открыт на 7 дней.';
  }
  const premium = data.premium;
  if (!(premium?.until > now)) throw Error('Для этой операции нужен активный доступ.');

  if (action === 'stopExhibition') {
    if (premium.exhibition?.carId !== args.id) throw Error('На выставке уже другая машина или место свободно.');
    delete premium.exhibition;
    return 'Машина снята с выставки.';
  }

  const car = data.cars.find(item => item.id === args.id);
  if (!car) throw Error('Машины уже нет в гараже.');
  if (car.marketId) throw Error('Сначала сними объявление с рынка игроков.');
  if (car.limited) throw Error('Для коллекционных машин эта операция недоступна.');

  if (action === 'startExhibition') {
    if (car.ad) throw Error('Машина уже выставлена на продажу.');
    if (premium.exhibition) throw Error('Выставочное место уже занято.');
    premium.exhibition = {carId: car.id, through: now};
    return 'Машина на выставке. Доход начисляется за полные часы.';
  }

  if (premium.exhibition?.carId === car.id) throw Error('Сначала сними машину с выставки.');
  const used = usedToday(premium.buyoutQuota, now);
  if (used >= buyoutLimit) throw Error('На сегодня быстрые выкупы закончились.');
  const amount = Math.floor(car.mean * 98 / 100);
  if (amount !== args.amount) throw Error('Обнови гараж и подтверди новую сумму выкупа.');
  game.completeCarSale(data, car, amount);
  premium.buyoutQuota = {date: utcDay(now), used: used + 1};
  return 'Быстрый выкуп · ' + amount.toLocaleString('ru-RU') + ' ₽';
}

export function premiumStatus(data, now = Date.now()) {
  const premium = data.premium;
  const sub = premium?.subscription;
  return {
    active: premium?.until > now,
    checkedAt: now,
    until: premium?.until ?? 0,
    testUsed: Boolean(premium?.testStarted),
    paid: Boolean(premium?.paidOrder),
    renewal: sub?.renewal ?? null,
    renewalCanEnable: Boolean(sub && subscriptionEnd(sub, premium) > now && !sub.cancelRequested && !sub.endedByRefund),
    renewalRefundPending: Boolean(sub?.endedByRefund && sub.cancelRequested),
    renewalAwaitingFirst: Boolean(sub?.endedByRefund && !sub.charge),
    renewalPending: Boolean(sub?.cancelRequested ||
      sub && sub.renewal !== 'off' && subscriptionEnd(sub, premium) <= now),
    renewalRestorePending: Boolean(sub?.restorePending),
    oneTimeAvailable: !priorVipCheckout(premium, false, now),
    recurringAvailable: !priorVipCheckout(premium, true, now),
    carId: premium?.exhibition?.carId ?? null,
    nextHour: premium?.exhibition ? premium.exhibition.through + hour : null,
    hoursUsed: usedToday(premium?.exhibitionQuota, now),
    buyoutsLeft: buyoutLimit - usedToday(premium?.buyoutQuota, now)
  };
}
