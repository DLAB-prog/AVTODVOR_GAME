'use strict';

let buyoutChoice = null;
let expiredVip = 0;
let refreshedQuotaDay = -1;
let requestedExhibitionHour = null;

function vipNow(premium) {
  return Number.isFinite(premium?.checkedAt) && Number.isFinite(premium.receivedAt)
    ? premium.checkedAt + performance.now() - premium.receivedAt
    : Date.now();
}

function hasVip(premium = state?.premiumView) {
  return Boolean(premium?.active && premium.until > vipNow(premium));
}

function tickPremium() {
  const premium = state?.premiumView;
  if (!premium?.active) return;
  const now = vipNow(premium);
  const left = Math.max(0, Math.ceil((premium.until - now) / 1000));
  if (left && premium.nextHour && premium.nextHour <= now && premium.nextHour !== requestedExhibitionHour) {
    requestedExhibitionHour = premium.nextHour;
    refreshChats(true);
  }
  const quotaDay = Math.floor(now / 86400000);
  if (left && Number.isFinite(premium.checkedAt) &&
      quotaDay > Math.floor(premium.checkedAt / 86400000) && quotaDay !== refreshedQuotaDay) {
    refreshedQuotaDay = quotaDay;
    refreshChats(true);
  }
  const timer = $('vipRemaining');
  if (timer && left) timer.textContent = remainingText(premium.until - now, true);
  if (!left && expiredVip !== premium.until) {
    expiredVip = premium.until;
    if ($('marketPublishDialog').open) $('marketPublishDialog').close();
    buyoutChoice = null;
    render();
    if ($('vipDialog').open) renderVipDialog();
    refreshChats(true);
  }
}

function canBuyout(car) {
  return hasVip() && state.premiumView.buyoutsLeft > 0 &&
    !car.limited && !car.marketId && state.premiumView.carId !== car.id;
}

function drawPremiumGarage(anchor) {
  const premium = state.premiumView;
  const active = hasVip();
  const panel = document.createElement('section');
  panel.className = 'box garage-premium';
  const actions = document.createElement('div');
  actions.className = 'bar';
  const sale = addPremiumButton(actions, 'Быстрый выкуп', () => {
    if (!hasVip()) {
      showVipDialog();
      return;
    }
    buyoutChoice = '';
    render();
  });
  sale.id = 'startBuyout';
  sale.classList.toggle('vip-locked', !active);
  sale.classList.add('garage-action');
  if (active) {
    sale.disabled = premium.buyoutsLeft < 1;
    const quota = document.createElement('span');
    quota.textContent = 'Быстрых выкупов сегодня: ' + premium.buyoutsLeft + ' из 2';
    actions.append(quota);
  }
  panel.append(actions);
  if (active && buyoutChoice !== null) {
    drawBuyoutConfirmation(panel);
  } else if (active) {
    const car = state.cars.find(item => item.id === premium.carId);
    const exhibition = document.createElement('p');
    exhibition.textContent = car
      ? 'На выставке: ' + modelTitle(car.name) + ' · ' + money(Math.floor(car.mean / 200)) + ' за оплачиваемый час.'
      : 'Выставочное место свободно. Выбери машину в гараже.';
    panel.append(exhibition);
    if (car) {
      const hours = document.createElement('small');
      hours.textContent = 'Оплаченные часы сегодня: ' + premium.hoursUsed + ' из 6.';
      panel.append(hours);
    }
  } else {
    const notice = document.createElement('small');
    notice.textContent = 'Для быстрого выкупа нужен VIP.';
    panel.append(notice);
  }
  anchor.after(panel);
}

