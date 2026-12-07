'use strict';

const {createHmac, timingSafeEqual} = require('node:crypto');

function telegramProfile(initData, token) {
  if (typeof initData !== 'string' || !initData || initData.length > 16384) return null;
  const fields = new URLSearchParams(initData);
  const keys = [...fields.keys()];
  if (new Set(keys).size !== keys.length) return null;
  const hash = fields.get('hash');
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return null;

  fields.delete('hash');
  fields.sort();
  const data = [...fields].map(([key, value]) => `${key}=${value}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  const expected = createHmac('sha256', secret).update(data).digest();
  if (!timingSafeEqual(expected, Buffer.from(hash, 'hex'))) return null;

  const stamp = fields.get('auth_date');
  const now = Math.floor(Date.now() / 1000);
  if (!/^\d{1,12}$/.test(stamp ?? '') || Number(stamp) > now + 60 || now - Number(stamp) > 86400) return null;

  try {
    const user = JSON.parse(fields.get('user'));
    if (!Number.isSafeInteger(user.id) || user.id < 1) return null;
    const name = [user.first_name, user.last_name]
      .filter(value => typeof value === 'string').join(' ').trim().slice(0, 100);
    const username = typeof user.username === 'string' && /^[A-Za-z0-9_]{1,32}$/.test(user.username)
      ? user.username : '';
    let photo = '';
    if (typeof user.photo_url === 'string' && user.photo_url.length < 2048) {
      const url = URL.parse(user.photo_url);
      if (url?.protocol === 'https:' && url.hostname === 't.me' && url.pathname.startsWith('/i/userpic/')) {
        photo = url.href;
      }
    }
    return {id: `telegram:${user.id}`, identity: {name, username, photo}, authDate: Number(stamp)};
  } catch {
    return null;
  }
}

module.exports = {telegramProfile};
