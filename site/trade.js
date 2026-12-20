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
  const sample = {mean:car.mean, ad:{price, seed:72319}};
  let total = 0;
  for (let round=0; round<1024; round++) {
    total += probability(price, buyerOfferForRound(sample, round), price);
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
function chatBadge() {
  const buyers = state.chats.filter(chat => chat.unread).length;
  const sellers = (state.purchaseChats ?? []).filter(chat => chat.unread && !chat.hidden && sellerChatStarted(chat)).length;
  const count = buyers + sellers;
  $('chat').textContent = count ? 'Чат · ' + count : 'Чат';
}
let refreshing = false;
let readingChat = false;
let nextChatReadAt = 0;
let refreshPending = false;
let nextRefreshAt = 0;
let nextTimeUpdate = performance.now() + 45000;
async function refreshChats(force = false) {
  if (!state || guideNavigation) return;
  refreshPending ||= force;
  const now = marketNow();
  if (busy || refreshing || readingChat || document.hidden || performance.now() < nextRefreshAt) return;
  const due = state.cars.some(car => arrivals(car, now));
  const buyerDue = state.chats.some(chat => chat.status === 'open' && (chat.pendingReply?.due ?? chat.expiresAt) <= now);
  const sellerDue = (state.purchaseChats ?? []).some(chat =>
    chat.status === 'waiting' && chat.pendingOffer?.due <= now);
  const timeUpdate = serverMode && tracksGameTime() && performance.now() >= nextTimeUpdate;
  if (!due && !buyerDue && !sellerDue && !refreshPending && !timeUpdate) return;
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
    const refreshedSale = before?.status === 'open' && fresh.chats.some(chat => chat.id === threadId && chat.status === 'sold');
    const previousSeller = sellerChat(previous, threadId);
    const previousDiscounts = (previous.purchaseChats ?? []).filter(chat => sellerStatus(chat) === 'agreed');

    setGameProfile(fresh, refreshedSale ? 'sale' : undefined);
    const seasonChanged = previous.seasonNumber !== state.seasonNumber;
    if (seasonChanged) {
      selected = null;
      threadId = null;
      sellerDraft = null;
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
    const nextSeller = sellerChat(state, threadId);
    const sellerChanged = previousSeller?.revision !== nextSeller?.revision || previousSeller?.status !== nextSeller?.status ||
      previousSeller?.messages.length !== nextSeller?.messages.length ||
      (nextSeller?.status === 'agreed' && previous.balance !== state.balance);
    const nextDiscounts = (state.purchaseChats ?? []).filter(chat => sellerStatus(chat) === 'agreed');
    const marketDiscountChanged = page === 'market' && (previousDiscounts.length !== nextDiscounts.length ||
      previousDiscounts.some((chat, n) => chat.id !== nextDiscounts[n].id || chat.agreedPrice !== nextDiscounts[n].agreedPrice));
    const offerChanged = before?.status !== after?.status || before?.offer?.bid !== after?.offer?.bid ||
      before?.pendingReply?.due !== after?.pendingReply?.due || before?.messages.length !== after?.messages.length;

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
    if (marketDiscountChanged) confirming = false;
    if (seasonChanged || vipChanged || marketDiscountChanged || salesChanged || visibleGarageChanged || profileMedalChanged || (oldSelection && !selected) ||
        (page === 'chat' && (!threadId || offerChanged || sellerChanged)) ||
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
  markVisibleChatRead();
}
async function chatAction(action, args) {
  if (busy) return;
  busy = true;
  try {
    const {profile} = await play(action, args);
    setGameProfile(profile);
    render();
  } catch (error) {
    await recover(error);
  } finally { busy = false; }
}
function selectChat(id) {
  threadId = id;
  render();
  markVisibleChatRead();
}
async function markVisibleChatRead() {
  if (page !== 'chat' || !threadId || guideNavigation || document.hidden || busy || refreshing || readingChat ||
      performance.now() < nextChatReadAt || document.querySelector('dialog[open]')) return;
  const chat = state.chats.find(row => row.id === threadId) ?? sellerChat(state, threadId);
  if (!chat?.unread) return;
  readingChat = true;
  const previous = state;
  try {
    const {result} = await play('readChat', {id: chat.id, messageCount: chat.messages.length});
    if (result === true && state === previous) {
      chat.unread = false;
      if (page === 'chat' && !threadId) render();
      else chatBadge();
    } else if (result === false && state === previous) {
      refreshPending = true;
    }
  } catch {
    nextChatReadAt = performance.now() + 5000;
  } finally {
    readingChat = false;
  }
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
    .replace('За такую сумму пока не готов взять.', 'За такую сумму пока не готова взять.')
    .replace('нашёл другой вариант', 'нашла другой вариант')
    .replace('договорился о покупке другой машины', 'договорилась о покупке другой машины');
}
function chatBubble(buyer, message) {
  const bubble = document.createElement('div');
  bubble.className = 'bubble' + (message.me ? ' mine' : '');
  const who = document.createElement('small');
  who.textContent = message.me ? 'Вы' : buyer;
  bubble.append(who, document.createTextNode(dialogueText(buyer, message)));
  return bubble;
}
function npcTypingLabel(tag, id) {
  const label = document.createElement(tag);
  label.className = 'npc-typing';
  if (id) {
    label.id = id;
    label.setAttribute('role', 'status');
  }
  label.innerHTML = 'печатает <span aria-hidden="true">...</span>';
  label.hidden = true;
  return label;
}
function showNpcTyping(messages) {
  const label = npcTypingLabel('p');
  label.hidden = false;
  label.setAttribute('role', 'status');
  messages.append(label);
}
function buyerModel(thread) {
  return thread.model.replace(/^Ford Escort, /, modelTitle('Ford Escort') + ', ');
}
function buyerPhoto(thread, car) {
  if (car) return listingPhoto(car, state.seed);
  if (thread.photo) return thread.photo;
  const marketId = /^(\d+)-\d+-\d+-v12$/.exec(thread.car);
  const listing = marketId && visibleOffers(state.seed, Number(marketId[1])).find(car => car.id === thread.car);
  if (listing) return listingPhoto(listing, state.seed);
  const name = thread.model.replace(/, \d{4}$/, '');
  return catalogPictures(name === modelTitle('Ford Escort') ? 'Ford Escort' : name).files[0];
}
const conversationAvatarColors = [
  ['#04e061', '#10271b'], ['#2461c4', '#fff'], ['#4bb8f4', '#142635'],
  ['#ff4053', '#241014'], ['#ff789a', '#311522'], ['#ffcc38', '#2e2105'],
  ['#ff952e', '#301a07'], ['#7956ba', '#fff'], ['#b79ae9', '#251735'],
  ['#12b8b2', '#0b2a29'], ['#75dfb7', '#183327'], ['#47515d', '#fff']
];

function drawConversation(id, name, model, status, filename, openListing) {
  $('screen').innerHTML = '<article class="detail chat-detail"><div class="chat-heading">' +
    '<button id="threads" type="button" aria-label="Все диалоги" title="Все диалоги">←</button>' +
    '<span class="chat-avatar" aria-hidden="true"></span>' +
    '<div><h2 id="chatName"></h2><small id="chatPresence" hidden></small></div></div>' +
    '<button class="chat-listing" id="chatListing" type="button"><span></span></button>' +
    '<p class="muted chat-status" id="chatStatus"></p><div id="messages"></div>' +
    '<div class="chat-tools" id="tools"></div></article>';
  $('threads').onclick = () => go('chat');
  $('chatName').textContent = name;
  $('chatStatus').textContent = status;
  $('chatStatus').hidden = !status;
  let avatarSeed = state.seed;
  for (const char of id) avatarSeed = Math.imul(avatarSeed ^ char.codePointAt(0), 16777619);
  const [background, foreground] = conversationAvatarColors[(avatarSeed >>> 0) % conversationAvatarColors.length];
  const avatar = $('screen').querySelector('.chat-avatar');
  avatar.textContent = [...name.trim()][0]?.toLocaleUpperCase('ru-RU') ?? '';
  avatar.style.backgroundColor = background;
  avatar.style.color = foreground;
  const listing = $('chatListing');
  listing.querySelector('span').textContent = model;
  listing.disabled = !openListing;
  listing.onclick = openListing;
  if (filename) {
    const image = document.createElement('img');
    image.src = photoPath(filename);
    image.alt = '';
    listing.append(image);
  }
}
function openBuyerListing(thread) {
  const car = state.cars.find(car => car.id === thread.car && car.ad);
  if (!car) return render();
  const scroll = window.scrollY;
  go('garage');
  selected = car;
  listingReturn = {threadId: thread.id, sale: true, scroll};
  render();
}
function renderBuyerTiming(now) {
  for (const label of document.querySelectorAll('[data-buyer-typing]')) {
    const thread = state.chats.find(chat => chat.id === label.dataset.buyerTyping);
    const typing = thread?.status === 'open' && npcIsTyping(thread.pendingReply, now);
    label.hidden = !typing;
    if (label.nextElementSibling) label.nextElementSibling.hidden = typing;
  }
  const presence = $('chatPresence');
  const thread = presence?.hasAttribute('data-buyer-presence') && state.chats.find(chat => chat.id === threadId);
  if (thread?.status !== 'open') return;
  const car = state.cars.find(car => car.id === thread.car);
  const activity = thread.lastActivityAt ?? (car?.ad && car.ad.first + car.ad.interval * thread.offer.round);
  const online = npcIsTyping(thread.pendingReply, now) || (Number.isFinite(activity) && now - activity < npcIdleMs);
  presence.hidden = !online && !Number.isFinite(activity);
  if (!presence.hidden) {
    const value = presenceText(online ? null : activity, now);
    if (presence.textContent !== value) presence.textContent = value;
  }
}
function chatThreadButton(row) {
  const button = document.createElement('button');
  button.className = 'thread';
  button.classList.toggle('thread-unread', Boolean(row.unread));
  const title = document.createElement('b');
  title.textContent = row.buyer + ' · ' + buyerModel(row);
  const status = document.createElement('small');
  status.textContent = (row.unread ? 'Новое · ' : '') + labels[row.status] +
    (row.status === 'open' ? ' · ' + money(row.offer.bid) : '');
  button.append(title);
  if (row.pendingReply && row.status === 'open') {
    const typing = npcTypingLabel('small');
    typing.dataset.buyerTyping = row.id;
    button.append(typing);
  }
  button.append(status);
  return button;
}
function drawChat(){
  const seller = sellerChat(state, threadId) ?? (sellerDraft?.id === threadId ? sellerDraft : null);
  if (seller) return drawSellerThread(seller);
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
    const sellerThreads = (state.purchaseChats ?? []).filter(chat => !chat.hidden && sellerChatStarted(chat));
    if(!state.chats.length && !sellerThreads.length) {
      screen.insertAdjacentHTML('beforeend','<p>Здесь появятся переписки с продавцами и покупателями.</p>');
    }
    for (const thread of sellerThreads.reverse()) screen.append(sellerThreadButton(thread));
    for(const row of state.chats.slice().reverse()){
      const btn = chatThreadButton(row);
      screen.append(btn);btn.onclick=()=>selectChat(row.id)
    }
    renderBuyerTiming(marketNow());
    return;
  }
  const car = state.cars.find(car => car.id === t.car);
  drawConversation(t.id, t.buyer, buyerModel(t), labels[t.status], buyerPhoto(t, car),
    car?.ad ? () => openBuyerListing(t) : null);
  for (const message of t.messages) $('messages').append(chatBubble(t.buyer, message));
  const tools=$('tools');
  if (t.status === 'open') $('chatPresence').dataset.buyerPresence = '';
  if (t.pendingReply && t.status === 'open') {
    const typing = npcTypingLabel('p', 'buyerTyping');
    typing.dataset.buyerTyping = t.id;
    const waiting = document.createElement('p');
    waiting.className = 'muted';
    waiting.textContent = 'Ждём ответ покупателя…';
    $('messages').append(typing, waiting);
    renderBuyerTiming(marketNow());
    return;
  }
  if(t.status!=='open'){
    if(t.status==='sold')tools.innerHTML='<p>Продано за '+money(t.sale)+' · результат '+signed(t.profit)+'</p>';
    tools.insertAdjacentHTML('beforeend','<button id="removeChat">Удалить чат</button>');
    $('removeChat').onclick=()=>chatAction('removeChat', {id:t.id});
    return;
  }
  renderBuyerTiming(marketNow());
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
