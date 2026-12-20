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

let guideNavigation = null;
let closeGuide = null;

function startGuidePractice() {
  if (guideNavigation || busy) return;
  const panel = $('guidePractice');
  const activity = $('guideActivity');
  const controls = [...document.querySelectorAll('header button, main nav button')]
    .map(button => [button, button.disabled, button.getAttribute('aria-pressed')]);
  const seed = 71613;
  const market = visibleOffers(seed, slot()).filter(car => car.band === 0);
  const target = market.find(car => car.price <= startingBalance && car.mean - car.price >= 7000)
    ?? market.find(car => car.price <= startingBalance);
  target.price = Math.min(target.price, target.mean - 11000);
  market.splice(market.indexOf(target), 1);
  market.splice(1, 0, target);

  let balance = startingBalance;
  let section = 'market';
  let nextTab;
  let listingPrice;
  let firstBuyer;
  let negotiations = [];
  let purchased = false;
  let buyerReplyTimer;
  const priceTolerance = 5000;

  guideNavigation = next => {
    if (next !== nextTab) return;
    if (next === 'garage') showGarage();
    if (next === 'chat') showChats();
  };
  closeGuide = () => {
    clearTimeout(buyerReplyTimer);
    guideNavigation = null;
    closeGuide = null;
    controls.forEach(([button, disabled, pressed]) => {
      button.disabled = disabled;
      if (pressed === null) button.removeAttribute('aria-pressed');
      else button.setAttribute('aria-pressed', pressed);
      button.classList.remove('guide-target');
    });
    panel.hidden = true;
    panel.parentElement.classList.remove('guide-running');
    $('screen').hidden = false;
    $('walletLabel').textContent = 'Игровой баланс';
    activity.replaceChildren();
    render();
    $(page === 'learn' ? 'replayGuide' : page)?.focus({preventScroll: true});
    checkIndexCelebration();
    refreshChats(true);
  };
  panel.hidden = false;
  panel.parentElement.classList.add('guide-running');
  $('screen').hidden = true;
  $('notice').textContent = '';
  $('walletLabel').textContent = 'Учебный баланс';
  $('leaveGuidePractice').hidden = false;
  $('leaveGuidePractice').onclick = finishGuidePractice;
  updateTelegramBackButton();
  showMarket();

  function show(step, title, instruction, content, expectedTab) {
    nextTab = expectedTab;
    controls.forEach(([button]) => {
      button.disabled = button.id !== expectedTab;
      button.classList.toggle('guide-target', button.id === expectedTab);
      button.setAttribute('aria-pressed', String(button.id === section));
    });
    $('cash').textContent = money(balance);
    $('garage').textContent = 'Гараж · ' + Number(purchased);
    const unread = negotiations.filter(chat => chat.unread).length;
    $('chat').textContent = unread ? 'Чат · ' + unread : 'Чат';
    $('guideProgress').textContent = 'Обучение · Шаг ' + step + ' из 5';
    $('guidePracticeTitle').textContent = title;
    $('guideInstruction').textContent = instruction;
    activity.innerHTML = content;
    updateMarketClock($('guideClock'));
    window.scrollTo(0, 0);
    $('guidePracticeTitle').focus({preventScroll: true});
  }

  function showMarket() {
    show(1, 'Найди выгодное объявление', 'На рынке ищут машину дешевле средней цены. Открой объявление, выделенное жёлтым.',
      marketHeading(market.length, 'guideClock') +
      marketFilter('guideMarketBand') + '<div class="grid" id="guideListings"></div>');
    $('guideMarketBand').disabled = true;
    drawGuideListings(market, () => 'сегодня', openListing, target);
  }

  function drawGuideListings(cars, status, open, highlight) {
    for (const car of cars) {
      const card = carCard(car, status(car), seed);
      card.classList.toggle('guide-target', car === highlight);
      if (open) card.onclick = () => open(car);
      else card.disabled = true;
      $('guideListings').append(card);
    }
  }

  function listingMarkup(car, owned) {
    return carListing(car, owned, owned ? 'Гараж' : 'Объявления', seed,
      {back: 'guideBack', actions: 'guideActions'});
  }

  function openListing(car, confirming = false) {
    const worthwhile = car === target;
    const hint = worthwhile
      ? 'Цена покупки ниже средней на ' + money(car.mean - car.price) + '. Прокрути карточку до кнопки покупки.'
      : 'Сравни цену продавца со средней и вернись к подсвеченному объявлению.';
    show(1, confirming ? 'Подтверди покупку' : 'Сравни цены', confirming ? 'Проверь, сколько останется на балансе после сделки.' : hint,
      listingMarkup(car, false));
    $('guideBack').onclick = showMarket;
    if (!worthwhile) return;
    $('guideActions').innerHTML = confirming
      ? '<span>После покупки останется <b>' + money(balance - car.price) + '</b></span>' +
        '<button class="purchase-action" id="guideBuy">Подтвердить покупку</button><button id="guideCancel">Отмена</button>'
      : '<button class="purchase-action" id="guideBuy">Купить за ' + money(car.price) + '</button>';
    $('guideBuy').onclick = confirming ? buyGuideCar : () => {
      openListing(car, true);
      $('guideBuy').focus();
    };
    if (confirming) $('guideCancel').onclick = () => {
      openListing(car);
      $('guideBuy').focus();
    };
  }

  function buyGuideCar() {
    purchased = true;
    balance -= target.price;
    const remaining = market.filter(car => car !== target);
    show(2, 'Машина куплена!', 'Теперь она в твоём гараже. Нажми подсвеченную вкладку «Гараж».',
      marketHeading(remaining.length, 'guideClock') +
      marketFilter('guideMarketBand') + '<div class="grid" id="guideListings"></div>', 'garage');
    $('guideMarketBand').disabled = true;
    drawGuideListings(remaining, () => 'сегодня');
    gameSound.play('purchase');
  }

  function showGarage(listed = false) {
    section = 'garage';
    if (listed) {
      show(3, 'Два покупателя уже написали', 'Объявление опубликовано. Открой подсвеченную вкладку «Чат» и сравни предложения.',
        '<div class="head"><h1>Мой гараж</h1><small>В собственности · 1</small></div>' +
        '<div class="grid" id="guideListings"></div>', 'chat');
      drawGuideListings([{...target, ad: {price: listingPrice}}], () => 'На продаже');
      return;
    }
    show(2, 'Твой гараж', 'Здесь хранятся купленные машины. Быстрый выкуп продаёт авто сразу, а аналитика показывает прибыль по сделкам. Обе функции доступны с VIP. Открой свою машину.',
      '<div class="head"><h1>Мой гараж</h1><small>В собственности · 1</small></div>' +
      '<section class="box garage-premium"><div class="bar"><button class="garage-action vip-locked" disabled>Быстрый выкуп</button></div>' +
      '<small>Для быстрого выкупа нужен VIP.</small></section><div class="grid" id="guideListings"></div>' +
      '<section class="box"><h2>Аналитика сделок</h2><small>Статистика продаж и прибыли доступна с VIP.</small></section>');
    drawGuideListings([target], () => 'куплено', showSale, target);
  }

  function showSale() {
    const min = target.mean - priceTolerance;
    const max = target.mean + priceTolerance;
    show(3, 'Выставь машину на продажу', 'Поставь цену в пределах 5 000 ₽ от средней. С VIP машину можно поставить на выставку вместо продажи и получать доход за полные часы.',
      listingMarkup(target, true));
    $('guideBack').onclick = () => showGarage();
    $('guideActions').className = '';
    $('guideActions').innerHTML = '<label>Цена продажи, ₽ <input id="guideAsk" inputmode="numeric" autocomplete="off" aria-describedby="guidePriceHint"></label>' +
      '<p id="guidePriceHint" role="status"></p><div class="forecast"><div><small>Ожидание покупателя</small><strong id="guideWait"></strong></div>' +
      '<div><small>Шанс продажи по этой цене</small><strong id="guideChance"></strong></div></div>' +
      '<button class="primary" id="guidePublish">Выставить на рынок</button>';
    const input = $('guideAsk');
    input.value = String(target.mean);
    function updatePrice() {
      const price = readPrice('guideAsk');
      const valid = price >= min && price <= max;
      const [wait, chance] = priceForecast(target, valid ? price : 0);
      $('guideWait').textContent = wait;
      $('guideChance').textContent = chance;
      $('guidePriceHint').textContent = 'Допустимая цена: ' + fmt(min) + '–' + money(max) + '.';
      input.setAttribute('aria-invalid', String(!valid));
      $('guidePublish').disabled = !valid;
      return valid ? price : null;
    }
    input.oninput = updatePrice;
    updatePrice();
    $('guidePublish').onclick = () => {
      const price = updatePrice();
      if (price === null) return;
      listingPrice = price;
      negotiations = [
        {buyer: 'Андрей', bid: price - 4000, unread: true, status: 'open', messages: []},
        {buyer: 'Наталья', bid: price - 2500, unread: true, status: 'open', messages: []}
      ];
      for (const chat of negotiations) {
        chat.model = modelTitle(target.name) + ', ' + target.year;
        chat.offer = {bid: chat.bid, limit: chat.bid + 2500, premium: 0};
        chat.messages.push({me: false, text: 'Добрый день! Увидел объявление о продаже ' + modelTitle(target.name) +
          '. Готов предложить ' + money(chat.bid) + '. Договоримся?'});
      }
      showGarage(true);
      gameSound.play('message');
    };
  }

  function showChats() {
    section = 'chat';
    show(4, firstBuyer ? 'Попробуй другое предложение' : 'Выбери покупателя',
      firstBuyer ? 'Один покупатель отказался. Открой второй чат и продолжи сделку.'
        : 'Обычно пишет один покупатель, но иногда их бывает до трёх сразу. Сравни две ставки и выбери, кому ответить первым.',
      '<h1>Чат</h1>');
    for (const chat of negotiations) {
      const button = chatThreadButton(chat);
      button.classList.toggle('guide-target', firstBuyer && chat !== firstBuyer);
      button.disabled = chat.status !== 'open';
      button.onclick = () => {
        firstBuyer ??= chat;
        chat.unread = false;
        showConversation(chat);
      };
      activity.append(button);
    }
  }

  function showConversation(chat) {
    const first = chat === firstBuyer;
    const declined = chat.status === 'declined';
    const sold = chat.status === 'sold';
    const hint = sold ? 'Ты провёл свою первую учебную сделку. Отличная работа и удачи в торгах!'
      : declined ? 'Такое бывает: покупатель передумал после торга. Вернись к диалогам и открой второе предложение.'
        : first ? (chat.raised ? 'Покупатель немного поднял ставку. Попроси свою цену ещё раз.'
          : 'Покупатель предлагает меньше цены объявления. Назови встречную цену.')
          : chat.agreed ? 'Покупатель согласился. Подтверди продажу.'
            : 'Сравни ставку с ценой покупки. Можешь согласиться или назвать встречную цену.';
    show(sold ? 5 : 4, sold ? 'Отличная работа!' : declined ? 'Покупатель отказался' : 'Договорись о цене', hint,
      '<article class="detail"><button id="guideThreads">← Все диалоги</button><h2>' + chat.buyer + '</h2><p>' + chat.model +
      ' · ' + labels[chat.status] + '</p><div id="guideMessages"></div><div class="chat-tools" id="guideTools"></div></article>');
    for (const message of chat.messages) $('guideMessages').append(chatBubble(chat.buyer, message));
    $('guideThreads').onclick = showChats;
    $('guideThreads').disabled = !declined;
    if (chat.typing) {
      showNpcTyping($('guideMessages'));
      return;
    }
    if (declined) {
      $('guideThreads').classList.add('guide-target');
      return;
    }
    const tools = $('guideTools');
    if (sold) {
      $('leaveGuidePractice').hidden = true;
      tools.innerHTML = '<p>Продано за ' + money(chat.bid) + ' · результат <b class="pos">' + signed(chat.bid - target.price) +
        '</b></p><button class="primary" id="guideThanks">Спасибо</button>';
      $('guideThanks').onclick = finishGuidePractice;
      return;
    }
    tools.innerHTML = '<p>Результат при согласии · ' + signed(chat.bid - target.price) +
      '</p><button class="primary" id="guideAccept">Согласен на ' + money(chat.bid) + '</button>' +
      '<button id="guideCounter">Предложить свою цену</button><button disabled>Отказаться</button><div id="guideForm"></div>';
    $('guideAccept').disabled = first;
    $('guideAccept').onclick = () => {
      if (first) return;
      chat.messages.push({me: true, text: 'Хорошо, договорились.'});
      waitForGuideBuyer(chat, () => {
        chat.messages.push({me: false, text: 'Спасибо, забираю машину!'});
        chat.status = 'sold';
        balance += chat.bid;
        purchased = false;
        gameSound.play('sale');
      });
    };
    $('guideCounter').disabled = Boolean(chat.agreed);
    $('guideCounter').onclick = () => showCounterOffer(chat, first);
  }

  function waitForGuideBuyer(chat, respond) {
    chat.typing = true;
    showConversation(chat);
    buyerReplyTimer = setTimeout(() => {
      chat.typing = false;
      respond();
      showConversation(chat);
    }, npcTypingDelay());
  }

  function showCounterOffer(chat, first) {
    $('guideForm').innerHTML = '<label>Моя цена, ₽ <input id="guideAmount" inputmode="numeric" aria-describedby="guideOfferHint"></label>' +
      '<p id="guideOfferHint">Предложи больше ставки покупателя, но не выше цены объявления.</p>' +
      '<button class="primary" id="guideSend">Отправить предложение</button>';
    const input = $('guideAmount');
    input.value = String(listingPrice);
    function checkOffer() {
      const price = readPrice('guideAmount');
      const valid = price > chat.bid && price <= listingPrice;
      input.setAttribute('aria-invalid', String(!valid));
      $('guideSend').disabled = !valid;
      return valid ? price : null;
    }
    input.oninput = checkOffer;
    checkOffer();
    input.focus();
    $('guideSend').onclick = () => {
      const price = checkOffer();
      if (price === null) return;
      chat.messages.push({me: true, text: 'Моя цена — ' + money(price) + '. Устроит?'});
      waitForGuideBuyer(chat, () => {
        if (first && chat.raised) {
          chat.status = 'declined';
          chat.messages.push({me: false, text: 'За такую сумму пока не готов взять. Удачи с продажей!'});
        } else if (first) {
          chat.bid += Math.ceil((price - chat.bid) / 2);
          chat.offer.bid = chat.bid;
          chat.raised = true;
          chat.messages.push({me: false, text: 'Могу немного добавить. За ' + money(chat.bid) + ' договоримся?'});
        } else {
          chat.bid = price;
          chat.offer.bid = price;
          chat.agreed = true;
          chat.messages.push({me: false, text: 'Хорошо, эта цена меня устраивает.'});
        }
      });
    };
  }
}

function finishGuidePractice() {
  closeGuide?.();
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
