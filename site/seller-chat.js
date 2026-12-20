'use strict';

const sellerLabels = {
  new: 'Ждёт предложения', waiting: 'Предложение отправлено', negotiating: 'Торг открыт', final: 'Окончательная цена',
  agreed: 'Цена согласована', refused: 'Продавец завершил торг', rejected: 'Вы отказались',
  expired: 'Объявление истекло', purchased: 'Машина куплена'
};
let sellerDraft = null;

function listingPriceMarkup(asking, price) {
  return price < asking ? '<span class="discount-price"><del>' + money(asking) +
    '</del><strong>' + money(price) + '</strong></span>' : money(price);
}

function presenceText(lastOnline, now = marketNow()) {
  if (lastOnline === null) return 'В сети';
  const minutes = Math.max(1, Math.floor((now - lastOnline) / 60000));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (minutes === 1) return 'Был в сети минуту назад';
  const time = hours ? hours + ' ч' + (rest ? ' ' + rest + ' мин' : '') : minutes + ' мин';
  return 'Был в сети ' + time + ' назад';
}

function renderSellerTiming(now) {
  for (const label of document.querySelectorAll('[data-seller-id]')) {
    const id = label.dataset.sellerId;
    const value = presenceText(sellerLastOnline(state.seed, id, sellerChat(state, id), now), now);
    if (label.textContent !== value) label.textContent = value;
  }
  const purchase = $('sellerPurchase');
  if (purchase) {
    const shortfall = Number(purchase.dataset.price) - state.balance;
    const note = $('sellerPurchaseFunds');
    purchase.disabled = shortfall > 0;
    note.hidden = !purchase.disabled;
    if (!note.hidden) {
      const text = 'Для покупки не хватает ' + money(shortfall) + '.';
      if (note.textContent !== text) note.textContent = text;
    }
  }
  const waiting = $('sellerWaiting');
  if (!waiting) return;
  const thread = sellerChat(state, threadId);
  const live = thread && sellerStatus(thread) === 'waiting' && thread.pendingOffer;
  const online = live && sellerLastOnline(state.seed, thread.id, thread, now) === null;
  $('sellerTyping').hidden = !(online && npcIsTyping(thread.pendingOffer, now));
  waiting.hidden = !live || online;
}

function sellerShortcut(car) {
  const seller = sellerName(state.seed, car.id);
  const panel = document.createElement('div');
  panel.className = 'seller-shortcut';
  const online = document.createElement('small');
  online.className = 'seller-online';
  const lastOnline = sellerLastOnline(state.seed, car.id, sellerChat(state, car.id));
  online.dataset.sellerId = car.id;
  online.textContent = presenceText(lastOnline);
  const contact = document.createElement('span');
  contact.className = 'seller-contact';
  contact.textContent = seller;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'seller-chat-icon';
  button.setAttribute('aria-label', 'Открыть чат: ' + seller + ' · ' + modelTitle(car.name));
  button.title = button.getAttribute('aria-label');
  const icon = document.createElement('span');
  icon.className = 'chat-balloon';
  icon.setAttribute('aria-hidden', 'true');
  button.append(icon);
  button.onclick = () => openMarketConversation(car);
  panel.append(contact, online, button);
  return panel;
}

function openMarketConversation(car) {
  if (busy) return;
  if (!car.id.startsWith(slot() + '-')) {
    go('market', true);
    $('notice').textContent = 'Подборка обновилась.';
    return;
  }
  const existing = sellerChat(state, car.id);
  go('chat');
  if (!existing) sellerDraft = sellerChatDraft(state.seed, car);
  selectSellerChat(car.id);
}

function openListingFromSeller(thread) {
  const car = available().find(listing => listing.id === thread.id);
  if (!car) {
    render();
    $('notice').textContent = 'Объявление больше недоступно.';
    return;
  }
  const scroll = window.scrollY;
  go('market');
  marketBand = car.band;
  selected = car;
  listingReturn = {threadId: thread.id, draft: !sellerChat(state, thread.id), scroll};
  render();
}

function selectSellerChat(id) {
  threadId = id;
  $('notice').textContent = '';
  render();
  markVisibleChatRead();
  window.scrollTo(0, 0);
}

async function sellerChatAction(action, thread, price) {
  if (busy) return;
  busy = true;
  try {
    const {profile} = await play(action, {id: thread.id, revision: thread.revision, price});
    setGameProfile(profile);
    if (sellerDraft?.id === thread.id && sellerChat(state, thread.id)) sellerDraft = null;
    if (action === 'removeSellerChat') go('chat');
    else {
      $('notice').textContent = '';
      render();
    }
  } catch (error) {
    await recover(error);
    if (sellerChat(state, thread.id)) sellerDraft = null;
  } finally { busy = false; }
}

