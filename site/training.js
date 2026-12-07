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
