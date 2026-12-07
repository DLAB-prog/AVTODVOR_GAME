'use strict';

let playerMarketData = null;
let marketLoading = false;
let marketMessage = '';

async function loadPlayerMarket() {
  if (marketLoading || !hasVip()) return;
  playerMarketData = null;
  marketLoading = true;
  if (page === 'playerMarket') drawPlayerMarket();
  try {
    const {market} = await serverRequest('playerMarket');
    if (hasVip()) playerMarketData = market;
  } catch (error) {
    marketMessage = error.message;
  } finally {
    marketLoading = false;
    if (page === 'playerMarket') drawPlayerMarket();
  }
}

async function changePlayerMarket(action, args, success) {
  if (busy) return;
  busy = true;
  try {
    const response = await serverRequest(action, args);
    if (action === 'marketBuy' && !response.pending) gameSound.play('purchase');
    if (action === 'marketPublish') $('marketPublishDialog').close();
    setGameProfile(await saved());
    marketMessage = response.pending ? 'Сделка обрабатывается. Обнови рынок чуть позже.' : success;
    if (page !== 'playerMarket') go('playerMarket');
    else await loadPlayerMarket();
  } catch (error) {
    if ($('marketPublishDialog').open) {
      $('publishListingStatus').textContent = error.message;
    } else if (page === 'playerMarket') {
      marketMessage = error.message;
      drawPlayerMarket();
    } else {
      $('notice').textContent = error.message;
    }
  } finally {
    busy = false;
  }
}

function drawPlayerMarket() {
  const screen = $('screen');
  if (!hasVip() || playerMarketData?.access === false) {
    screen.innerHTML = `
      <div class="head"><h1>Рынок игроков</h1></div>
      <section class="locked-market">
        <div class="locked-market-preview" aria-hidden="true">
          <div class="box">Mazda CX-5 · 2018<br><strong>1 890 000 ₽</strong></div>
          <div class="box">Toyota Camry · 2016<br><strong>1 470 000 ₽</strong></div>
          <div class="box">Kia Rio · 2020<br><strong>1 240 000 ₽</strong></div>
        </div>
        <div class="locked-market-message">
          <h2>Рынок закрыт</h2>
          <p>Оформи VIP-подписку, чтобы разблокировать рынок игроков.</p>
          <button type="button" class="vip-button" id="unlockPlayerMarket">Оформить VIP</button>
        </div>
      </section>`;
    $('unlockPlayerMarket').onclick = showVipDialog;
    return;
  }
  screen.innerHTML = `
    <div class="head"><h1>Рынок игроков</h1><div class="bar"><button id="createListing" class="garage-action">Создать объявление</button><button id="refreshPlayerMarket">Обновить</button></div></div>
    <p class="muted">Обычные машины продаются за игровую валюту. Комиссия продавца — 3% с округлением вверх до рубля.</p>
    <p id="playerMarketStatus" role="status"></p>`;
  $('createListing').onclick = openMarketPublish;
  $('refreshPlayerMarket').onclick = () => {
    marketMessage = '';
    refreshChats(true);
    loadPlayerMarket();
  };
  $('refreshPlayerMarket').disabled = marketLoading;
  $('playerMarketStatus').textContent = marketMessage || (marketLoading ? 'Загрузка объявлений…' : '');
  if (!playerMarketData) return;

  if (!playerMarketData.listings.length && playerMarketData.access) {
    const empty = document.createElement('p');
    empty.textContent = 'Объявлений пока нет. Нажми «Создать объявление», чтобы выставить свою машину.';
    screen.append(empty);
  }
  for (const listing of playerMarketData.listings) {
    const panel = document.createElement('article');
    panel.className = 'box market-player-listing';
    const title = document.createElement('h2');
    title.textContent = listing.car
      ? modelTitle(listing.car.name) + ', ' + listing.car.year
      : 'Моё объявление';
    const price = document.createElement('p');
    price.textContent = money(listing.price);
    if (listing.car && /^[a-zA-Z0-9-]+\.jpg$/.test(listing.car.photo ?? '')) {
      const photo = document.createElement('img');
      photo.className = 'player-listing-photo';
      photo.src = photoPath(listing.car.photo);
      photo.alt = modelTitle(listing.car.name);
      photo.loading = 'lazy';
      panel.append(photo);
    }
    panel.append(title, price);
    if (listing.seller) {
      const seller = rankingProfile({...listing.seller, alias: listing.seller.code, isYou: listing.mine});
      seller.classList.add('market-seller');
      panel.append(seller);
    }
    if (listing.car) {
      const details = document.createElement('small');
      details.textContent = 'Пробег ' + fmt(listing.car.km) + ' км · Средняя оценка ' + money(listing.car.mean);
      panel.append(details);
      if (listing.car.engine) {
        const description = document.createElement('details');
        description.className = 'player-car-description';
        description.innerHTML = '<summary>Подробнее о машине</summary>' + carDescription(listing.car);
        panel.append(description);
      }
    }
    const bar = document.createElement('div');
    bar.className = 'bar';
    panel.append(bar);
    if (listing.state !== 'open') {
      const status = document.createElement('small');
      status.textContent = 'Объявление обрабатывается.';
      bar.append(status);
    } else if (listing.mine) {
      if (listing.expired) {
        const status = document.createElement('small');
        status.textContent = 'Срок объявления истёк.';
        bar.append(status);
      }
      addPremiumButton(bar, 'Снять объявление', () =>
        changePlayerMarket('marketCancel', {id:listing.id}, 'Объявление снято.'));
    } else if (playerMarketData.access) {
      const buyButton = addPremiumButton(bar, 'Купить', () => {
        const returnTo = window.scrollY;
        bar.replaceChildren();
        const note = document.createElement('p');
        note.textContent = 'Купить машину у игрока за ' + money(listing.price) + '?';
        bar.append(note);
        const confirm = addPremiumButton(bar, 'Подтвердить покупку', () =>
          changePlayerMarket('marketBuy', {id:listing.id, price:listing.price}, 'Покупка сохранена. Машина в гараже.'));
        confirm.classList.add('purchase-action');
        addPremiumButton(bar, 'Отмена', () => {
          drawPlayerMarket();
          window.scrollTo(0, returnTo);
        });
      });
      buyButton.classList.add('purchase-action');
    }
    screen.append(panel);
  }
}