function sellerThreadButton(thread) {
  const button = document.createElement('button');
  button.className = 'thread';
  button.classList.toggle('thread-unread', Boolean(thread.unread));
  const title = document.createElement('b');
  title.textContent = thread.seller + ' · ' + thread.model;
  const subtitle = document.createElement('small');
  const status = sellerStatus(thread);
  subtitle.textContent = (thread.unread ? 'Новое · ' : '') + 'Продавец · ' + sellerLabels[status] +
    (status === 'agreed' ? ' · ' + money(thread.agreedPrice) : '');
  button.append(title, subtitle);
  button.onclick = () => selectSellerChat(thread.id);
  return button;
}

function sellerBidForm(container, thread, accept, decline) {
  const form = document.createElement('form');
  form.innerHTML = '<label>Моя цена, ₽ <input inputmode="numeric" id="sellerBidAmount" autocomplete="off"></label>' +
    '<p class="muted seller-bid-hint"><span id="sellerBidHint"></span><span id="sellerOriginalPrice"></span></p>' +
    '<div class="seller-bid-buttons"><button class="primary" type="submit">Отправить предложение</button></div>';
  if (decline) decline.before(form);
  else container.append(form);
  const input = form.querySelector('input');
  const send = form.querySelector('button');
  if (accept) send.after(accept);
  const {min, max} = sellerBidBounds(thread);
  $('sellerBidHint').textContent = 'Диапазон предложения · ' + money(min) + ' – ' + money(max);
  $('sellerOriginalPrice').textContent = 'Цена без торга · ' + money(thread.askingPrice);
  const value = () => {
    const digits = input.value.replace(/\s/g, '').replace(/₽$/, '');
    return /^\d+$/.test(digits) ? Number(digits) : NaN;
  };
  const check = () => {
    const price = value();
    send.disabled = !Number.isSafeInteger(price) || price < min || price > max;
    input.setAttribute('aria-invalid', String(Boolean(input.value.trim()) && send.disabled));
  };
  input.oninput = check;
  form.onsubmit = event => {
    event.preventDefault();
    if (!send.disabled) sellerChatAction('sellerBid', thread, value());
  };
  check();
  input.focus();
}

function sellerPurchaseButton(controls, thread, status) {
  const agreed = status === 'agreed';
  const price = agreed ? thread.agreedPrice : thread.counterPrice;
  const button = addPremiumButton(controls, 'Купить за ', () =>
    buy({id: thread.id, name: thread.model}, price, 'chat', agreed ? undefined : thread.revision));
  button.id = 'sellerPurchase';
  button.className = 'purchase-action seller-purchase';
  button.dataset.price = price;
  const amount = document.createElement('span');
  amount.textContent = money(price);
  button.append(amount);
  const note = document.createElement('p');
  note.id = 'sellerPurchaseFunds';
  note.className = 'muted';
  controls.append(note);
  renderSellerTiming(marketNow());
  return button;
}

function drawSellerThread(thread) {
  const status = sellerStatus(thread);
  const car = visibleOffers(state.seed, thread.period).find(listing => listing.id === thread.id);
  const active = thread.period === slot() && status !== 'purchased' && car;
  drawConversation(thread.id, thread.seller, thread.model, status === 'waiting' ? '' : sellerLabels[status],
    car && listingPhoto(car, state.seed),
    active ? () => openListingFromSeller(thread) : null);
  if (active) {
    const presence = $('chatPresence');
    const lastOnline = sellerLastOnline(state.seed, thread.id, thread);
    presence.dataset.sellerId = thread.id;
    presence.textContent = presenceText(lastOnline);
    presence.hidden = false;
  }
  for (const message of thread.messages) $('messages').append(chatBubble(thread.seller, message));
  const tools = $('tools');
  const controls = document.createElement('div');
  tools.append(controls);
  if (!thread.hidden && sellerChatStarted(thread) && removableSellerStatuses.has(status)) {
    const remove = addPremiumButton(tools, 'Удалить чат', () => sellerChatAction('removeSellerChat', thread));
    remove.id = 'removeSellerChat';
  }
  if (status === 'waiting') {
    const waiting = document.createElement('p');
    waiting.className = 'muted';
    waiting.id = 'sellerWaiting';
    waiting.setAttribute('role', 'status');
    waiting.textContent = 'Продавец не в сети, ждем его ответа.';
    $('messages').append(waiting);
    $('messages').append(npcTypingLabel('p', 'sellerTyping'));
    renderSellerTiming(marketNow());
    return;
  }
  if (status === 'agreed') {
    sellerPurchaseButton(controls, thread, status);
    return;
  }
  if (status === 'purchased') {
    controls.textContent = 'Куплено за ' + money(thread.purchasePrice) + '.';
    return;
  }
  let accept, decline;
  if (status === 'negotiating' || status === 'final') {
    accept = sellerPurchaseButton(controls, thread, status);
  }
  if (status === 'new' || status === 'negotiating') {
    const bargain = addPremiumButton(controls, 'Поторговаться', () => {
      bargain.hidden = true;
      sellerBidForm(controls, thread, accept, decline);
    });
    bargain.className = 'primary';
  }
  if (accept) {
    decline = addPremiumButton(controls, 'Отказаться', () => sellerChatAction('rejectSellerOffer', thread));
  }
}
