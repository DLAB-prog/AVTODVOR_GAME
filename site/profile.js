'use strict';

let playerProfileData = null;
let profileLoading = false;
let profileError = '';
let seasonClock = null;
let requestedSeason = null;
const profileCategories = [['balance', 'Баланс'], ['garage', 'Стоимость гаража'], ['season', 'Сделки за сезон']];
const selectedAchievementSeasons = new Map();

function formatPlayTime(milliseconds = 0) {
  const minutes = Math.floor(milliseconds / 60000);
  const hours = Math.floor(minutes / 60);
  return (hours ? fmt(hours) + ' ч. ' : '') + minutes % 60 + ' мин.';
}

const medalDate = new Intl.DateTimeFormat('ru-RU', {dateStyle:'medium'});

function remainingText(milliseconds, showSeconds = false) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = showSeconds ? Math.floor(seconds / 60) : Math.ceil(seconds / 60);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  return 'Осталось: ' + (days ? days + ' д. ' : '') +
    (days || hours ? hours + ' ч. ' : '') + minutes % 60 + ' мин.' +
    (showSeconds && !days && !hours ? ' ' + seconds % 60 + ' сек.' : '');
}

function tickSeason() {
  if (!seasonClock) return;
  const left = seasonClock.ends - seasonClock.now -
    (performance.now() - seasonClock.receivedAt);
  for (const id of ['profileTimer', 'rankingTimer']) {
    const timer = $(id);
    if (timer) timer.textContent = remainingText(left);
  }
  const epoch = seasonClock.epoch ?? seasonClock.number;
  if (left <= 0 && requestedSeason !== epoch) {
    requestedSeason = epoch;
    refreshChats(true);
  }
}

async function loadPlayerProfile() {
  if (profileLoading || !state) return;
  profileLoading = true;
  profileError = '';
  if (page === 'profile') drawPlayerProfile();
  try {
    const previous = state;
    const snapshot = await serverRequest('profile');
    if (!busy && state === previous) setGameProfile(snapshot.profile);
    playerProfileData = snapshot;
  } catch (error) {
    profileError = error.message;
  } finally {
    profileLoading = false;
    if (page === 'profile') render();
  }
}

function indexMedal() {
  const medal = document.createElement('span');
  medal.className = 'medal-icon medal-platinum';
  medal.textContent = '✦';
  medal.title = 'Платиновая медаль за полный индекс';
  medal.setAttribute('role', 'img');
  medal.setAttribute('aria-label', medal.title);
  return medal;
}

function updateHeaderIndexMedal() {
  const button = $('profile');
  const current = button.querySelector('.medal-platinum');
  const earned = hasPlatinumIndex(state);
  if (earned && !current) button.append(indexMedal());
  if (!earned) current?.remove();
  button.setAttribute('aria-label', earned ? 'Профиль · платиновая медаль' : 'Профиль');
}

let visibleIndexCelebration = null;
let dismissedIndexCelebration = null;

function checkIndexCelebration() {
  if (!firstRunGuideReady) return;
  const dialog = $('indexCelebration');
  if (!hasPlatinumIndex(state)) {
    if (dialog.open) dialog.close();
    return;
  }
  if (visibleIndexCelebration || guideNavigation || document.querySelector('dialog[open]')) return;
  const {indexCompletedAt: completedAt, gameBase} = state;
  if (!state.indexCelebrationPending || !Number.isSafeInteger(completedAt) ||
      dismissedIndexCelebration?.completedAt === completedAt && dismissedIndexCelebration.gameBase === gameBase) return;
  visibleIndexCelebration = {completedAt, gameBase};
  dialog.showModal();
  updateTelegramBackButton();
}

async function acknowledgeIndexCelebration() {
  const reward = visibleIndexCelebration;
  visibleIndexCelebration = null;
  if (!reward || !hasPlatinumIndex(state) || state.indexCompletedAt !== reward.completedAt || state.gameBase !== reward.gameBase) return;
  dismissedIndexCelebration = reward;
  try {
    if (serverMode) await serverRequest('claimIndexCelebration', {completedAt: reward.completedAt});
    else await localSaved(profile => claimIndexCelebration(profile, reward.completedAt));
  } catch {
    // The award stays pending on the server if the acknowledgement failed.
  }
}

function updateCarIndex() {
  const count = state.carIndex?.length ?? 0;
  const progress = count + '/' + carIndexCatalog.length;
  const score = $('carIndexProgress');
  if (score) score.textContent = progress;
  if (!$('carIndexDialog').open) return;
  $('carIndexTitle').textContent = 'Индекс ' + progress;
  const collected = new Set(state.carIndex ?? []);
  for (const status of $('carIndexCards').querySelectorAll('[data-model]')) {
    const found = collected.has(status.dataset.model);
    status.classList.toggle('index-collected', found);
    status.textContent = found ? 'В индексе' : 'Нет в индексе';
  }
}

