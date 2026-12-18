import {vipPeriodSeconds, vipRenewalGrace} from './vip-payments.mjs';

const period = vipPeriodSeconds * 1000;

export function initVipAccess(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS vip_access (
    charge TEXT PRIMARY KEY, starts INTEGER NOT NULL, ends INTEGER NOT NULL, revoked INTEGER
  )`);
}

export function recordVipAccess(sql, premium, charge, paidAt, refunded, recurring) {
  if (!premium.vipLedger) {
    // Older builds stored only the entitlement and the most recent receipt in the profile.
    const legacyCharge = premium.paidCharge ?? (premium.paidOrder &&
      sql.exec('SELECT charge FROM vip_orders WHERE id = ?', premium.paidOrder).toArray()[0]?.charge);
    if (premium.until && (!premium.testStarted || premium.until !== premium.testStarted + 7 * 86400000)) {
      sql.exec('INSERT OR IGNORE INTO vip_access VALUES (?, ?, ?, NULL)',
        legacyCharge || 'legacy', premium.until - period, premium.until);
    }
    premium.vipLedger = true;
  }
  if (refunded) {
    sql.exec('UPDATE vip_access SET revoked = ? WHERE charge = ? AND revoked IS NULL', paidAt, charge);
  } else {
    const end = recurring?.until ?? paidAt + period;
    sql.exec('INSERT INTO vip_access VALUES (?, ?, ?, NULL)', charge, end - period, end);
  }
  const windows = sql.exec('SELECT starts, ends, revoked FROM vip_access ORDER BY starts, ends, charge').toArray();
  if (premium.testStarted) {
    windows.push({starts: premium.testStarted, ends: premium.testStarted + 7 * 86400000});
    windows.sort((a, b) => a.starts - b.starts || a.ends - b.ends);
  }
  // Start a later credit where the existing paid time ends, so two payments never replace one another.
  let until = 0;
  let accessStarted = 0;
  for (const {starts, ends, revoked} of windows) {
    const next = Math.min(Math.max(until, starts) + ends - starts, revoked ?? Infinity);
    if (next <= Math.max(until, starts)) continue;
    if (starts > until) accessStarted = starts;
    until = next;
  }
  premium.until = until;
  premium.accessStarted = accessStarted;
}

export function subscriptions(premium) {
  if (!premium?.subscription) return [];
  return [premium.subscription, ...(premium.otherSubscriptions ?? [])];
}

export function closeRefundedSubscription(premium, orderId, originalCharge, userId) {
  let sub = subscriptions(premium).find(item => item.orderId === orderId);
  if (!sub) {
    sub = {orderId, charge: null, userId, until: 0, renewal: 'off'};
    if (premium.subscription) (premium.otherSubscriptions ??= []).push(sub);
    else premium.subscription = sub;
  }
  if (!sub.charge || sub.renewal !== 'off' || sub.restorePending || sub.allowPending) {
    sub.cancelRequested = true;
  }
  if (originalCharge && originalCharge !== sub.charge) {
    sub.charge = originalCharge;
    sub.cancelRequested = true;
  }
  sub.endedByRefund = true;
  delete sub.restorePending;
  delete sub.autoCancelled;
  return sub;
}

export function subscriptionEnd(sub, premium) {
  return sub.until ?? premium.until;
}

export function subscriptionCheck(sub, premium, now = Date.now()) {
  if (!sub.charge) return Infinity;
  if (sub.restorePending || sub.cancelRequested) return now;
  if (sub.renewal === 'off') return Infinity;
  return subscriptionEnd(sub, premium) + vipRenewalGrace;
}

export function priorVipCheckout(premium, autoRenew, now) {
  const unsettled = subscriptions(premium).filter(sub =>
    sub.renewal !== 'off' || sub.restorePending || sub.cancelRequested || sub.allowPending);
  if (!unsettled.length) return null;
  if (unsettled.some(sub => !sub.cancelRequested && subscriptionEnd(sub, premium) + vipRenewalGrace > now)) {
    return 'Проверяем прошлое автопродление. Подожди немного или отключи его в Telegram перед новой покупкой.';
  }
  return autoRenew ? 'Пока Telegram проверяет прежнюю подписку, доступна разовая оплата VIP.' : null;
}

export function updatePaidSubscription(premium, orderId, firstCharge, recurring, superseded = false) {
  const current = subscriptions(premium).find(sub => sub.charge === firstCharge);
  if (!current) {
    const next = {orderId, charge: firstCharge, userId: recurring.userId, until: recurring.until, renewal: 'on'};
    if (superseded) {
      next.renewal = 'off';
      next.cancelRequested = true;
    }
    const primary = premium.subscription;
    if (!primary || (!superseded && primary.renewal === 'off' && !primary.restorePending)) {
      premium.subscription = next;
      if (primary) (premium.otherSubscriptions ??= []).push(primary);
    } else {
      next.cancelRequested = true;
      (premium.otherSubscriptions ??= []).push(next);
    }
    return;
  }
  if (recurring.until <= subscriptionEnd(current, premium)) return;
  current.until = recurring.until;
  if (current.endedByRefund) return;
  if (current.autoCancelled && !current.cancelRequested) current.restorePending = true;
  if (current.renewal === 'telegram') current.renewal = 'on';
}
