function readPrice(id) {
  const value = $(id).value.trim();
  return /^\d{1,15}$/.test(value) && Number(value) > 0 ? Number(value) : 0;
}
function signed(n) { return (n > 0 ? '+' : '') + money(n); }
async function garageAction(action, args) {
  if (busy) return;
  busy = true;
  try {
    const response = await play(action, args);
    setGameProfile(response.profile, action === 'instantBuyout' ? 'sale' : undefined);
    go('garage');
    $('notice').textContent = response.result;
  } catch (e) {
    await recover(e, 'garage');
  } finally { busy = false; }
}
function publish(id, price) {
  return garageAction('publish', {id, price});
}
function priceForecast(car, price) {
  if (!price) return ['—','—'];
  const range = waitRange(car, price);
  if (!range) return ['Покупатели не пишут','0%'];
  const sample = {mean:car.mean, ad:{price, seed:72319, first:0, interval:1, closed:-1}};
  let total = 0;
  for (let round=0; round<1024; round++) {
    total += probability(price, currentOffer(sample, round), price);
  }
  const minutes = seconds => (seconds/60).toLocaleString('ru-RU',{maximumFractionDigits:1});
  const chance = total/1024;
  const percent = chance === 0 || chance === 100 ? chance+'%' :
    '≈ '+chance.toLocaleString('ru-RU',{maximumFractionDigits:1})+'%';
  return [minutes(range.min)+'–'+minutes(range.max)+' мин', percent];
}
function showForecast(car) {
  ($('publish').closest('.trade-sale-buttons') || $('publish')).insertAdjacentHTML('beforebegin','<div class="forecast"><div><small>Ожидание покупателя</small><strong id="waitTime"></strong></div><div><small>Шанс продажи по этой цене</small><strong id="saleChance"></strong></div></div>');
  const update = () => {
    const price = readPrice('ask');
    const [wait, chance] = priceForecast(car, price);
    $('waitTime').textContent = wait;
    $('saleChance').textContent = chance;
    $('publish').disabled = !price;
  };
  $('ask').oninput = update;
  update();
}
function tradePanel(car) {
  const area = $('actions');
  area.className = '';
  if (!car.ad) {
    area.innerHTML = '<label>Цена продажи, ₽ <input id="ask" inputmode="numeric"></label><button class="primary" id="publish">Выставить на рынок</button>';
    $('ask').value = car.mean;
    showForecast(car);
    $('publish').onclick = () => publish(car.id, readPrice('ask'));
    return;
  }
  area.innerHTML='<div class="pair">Цена объявления <b>'+money(car.ad.price)+'</b></div><p>Покупатели пишут во вкладку «Чат».</p><button id="inbox">Открыть чат</button>';
  if (!car.ad.interval) area.querySelector('p').textContent='Наценка выше 50%. По этой цене покупатели не пишут.';
  area.insertAdjacentHTML('beforeend','<label>Новая цена, ₽ <input id="ask" inputmode="numeric"></label><div class="trade-sale-buttons"><button id="publish">Изменить цену</button></div>');
  $('ask').value=car.ad.price;
  showForecast(car);
  $('publish').onclick=()=>publish(car.id,readPrice('ask'));
  $('inbox').onclick=()=>go('chat', true);
  const remove = document.createElement('button');
  remove.textContent = 'Снять с авторынка';
  remove.onclick = () => garageAction('unpublish', {id:car.id});
  area.querySelector('.trade-sale-buttons').append(remove);
}
let threadId=null;
function chatBadge(){const n=state.chats.filter(c=>c.unread).length;$('chat').textContent=n?'Чат · '+n:'Чат'}
let refreshing = false;
let refreshPending = false;
let nextRefreshAt = 0;
let nextTimeUpdate = performance.now() + 45000;
async function refreshChats(force = false) {
  if (!state || guideNavigation) return;
  refreshPending ||= force;
  const now = Date.now();
  if (busy || refreshing || document.hidden || performance.now() < nextRefreshAt) return;
  const due = state.cars.some(car => arrivals(car, now));
  const timeUpdate = serverMode && tracksGameTime() && performance.now() >= nextTimeUpdate;
  if (!due && !refreshPending && !timeUpdate) return;
  if (timeUpdate) nextTimeUpdate = performance.now() + 45000;

  const redraw = refreshPending;
  refreshPending = false;
  refreshing = true;
  try {
    const previous = state;
    const fresh = await saved();
    if (busy || guideNavigation || state !== previous) {
      refreshPending ||= redraw;
      return;
    }
    const before = previous.chats.find(chat => chat.id === threadId);
    setGameProfile(fresh);
    const seasonChanged = previous.seasonNumber !== state.seasonNumber;
    if (seasonChanged) {
      selected = null;
      threadId = null;
      confirming = false;
      buyoutChoice = null;
      if ($('marketPublishDialog').open) $('marketPublishDialog').close();
      if (page === 'playerMarket' && hasVip()) loadPlayerMarket();
      if (page === 'leaders') loadLeaderboard();
      if (page === 'profile') loadPlayerProfile();
      $('notice').textContent = 'Начался сезон ' + (seasonClock?.number ?? state.seasonNumber) + '.';
    }
    const vipChanged = hasVip(previous.premiumView) !== hasVip() ||
      previous.premiumView?.until !== state.premiumView?.until ||
      previous.premiumView?.renewal !== state.premiumView?.renewal ||
      previous.premiumView?.renewalPending !== state.premiumView?.renewalPending ||
      previous.premiumView?.renewalCanEnable !== state.premiumView?.renewalCanEnable ||
      previous.premiumView?.renewalRestorePending !== state.premiumView?.renewalRestorePending ||
      previous.premiumView?.renewalRefundPending !== state.premiumView?.renewalRefundPending ||
      previous.premiumView?.renewalAwaitingFirst !== state.premiumView?.renewalAwaitingFirst ||
      previous.premiumView?.oneTimeAvailable !== state.premiumView?.oneTimeAvailable ||
      previous.premiumView?.recurringAvailable !== state.premiumView?.recurringAvailable;
    if (vipChanged) {
      buyoutChoice = null;
      if (!hasVip() && $('marketPublishDialog').open) $('marketPublishDialog').close();
      if ($('vipDialog').open) renderVipDialog();
      if (page === 'playerMarket' && hasVip()) loadPlayerMarket();
      if (page === 'profile' && hasVip()) loadPlayerProfile();
    }
    const after = state.chats.find(chat => chat.id === threadId);
    const offerChanged = before?.status !== after?.status || before?.offer?.bid !== after?.offer?.bid;
    const oldSelection = selected;
    if (selected) {
      const owned = state.cars.find(car => car.id === selected.id);
      if (owned || page === 'garage' || selected.ad || state.sold?.includes(selected.id)) {
        selected = owned ?? null;
        if (!selected || !previous.cars.some(car => car.id === owned?.id)) confirming = false;
      }
    }
    const garageChanged = previous.cars.length !== state.cars.length || state.cars.some((car, index) => {
      const prior = previous.cars[index];
      return !prior || car.id !== prior.id || car.ad?.price !== prior.ad?.price || car.marketId !== prior.marketId;
    });
    const salesChanged = page === 'garage' && !selected &&
      previous.seasonAnalytics?.sales !== state.seasonAnalytics?.sales;
    const visibleGarageChanged = garageChanged && !selected && ['garage', 'profile', 'market'].includes(page);
    const profileMedalChanged = page === 'profile' && hasPlatinumIndex(previous) !== hasPlatinumIndex(state);
    if (seasonChanged || vipChanged || salesChanged || visibleGarageChanged || profileMedalChanged || (oldSelection && !selected) ||
        (page === 'chat' && (!threadId || offerChanged)) ||
        (redraw && !document.querySelector('input:focus'))) {
      render();
    } else {
      chatBadge();
      $('cash').textContent = money(state.balance);
      if ($('playedTime')) $('playedTime').textContent = formatPlayTime(state.playedMs);
      $('garage').textContent = 'Гараж · ' + state.cars.length;
    }
  } catch (error) {
    if (!guideNavigation) $('notice').textContent = error.message;
    nextRefreshAt = performance.now() + 10000;
    refreshPending ||= redraw;
  } finally {
    if (serverMode) nextRefreshAt = Math.max(nextRefreshAt, performance.now() + 2000);
    refreshing = false;
  }
}
async function chatAction(action, args) {
  if (busy) return;
  busy = true;
  try {
    const wasOpen = action === 'reply' && state.chats.some(chat => chat.id === args.id && chat.status === 'open');
    const {profile} = await play(action, args);
    const sold = wasOpen && profile.chats.some(chat => chat.id === args.id && chat.status === 'sold');
    setGameProfile(profile, sold ? 'sale' : undefined);
    render();
  } catch (error) {
    await recover(error);
  } finally { busy = false; }
}
function selectChat(id) {
  threadId = id;
  return chatAction('readChat', {id});
}
function refuse(id) {
  return chatAction('refuse', {id});
}
function reply(id, price, bid) {
  return chatAction('reply', {id, price, bid});
}
const femaleBuyers = new Set(['Наталья', 'Ольга', 'Ирина']);
function dialogueText(buyer, message) {
  if (message.me || !femaleBuyers.has(buyer)) return message.text;
  return message.text
    .replace('Добрый день! Увидел объявление', 'Добрый день! Увидела объявление')
    .replace('. Готов предложить ', '. Готова предложить ')
    .replace('За такую сумму пока не готов взять.', 'За такую сумму пока не готова взять.');
}
function chatBubble(buyer, message) {
  const bubble = document.createElement('div');
  bubble.className = 'bubble' + (message.me ? ' mine' : '');
  const who = document.createElement('small');
  who.textContent = message.me ? 'Вы' : buyer;
  bubble.append(who, document.createTextNode(dialogueText(buyer, message)));
  return bubble;
}
function chatThreadButton(row) {
  const button = document.createElement('button');
  button.className = 'thread';
  button.innerHTML = '<b>' + row.buyer + ' · ' + row.model.replace(/^Ford Escort, /, modelTitle('Ford Escort')+', ') +
    '</b><small>' + (row.unread?'Новое · ':'') + labels[row.status] + (row.status==='open'?' · '+money(row.offer.bid):'') + '</small>';
  return button;
}
function drawChat(){
  const screen=$('screen'),t=state.chats.find(c=>c.id===threadId);
  if(!t){
    threadId=null;screen.innerHTML='<h1>Чат</h1>';
    const expired = state.chats.filter(row => row.status === 'expired').length;
    if (expired) {
      const clear = document.createElement('button');
      clear.textContent = 'Удалить истёкшие предложения · ' + expired;
      clear.onclick = async () => {
        if (busy) return;
        busy = true;
        try {
          const result = await play('removeExpiredChats', {});
          setGameProfile(result.profile);
          render();
          $('notice').textContent = 'Удалено истёкших предложений: ' + fmt(result.result);
        } catch (error) {
          await recover(error);
        } finally { busy = false; }
      };
      screen.append(clear);
    }
    if(!state.chats.length)screen.insertAdjacentHTML('beforeend','<p>Пока нет сообщений. Выставь машину из гаража — здесь появится первый покупатель.</p>');
    for(const row of state.chats.slice().reverse()){
      const btn = chatThreadButton(row);
      screen.append(btn);btn.onclick=()=>selectChat(row.id)
    }
    return;
  }
  screen.innerHTML='<article class="detail"><button id="threads">← Все диалоги</button><h2>'+t.buyer+'</h2><p>'+t.model.replace(/^Ford Escort, /, modelTitle('Ford Escort')+', ')+' · '+labels[t.status]+'</p><div id="messages"></div><div class="chat-tools" id="tools"></div></article>';
  $('threads').onclick=()=>go('chat');
  for (const message of t.messages) $('messages').append(chatBubble(t.buyer, message));
  const tools=$('tools');
  if(t.status!=='open'){
    if(t.status==='sold')tools.innerHTML='<p>Продано за '+money(t.sale)+' · результат '+signed(t.profit)+'</p>';
    tools.insertAdjacentHTML('beforeend','<button id="removeChat">Удалить чат</button>');
    $('removeChat').onclick=()=>chatAction('removeChat', {id:t.id});
    return;
  }
  const car=state.cars.find(c=>c.id===t.car);
  tools.innerHTML='<p>Результат при согласии · '+signed(t.offer.bid-car.price)+'</p><button class="primary" id="accept">Согласен на '+money(t.offer.bid)+'</button> <button id="counter">Предложить свою цену</button> <button id="refuse">Отказаться</button><div id="form"></div>';
  if(t.raised && t.lastPrice){
    const insist=document.createElement('button');
    insist.textContent='Настаивать на '+money(t.lastPrice);
    tools.append(insist);
    insist.onclick=()=>reply(t.id,t.lastPrice,t.offer.bid);
  }
  $('refuse').onclick=()=>refuse(t.id);
  $('accept').onclick=()=>reply(t.id,null,t.offer.bid);
  $('counter').onclick=()=>{
    $('form').innerHTML='<label>Моя цена, ₽ <input id="amount" inputmode="numeric"></label><p>Шанс покупки по вашей цене · <b id="odds"></b></p><button class="primary" id="send">Отправить предложение</button>';
    $('amount').value=car.ad.price;
    const update=()=>{const x=readPrice('amount');$('odds').textContent=x?probability(x,t.offer,car.ad.price).toLocaleString('ru-RU')+'%':'—';$('send').disabled=!x};
    $('amount').oninput=update;update();$('amount').focus();$('send').onclick=()=>reply(t.id,readPrice('amount'),t.offer.bid);
  };
}
