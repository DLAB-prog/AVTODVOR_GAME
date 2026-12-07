const localTestPanel = location.protocol === 'file:';

function parseTestBalance(input) {
  const digits = input.trim().replace(/\s/g, '');
  return /^\d{1,15}$/.test(digits) ? Number(digits) : null;
}

function drawTestPanel() {
  $('screen').innerHTML = `
    <article class="detail">
      <h1>Тестовая панель</h1>
      <p>Текущий баланс — <b>${money(state.balance)}</b></p>
      <form id="testBalanceForm">
        <label for="testBalance">Новый баланс, ₽</label>
        <input id="testBalance" inputmode="numeric" autocomplete="off" value="${state.balance}" required>
        <div class="bar">
          <button type="submit" class="primary">Установить баланс</button>
          <button type="button" id="resetTestBalance">Вернуть ${money(startingBalance)}</button>
        </div>
      </form>
    </article>`;
  $('testBalanceForm').onsubmit = event => {
    event.preventDefault();
    const amount = parseTestBalance($('testBalance').value);
    if (amount === null) {
      $('notice').textContent = 'Введи целую сумму от 0 до 999 999 999 999 999 ₽.';
      $('testBalance').focus();
      return;
    }
    updateTestBalance(amount);
  };
  $('resetTestBalance').onclick = () => updateTestBalance(startingBalance);
}

async function updateTestBalance(amount) {
  if (!localTestPanel || busy) return;
  busy = true;
  try {
    setGameProfile(await saved(profile => { profile.balance = amount; }));
    render();
    $('notice').textContent = 'Баланс установлен · '+money(amount);
  } catch (error) {
    $('notice').textContent = error.message;
  } finally { busy = false; }
}