function openCarIndex() {
  const dialog = $('carIndexDialog');
  const cards = document.createDocumentFragment();
  for (const car of carIndexCatalog) {
    const card = document.createElement('article');
    card.className = 'card car-index-card';
    const {files} = catalogPictures(car.name);
    if (files.length) {
      const image = new Image(76, 57);
      image.className = 'carphoto';
      image.src = photoPath(files[0]);
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      card.append(image);
    }
    const model = document.createElement('strong');
    model.textContent = car.name + ', ' + car.year;
    const price = document.createElement('small');
    price.textContent = money(car.price);
    const description = document.createElement('div');
    description.append(model, price);
    const status = document.createElement('span');
    status.className = 'index-status';
    status.dataset.model = car.name;
    card.append(description, status);
    cards.append(card);
  }
  $('carIndexCards').replaceChildren(cards);
  $('closeCarIndex').onclick = () => dialog.close();
  dialog.showModal();
  updateCarIndex();
  dialog.scrollTop = 0;
}

function drawPlayerProfile() {
  const screen = $('screen');
  screen.innerHTML = `
    <div class="head"><h1>Профиль</h1><button id="refreshProfile" type="button">Обновить</button></div>
    <p id="profileId" class="save-info"></p><div id="profileContents"></div>`;
  $('refreshProfile').onclick = loadPlayerProfile;
  $('refreshProfile').disabled = profileLoading;
  $('profileId').textContent = 'ID игрока · ' + (saveCode || '…');
  const content = $('profileContents');
  const data = playerProfileData;
  if (hasPlatinumIndex(state)) screen.querySelector('.head h1').append(' ', indexMedal());
  if (profileError || !data) {
    content.textContent = profileError || 'Загружаем статистику…';
    return;
  }
  const metrics = [
    ['Баланс', money(state.balance), 'balance'],
    ['Стоимость гаража', money(state.cars.reduce((sum, car) => sum + car.mean, 0)), 'garage'],
    ['Сделки за всё время', fmt(state.completedDeals ?? state.history?.length ?? 0)],
    ['Время в игре', formatPlayTime(state.playedMs), null, 'playedTime'],
    ['Сделки за сезон ' + data.season.number, fmt(state.seasonDeals ?? 0), 'season']
  ];
  const stats = document.createElement('div');
  stats.className = 'profile-stats';
  for (const [label, value, key, id] of metrics) {
    const tile = document.createElement('section');
    tile.className = 'box';
    const title = document.createElement('small');
    title.textContent = label;
    const score = document.createElement('strong');
    score.textContent = value;
    if (id) score.id = id;
    const rank = document.createElement('span');
    const place = data.leaderboard[key]?.mine?.rank;
    rank.textContent = place ? 'Место ' + fmt(place) : 'Место —';
    tile.append(title, score);
    if (key) tile.append(rank);
    stats.append(tile);
  }
  const index = document.createElement('section');
  index.className = 'box profile-index-tile';
  const label = document.createElement('small');
  label.textContent = 'Индекс';
  const score = document.createElement('strong');
  score.id = 'carIndexProgress';
  score.textContent = (state.carIndex?.length ?? 0) + '/' + carIndexCatalog.length;
  const view = document.createElement('button');
  view.type = 'button';
  view.textContent = 'Посмотреть';
  view.onclick = openCarIndex;
  index.append(label, score, view);
  stats.append(index);
  content.append(stats);
  const timer = document.createElement('p');
  timer.id = 'profileTimer';
  content.append(timer);
  drawMedals(content, data.achievements, saveCode, hasPlatinumIndex(state));
  const garage = document.createElement('h2');
  garage.textContent = 'Машины в гараже · ' + state.cars.length;
  screen.append(garage);
  if (state.cars.length) drawList(state.cars);
  else screen.insertAdjacentHTML('beforeend', '<p>Гараж пока пуст.</p>');
  tickSeason();
}

function drawMedals(content, achievements, player, platinum) {
  const heading = document.createElement('h2');
  heading.textContent = 'Достижения';
  content.append(heading);
  if (platinum) {
    const card = document.createElement('article');
    card.className = 'platinum-achievement medal-platinum';
    const title = document.createElement('h3');
    title.textContent = 'Платиновая медаль';
    const medal = indexMedal();
    medal.setAttribute('aria-hidden', 'true');
    title.prepend(medal, ' ');
    const description = document.createElement('p');
    description.textContent = 'За полный индекс машин. Знак коллекционера виден в профиле, в рейтинге и на рынке игроков. Медаль сохраняется при смене сезона.';
    card.append(title, description);
    content.append(card);
  }
  const seasons = new Map();
  for (const placement of achievements) {
    if (!seasons.has(placement.season)) seasons.set(placement.season, new Map());
    seasons.get(placement.season).set(placement.category, placement);
  }
  if (!seasons.size) {
    const empty = document.createElement('p');
    empty.textContent = 'Здесь появятся твои места и награды по итогам завершённых сезонов.';
    content.append(empty);
    return;
  }
  const label = document.createElement('label');
  label.textContent = 'Сезон';
  const select = document.createElement('select');
  const results = document.createElement('ul');
  results.className = 'profile-medals';
  for (const season of seasons.keys()) {
    select.append(new Option('Сезон ' + season, season));
  }
  if (seasons.has(selectedAchievementSeasons.get(player))) {
    select.value = selectedAchievementSeasons.get(player);
  }
  const update = () => {
    const season = Number(select.value);
    selectedAchievementSeasons.set(player, season);
    const standings = seasons.get(season);
    results.replaceChildren();
    for (const [category, title] of profileCategories) {
      const row = document.createElement('li');
      const place = standings.get(category);
      const name = document.createElement('strong');
      name.textContent = title;
      const details = document.createElement('small');
      details.textContent = place ? 'Место ' + fmt(place.rank) : 'Место не зафиксировано';
      if (place) {
        const [material, label] = [
          ['gold', 'Золотая медаль'], ['silver', 'Серебряная медаль'], ['bronze', 'Бронзовая медаль']
        ][place.rank - 1] ?? ['wood', 'Деревянная медаль'];
        row.classList.add('medal-' + material);
        const medal = document.createElement('span');
        medal.className = 'medal-icon medal-' + material;
        medal.textContent = fmt(place.rank);
        medal.title = label;
        medal.setAttribute('role', 'img');
        medal.setAttribute('aria-label', label);
        name.prepend(medal, ' ');
        if (place.amount) details.textContent += ' · ' + money(place.amount);
        details.textContent += ' · ' + medalDate.format(place.received);
      }
      row.append(name, details);
      results.append(row);
    }
  };
  select.onchange = update;
  label.append(select);
  content.append(label, results);
  update();
}