function drawBuyoutConfirmation(panel) {
  const eligible = state.cars.filter(canBuyout);
  const car = eligible.find(item => item.id === buyoutChoice);
  const summary = document.createElement('p');
  const controls = document.createElement('div');
  controls.className = 'bar';
  panel.append(summary, controls);
  if (car) {
    const amount = Math.floor(car.mean * 98 / 100);
    summary.textContent = modelTitle(car.name) + ' · Ты получишь ' + money(amount) + ' (98% средней оценки).';
    const confirm = addPremiumButton(controls, 'Подтвердить выкуп', () =>
      garageAction('instantBuyout', {id: car.id, amount}));
    confirm.id = 'confirmBuyout';
    confirm.className = 'primary';
  } else {
    summary.textContent = eligible.length
      ? 'Выбери машину в гараже, нажав на её карточку.'
      : 'Сейчас в гараже нет машин, доступных для быстрого выкупа.';
  }
  addPremiumButton(controls, 'Отмена', () => {
    buyoutChoice = null;
    render();
    $('startBuyout')?.focus();
  });
}

function drawPremiumCarActions(car) {
  const premium = state.premiumView;
  if (!hasVip() || car.limited) return;
  const onExhibition = premium.carId === car.id;
  if (!onExhibition && (car.ad || premium.carId)) return;
  const section = document.createElement('section');
  section.className = 'box garage-premium';
  const heading = document.createElement('h2');
  heading.textContent = 'Выставка';
  section.append(heading);
  if (onExhibition) {
    const status = document.createElement('p');
    status.textContent = 'На выставке · ' + money(Math.floor(car.mean / 200)) + ' за оплачиваемый час.';
    section.append(status);
    addPremiumButton(section, 'Снять с выставки', () => garageAction('stopExhibition', {id: car.id}));
  } else {
    const details = document.createElement('p');
    details.textContent = 'Выставка приносит ' + money(Math.floor(car.mean / 200)) +
      ' за каждый полный час с момента запуска. Это 0,5% средней оценки авто, до 6 оплачиваемых часов в сутки.';
    section.append(details);
    addPremiumButton(section, 'Поставить на выставку', () =>
      garageAction('startExhibition', {id: car.id})).className = 'garage-action';
  }
  $('actions').after(section);
}

function addPremiumButton(container, label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.onclick = action;
  container.append(button);
  return button;
}

let invoiceBusy = false;
let invoiceStatus = '';
let renewalBusy = false;
let vipAutoRenewChoice = true;

function showVipDialog() {
  const dialog = $('vipDialog');
  renderVipDialog();
  if (!dialog.open) {
    dialog.showModal();
    window.Telegram?.WebApp?.BackButton?.show();
    dialog.addEventListener('close', render, {once: true});
  }
}

