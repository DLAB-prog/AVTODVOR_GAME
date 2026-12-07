'use strict';

let rankedBy = 'balance';
let leaderboardData = null;
let leaderboardLoading = false;
let leaderboardError = '';

async function loadLeaderboard() {
  if (leaderboardLoading || !state) return;
  leaderboardLoading = true;
  leaderboardError = '';
  if (page === 'leaders') drawLeaderboard();
  try {
    const {leaderboard} = await serverRequest('leaderboard');
    leaderboardData = leaderboard;
  } catch (error) {
    leaderboardError = error.message;
  } finally {
    leaderboardLoading = false;
    if (page === 'leaders') drawLeaderboard();
  }
}

function drawLeaderboard() {
  const screen = $('screen');
  screen.innerHTML = `
    <div class="head"><h1>Рейтинг</h1><button id="refreshRanking">Обновить</button></div>
    <div class="rank-filters" aria-label="Вид рейтинга">
      <button id="rankBalance">Баланс</button><button id="rankGarage">Стоимость гаража</button><button id="rankSeason">Сделки за сезон</button>
    </div>
    <div id="rankingContents"></div>`;
  $('refreshRanking').onclick = loadLeaderboard;
  $('refreshRanking').disabled = leaderboardLoading;
  for (const [id, rule] of [['rankBalance', 'balance'], ['rankGarage', 'garage'], ['rankSeason', 'season']]) {
    const button = $(id);
    button.setAttribute('aria-pressed', String(rankedBy === rule));
    button.onclick = () => {
      rankedBy = rule;
      drawLeaderboard();
    };
  }

  const contents = $('rankingContents');
  if (leaderboardError || !leaderboardData) {
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = leaderboardError || 'Загружаем рейтинг…';
    contents.append(status);
  }
  if (!leaderboardData) return;

  const table = leaderboardData[rankedBy];
  if (!table) {
    contents.textContent = 'Обнови рейтинг через несколько секунд.';
    return;
  }
  const dealsBoard = rankedBy === 'season';
  const formatScore = dealsBoard ? fmt : money;
  const season = leaderboardData.season;
  const details = document.createElement('p');
  details.textContent = 'Сезон ' + season.number + (dealsBoard ? ' · В зачёт идут только продажи ботам.' : '');
  const timer = document.createElement('p');
  timer.id = 'rankingTimer';
  contents.append(details, timer);
  tickSeason();
  const prizes = document.createElement('details');
  prizes.className = 'box';
  const summary = document.createElement('summary');
  summary.textContent = 'Медали и стартовые деньги';
  const list = document.createElement('ul');
  let previous = 0;
  for (const [upper, medal, amount] of table.rewards ?? []) {
    const row = document.createElement('li');
    row.textContent = (upper === previous + 1 ? upper : (previous + 1) + '–' + upper) +
      ' · ' + medal + ' · ' + money(amount);
    list.append(row);
    previous = upper;
  }
  const cap = document.createElement('small');
  cap.textContent = 'Награды складываются. Максимум за сезон — ' + money(leaderboardData.maximumReward) + '.';
  prizes.append(summary, list, cap);
  contents.append(prizes);
  const mine = document.createElement('p');
  mine.className = 'box';
  mine.textContent = table.mine
    ? 'Твоё место: ' + fmt(table.mine.rank) + ' · ' + formatScore(table.mine.value)
    : rankedBy === 'season' ? 'Пока нет сезонных сделок.' : 'Твоё место появится после обновления игрового профиля.';
  contents.append(mine);
  if (!table.top.length) return;

  const scores = document.createElement('table');
  scores.className = 'ranking-table';
  scores.innerHTML = `<thead><tr><th scope="col">Место</th><th scope="col">Игрок</th><th scope="col">${dealsBoard ? 'Продажи' : 'Сумма'}</th></tr></thead>`;
  const rows = scores.createTBody();
  for (const entry of table.top) {
    const row = rows.insertRow();
    if (entry.isYou) row.className = 'ranking-you';
    row.insertCell().textContent = fmt(entry.rank);
    row.insertCell().append(rankingProfile(entry));
    row.insertCell().textContent = formatScore(entry.value);
  }
  contents.append(scores);
}


function rankingProfile(entry) {
  const {name, username, photo} = entry.identity ?? {};
  const displayName = name || (username ? '@' + username : 'Игрок ' + entry.alias);
  const card = document.createElement('span');
  card.className = 'ranking-profile';
  if (entry.code) {
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.onclick = () => openRankProfile(entry.code);
    card.onkeydown = event => {
      if (!['Enter',' '].includes(event.key)) return;
      event.preventDefault();
      card.click();
    };
  }
  const avatar = document.createElement('span');
  avatar.className = 'ranking-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = displayName.replace(/^@/, '').split(/\s+/).slice(0, 2)
    .map(word => [...word][0] ?? '').join('').toLocaleUpperCase('ru-RU');
  if (photo) {
    const image = new Image(32, 32);
    image.alt = '';
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => image.remove(), {once: true});
    image.src = photo;
    avatar.append(image);
  }

  const details = document.createElement('span');
  const label = document.createElement('strong');
  label.textContent = displayName + (entry.isYou ? ' · Ты' : '');
  if (entry.indexPlatinum) label.append(' ', indexMedal());
  details.append(label);
  if (name && username) {
    const handle = document.createElement('small');
    handle.textContent = '@' + username;
    details.append(handle);
  }
  card.append(avatar, details);
  return card;
}