async function openRankProfile(code) {
  const dialog = $('rankProfileDialog');
  dialog.innerHTML = `
    <div class="vip-heading"><div class="bar"><h2 id="rankProfileTitle">Профиль</h2><span id="rankContact"></span></div>
    <button id="closeRankProfile" type="button" autofocus>Назад</button></div>
    <div id="rankProfileContent"><p role="status">Загружаем профиль…</p></div>`;
  $('closeRankProfile').onclick = () => dialog.close();
  const content = $('rankProfileContent');
  dialog.showModal();
  try {
    const {publicProfile: data} = await serverRequest('publicProfile', {id: code});
    if (!dialog.open || !dialog.contains(content)) return;
    content.replaceChildren();
    const {username, name} = data.identity;
    if (/^[A-Za-z0-9_]{1,32}$/.test(username ?? '')) {
      const link = document.createElement('a');
      link.className = 'telegram-contact';
      link.href = 'https://t.me/' + username;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', 'Написать в Telegram');
      link.title = 'Написать в Telegram';
      link.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M21.5 3.7 2.8 11c-.9.4-.9 1.2-.1 1.5l4.8 1.6 1.8 5.3c.3.8.8.8 1.3.3l2.7-2.6 5 3.7c.8.5 1.4.2 1.6-.7l3.1-15.5c.2-1-.5-1.3-1.5-.9ZM8.1 13.7 18.5 7 10 15.2l-.4 3.1-1.5-4.6Z"/></svg>';
      link.onclick = event => {
        const app = window.Telegram?.WebApp;
        if (typeof app?.openTelegramLink !== 'function') return;
        event.preventDefault();
        app.openTelegramLink(link.href);
      };
      $('rankContact').append(link);
    }
    const identity = document.createElement('p');
    identity.textContent = (name || (username ? '@' + username : 'Игрок')) + ' · ID ' + data.id;
    if (data.indexPlatinum) $('rankProfileTitle').append(' ', indexMedal());
    content.append(identity);
    const metrics = document.createElement('ul');
    for (const [label,key,format] of [
      ['Баланс','balance',money], ['Стоимость гаража','garage',money],
      ['Сделки за сезон','season',fmt]
    ]) {
      const row = document.createElement('li');
      const statistic = data.stats[key];
      row.textContent = label + ' · ' + format(statistic?.value ?? 0) +
        (statistic ? ' · место ' + statistic.rank : '');
      metrics.append(row);
    }
    for (const text of ['Сделки за всё время · ' + fmt(data.completedDeals), 'Время в игре · ' + formatPlayTime(data.playedMs),
      'Индекс · ' + data.indexCount + '/' + carIndexCatalog.length]) {
      const row = document.createElement('li');
      row.textContent = text;
      metrics.append(row);
    }
    content.append(metrics);
    drawMedals(content, data.achievements, data.id, data.indexPlatinum);
    const heading = document.createElement('h2');
    heading.textContent = 'Гараж · ' + data.cars.length;
    content.append(heading);
    const garage = document.createElement('div');
    garage.className = 'grid';
    for (const car of data.cars) {
      const card = document.createElement('article');
      card.className = 'card';
      if (car.photo) {
        const image = new Image();
        image.className = 'carphoto';
        image.src = photoPath(car.photo);
        image.alt = modelTitle(car.name);
        image.loading = 'lazy';
        card.append(image);
      }
      const label = document.createElement('strong');
      label.textContent = modelTitle(car.name) + ', ' + car.year;
      card.append(label);
      garage.append(card);
    }
    content.append(garage);
  } catch (error) {
    content.textContent = error.message;
  }
}

function photoPath(file) {
  return 'photos/' + file + '?v=1.0.2';
}
