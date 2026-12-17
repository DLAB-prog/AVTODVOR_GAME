async function showFirstRunGuide() {
  if (state.firstRunGuideSeen) return;
  try {
    const {result: shouldInvite} = await play('claimFirstRunGuide', {}, AbortSignal.timeout(5000));
    if (!shouldInvite || !$('guidePractice').hidden) return;
  } catch {
    // Игра доступна и при ошибке загрузки приглашения.
    return;
  }

  const dialog = $('firstRunGuide');
  $('skipFirstRunGuide').onclick = () => dialog.close();
  $('startFirstRunGuide').onclick = () => {
    dialog.close();
    startGuidePractice();
  };
  dialog.addEventListener('close', updateTelegramBackButton, {once: true});
  dialog.showModal();
  updateTelegramBackButton();
}

function startGuidePractice() {
  const panel = $('guidePractice');
  if (!panel.hidden) return;
  const activity = $('guideActivity');
  const goodCar = {name: 'ВАЗ 2106', price: 90000, mean: 100000, image: '0.jpg'};
  const otherCar = {name: 'ВАЗ 2109', price: 100000, mean: 95000, image: '1.jpg'};
  let ask = goodCar.mean;
  let bid;
  let agreed = false;

  panel.hidden = false;
  $('screen').hidden = true;
  document.querySelector('main nav').inert = true;
  document.querySelector('header').inert = true;
  $('leaveGuidePractice').hidden = false;
  $('leaveGuidePractice').onclick = finishGuidePractice;
  updateTelegramBackButton();

  function show(step, title, instruction, content) {
    $('guideProgress').textContent = 'Обучение · Шаг ' + step + ' из 5';
    $('guidePracticeTitle').textContent = title;
    $('guideInstruction').textContent = instruction;
    activity.innerHTML = content;
    window.scrollTo(0, 0);
    $('guidePracticeTitle').focus({preventScroll: true});
  }

  function market() {
    show(2, 'Найди выгодное объявление', 'Сравни цену продавца со средней ценой рынка. Открой машину, на которой можно заработать.',
      '<div class="grid">' + [goodCar, otherCar].map((car, index) =>
        '<button class="card" id="guideCar' + index + '" type="button">' +
        '<img class="carphoto" src="' + photoPath(car.image) + '" alt="">' +
        '<span><b>' + car.name + '</b><strong>' + money(car.price) + '</strong>' +
        '<small>Средняя цена · ' + money(car.mean) + '</small></span></button>'
      ).join('') + '</div>');
    $('guideCar0').onclick = () => listing(goodCar);
    $('guideCar1').onclick = () => listing(otherCar);
  }

  function listing(car, confirming = false) {
    const profit = car.mean - car.price;
    const instruction = confirming ? 'Проверь цену и подтверди покупку.' : profit > 0
      ? 'Цена ниже средней. Если продашь машину по средней цене, заработаешь ' + money(profit) + '.'
      : 'Продавец просит больше средней цены. Вернись к объявлениям и посмотри другую машину.';
    const action = confirming ? '<button id="guideBuy" type="button" class="primary">Подтвердить покупку</button>'
      : profit > 0 ? '<button id="guideBuy" type="button" class="primary">Купить за ' + money(car.price) + '</button>' : '';
    show(2, car.name, instruction, '<div class="detail"><div class="pair">Цена продавца <b>' + money(car.price) +
      '</b></div><div class="pair">Средняя цена <b>' + money(car.mean) + '</b></div><div class="pair">Возможная прибыль <b class="' +
      (profit > 0 ? 'pos' : 'neg') + '">' + signed(profit) + '</b></div><div class="first-run-actions">' + action +
      '<button id="guideBackToMarket" type="button">' + (confirming ? 'Отмена' : 'К объявлениям') + '</button></div></div>');
    $('guideBackToMarket').onclick = confirming ? () => listing(car) : market;
    if (profit > 0) $('guideBuy').onclick = confirming ? garage : () => listing(car, true);
  }

  function garage() {
    show(3, 'Машина куплена', 'В игре купленные машины попадают в гараж. Открой его, чтобы выставить машину на продажу.',
      '<button id="guideOpenGarage" class="primary" type="button">Открыть гараж</button>');
    $('guideOpenGarage').onclick = sale;
  }

  function sale() {
    show(3, 'Назначь цену продажи', 'Начни со средней цены. Попробуй изменить её и посмотри, как меняется ожидание покупателя.',
      '<div class="detail"><h3>' + goodCar.name + '</h3><div class="pair">Куплено за <b>' + money(goodCar.price) +
      '</b></div><label>Цена продажи, ₽ <input id="guideAsk" inputmode="numeric" autocomplete="off"></label>' +
      '<p id="guideWait" role="status"></p><button id="guidePublish" class="primary" type="button">Выставить на рынок</button></div>');
    $('guideAsk').value = String(ask);
    function updatePrice() {
      const price = readPrice('guideAsk');
      const range = price ? waitRange(goodCar, price) : null;
      const [wait, chance] = priceForecast(goodCar, price);
      $('guideWait').textContent = price <= goodCar.price
        ? 'Для этой сделки поставь цену выше ' + money(goodCar.price) + '.'
        : 'Ожидание покупателя · ' + wait + ' · Шанс продажи: ' + chance;
      $('guidePublish').disabled = price <= goodCar.price || !range;
    }
    $('guideAsk').oninput = updatePrice;
    updatePrice();
    $('guidePublish').onclick = () => {
      ask = readPrice('guideAsk');
      bid = Math.max(goodCar.price + 1, Math.min(ask, Math.round(ask * .95 / 1000) * 1000));
      show(4, 'Покупатель написал', 'В обычной игре предложение приходит спустя некоторое время. На тренировке оно уже в чате.',
        '<button id="guideOpenChat" class="primary" type="button">Открыть чат</button>');
      $('guideOpenChat').onclick = chat;
    };
  }

  function chat() {
    show(4, 'Договорись о цене', agreed
      ? 'Покупатель принял встречную цену. Подтверди сделку.'
      : 'Сравни предложение с ценой покупки. Можешь согласиться или предложить цену своего объявления.',
      '<div class="detail"><div class="bubble"><small>Андрей</small>' +
      (agreed ? 'Договорились, беру за ' : 'Здравствуйте! Готов предложить ') + money(bid) + '.</div>' +
      '<div class="pair">Твоя прибыль при согласии <b class="pos">' + signed(bid - goodCar.price) + '</b></div>' +
      '<div class="first-run-actions"><button id="guideAccept" class="primary" type="button">Согласен на ' + money(bid) +
      '</button>' + (!agreed && bid < ask
        ? '<button id="guideCounter" type="button">Предложить ' + money(ask) + '</button>' : '') + '</div></div>');
    $('guideAccept').onclick = complete;
    if ($('guideCounter')) $('guideCounter').onclick = () => {
      bid = ask;
      agreed = true;
      chat();
    };
  }

  function complete() {
    $('leaveGuidePractice').hidden = true;
    show(5, 'Удачи в торгах!', 'Первая учебная сделка завершена. Ты заработал ' + money(bid - goodCar.price) +
      ' на перепродаже. Повторить тренировку можно в разделе «Как играть».',
      '<button id="guideThanks" class="primary" type="button">Спасибо</button>');
    $('guideThanks').onclick = finishGuidePractice;
  }

  show(1, 'Как устроен Автодвор', 'Автодвор — игра-симулятор перепродажи машин. Найди объявление дешевле средней цены, купи машину и договорись с покупателем о продаже. Для тренировки есть отдельные объявления и учебный покупатель.',
    '<p class="muted">Учебные сделки не меняют твой игровой баланс и гараж.</p>' +
    '<button id="guideOpenMarket" class="primary" type="button">Открыть учебный авторынок</button>');
  $('guideOpenMarket').onclick = market;
}