function renderVipDialog() {
  const dialog = $('vipDialog');
  const billing = vipBilling;
  const premium = state?.premiumView;
  dialog.innerHTML = `
    <div class="vip-heading">
      <h2 id="vipTitle">VIP · Гараж Плюс</h2>
      <button id="closeVip" type="button" autofocus>Закрыть</button>
    </div>
    <ul class="vip-features">
      <li><strong>Выставка</strong> · 0,5% средней оценки авто за полный час, до 6 часов в сутки.</li>
      <li><strong>Быстрый выкуп</strong> · 98% средней оценки, до двух продаж в сутки.</li>
      <li><strong>Рынок игроков</strong> · покупки у других участников и продажа своих авто. Комиссия продавца 3%.</li>
      <li><strong>Аналитика сделок</strong> · прибыль и скорость продаж по моделям за текущий сезон.</li>
    </ul>
    <p id="vipAccess"></p>
    <div id="vipOptions"></div>
    <p id="vipStatus" role="status"></p>`;
  $('closeVip').onclick = () => dialog.close();
  $('vipStatus').textContent = invoiceStatus;
  const options = $('vipOptions');
  if (hasVip(premium)) {
    const remaining = $('vipAccess');
    remaining.id = 'vipRemaining';
    remaining.className = 'vip-remaining';
    tickPremium();
    drawVipRenewal(options, premium);
  } else if (billing?.enabled) {
    $('vipAccess').textContent = billing.price + ' Telegram Stars за ' + billing.days + ' дней.';
    if (premium?.renewalPending) {
      if (premium.renewalAwaitingFirst) {
        $('vipAccess').textContent = 'Stars возвращены. Для отмены автопродления ждём сведения о первом платеже от Telegram.';
      } else if (premium.renewalRefundPending) {
        $('vipAccess').textContent = 'Stars возвращены. Ждём подтверждения отмены автопродления от Telegram.';
      } else {
        $('vipAccess').textContent = premium.oneTimeAvailable
          ? 'Telegram ещё проверяет прежнюю подписку. Пока можно купить 30 дней VIP разовым платежом.'
          : 'Срок VIP закончился. Проверяем следующий платёж. Если он не прошёл, отключим продление.';
      }
      if (!renewalBusy && !premium.renewalAwaitingFirst) {
        addPremiumButton(options, 'Отключить автопродление', () => updateVipRenewal(false));
      }
    }
    if (premium?.oneTimeAvailable !== false) {
      const agreement = document.createElement('label');
      agreement.className = 'vip-agreement';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      agreement.append(checkbox, 'Я согласен с указанными условиями VIP.');
      options.append(agreement);
      const pay = addPremiumButton(options, 'Активировать VIP · ' + billing.price + ' ⭐', openVipConfirmation);
      pay.className = 'vip-button';
      pay.disabled = true;
      checkbox.onchange = () => { pay.disabled = !checkbox.checked || invoiceBusy; };
      if (invoiceBusy) checkbox.disabled = true;
    }
  } else {
    $('vipAccess').textContent = state ? 'Оплата через Telegram Stars ещё настраивается.' : 'Загружаем профиль…';
    addPremiumButton(options, 'Активировать VIP · ' + (billing?.price ?? 40) + ' ⭐', () => {});
    options.lastElementChild.className = 'vip-button';
    options.lastElementChild.disabled = true;
  }
  if (premium && !hasVip(premium) && premiumTestAllowed && !premium.testUsed) {
    addPremiumButton(options, 'Пробный доступ · 7 дней', () => {
      dialog.close();
      garageAction('activatePremiumTest', {});
    });
  }
  if (billing?.supportUrl) {
    const support = document.createElement('a');
    support.className = 'vip-support';
    support.href = billing.supportUrl;
    support.textContent = 'Поддержка по оплате';
    support.target = '_blank';
    support.rel = 'noopener noreferrer';
    options.append(support);
  }
  const back = window.Telegram?.WebApp?.BackButton;
  if (dialog.open) back?.show();
}

function drawVipRenewal(options, premium) {
  const agreement = document.createElement('label');
  agreement.className = 'vip-agreement';
  const checkbox = document.createElement('input');
  checkbox.id = 'vipRenewal';
  checkbox.type = 'checkbox';
  checkbox.checked = premium.renewal === 'on' || premium.renewal === 'telegram';
  checkbox.disabled = !premium.renewal || renewalBusy || premium.renewalRestorePending || premium.renewalRefundPending ||
    (premium.renewal === 'off' && premium.renewalCanEnable === false);
  checkbox.onchange = () => updateVipRenewal(checkbox.checked);
  agreement.append(checkbox, premium.renewal === 'telegram'
    ? 'Разрешить продление в Telegram' : 'Автопродление каждые 30 дней');
  options.append(agreement);
  const hint = document.createElement('small');
  if (premium.renewalAwaitingFirst) {
    hint.textContent = 'Stars возвращены. Для отмены автопродления ждём сведения о первом платеже от Telegram.';
  } else if (premium.renewalRefundPending) {
    hint.textContent = 'Stars возвращены. Ждём подтверждения отмены автопродления от Telegram.';
  } else if (premium.renewalRestorePending) {
    hint.textContent = 'Оплата прошла. Восстанавливаем возможность включить продление в Telegram.';
  } else if (premium.renewal === 'telegram') {
    hint.textContent = 'Подтверди включение продления в настройках подписки Telegram.';
  } else if (!premium.renewal || premium.renewal === 'off' && premium.renewalCanEnable === false) {
    hint.textContent = 'Автопродление можно выбрать при следующей покупке.';
  } else {
    hint.textContent = 'Отключение продления не сокращает оплаченный срок.';
  }
  options.append(hint);
  if (premium.renewalRestorePending && !renewalBusy) {
    addPremiumButton(options, 'Оставить продление выключенным', () => updateVipRenewal(false));
  }
}

