// Discrepancy फोल्डर (Update101). लिस्ट disc-data.bin में बंद है; चाबी server सिर्फ़ मालिक के login पर देता है.
// यहाँ से सिर्फ़ जवाब और बोली सेव होती है. नाम, रेट और स्टॉक यहाँ से कभी नहीं बदलते.
(() => {
  'use strict';
  const URL_ = window.TSC_TEST_DISC || 'https://shezajpdvtssnckvrqkz.supabase.co/functions/v1/disc/api/disc';
  const $ = (i) => document.getElementById(i), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rs = (n) => (n ? '₹' + Number(n).toLocaleString('en-IN') : '');
  const G = { all: 'सब', done: 'हो गए', pick: 'कौन सा माल आया?', one: 'एक ही माल है क्या?', rate: 'रेट में फर्क', brand: 'किस कंपनी का?', name: 'नाम में फर्क', print: 'कंपनी की छपाई', later: 'बाद में' };
  // Update108: पुराने सवालों में से सिर्फ़ ये डबल एंट्री बाकी हैं, जिनमें मैं खुद तय नहीं कर सकता. बाकी अनछुए सवाल अब नहीं दिखते; दिए हुए सारे जवाब "हो गए" में हैं
  const KEEP = new Set(['db4e1b812c', 'fde574acc3', '7e972d8214', '5481023189', 'aa4a89855b', 'ecdf98d562']);
  const BOLI = window.TSC_TEST_BOLI || 'https://shezajpdvtssnckvrqkz.supabase.co/functions/v1/boli/p';
  let C = [], P = [], Q = {}, BL = {}, SR = {}, g = 'all', lim = 1;
  const A = {}, open = new Set(), sent = {}, chain = {}, timer = {}, title = {};
  const a = (id) => (A[id] = A[id] || { choice: '', note: '', boli: '' });
  const token = () => { try { return localStorage.getItem('tsc-local-desktop-jwt') || sessionStorage.getItem('tsc-local-desktop-jwt') || ''; } catch { return ''; } };
  // login का नियम बाकी पन्नों जैसा: काम चलता रहे तो token नया होता रहे; 10 मिनट कुछ न हो तो logout
  const PB = window.TSC_TEST_PBILLS || 'https://shezajpdvtssnckvrqkz.supabase.co/functions/v1/pbills';
  const APP = window.TSC_TEST_SERVER || 'https://shezajpdvtssnckvrqkz.supabase.co/functions/v1/shop', JWT = 'tsc-local-desktop-jwt', LAST = 'tsc-last-active';
  let seen = Date.now(), wrote = 0, fresh = null;
  const last = () => { try { return Math.max(seen, Number(localStorage.getItem(LAST) || 0)); } catch { return seen; } };
  const touch = () => { seen = Date.now(); if (seen - wrote > 5000) { wrote = seen; try { localStorage.setItem(LAST, String(seen)); } catch { /* */ } } };
  ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll', 'input'].forEach((n) => addEventListener(n, touch, { passive: true, capture: true }));
  const active = () => (Date.now() - seen < 60000 ? '1' : '0');
  const ends = (t) => { try { return Number(JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp || 0) - Date.now(); } catch { return 0; } };
  const renew = () => (fresh = fresh || (async () => {
    const old = token(), r = await fetch(APP + '/auth/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + old }, body: '{}' });
    if (r.status === 401) return false;
    const t = r.ok && (await r.json()).token; if (!t) throw new Error('refresh');
    if (token() === old) localStorage.setItem(JWT, t);
    return true;
  })().finally(() => { fresh = null; }));
  const call = async (body) => {
    const go = () => fetch(URL_, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token(), 'X-TSC-Active': active(), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
    if (ends(token()) > 0 && ends(token()) < 12 * 36e5) renew().catch(() => {});
    let r = await go(); if (r.status === 401 && (await renew().catch(() => false))) r = await go();
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || ''), { status: r.status });
    return j;
  };
  setInterval(() => { if (token() && active() === '1') fetch(APP + '/api/ping', { headers: { Authorization: 'Bearer ' + token(), 'X-TSC-Active': '1' } }).catch(() => {}); }, 60000);
  let out = false;
  setInterval(() => {
    const idle = Date.now() - last(); $('idle').hidden = idle < 9 * 60000; if (out || idle < 10 * 60000) return;
    out = true; const t = token(); try { localStorage.removeItem(JWT); sessionStorage.removeItem(JWT); } catch { /* */ }
    if (t) fetch(APP + '/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: '{}', keepalive: true }).catch(() => {});
    location.href = './';
  }, 1000);
  const say = (id, t, ok) => { const e = $('s-' + id); if (e) { e.textContent = t; e.className = 'st' + (ok ? '' : ' bad'); } };
  const unsaved = () => Object.keys(A).some((id) => JSON.stringify(A[id]) !== (sent[id] || '{"choice":"","note":"","boli":""}'));
  const save = (id) => {
    if (id.startsWith('n-')) return settle(C.find((c) => c.id === id));
    clearTimeout(timer[id]);
    return (chain[id] = (chain[id] || Promise.resolve()).then(async () => {
      const now = JSON.stringify(a(id)); if (sent[id] === now) return true;
      say(id, 'सेव हो रहा है…', true);
      try { await call({ id, title: String(title[id] || '').slice(0, 200), ...JSON.parse(now) }); sent[id] = now; say(id, 'सेव हो गया', true); return true; }
      catch (e) { say(id, e.status === 401 ? 'सेव नहीं हुआ। login का समय पूरा हो गया। ← पीछे दबाकर दोबारा login करें, फिर यह जवाब दोबारा दें।' : 'सेव नहीं हुआ। ' + (e.status ? e.message : 'इंटरनेट देखें।') + ' यही जवाब दोबारा दबाएँ या लिखें, तब सेव होगा।', false); return false; }
    }));
  };
  const later = (id) => { clearTimeout(timer[id]); timer[id] = setTimeout(() => save(id), 1200); };
  addEventListener('beforeunload', (e) => { if (unsaved()) e.preventDefault(); });
  $('back').onclick = () => { location.href = './'; };

  // ---- गड़बड़ी ----
  const LATER = 'अभी याद नहीं, बाद में पूछना', COL = 'मॉडल एक है, रंग अलग है';
  const later_ = (c) => a(c.id).choice === LATER && !a(c.id).note, done = (c) => !!((a(c.id).choice && a(c.id).choice !== LATER) || a(c.id).note);
  const MON = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
  const din = (d) => { const [y, m, n] = String(d).slice(0, 10).split('-').map(Number); return n + ' ' + MON[m - 1] + ' ' + y; };
  const num = (n) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const RANG = { White: 'सफेद (White)', Black: 'काला (Black)', 'Black Matt': 'काला मैट (Black Matt)', 'Black & White': 'काला-सफेद (Black & White)' };

  // Update107: हर सवाल सीधी भाषा में. जो जवाब सेव होता है (v) वह पहले वाले शब्दों में ही है, ताकि पुराने जवाब भी वैसे ही रहें
  const TRUCK = /^(CORNER|FABIA|RECTO|SPECTO|FLAT BACK|SQUATTING|EWC STRAP|PTRAP)/;
  const easy = (c) => {
    if (c.q) { c.m = { q: c.q, kind: c.kind === 'one2' ? 'one' : c.kind, list: c.kind === 'one2', say: c.w, o: c.o2.map(([v, t, h, w]) => ({ v, t, h, w: !!w })) }; return; } // Update107: बिल से बने नए सवाल
    const made = c.it.filter((x) => x[4] === 'बिल से बना'), cat = c.it.filter((x) => x[4] === 'कैटलॉग'), O = c.o, o = [], add = (v, t, h, w) => o.push({ v: String(v).slice(0, 120), t, h: h || '', w: !!w });
    const noRang = /cpvc|upvc|^c |swr|pipe|isi |seal|roff|fixit|nahani|clamp|nipple|tube|tap|hook|flange|flush|trap|spout|cock|valve|mixer|shower|spray/i.test(c.t);
    const dbl = O.includes('एक ही माल दो बार चढ़ा है'), truck = TRUCK.test(c.t);
    let q = c.t, kind = 'print', say_ = '';
    if (c.g === 'dup' && !/एक ही/.test(O[0])) { // बिल पर नाम अधूरा: कौन सा माल आया
      kind = 'pick'; q = `बिल पर सिर्फ "${made[0][0]}" लिखा है। यह कौन सा माल आया था?`;
      const W = cat.map((x) => x[0].replace(/ \([^)]*\)$/, '').split(' ')); let n = 0; while (cat.length > 1 && W.every((w) => w.length > n + 1 && w[n] === W[0][n])) n++;
      cat.forEach((x, i) => { const last = W[i].slice(n).join(' '), many = /कई साइज/.test(x[0]); add('यह है: ' + x[1] + ' · ' + x[0], n > 1 && !many ? RANG[last] || (/\d/.test(last) ? last + ' पैटर्न वाला' : last) : many ? x[0].replace(/ \(कई.*/, '') : W[i].join(' '), (n > 1 && !many ? W[i].slice(0, n).join(' ') + ' · ' : '') + (x[3] ? 'MRP ' + rs(x[3]) : 'कैटलॉग ' + x[1])); });
      if (O.includes('हर पैटर्न अलग करना है')) add('हर पैटर्न अलग करना है', 'बिल में ये सब मिलाकर आए थे', 'हर पैटर्न का अलग आइटम बनेगा');
      else if (n > 1) add(COL, COL, 'एक से ज्यादा रंग आए थे। कौन से, यह नीचे लिख सकते हैं');
      add('दूसरा है (नीचे लिखूंगा)', 'इनमें से कोई नहीं', 'माल का नाम या रंग नीचे लिखिए', 1);
    } else if (c.g === 'dup') {
      kind = 'one';
      if (!made.length) { const ped = c.it.some((x) => /pedestal/i.test(x[0])); q = `कैटलॉग में "${c.t}" बेसिन ${c.it.length} जगह छपा है${ped ? ' (अकेला, आधे पाये या पूरे पाये के साथ)' : ''}। ऐप में एक ही आइटम रखूँ?`; add(O[0], 'हाँ, एक ही रखो', ped ? 'बेसिन वही है, पाया अलग आइटम रहेगा' : ''); add(O[1], 'नहीं, अलग-अलग रहने दो', ''); }
      else {
        const two = c.it.length === 2;
        q = made.length === 1 && cat.length ? `बिल वाला माल और कैटलॉग वाला माल, क्या दोनों एक ही हैं?` : `ऐप में यह ${c.it.length} नाम से चढ़ा है। दुकान में क्या यह एक ही माल है?`;
        add(O[0], two ? 'हाँ, दोनों एक ही हैं' : 'हाँ, सब एक ही हैं', 'ऐप में एक ही नाम रहेगा');
        if (dbl && !truck && c.it.some((x) => SR[x[5]] && !(BL[x[5]] || []).length) && made.some((x) => (BL[x[5]] || []).length)) add('एक ही माल दो बार चढ़ा है', 'एक ही हैं, और गिनती भी दो बार चढ़ गई', 'एक बार हाथ से, एक बार बिल से');
        add(O[1], two ? 'नहीं, दोनों अलग माल हैं' : 'नहीं, सब अलग माल हैं', 'नाम अलग ही रहेंगे');
        if (!two) add('कुछ एक हैं, कुछ अलग (नीचे लिखूंगा)', 'कुछ एक हैं, कुछ अलग', 'कौन से एक हैं, नीचे लिखिए', 1);
        if (!noRang) add(COL, COL, 'हर रंग का अलग आइटम रहेगा');
      }
    } else if (c.g === 'same') {
      kind = 'name'; const n = c.it.length / 2; q = `${c.t.split(':')[0]} में ${n > 1 ? n + ' नाम ऐसे हैं जो' : 'एक नाम'} दो-दो बार ${n > 1 ? 'हैं' : 'है'}, पर माल अलग है। नाम में फर्क लिख दूँ?`; say_ = 'बिल बनाते समय गलत माल न चुन लें, इसलिए। नीचे देखिए, रेट भी अलग है:';
      add(O[0], 'हाँ, नाम में फर्क लिख दो', 'जैसे ऊपर लिखा है'); add(O[1], 'नहीं, जैसा है रहने दो');
    } else if (c.g === 'brand') {
      const n = c.it.length, hand = /^हाथ से/.test(c.t); kind = 'brand';
      q = hand ? `ये ${n} आइटम आपने हाथ से बनाए थे। ये किस कंपनी के हैं?` : `${c.t.split(':')[0]} से ${n > 1 ? `ये ${n} आइटम आए` : 'यह आइटम आया'}। ${n > 1 ? 'ये' : 'यह'} किस कंपनी ${n > 1 ? 'के हैं' : 'का है'}?`;
      if (/^maharaja/i.test(c.t)) add('ब्रांड Birla है', 'सब Birla के हैं', '');
      if (/^(hindware|हाथ से)/i.test(c.t)) add('ब्रांड Hindware है', n > 1 ? 'सब Hindware के हैं' : 'Hindware का है', '');
      add(O[0], n > 1 ? 'सब एक ही कंपनी के हैं' : 'कंपनी का नाम लिखूंगा', 'कंपनी का नाम नीचे लिखिए', 1); if (n > 1) add(O[1], 'अलग-अलग कंपनी के हैं', ''); add(O[2], 'कंपनी का नाम नहीं चाहिए', 'बिना कंपनी के नाम रहेगा');
    } else if (/दूसरे माल से जुड़ गया/.test(c.w)) {
      kind = 'one'; q = `बिल पर "${c.it[0][0]}" लिखा था, पर ऐप में वह "${c.it[1][0]}" में चढ़ गया। क्या यह गलत है?`; add(O[0], 'हाँ, गलत है', 'इसका अलग आइटम बनेगा'); add(O[1], 'नहीं, सही है');
    } else if (O[0] === 'एक ही रखो') { q = `कंपनी की लिस्ट में यह दो बार छपा है। माल एक है, रेट में ₹1 का फर्क है। ऐप में एक ही रखूँ?`; add(O[0], 'हाँ, एक ही रखो'); add(O[1], 'नहीं, दोनों रखो');
    } else if (/^SWR 75/.test(c.t)) { kind = 'name'; q = '75 mm वाली SWR पाइप को दुकान में क्या बोलते हैं?'; say_ = 'ऐप में अभी इस पर 2½" लिखा है। 90 mm पर भी 3" लिखा है, इसलिए नाम में mm हमेशा रहेगा।'; add(O[0], '3 इंच बोलते हैं', 'ऐप में 3" लिख दिया जाएगा'); add(O[1], '2½ इंच ही रहने दो');
    } else if (/दो कंपनी कोड/.test(c.t)) { q = 'कंपनी ने इन 10 पाइप पर दो-दो कोड दिए हैं। माल और रेट एक ही है। ऐप में एक ही आइटम रखूँ?'; add(O[0], 'हाँ, एक ही आइटम', 'दोनों कोड उसी पर मिलेंगे'); add(O[1], 'नहीं, हर कोड का अलग आइटम');
    } else if (/^स्पेलिंग/.test(c.t)) { kind = 'name'; q = `${c.it.length} नामों में छपाई की गलती थी। तीर (→) के बाद सुधरा हुआ नाम है। सुधरे नाम रखूँ?`; add(O[0], 'हाँ, सुधरे नाम रखो'); add(O[1], 'नहीं, पहले जैसे रहने दो');
    } else if (/5 m छपा/.test(c.w)) { q = 'कंपनी की लिस्ट में इस पाइप की लंबाई 5 मीटर छपी है, पर रेट 3 मीटर जितना है। ऐप में 3 मीटर लिखा है। सही क्या है?'; add('3 मीटर सही है', '3 मीटर सही है'); add('5 मीटर सही है', '5 मीटर सही है');
    } else if (/कोड दो आइटम/.test(c.w)) { q = 'कंपनी ने यही कोड एक और आइटम पर भी छाप दिया है। अभी ऐसे ही रहने दूँ?'; add(O[0], 'हाँ, ऐसे ही रहने दो');
    } else if (/साइज की छपाई/.test(c.w)) { q = 'इस पर इंच और mm का साइज आपस में नहीं मिलता। सही साइज क्या है?'; add('सही साइज नीचे लिखूंगा', 'सही साइज पता है', 'नीचे लिखिए', 1); add(O[0], 'जैसा है रहने दो');
    } else if (/रेट छपा ही नहीं/.test(c.w)) { q = 'कंपनी की लिस्ट में इसका रेट छपा ही नहीं है। रेट क्या रखूँ?'; add('रेट नीचे लिखूंगा', 'रेट पता है', 'नीचे लिखिए', 1);
    } else if (/रेट बहुत ज्यादा/.test(c.w)) { q = `कंपनी की लिस्ट में इसका रेट ${rs(c.it[0][3])} छपा है, जो बहुत ज्यादा लगता है। क्या यह सही है?`; add(O[0], 'हाँ, सही है'); add('रेट नीचे लिखूंगा', 'नहीं, रेट दूसरा है', 'सही रेट नीचे लिखिए', 1);
    } else { kind = { split: 'one', stock: 'one', rate: 'print' }[c.g] || 'print'; say_ = c.w; O.forEach((x) => add(x, x.replace(' (नीचे लिखूंगा)', ''), '', /नीचे लिखूंगा/.test(x))); }
    if (/कंपनी से पूछकर/.test(O[1] || '')) add(O[1], 'कंपनी से पूछकर बताऊंगा');
    c.m = { q, kind, say: say_, o, truck: dbl && truck };
  };

  // यह माल किस बिल से आया: server से सिर्फ़ पढ़कर. BL[आइटम] = [[बिल की id, पार्टी, बिल नंबर, तारीख, बिल पर नाम, नग, रेट, कितनी फोटो]…], नया बिल पहले
  const billsOf = (c, x) => (x[5] ? BL[x[5]] || [] : x[4] === 'बिल पर' ? Object.values(BL).flat().filter((b) => b[4] === x[0]) : []);
  const nm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');
  const likha = (x, b) => (b[4] && nm(b[4]) !== nm(x[0]) ? `<br>बिल पर लिखा: ${esc(b[4])}` : '');
  const pic = (b, t) => (b[7] ? `<button type="button" class="ph" data-f="${b[0]}" data-t="${esc(b[1] + ' · बिल ' + b[2] + ' · ' + din(b[3]))}">🖼️ ${t}</button>` : '');
  const from = (c, x, solo) => {
    const l = billsOf(c, x), s = SR[x[5]];
    if (l.length === 1 && solo) { const b = l[0]; return `<div class="bill"><b>🧾 यह माल इस बिल से आया</b><dl><dt>पार्टी</dt><dd>${esc(b[1])}</dd><dt>बिल की तारीख</dt><dd>${din(b[3])}</dd><dt>बिल नंबर</dt><dd>${esc(b[2])}</dd><dt>कितने नग</dt><dd>${num(b[5])}</dd><dt>खरीद रेट</dt><dd>₹${num(b[6])}</dd></dl>${pic(b, 'बिल की फोटो देखो')}</div>`; }
    const all = open.has(c.id) || c.kind === 'rate', show = all ? l : l.slice(0, 3);
    const h = l.length ? `<div class="bill"><b>🧾 ${l.length === 1 ? 'इस बिल से आया' : l.length + ' बिल से आया'}</b>${show.map((b) => `<div class="bl"><span><b>${esc(b[1])}</b><br>${din(b[3])} · बिल ${esc(b[2])}<br>${num(b[5])} नग · रेट ₹${num(b[6])}${likha(x, b)}</span>${pic(b, 'फोटो')}</div>`).join('')}${l.length > show.length ? `<button type="button" class="more" data-o="${c.id}">बाकी ${l.length - show.length} बिल भी देखो</button>` : ''}</div>` : '';
    return h + (s ? `<p class="src">✍️ ${din(s[1])} को ${/truck/i.test(s[2]) ? 'ट्रक के माल से ' : ''}हाथ से चढ़ाया: ${num(s[0])} नग</p>` : l.length || x[4] !== 'बिल से बना' ? '' : '<p class="src">इसका बिल ऐप में नहीं मिला।</p>');
  };
  const thing = (c, x) => { const ap = c.it.filter((y) => y[4] === 'बिल से बना'), no = ap.length > 1 ? 'नाम ' + (ap.indexOf(x) + 1) : 'ऐप में'; const mine = x[4] === 'बिल से बना' && x[1] && x[1] !== x[0]; return `<div class="th"><small class="tag">${x[4] === 'कैटलॉग' ? '📖 कैटलॉग में' : x[4] === 'बिल पर' ? '🧾 बिल पर' : x[4] ? no : ''}</small><b>${esc(x[0])}</b><small>${[mine ? 'आपका नाम: ' + esc(x[1]) : x[4] === 'कैटलॉग' ? 'कोड ' + esc(x[1]) : '', x[3] ? 'MRP ' + rs(x[3]) : '', x[5] ? 'अभी स्टॉक ' + num(Q[x[5]] || 0) : ''].filter(Boolean).join(' · ')}</small>${from(c, x)}</div>`; };
  const body = (c) => {
    const m = c.m, full = open.has(c.id);
    if (m.kind === 'pick' || c.ask) return from(c, c.it.find((x) => x[4] === 'बिल से बना'), true);
    if ((m.kind === 'one' && !m.list) || m.kind === 'rate') return c.it.map((x) => thing(c, x)).join('');
    const l = full ? c.it : c.it.slice(0, 6), seen = new Map(); c.it.forEach((x) => billsOf(c, x).forEach((b) => seen.set(b[0], b))); const bs = [...seen.values()].sort((x, y) => (x[3] < y[3] ? 1 : -1));
    const more = c.it.length > 6 || (c.g === 'brand' && !c.q && bs.length > 2), sub = (x) => { const b = billsOf(c, x)[0]; if (c.q) return [x[1] && c.kind !== 'brand' ? `<b class="to">${esc(x[1])}</b>` : '', b ? `${pic(b, 'फोटो')}${esc(b[1])} · ${din(b[3])} · बिल ${esc(b[2])}<br>${num(b[5])} नग · रेट ₹${num(b[6])}` : ''].filter(Boolean).join('<br>'); return c.g !== 'brand' ? [x[1] && x[1] !== x[0] ? esc(x[1]) : ''] : [b ? `${din(b[3])} · बिल ${esc(b[2])}<br>${num(b[5])} नग · रेट ₹${num(b[6])}` : '']; };
    return (c.g === 'brand' && !c.q && bs.length ? `<div class="bill"><b>🧾 ${bs.length === 1 ? 'इस बिल से आया' : bs.length + ' बिल से आया'}</b>${bs.slice(0, full ? 99 : 2).map((b) => `<div class="bl"><span>${din(b[3])} · बिल ${esc(b[2])}</span>${pic(b, 'फोटो')}</div>`).join('')}</div>` : '') +
      l.map((x) => `<div class="r"><b>${esc(x[0])}</b><small>${sub(x)}</small><span>${x[3] ? 'MRP ' + rs(x[3]) : ''}</span></div>`).join('') + (full || !more ? '' : `<button type="button" class="more" data-o="${c.id}">${c.it.length > 6 ? `सारे ${c.it.length} देखो` : 'सारे बिल देखो'}</button>`);
  };
  const needs = (c) => { const o = c.m.o.find((x) => x.v === a(c.id).choice); return !!(o && o.w); };
  const card = (c) => {
    const m = c.m, v = a(c.id), old = v.choice && v.choice !== LATER && !m.o.some((o) => o.v === v.choice);
    return `<section class="card" id="x-${c.id}"><h3>${esc(m.q)}</h3>${m.say ? `<p class="w">${esc(m.say)}</p>` : ''}${body(c)}${m.truck ? '<p class="src">30 नवंबर के ट्रक और बिल 2591 में यह माल दो बार चढ़ा है, यह आप बता चुके हैं। यहाँ सिर्फ माल पहचानना है।</p>' : ''}${old ? `<p class="mine">आपका जवाब: ${esc(v.choice)}</p>` : ''}<p class="ask">${m.kind === 'pick' ? 'सही वाले पर दबाइए:' : 'आपका जवाब:'}</p><div class="opts">${m.o.map((o, i) => `<button type="button" data-k="${c.id}" data-i="${i}" aria-pressed="${v.choice === o.v}">${esc(o.t)}${o.h ? `<small>${esc(o.h)}</small>` : ''}</button>`).join('')}${g === 'done' ? '' : `<button type="button" class="lat" data-k="${c.id}" data-i="later">अभी याद नहीं, बाद में पूछना</button>`}</div><textarea id="n-${c.id}" data-n="${c.id}" maxlength="1000" aria-label="अपनी बात लिखिए" placeholder="कुछ और बताना हो तो यहाँ लिखें या बोलें">${esc(v.note)}</textarea><button type="button" class="next" data-x="${c.id}"${done(c) && g !== 'done' ? '' : ' hidden'}>सेव करो, आगे बढ़ो →</button><p class="st" id="s-${c.id}" aria-live="polite"></p></section>`;
  };
  // Update103: जवाब दबाते ही वह डिब्बा लिस्ट से निकल जाता है और अगला उसकी जगह आता है. नीचे 8 सेकंड "वापस लाओ" दिखता है; बाद में "हो गए" में मिलेगा
  const show = (e) => e && e.scrollIntoView({ block: 'start', behavior: 'auto' });
  const LT = {}; let seq = 0; const byLT = (l) => l.filter(later_).sort((x, y) => (LT[x.id] || 0) - (LT[y.id] || 0)); // जो अभी टाला, वह सबसे आखिर में
  // ---- Update108: परचेज बिल से आए सवाल. जवाब देते ही वही बिल सुधरता है, ऐप के अपने "पास बिल सुधार" वाले रास्ते से; पुराना बिल इतिहास में रहता है
  const hit = async (base, u, body) => {
    const go = () => fetch(base + u, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token(), 'X-TSC-Active': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
    let r = await go(); if (r.status === 401 && (await renew().catch(() => false))) r = await go();
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || ''), { status: r.status }); return j;
  };
  const flat = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9\u0900-\u097F]/g, '');
  // ऐप वाले नियम जैसा ही (src/lib/boli.ts)
  const supplierName = (name, party) => {
    const w = (String(party).toUpperCase().match(/[A-Z0-9\u0900-\u097f]{2,}/g) || []).find((x) => !/^(MS|SHRI|SHREE|SRI|NEW|THE)$/.test(x)) || '', n = String(name).trim().replace(/\s+/g, ' ');
    if (!w || n.toUpperCase().split(' ').includes(w)) return n;
    const at = n.slice(1).search(/ [(\d]/), sp = n.indexOf(' '), i = at >= 0 ? at + 1 : sp > 0 ? sp : n.length;
    return `${n.slice(0, i)} ${w}${n.slice(i)}`.trim();
  };
  const ask2card = (r) => {
    const l = r.line || {}, id = 'n-' + r.id, n = num(l.qty || 0), o = [];
    if (r.kind === 'color') r.options.forEach((x) => o.push({ v: x.t, t: RANG[x.t] || x.t, h: '' }));
if (r.kind === 'same') { // Update110: नग अभी पुराने आइटम में हैं; अलग माल हो तो नाम के बीच में सप्लायर का नाम
      r.options.forEach((x) => o.push({ v: x.t, t: x.t, h: x.id === l.product_id ? 'अभी इसी में चढ़ा है' : 'ऐप में पहले से है', pid: x.id }));
      const alag = supplierName(r.name, r.party_name); if (flat(alag) !== flat(r.name)) o.push({ v: alag, t: alag, h: 'नहीं, यह अलग माल है। इस नए नाम से रहेगा', alag: true });
    }
    const q = r.kind === 'color' ? `"${r.name}" कौन से रंग का आया था? बिल पर रंग नहीं लिखा।` : r.kind === 'same' ? `"${r.name}" और ऐप वाला यह माल, क्या एक ही है?` : `"${r.name}" को दुकान में क्या बोलते हैं?`;
    BL[id] = [[r.bill_id, r.party_name, r.bill_no, r.d, r.name, l.qty || 0, l.rate || 0, r.files]]; title[id] = r.name;
    A[id] = { choice: r.status === 'DONE' ? r.answer || 'हो गया' : '', note: '', boli: '' }; sent[id] = JSON.stringify(A[id]);
    return { id, ask: r, t: r.name, g: 'dup', it: [[r.name, '', null, 0, 'बिल से बना', id]], m: { q, kind: r.kind === 'color' ? 'pick' : r.kind === 'same' ? 'one' : 'name', o, say: r.kind === 'boli' ? 'नीचे के खाने में लिखिए, या कीबोर्ड के माइक से बोलिए।' : `जवाब देते ही इस बिल के ${n} नग उसी नाम पर चले जाएँगे।` } };
  };
  const settle = (c) => (chain[c.id] = (chain[c.id] || Promise.resolve()).then(async () => {
    const r = c.ask, v = a(c.id).choice, note = a(c.id).note.trim(); if (!v && !note) return true;
    if (v !== LATER) {
      try {
        const d = await hit(PB, '/api/pbills/one?id=' + r.bill_id), b = d.bill, l = b.lines[r.line_no - 1];
        if (!l || flat(l.bill_name) !== flat(r.name)) throw Object.assign(new Error('यह बिल बाद में बदल चुका है। क्या करें: ऐप में वह बिल खोलकर वहीं आइटम बदलिए।'), { status: 409 });
        const now = l.product_id ? d.products[l.product_id] : l.new_item;
        if (r.kind === 'boli') { await hit(BOLI, '/api/boli', { boli: [{ code: now.code, boli: note }] }); }
        else {
          const name = r.kind === 'color' ? `${r.name} · ${v}`.slice(0, 120) : v, opt = c.m.o.find((o) => o.v === v) || {};
          let pid = opt.pid || (P.find((p) => flat(p[2]) === flat(name)) || [])[0];
          if (!pid) { // इस रंग का, या मालिक का अलग रखा हुआ माल पहली बार
            const code = name.length <= 50 ? name : `${r.name.slice(0, 49 - String(v).slice(0, 20).length)} ${String(v).slice(0, 20)}`;
            const p = await hit(APP, '/api/products', { code, name, unit: 'pcs', gst_rate: l.gst_rate, hsn_code: l.hsn || '', purchase_rate: l.rate, mrp: 0, supplier: b.party_name });
            pid = p.id; P.push([pid, code, name, '', 0]);
          }
          if (pid !== l.product_id) await hit(PB, b.status === 'APPROVED' ? '/api/pbills/revise' : '/api/pbills/update', { id: b.id, reason: `Discrepancy में जवाब: ${r.name} → ${v}`.slice(0, 200), partyName: b.party_name, gstin: b.gstin || '', billNo: b.bill_no, billDate: String(b.bill_date).slice(0, 10), total: b.total, note: b.note || '', receiptId: b.receipt_id || null, charges: b.charges || [], roundOff: b.round_off || 0,
            lines: b.lines.map((x, i) => (i === r.line_no - 1 ? { ...x, product_id: pid, new_item: null } : x)) });
          if (r.kind === 'same') await hit(APP, '/api/itemmap/learn', { gstin: b.gstin || '', party: b.party_name, force: true, lines: [{ code: l.code || '', name: l.bill_name || '', product_code: (P.find((p) => p[0] === pid) || [])[1] || '' }] }).catch(() => {});
        }
        await hit(BOLI, '/api/boli/ask', { id: r.id, status: 'DONE', answer: (v || note) });
      } catch (e) { c.why = e.status && e.message ? e.message : ''; return false; }
    }
    sent[c.id] = JSON.stringify(a(c.id)); return true;
  }));
  const list = () => (g === 'done' ? C.filter(done) : g === 'later' ? byLT(C) : ((l) => [...l.filter((c) => !later_(c)), ...byLT(l)])(C.filter((c) => !done(c) && (g === 'all' || c.m.kind === g))));
  const size = () => { lim = g === 'done' ? 12 : 1; }; // एक बार में एक ही सवाल
  let tt;
  const toast = (t, c, bad) => { clearTimeout(tt); $('toast').className = bad ? 'bad' : ''; $('toast').innerHTML = `<span>${esc(t)}</span>${c ? `<button type="button" data-u="${c.id}">वापस लाओ</button>` : ''}`; $('toast').hidden = false; if (!bad) tt = setTimeout(() => { $('toast').hidden = true; }, 8000); };
  const fill = () => { const l = list(); for (const c of l) { if ($('cards').querySelectorAll('.card').length >= Math.min(lim, l.length)) break; if (!$('x-' + c.id)) $('cards').insertAdjacentHTML('beforeend', card(c)); } if (!l.length) $('cards').innerHTML = '<p class="none">✅ कुछ बाकी नहीं है। बिल में कोई कन्फ्यूजन आएगा तो यहाँ अपने आप दिखेगा।</p>'; $('moreC').hidden = g !== 'done' || l.length <= lim; };
  // सवाल वापस सामने: लिखी हुई बात डिब्बे में रहती है, पर जवाब तभी गिना जाता है जब फिर से दबाएँ
  const back = (c) => {
    const keep = a(c.id).note; a(c.id).choice = ''; a(c.id).note = ''; if (g === 'done') { g = 'all'; size(); }
    draw(); $('cards').innerHTML = card(c); $('n-' + c.id).value = keep; $('x-' + c.id).querySelector('.next').hidden = !keep; scrollTo(0, 0);
  };
  const ahead = (c) => {
    const e = $('x-' + c.id); if (!e || (!done(c) && !later_(c)) || g === 'done') return;
    const n = e.nextElementSibling; e.remove(); head(); fill(); show(n || $('cards').lastElementChild); scrollTo(0, 0);
    toast('⏳ सेव हो रहा है…');
    save(c.id).then((ok) => {
      if (ok) return toast(later_(c) ? 'ठीक है, यह सवाल आखिर में आएगा' : c.ask ? '✅ बिल में भी ठीक हो गया' : '✅ सेव हो गया', c.ask && !later_(c) ? null : c);
      back(c); // सेव न हो तो सवाल वापस
      toast('⚠ ' + (c.why || 'सेव नहीं हुआ। इंटरनेट देखें, फिर वही जवाब दोबारा दबाएँ।'), null, true);
    });
  };
  const head = () => {
    const d = C.filter(done).length; $('cnt').textContent = `${d} जवाब दे दिए`; $('left').textContent = C.length - d ? `${C.length - d} सवाल बाकी` : 'कोई सवाल बाकी नहीं'; $('prog').style.width = (100 * d) / (C.length || 1) + '%';
    const n = (k) => (k === 'done' ? d : k === 'later' ? C.filter(later_).length : C.filter((c) => !done(c) && (k === 'all' || c.m.kind === k)).length);
    $('chips').innerHTML = Object.entries(G).filter(([k]) => n(k) || k === 'all' || k === g).map(([k, v]) => `<button type="button" data-g="${k}" aria-pressed="${g === k}">${v} (${n(k)})</button>`).join('');
  };
  const draw = () => { head(); const l = list(); $('cards').innerHTML = l.slice(0, lim).map(card).join('') || '<p class="none">✅ कुछ बाकी नहीं है। बिल में कोई कन्फ्यूजन आएगा तो यहाँ अपने आप दिखेगा।</p>'; $('moreC').hidden = g !== 'done' || l.length <= lim; };
  $('chips').onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) { g = b.dataset.g; size(); $('toast').hidden = true; draw(); const o = $('chips'), x = o.querySelector('[data-g=' + g + ']'); o.scrollLeft = x.offsetLeft - o.offsetLeft - 20; } };
  $('moreC').onclick = () => { lim += 12; draw(); };
  $('cards').onclick = (e) => {
    let b = e.target.closest('[data-f]'); if (b) return photo(b.dataset.f, b.dataset.t);
    b = e.target.closest('[data-x]');
    if (b) { const c = C.find((x) => x.id === b.dataset.x); a(c.id).note = $('n-' + c.id).value.trim(); if (needs(c) && !a(c.id).note.trim()) { $('n-' + c.id).focus(); return say(c.id, 'नीचे के खाने में लिखना बाकी है। क्या करें: नाम लिखिए या कीबोर्ड के माइक से बोलिए, फिर यही बटन दबाइए।'); } return ahead(c); }
    b = e.target.closest('[data-o]');
    if (b) { const c = C.find((x) => x.id === b.dataset.o); open.add(c.id); $('x-' + c.id).outerHTML = card(c); return; }
    b = e.target.closest('[data-k]'); if (!b) return;
    const c = C.find((x) => x.id === b.dataset.k), v = a(c.id);
    if (b.dataset.i === 'later') { v.choice = LATER; v.note = ''; LT[c.id] = ++seq; return ahead(c); }
    v.note = $('n-' + c.id).value.trim(); const o = c.m.o[b.dataset.i]; v.choice = v.choice === o.v ? '' : o.v;
    b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.i !== 'later' && c.m.o[x.dataset.i].v === v.choice)); head();
    const box = $('x-' + c.id); box.querySelector('.next').hidden = !done(c) || g === 'done';
    if (o.w && v.choice) $('n-' + c.id).focus();
    if (c.ask && g === 'done') return;
    if (v.choice && !o.w && g !== 'done') { box.style.pointerEvents = 'none'; setTimeout(() => ahead(c), 250); }
    else if (!c.ask) save(c.id).then((ok) => { if (ok && o.w && v.choice && !v.note) say(c.id, 'अब ऊपर के खाने में लिखिए या बोलिए, फिर "सेव करो, आगे बढ़ो" दबाइए।', true); });
  };
  $('toast').onclick = (e) => {
    const b = e.target.closest('[data-u]'); if (!b) return;
    const c = C.find((x) => x.id === b.dataset.u); $('toast').hidden = true; back(c);
    save(c.id).then((ok) => { if (!ok) toast('⚠ वापस लाना सेव नहीं हुआ। इंटरनेट देखें।', c, true); });
  };
  $('cards').addEventListener('input', (e) => { const id = e.target.dataset.n; if (id) { a(id).note = e.target.value; const x = e.target.parentNode.querySelector('.next'); x.hidden = !(a(id).choice || a(id).note.trim()) || g === 'done'; if (!id.startsWith('n-')) later(id); } });
  $('cards').addEventListener('change', (e) => { const id = e.target.dataset.n; if (id) { a(id).note = e.target.value.trim(); head(); if (!id.startsWith('n-')) save(id); } });

  // ---- बिल की फोटो (सिर्फ़ देखना) ----
  const api = async (u) => { const r = await fetch(PB + u, { headers: { Authorization: 'Bearer ' + token(), 'X-TSC-Active': '1' } }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || ''); return j; };
  let shot = 0;
  const shut = () => { shot++; $('pic').hidden = true; $('pics').innerHTML = ''; document.body.style.overflow = ''; };
  const photo = async (id, t) => {
    const n = ++shot; $('pict').textContent = t; $('pics').innerHTML = '<p>फोटो आ रही है…</p>'; $('pic').hidden = false; document.body.style.overflow = 'hidden'; $('picx').focus();
    try {
      const d = await api('/api/pbills/one?id=' + encodeURIComponent(id)); if (n !== shot) return; $('pics').innerHTML = d.files.length ? '' : '<p>इस बिल की फोटो ऐप में नहीं है।</p>';
      for (const f of d.files) {
        const x = await api('/api/pbills/file?id=' + encodeURIComponent(f.id)); if (n !== shot) return;
        if (/^image\/(jpeg|png|webp)$/.test(x.mime)) { const i = new Image(); i.alt = 'बिल का पेज ' + f.page_no; i.src = `data:${x.mime};base64,${x.data}`; i.onclick = () => i.classList.toggle('big'); $('pics').append(i); }
        else if (x.mime === 'application/pdf') { const b = document.createElement('button'); b.type = 'button'; b.className = 'ph'; b.textContent = '📄 PDF खोलो'; b.onclick = () => window.open(URL.createObjectURL(new Blob([Uint8Array.from(atob(x.data), (c) => c.charCodeAt(0))], { type: 'application/pdf' })), '_blank'); $('pics').append(b); }
      }
    } catch (e) { if (n === shot) $('pics').innerHTML = '<p class="warn">फोटो नहीं खुली। क्या करें: इंटरनेट देखें, बंद करके 10 सेकंड बाद फिर दबाइए। आपका जवाब सुरक्षित है।</p>'; }
  };
  $('picx').onclick = shut; addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('pic').hidden) shut(); });

  // पुराना पन्ना browser में अटका हो तो नया अपने आप खुले
  fetch('./discrepancy.html', { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).then((t) => { const m = /discrepancy\.js\?v=(\d+)/.exec(t); if (m && Number(m[1]) > 110 && !location.search.includes(m[1])) location.replace('./discrepancy.html?v=' + m[1]); }).catch(() => {});
  (async () => {
    const bad = (t) => { $('load').textContent = t; $('load').className = 'msg bad'; };
    if (!token()) return bad('पहले ऐप में login करें। ← पीछे दबाइए, login के बाद Discrepancy फिर खोलिए।');
    try {
      const [d, f, nq] = await Promise.all([call(), fetch('./disc-data.bin?v=107').then((r) => { if (!r.ok) throw new Error('file'); return r.arrayBuffer(); }), hit(BOLI, '/api/boli/ask').catch(() => null)]);
      const k = await crypto.subtle.importKey('raw', Uint8Array.from(atob(d.key), (c) => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
      const gz = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: f.slice(0, 12) }, k, f.slice(12));
      const j = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      C = j.cards; C.forEach((c) => { c.id = 'c-' + c.k; title[c.id] = c.t; }); P = d.products; Q = d.qty; BL = d.bills || {}; SR = d.src || {}; C.forEach(easy);
      const key = (c) => { const b = c.it.flatMap((x) => billsOf(c, x))[0]; return (c.p === undefined ? 5 : c.p) + '' + ['pick', 'one', 'rate', 'brand', 'name', 'print'].indexOf(c.m.kind) + (b ? '0' + b[1] + b[3] : '1'); }; C.sort((x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0)); // एक पार्टी के सवाल साथ-साथ
      d.answers.forEach((x) => { A[x.id] = { choice: x.choice, note: x.note, boli: x.boli }; sent[x.id] = JSON.stringify(A[x.id]); });
      C = C.filter((c) => done(c) || KEEP.has(c.k)); C.unshift(...((nq && nq.rows) || []).map(ask2card));
      $('load').hidden = true; $('p1').hidden = false; draw(); if (!nq) toast('⚠ बिल से आए नए सवाल अभी नहीं आए। क्या करें: 10 सेकंड बाद यह पन्ना दोबारा खोलें।', null, true);
    } catch (e) { bad(e.status === 403 ? e.message : e.status === 401 ? 'login का समय पूरा हो गया। ← पीछे दबाकर दोबारा login करें, फिर Discrepancy खोलिए।' : 'लिस्ट नहीं खुली। इंटरनेट देखें और 10 सेकंड रुककर यह पन्ना दोबारा खोलें। आपके जवाब सर्वर पर सुरक्षित हैं।'); }
  })();
})();
