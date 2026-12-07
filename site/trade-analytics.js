'use strict';

function addTradeAmounts(list, pairs) {
  for (const [label, value] of pairs) {
    const term = document.createElement('dt');
    term.textContent = label;
    const amount = document.createElement('dd');
    amount.textContent = value;
    list.append(term, amount);
  }
}

function drawTradeAnalytics(container) {
  const section = document.createElement('section');
  section.className = 'box trade-analytics';
  const heading = document.createElement('h2');
  heading.textContent = 'Аналитика сделок за сезон';
  if ((seasonClock?.epoch ?? seasonClock?.number) === state.seasonNumber && seasonClock) {
    heading.textContent += ' ' + seasonClock.number;
  }
  section.append(heading);
  container.append(section);
  if (!hasVip()) {
    const locked = document.createElement('p');
    locked.textContent = 'Посмотри прибыль по моделям и время от покупки до продажи с VIP.';
    section.append(locked);
    addPremiumButton(section, 'Открыть «Гараж Плюс»', showVipDialog).className = 'vip-button';
    return;
  }
  const report = state.seasonAnalytics;
  if (!report?.sales) {
    const empty = document.createElement('p');
    empty.textContent = report ? 'Продай первую машину, чтобы появилась статистика.' : 'Загружаем аналитику. Если данные не появились, нажми «Обновить».';
    section.append(empty);
    return;
  }
  const amounts = document.createElement('dl');
  addTradeAmounts(amounts, [
    ['Продано машин', fmt(report.sales)], ['Выручка после комиссий', money(report.revenue)],
    ['Потрачено на покупку этих машин', money(report.cost)], ['Итог сделок', signed(report.revenue - report.cost)],
    ['Прибыль по удачным сделкам', money(report.gains)], ['Убыток по неудачным сделкам', money(report.losses)]
  ]);
  section.append(amounts);
  const models = Object.entries(report.models);
  models.sort(([left, a], [right, b]) => b.profit - a.profit || left.localeCompare(right, 'ru'));
  const detail = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Прибыль и скорость продаж по моделям';
  const list = document.createElement('dl');
  const timed = models.filter(([, row]) => row.timedSales > 0);
  timed.sort(([, a], [, b]) => a.totalDuration / a.timedSales - b.totalDuration / b.timedSales);
  if (timed.length) {
    const fastest = document.createElement('p');
    fastest.textContent = 'Быстрее всего продавалась ' + modelTitle(timed[0][0]) + ' · ' +
      formatSaleDuration(timed[0][1].totalDuration / timed[0][1].timedSales);
    section.append(fastest);
  }
  for (const [name, row] of models) {
    const duration = row.timedSales ? ' · ' + formatSaleDuration(row.totalDuration / row.timedSales) : '';
    addTradeAmounts(list, [[modelTitle(name), signed(row.profit) + ' · ' + fmt(row.sales) + ' шт.' + duration]]);
  }
  detail.append(summary, list);
  section.append(detail);
  const note = document.createElement('small');
  note.textContent = 'Время считается от покупки до продажи. В итог входят продажи ботам, сделки с игроками и быстрый выкуп.';
  if (report.legacySales) note.textContent += ' Из сделок до обновления учтены последние сохранённые продажи, для них время неизвестно.';
  section.append(note);
}

function formatSaleDuration(milliseconds) {
  const minutes = Math.floor(milliseconds / 60000);
  if (minutes < 1) return 'меньше минуты';
  const hours = Math.floor(minutes / 60);
  return (hours ? fmt(hours) + ' ч. ' : '') + minutes % 60 + ' мин.';
}