function drawListedCar(car) {
  const area = $('actions');
  const status = document.createElement('p');
  status.textContent = 'Машина на рынке игроков.';
  area.append(status);
  addPremiumButton(area, 'Снять объявление', () =>
    changePlayerMarket('marketCancel', {id:car.marketId}, 'Объявление снято.'));
  addPremiumButton(area, 'Рынок игроков', () => go('playerMarket'));
}

function openMarketPublish() {
  if (busy || !hasVip()) return;
  const dialog = $('marketPublishDialog');
  const cars = state.cars.filter(car => !car.ad && !car.limited && !car.marketId &&
    state.premiumView.carId !== car.id);
  dialog.innerHTML = `
    <div class="vip-heading"><h2 id="marketPublishTitle">Создать объявление</h2>
      <button id="closeMarketPublish" type="button">Закрыть</button></div>
    <p id="publishListingStatus" role="status"></p>`;
  $('closeMarketPublish').onclick = () => dialog.close();
  if (cars.length) {
    dialog.insertAdjacentHTML('beforeend', `
      <form id="marketPublishForm">
        <label class="market-filter">Машина из гаража
          <select id="publishCar" required><option value="">Выбери машину</option></select>
        </label>
        <label>Цена объявления, ₽ <input id="publishPrice" inputmode="numeric" required></label>
        <p id="publishEstimate"></p>
        <button id="submitListing" class="primary" type="submit" disabled>Опубликовать</button>
      </form>`);
    const select = $('publishCar');
    const input = $('publishPrice');
    const submit = $('submitListing');
    for (const [index, car] of cars.entries()) {
      select.add(new Option(modelTitle(car.name) + ', ' + car.year + ' · ' + fmt(car.km) + ' км', String(index + 1)));
    }
    const selectedCar = () => cars[Number(select.value) - 1];
    const update = () => {
      const price = input.value.trim().replace(/\s/g, '');
      const amount = /^\d{1,10}$/.test(price) ? Number(price) : 0;
      submit.disabled = !selectedCar() || amount < 1 || amount > 1000000000;
      $('publishEstimate').textContent = !selectedCar() ? '' : submit.disabled
        ? 'Допустимая цена: 1–1 000 000 000 ₽.'
        : 'Ты получишь ' + money(amount - Math.ceil(amount * 3 / 100)) + ' после комиссии.';
      return amount;
    };
    select.onchange = () => {
      input.value = selectedCar()?.mean ?? '';
      update();
    };
    input.oninput = update;
    $('marketPublishForm').onsubmit = async event => {
      event.preventDefault();
      const price = update();
      if (submit.disabled || busy) return;
      submit.disabled = true;
      $('publishListingStatus').textContent = '';
      await changePlayerMarket('marketPublish', {id:selectedCar().id, price}, 'Объявление опубликовано.');
      if (dialog.open) update();
    };
  } else {
    $('publishListingStatus').textContent = 'В гараже нет свободных машин. Сними машину с продажи или выставки либо купи другую.';
  }
  dialog.showModal();
}
