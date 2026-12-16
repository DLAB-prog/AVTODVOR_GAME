const firstRunSteps = [
  ['Найди выгодную машину', 'На «Авторынке» сравни цену объявления со средней оценкой. Если просят 90 000 ₽ при средней цене 100 000 ₽, разница в 10 000 ₽ — возможная прибыль.'],
  ['Выставь машину на продажу', 'Открой купленную машину в гараже и укажи цену объявления. Перед публикацией игра покажет примерное время ожидания и шанс продажи.'],
  ['Договорись с покупателем', 'Когда появится предложение, открой вкладку «Чат». Прими цену, предложи свою или откажись от сделки.'],
  ['Следи за сезоном', 'Открой «Профиль», чтобы увидеть свой прогресс и время до конца сезона. Памятка «Как играть» всегда доступна вверху.']
];

async function showFirstRunGuide() {
  if (state.firstRunGuideSeen) return;
  try {
    const {result: showGuide} = await play('claimFirstRunGuide', {}, AbortSignal.timeout(5000));
    if (!showGuide) return;
  } catch {
    // A guide request failure must not stop the game from loading.
    return;
  }

  const dialog = $('firstRunGuide');
  const title = $('firstRunGuideTitle');
  const previous = $('prevFirstRunGuide');
  const next = $('nextFirstRunGuide');
  let step = 0;
  function showStep() {
    const [heading, text] = firstRunSteps[step];
    $('firstRunGuideStep').textContent = 'Шаг ' + (step + 1) + ' из ' + firstRunSteps.length;
    title.textContent = heading;
    $('firstRunGuideText').textContent = text;
    previous.hidden = step === 0;
    next.textContent = step === firstRunSteps.length - 1 ? 'Начать играть' : 'Далее';
    if (dialog.open) title.focus();
  }

  $('skipFirstRunGuide').onclick = () => dialog.close();
  previous.onclick = () => {
    step--;
    showStep();
  };
  next.onclick = () => {
    if (step === firstRunSteps.length - 1) {
      dialog.close();
      return;
    }
    step++;
    showStep();
  };
  dialog.addEventListener('close', updateTelegramBackButton, {once: true});
  showStep();
  dialog.showModal();
  title.focus();
  updateTelegramBackButton();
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