function finishGuidePractice() {
  $('guidePractice').hidden = true;
  $('screen').hidden = false;
  document.querySelector('main nav').inert = false;
  document.querySelector('header').inert = false;
  $('guideActivity').replaceChildren();
  updateTelegramBackButton();
  $(page === 'learn' ? 'replayGuide' : 'learn')?.focus();
}

function drawTraining() {
  const screen = $('screen');
  if (!needsTraining(state)) {
    screen.innerHTML = '<article class="detail"><h1>Учебный подбор</h1><p>Теперь можно вернуться на авторынок или продать машину из гаража.</p><button id="leaveTraining">На авторынок</button></article>';
  } else {
    screen.innerHTML = '<article class="detail"><button id="leaveTraining">← Авторынок</button><h1>Учебный подбор</h1><p>Найди машину дешевле средней рыночной цены. За верный выбор получишь '+money(trainingReward)+'.</p><div id="trainingOffers"></div></article>';
    const round = state.trainingRound ?? 0;
    for (const car of trainingOffers(state)) {
      const row = document.createElement('div');
      row.className = 'box';
      row.innerHTML = '<b>'+modelTitle(car.name)+', '+car.year+'</b><div class="pair"><span>Цена продавца</span><b>'+money(car.price)+'</b></div><div class="pair"><span>Средняя цена</span><b>'+money(car.mean)+'</b></div>';
      const button = document.createElement('button');
      button.textContent = 'Выбрать машину';
      button.onclick = () => submitTraining(round, car);
      row.append(button);
      $('trainingOffers').append(row);
    }
  }
  $('leaveTraining').onclick = () => go('market');
}

async function submitTraining(round, car) {
  if (busy) return;
  if (car.price >= car.mean) {
    $('notice').textContent = 'Цена этой машины равна средней или выше. Поищи объявление дешевле средней цены.';
    return;
  }
  busy = true;
  try {
    const {profile, result: awarded} = await play('training', {round, id:car.id});
    setGameProfile(profile);
    if (needsTraining(state)) render();
    else go('market');
    $('notice').textContent = awarded ? 'За верный подбор начислено '+money(trainingReward)+'.' : 'Задание уже изменилось. Проверь текущий баланс.';
  } catch (error) {
    $('notice').textContent = error.message;
  } finally { busy = false; }
}
