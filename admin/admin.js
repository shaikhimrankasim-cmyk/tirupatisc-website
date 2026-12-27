// Admin पन्ना: दुकान बनाना, code देना, बंद/चालू. ताले database में हैं; यहाँ सिर्फ स्क्रीन है.
(() => {
const DOOR = 'https://shezajpdvtssnckvrqkz.supabase.co/functions/v1/owner-door';
const DUKAN = CFG.url + '/functions/v1/dukan-door';
const URL_ = CFG.url, KEY = CFG.key, $ = i => document.getElementById(i);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const ERR = {
  BAD_LOGIN: 'ID या password गलत है। दोनों देखकर दोबारा भरिए।',
  NET: 'Internet नहीं मिल रहा। Net देखकर दोबारा दबाइए।',
  LOGIN: 'समय पूरा हो गया। दोबारा login कीजिए।',
  NOT_ADMIN: 'यह खाता Admin का नहीं है। दुकान चलाने के लिए tirupatisc.com/dukan खोलिए।',
  NEED_2FA: 'पहले मोबाइल app वाला 6 अंक का code डालिए।',
  BAD_OTP: '6 अंक का code गलत है या पुराना हो गया। App में अभी वाला code देखकर डालिए।',
  BAD_CODE: 'Admin का code गलत है, या उसका समय निकल गया। नया code लेकर डालिए।',
  USER_EXISTS: 'यह ID पहले से किसी खाते में है। दूसरा मोबाइल नंबर या नाम लिखिए।',
  BAD_INPUT: 'ID कम से कम 4 अक्षर और password कम से कम 10 अक्षर का भरिए।',
  SAME: 'दोनों password एक जैसे नहीं हैं। दोबारा भरिए।',
  WEAK: 'यह password कमज़ोर है। अक्षर और अंक मिलाकर लंबा password रखिए।',
  NO_NAME: 'दुकान का नाम भरिए, फिर दोबारा दबाइए।',
  NAME_EXISTS: 'इस नाम की दुकान पहले से है। दूसरा नाम लिखिए।',
  NOT_FOUND: 'यह दुकान नहीं मिली। पन्ना दोबारा खोलिए।',
  NO_OWNER: 'दुकान में Owner का खाता नहीं मिला। नीचे "password से खोलें" दबाकर login कीजिए।',
  BLOCKED: 'इस फोन पर दुकान का login रोका हुआ है। अपने दूसरे फोन या कंप्यूटर से दुकान खोलकर "जुड़े फ़ोन" में इसे मंज़ूर कीजिए, फिर यहाँ दोबारा दबाइए।',
  OWNER_NO: 'इस दुकान के मालिक ने Admin का रास्ता बंद रखा है। पहले “मालिक से पूछें” दबाइए, फिर मालिक अपनी ऐप में हाँ करेंगे।',
  SHOP_OFF: 'यह दुकान बंद है। पहले “चालू करें” दबाइए, फिर खोलिए।',
  SLOW: 'बहुत बार कोशिश हो गई। थोड़ी देर रुककर दोबारा कीजिए।'
};
let s = null, view = 'login', err = '', data = null, form = null, factor = null, setup = null, ask = '', codes = {}, busy = false, last = Date.now();
try { s = JSON.parse(sessionStorage.getItem('adm.s')); } catch {}
const keep = x => { s = x && { a: x.access_token, r: x.refresh_token, e: Date.now() + x.expires_in * 1e3 }; try { s ? sessionStorage.setItem('adm.s', JSON.stringify(s)) : sessionStorage.removeItem('adm.s'); } catch {} };
const raw = async (m, p, b, tok) => {
  let r; try { r = await fetch(URL_ + p, { method: m, headers: { apikey: KEY, authorization: 'Bearer ' + (tok || KEY), 'content-type': 'application/json' }, body: b && JSON.stringify(b) }); } catch { throw Error('NET'); }
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch {}
  return { ok: r.ok, status: r.status, j };
};
let rf = null;
const fresh = () => rf ||= raw('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: s.r }).then(r => { if (!r.ok) { keep(null); throw Error('LOGIN'); } keep(r.j); }).finally(() => rf = null);
const call = async (m, p, b) => {
  if (!s) throw Error('LOGIN');
  if (s.e < Date.now() + 6e4) await fresh();
  const r = await raw(m, p, b, s.a);
  if (r.ok) return r.j;
  if (r.status == 429) throw Error('SLOW');
  if (r.status == 401) { keep(null); throw Error('LOGIN'); }
  throw Object.assign(Error(ERR[r.j?.message] ? r.j.message : 'NET'), { code: r.j?.error_code });
};
const rpc = (f, a = {}) => call('POST', '/rest/v1/rpc/' + f, a);
const jwt = () => { try { return JSON.parse(atob(s.a.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; } };
const clean = id => { const a = id.toLowerCase().replace(/[^a-z0-9._-]/g, ''), d = a.replace(/[-.]/g, ''); return /^(0|91|091|0091)?[6-9]\d{9}$/.test(d) ? d.slice(-10) : a; };
const signin = async (id, p) => {
  const r = await raw('POST', '/auth/v1/token?grant_type=password', { email: clean(id) + '@tirupatisc.com', password: p });
  if (!r.ok) throw Error(r.status == 429 ? 'SLOW' : r.status == 400 ? 'BAD_LOGIN' : 'NET');
  keep(r.j);
};
// login के बाद: Admin है? दूसरा ताला लगा है? तभी सूची
const boot = async () => {
  if (!s) { view = 'login'; return; }
  if (!await rpc('is_platform_admin')) { await logout(); throw Error('NOT_ADMIN'); }
  if (jwt().aal == 'aal2') { await load(); view = 'list'; return; }
  const f = (await call('GET', '/auth/v1/user')).factors || [], ok = f.find(x => x.factor_type == 'totp' && x.status == 'verified');
  if (ok) { factor = ok.id; view = 'otp'; return; }
  for (const x of f) await call('DELETE', '/auth/v1/factors/' + x.id);
  setup = await call('POST', '/auth/v1/factors', { factor_type: 'totp', friendly_name: 'admin', issuer: 'TSC Admin' });
  factor = setup.id; view = 'setup';
};
const load = async () => { data = await rpc('admin_shops'); };
const logout = async () => { if (s) raw('POST', '/auth/v1/logout?scope=local', {}, s.a).catch(() => {}); keep(null); data = setup = form = null; codes = {}; ask = ''; view = 'login'; };
const mb = b => b < 1048576 ? '1 MB से कम' : 'करीब ' + Math.round(b / 1048576) + ' MB';
const inp = (id, l, o = '', v = '') => `<label>${l}<input id="${id}" value="${h(v)}" ${o}></label>`;
const E = () => err ? `<p class="err" role="alert">${h(err)}</p>` : '';
const wa = (x, c) => 'https://wa.me/?text=' + encodeURIComponent(x.owner_id
  ? `${x.name}\n\nनया password बनाने का code: ${c}\n\n1. tirupatisc.com/dukan खोलिए\n2. "Password भूल गए?" दबाइए\n3. अपनी ID (${x.owner_id}), यह code और नया password भरिए\n\nCode 24 घंटे चलेगा। इसे किसी और को मत दीजिए।`
  : `${x.name}\n\nआपकी दुकान का code: ${c}\n\n1. tirupatisc.com/dukan खोलिए\n2. "नया खाता" दबाइए\n3. अपना नाम, मोबाइल नंबर, अपना password और यह code भरिए\n\nCode एक ही बार चलेगा। इसे किसी और को मत दीजिए।`);
const card = x => {
  const st = !x.active ? ['off', 'बंद'] : x.owner_id ? ['on', 'चालू'] : ['wait', 'मालिक का इंतज़ार'], c = codes[x.id] || (x.active && x.code);
  return `<section class="card"><div class="row"><h3>${h(x.name)}</h3><span class="tag ${st[0]}">${st[1]}</span></div>
  <p class="mut">${x.owner_id ? `मालिक: ${h(x.owner)} · ${h(x.owner_id)}<br>${x.people} लोग · ${mb(x.bytes)}` : 'मालिक: अभी नहीं जुड़ा<br>code डालते ही जुड़ जाएगा'}</p>
  ${c ? `<div class="code"><b>${x.owner_id ? 'नया password बनाने का code' : 'मालिक को यह code दीजिए'}</b><div class="big">${h(c)}</div><p class="mut">${x.owner_id ? '24 घंटे चलेगा। मालिक “Password भूल गए?” दबाकर नया password खुद बनाएगा।' : 'एक ही बार चलेगा। मालिक tirupatisc.com/dukan पर “नया खाता” दबाकर code डालेगा और password खुद बनाएगा।'}</p><a class="b g" href="${h(wa(x, c))}" target="_blank" rel="noopener">WhatsApp से भेजें</a></div>` : ''}
  ${!x.active || !x.owner_id ? '' : x.door == 'ON' ? `<button class="p" data-a="open" data-v="${x.id}">दुकान खोलें →</button>` : x.door == 'ASKED' ? `<div class="code"><b>मालिक की हाँ बाकी है</b><p class="mut">मालिक tirupatisc.com/dukan खोलें और “देखें और जवाब दें” दबाकर हाँ करें। फिर यहाँ “दुकान खोलें” बटन आ जाएगा।</p><button data-a="again">दोबारा देखें</button></div>` : `<button data-a="askdoor" data-v="${x.id}">दुकान खोलने के लिए मालिक से पूछें</button>`}
  <div class="two"><button data-a="code" data-v="${x.id}" ${x.active ? '' : 'disabled'}>${ask == 'c' + x.id ? 'पक्का? दोबारा दबाएँ' : x.owner_id ? 'मालिक password भूल गया' : 'नया code बनाएँ'}</button><button class="${x.active ? 'r' : 'ok'}" data-a="toggle" data-v="${x.id}">${!x.active ? 'चालू करें' : ask == 't' + x.id ? 'हाँ, बंद करें' : 'बंद करें'}</button></div>
  ${ask == 't' + x.id ? '<p class="err" role="alert">बंद करने पर इस दुकान में कोई काम नहीं कर पाएगा। डेटा नहीं मिटेगा। पक्का हो तो दोबारा दबाएँ।</p>' : ''}</section>`;
};
const V = {
  login: () => `<h2>Login</h2>${E()}${inp('li', 'Admin ID', 'autocomplete="username" autocapitalize="none"')}${inp('lp', 'Password', 'type="password" autocomplete="current-password"')}<button class="p" data-a="login">Login</button><button data-a="first">पहली बार: Admin खाता बनाएँ</button>`,
  first: () => `<h2>Admin खाता बनाएँ</h2><p class="mut">यह सिर्फ एक बार करना है। Password आप खुद बनाइए और किसी को मत बताइए।</p>${E()}${inp('li', 'Admin ID (मोबाइल नंबर या नाम)', 'autocomplete="username" autocapitalize="none"')}${inp('lp', 'नया password (कम से कम 10 अक्षर)', 'type="password" autocomplete="new-password"')}${inp('lp2', 'वही password दोबारा', 'type="password" autocomplete="new-password"')}${inp('lc', 'Admin का code', 'autocomplete="off" autocapitalize="characters"')}<button class="p" data-a="signup">खाता बनाएँ</button><button data-a="back">वापस</button>`,
  setup: () => `<h2>दूसरा ताला लगाइए</h2><p>इससे password किसी को पता चल जाए, तो भी वह अंदर नहीं आ पाएगा।</p>${E()}<div class="card"><p><b>1.</b> फोन में Google Authenticator app लगाइए (फ्री है)।</p><p><b>2.</b> इसी फोन में app हो तो यह बटन दबाइए:</p><a class="b" href="${h(setup.totp.uri)}">Authenticator में जोड़ें</a><p class="mut">दूसरे फोन में app हो तो वहाँ से यह निशान scan कीजिए:</p><img class="qr" alt="Authenticator के लिए QR" src="${h(setup.totp.qr_code.startsWith('data:') ? setup.totp.qr_code : 'data:image/svg+xml;utf-8,' + encodeURIComponent(setup.totp.qr_code))}"><p><b>3.</b> App में दिख रहा 6 अंक का code यहाँ डालिए:</p>${inp('otp', '6 अंक का code', 'inputmode="numeric" autocomplete="one-time-code" maxlength="7"')}<button class="p" data-a="otp">ताला लगाएँ</button></div>`,
  otp: () => `<h2>6 अंक का code</h2><p>Authenticator app खोलिए और “TSC Admin” के सामने वाला code डालिए।</p>${E()}${inp('otp', '6 अंक का code', 'inputmode="numeric" autocomplete="one-time-code" maxlength="7"')}<button class="p" data-a="otp">अंदर जाएँ</button>`,
  list: () => { const mbs = Math.round(data.total / 1048576), hot = mbs >= 400; return `<button class="my" data-a="shop"><div><span>मेरी दुकान · सीधे Owner बनकर</span><b>TIRUPATI SALES</b></div>खोलें →</button><a class="alt" href="../shop/">password से खोलें</a><div class="row" style="align-items:baseline"><h2>दूसरी दुकानें</h2><b>${data.shops.length}</b></div>${E()}
  ${form ? `<div class="card">${inp('sn', 'नई दुकान का नाम', 'placeholder="जैसे: ABC Granite" maxlength="120" autocomplete="off"', form.name)}<div class="two"><button class="p" data-a="create">दुकान बनाएँ</button><button data-a="noform">छोड़ दें</button></div></div>` : `<button data-a="form">+ नई दुकान बनाएँ</button>`}
  ${data.shops.map(card).join('') || '<p>अभी कोई दुकान नहीं है।</p>'}
  <section class="card"><div class="row"><b>फ्री जगह कितनी भरी</b><b>${mbs} MB / 500 MB</b></div><div class="bar ${hot ? 'hot' : ''}"><i style="width:${Math.min(100, Math.max(1, mbs / 5))}%"></i></div>${hot ? '<p class="err">जगह भरने वाली है। नई दुकान बनाने से पहले पुराना डेटा हटाना या बड़ा प्लान लेना होगा।</p>' : '<p class="mut">सिर्फ दूसरी दुकानों की जगह। 400 MB होने पर यहाँ लाल चेतावनी आएगी।</p>'}</section><p class="mut" style="text-align:center">किसी दूसरी दुकान का हिसाब मालिक की हाँ के बाद ही खुलता है।</p>`; }
};
const draw = () => { $('m').innerHTML = V[view](); $('out').hidden = !s; };
const run = async f => { if (busy) return; busy = true; err = ''; document.querySelectorAll('main button').forEach(b => b.disabled = true); const mb_ = document.querySelector('.my'); if (mb_ && document.activeElement == mb_) mb_.lastChild.textContent = 'खुल रही है…'; try { await f(); } catch (e) { err = ERR[e.message] || ERR.NET; if (e.message == 'LOGIN') { data = null; view = 'login'; } if (e.message == 'NEED_2FA') { keep(null); view = 'login'; } } busy = false; const keepv = {}; document.querySelectorAll(err ? 'main input' : 'main input:not([type=password])').forEach(i => keepv[i.id] = i.value); draw(); for (const k in keepv) if ($(k) && k != 'otp') $(k).value = keepv[k]; if (err) document.querySelector('.err')?.scrollIntoView({ block: 'center' }); };
const sure = (k, f) => { if (ask != k) { ask = k; err = ''; draw(); setTimeout(() => { if (ask == k && !busy) { ask = ''; if (view == 'list') draw(); } }, 6000); return; } ask = ''; run(f); };
const A = {
  login: () => run(async () => { const i = $('li').value, p = $('lp').value; await signin(i, p); await boot(); }),
  first() { const i = $('li').value; err = ''; view = 'first'; draw(); $('li').value = i; }, back() { err = ''; view = 'login'; draw(); },
  signup: () => run(async () => {
    const i = clean($('li').value), p = $('lp').value;
    if (i.length < 4 || p.length < 10) throw Error('BAD_INPUT');
    if (p != $('lp2').value) throw Error('SAME');
    const r = await raw('POST', '/functions/v1/admin-khata', { id: i, password: p, code: $('lc').value });
    if (!r.ok) throw Error(ERR[r.j?.msg] ? r.j.msg : 'NET');
    await signin(i, p); await boot();
  }),
  otp: () => run(async () => {
    const c = $('otp').value.replace(/\D/g, ''); if (c.length != 6) throw Error('BAD_OTP');
    const ch = await call('POST', `/auth/v1/factors/${factor}/challenge`, {}); let t;
    try { t = await call('POST', `/auth/v1/factors/${factor}/verify`, { challenge_id: ch.id, code: c }); } catch (e) { throw Error(e.code?.startsWith('mfa') ? 'BAD_OTP' : e.message); }
    keep(t); setup = null; await load(); view = 'list';
  }),
  // अपनी दुकान: Admin का चालू login + 6 अंक का ताला जाँचकर अलग server Owner का login देता है; यह उसी फोन में रखकर दुकान खोलता है
  shop: () => run(async () => {
    if (s && s.e < Date.now() + 6e4) await fresh(); if (!s) throw Error('LOGIN');
    let d = localStorage.getItem('tsc-device-id') || '';
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(d)) { const b = new Uint8Array(18); crypto.getRandomValues(b); d = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); localStorage.setItem('tsc-device-id', d); }
    const ua = navigator.userAgent, label = /Android/i.test(ua) ? 'Android फ़ोन' : /iPhone|iPad/i.test(ua) ? 'iPhone' : /Windows/i.test(ua) ? 'Windows कंप्यूटर' : 'कंप्यूटर';
    let r; try { r = await fetch(DOOR, { method: 'POST', headers: { authorization: 'Bearer ' + s.a, 'content-type': 'application/json' }, body: JSON.stringify({ device: d, label }) }); } catch { throw Error('NET'); }
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.token) throw Error(ERR[j?.msg] ? j.msg : 'NET');
    localStorage.setItem('tsc-last-active', String(Date.now())); localStorage.setItem('tsc-local-desktop-jwt', j.token);
    location.href = '../shop/';
  }),
  // दूसरी दुकान: मालिक की हाँ हो तभी server अलग login देता है; फोन में पहले से खुली दुकान की जगह यह दुकान खुलती है
  askdoor: x => run(async () => { await rpc('admin_ask_door', { p_shop: x }); await load(); }), again: () => run(load),
  open: x => run(async () => {
    if (s && s.e < Date.now() + 6e4) await fresh(); if (!s) throw Error('LOGIN');
    let r; try { r = await fetch(DUKAN, { method: 'POST', headers: { authorization: 'Bearer ' + s.a, 'content-type': 'application/json' }, body: JSON.stringify({ shop: x }) }); } catch { throw Error('NET'); }
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.access_token) { if (j?.msg == 'OWNER_NO') await load(); throw Error(ERR[j?.msg] ? j.msg : 'NET'); }
    localStorage.setItem('lite.s', JSON.stringify({ a: j.access_token, r: j.refresh_token, e: Date.now() + j.expires_in * 1e3 }));
    location.href = '../dukan/';
  }),
  logout: () => run(logout),
  form() { form = { name: '' }; err = ''; draw(); $('sn').focus(); }, noform() { form = null; err = ''; draw(); },
  create: () => run(async () => { const n = $('sn').value.trim(); form.name = n; if (!n) throw Error('NO_NAME'); await rpc('create_shop', { p_name: n }); form = null; await load(); }),
  code: x => sure('c' + x, async () => { codes[x] = await rpc('admin_owner_code', { p_shop: x }); await load(); }),
  toggle: x => { const o = data.shops.find(y => y.id == x), f = async () => { await rpc('set_shop_active', { p_shop: x, p_active: !o.active }); delete codes[x]; await load(); }; o.active ? sure('t' + x, f) : run(f); }
};
document.addEventListener('click', e => { last = Date.now(); const b = e.target.closest('[data-a]'); if (b && !busy) A[b.dataset.a](b.dataset.v); });
document.addEventListener('keydown', e => { last = Date.now(); if (e.key == 'Enter' && e.target.tagName == 'INPUT') document.querySelector('main .p')?.click(); });
// 30 मिनट कोई काम न हो तो अपने आप logout
setInterval(() => { if (s && Date.now() - last > 18e5) run(async () => { await logout(); throw Error('LOGIN'); }); }, 3e4);
if (top !== self) { document.body.textContent = ''; return; }
run(boot);
})();