async function updateVipRenewal(enabled) {
  if (renewalBusy) return;
  renewalBusy = true;
  invoiceStatus = 'Обновляем настройку в Telegram…';
  renderVipDialog();
  try {
    await serverRequest('vipRenewal', {enabled});
    const previous = state;
    const fresh = await saved();
    if (state === previous) setGameProfile(fresh);
    invoiceStatus = enabled ? 'Теперь включи продление в настройках подписки Telegram.'
      : 'Автопродление отключено. VIP действует до конца оплаченного срока.';
  } catch (error) {
    invoiceStatus = error.message;
  } finally {
    renewalBusy = false;
    if ($('vipDialog').open) renderVipDialog();
  }
}

function openVipConfirmation() {
  const dialog = $('vipConfirmDialog');
  if (invoiceBusy || dialog.open || !vipBilling?.enabled) return;
  const checkbox = $('vipConfirmRenewal');
  const price = vipBilling.price + ' ⭐';
  $('vipConfirmPrice').textContent = 'VIP на ' + vipBilling.days + ' дней за ' + price + '.';
  checkbox.disabled = state?.premiumView?.recurringAvailable === false;
  checkbox.checked = !checkbox.disabled && vipAutoRenewChoice;
  const explain = () => {
    $('vipConfirmDetails').textContent = checkbox.checked
      ? 'После покупки Telegram будет списывать ' + price + ' каждые 30 дней. Продление можно отключить во вкладке VIP.'
      : 'Telegram спишет ' + price + ' один раз.';
  };
  checkbox.onchange = explain;
  explain();
  $('cancelVipConfirm').onclick = () => dialog.close();
  $('submitVipConfirm').onclick = () => {
    const autoRenew = checkbox.checked;
    vipAutoRenewChoice = autoRenew;
    dialog.close();
    payForVip(autoRenew);
  };
  dialog.showModal();
  updateTelegramBackButton();
}

async function payForVip(autoRenew) {
  if (invoiceBusy || !vipBilling?.enabled) return;
  const app = window.Telegram?.WebApp;
  if (typeof app?.openInvoice !== 'function') {
    invoiceStatus = 'Открой игру кнопкой «Играть» в Telegram.';
    renderVipDialog();
    return;
  }
  invoiceBusy = true;
  invoiceStatus = 'Готовим счёт Telegram…';
  renderVipDialog();
  try {
    const {invoice} = await serverRequest('vipInvoice', {accepted: true, autoRenew});
    if (!$('vipDialog').open) {
      invoiceBusy = false;
      invoiceStatus = '';
      return;
    }
    app.openInvoice(invoice, completeVipInvoice);
  } catch (error) {
    invoiceBusy = false;
    invoiceStatus = error.message;
    if ($('vipDialog').open) renderVipDialog();
  }
}

async function completeVipInvoice(result) {
  if (result === 'failed' || result === 'cancelled') vipAutoRenewChoice = false;
  invoiceStatus = result === 'cancelled' ? 'Оплата отменена.'
    : result === 'failed' ? 'Telegram не смог провести оплату.'
    : 'Ждём подтверждение платежа от Telegram.';
  const waitNotice = ' Если Telegram уже начал проводить платёж, новый счёт может быть недоступен до ' +
    (vipBilling?.checkoutWaitMinutes ?? 15) + ' минут.';
  if (result !== 'paid') invoiceStatus += waitNotice;
  if (result === 'paid' || result === 'pending') {
    for (let attempt = 0; attempt < 4; attempt++) {
      if (attempt) await new Promise(resolve => setTimeout(resolve, 1500));
      if (!$('vipDialog').open) break;
      try {
        const previous = state;
        const fresh = await saved();
        if (!busy && state === previous) setGameProfile(fresh);
        if (hasVip()) {
          invoiceStatus = 'VIP активирован.';
          render();
          if (page === 'playerMarket') loadPlayerMarket();
          if (page === 'profile') loadPlayerProfile();
          break;
        }
      } catch {
        // A later profile refresh can load the confirmed access.
      }
    }
  }
  if (result === 'paid' && !hasVip()) invoiceStatus += waitNotice;
  invoiceBusy = false;
  if ($('vipDialog').open) renderVipDialog();
  refreshChats(true);
}
