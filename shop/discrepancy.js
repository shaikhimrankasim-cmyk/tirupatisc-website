// Discrepancy फोल्डर (Update101). लिस्ट disc-data.bin में बंद है; चाबी server सिर्फ़ मालिक के login पर देता है.
// यहाँ से सिर्फ़ जवाब और बोली सेव होती है. नाम, रेट और स्टॉक यहाँ से कभी नहीं बदलते.
(() => {
  'use strict';
  const URL_ = window.TSC_TEST_DISC || 'https://shezajpdvtssnckvrqkz.supabase.co/functions/v1/disc/api/disc';
  const $ = (i) => document.getElementById(i), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rs = (n) => (n ? '₹' + Number(n).toLocaleString('en-IN') : '');
  const G = { all: 'सब', stock: 'स्टॉक दो बार', dup: 'डबल नाम', rate: 'रेट गलत', split: 'एक लाइन में कई', same: 'नाम एक, माल अलग', doubt: 'समझ नहीं आया', brand: 'ब्रांड नहीं पता', done: 'हो गए' };
  const BG = { size: 'साइज और पाइप', pipe: 'पाइप फिटिंग', tap: 'नल और शावर', san: 'बेसिन और कमोड', col: 'रंग' };
  let C = [], T = [], P = [], S = {}, Q = {}, g = 'all', lim = 12, yg = 'pipe', yl = 25, nl = 30;
  const A = {}, open = new Set(), sent = {}, chain = {}, timer = {}, title = {};
  const a = (id) => (A[id] = A[id] || { choice: '', note: '', boli: '' });
  const token = () => { try { return localStorage.getItem('tsc-local-desktop-jwt') || sessionStorage.getItem('tsc-local-desktop-jwt') || ''; } catch { return ''; } };
  // login का नियम बाकी पन्नों जैसा: काम चलता रहे तो token नया होता रहे; 10 मिनट कुछ न हो तो logout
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
  [1, 2, 3].forEach((i) => { $('t' + i).onclick = () => { if (!C.length) return; [1, 2, 3].forEach((j) => { $('p' + j).hidden = j !== i; $('t' + j).setAttribute('aria-selected', j === i); }); scrollTo(0, 0); }; });

  // ---- गड़बड़ी ----
  const done = (c) => !!(a(c.id).choice || a(c.id).note);
  const rows = (c) => {
    const full = open.has(c.id) || c.it.length <= 7, l = full ? c.it : c.it.slice(0, 5);
    return l.map((x) => { const q = x[5] ? Q[x[5]] || 0 : null; return `<div class="r"><b>${esc(x[0])}</b><small>${x[4] ? `<em>${esc(x[4])}</em> ` : ''}${esc(x[1])}</small><span>${q === null ? '' : 'स्टॉक ' + q}${x[3] ? '<br>' + rs(x[3]) : ''}</span></div>`; }).join('') + (full ? '' : `<button type="button" class="more" data-o="${c.id}">सारे ${c.it.length} देखो</button>`);
  };
  const card = (c) => `<section class="card" id="x-${c.id}"><h3>${esc(c.t)}</h3><p class="w">${esc(c.w)}</p>${rows(c)}<div class="opts">${c.o.map((o, i) => `<button type="button" data-k="${c.id}" data-i="${i}" aria-pressed="${a(c.id).choice === o}">${esc(label(c, o))}</button>`).join('')}</div><textarea id="n-${c.id}" data-n="${c.id}" maxlength="1000" aria-label="अपनी बात लिखें" placeholder="कुछ और कहना हो तो यहाँ लिखें">${esc(a(c.id).note)}</textarea><button type="button" class="next" data-x="${c.id}"${done(c) && g !== 'done' ? '' : ' hidden'}>आगे बढ़ो →</button><p class="st" id="s-${c.id}" aria-live="polite"></p></section>`;
  // Update103: जवाब दबाते ही वह डिब्बा लिस्ट से निकल जाता है और अगला उसकी जगह आता है. नीचे 8 सेकंड "वापस लाओ" दिखता है; बाद में "हो गए" में मिलेगा
  const show = (e) => e && e.scrollIntoView({ block: 'start', behavior: 'auto' });
  const list = () => C.filter((c) => (g === 'done' ? done(c) : !done(c) && (g === 'all' || c.g === g)));
  let tt;
  const toast = (t, c, bad) => { clearTimeout(tt); $('toast').className = bad ? 'bad' : ''; $('toast').innerHTML = `<span>${esc(t)}</span>${c ? `<button type="button" data-u="${c.id}">वापस लाओ</button>` : ''}`; $('toast').hidden = false; if (!bad) tt = setTimeout(() => { $('toast').hidden = true; }, 8000); };
  const fill = () => { const l = list(); for (const c of l) { if ($('cards').querySelectorAll('.card').length >= Math.min(lim, l.length)) break; if (!$('x-' + c.id)) $('cards').insertAdjacentHTML('beforeend', card(c)); } if (!l.length) $('cards').innerHTML = '<p>इसमें कुछ बाकी नहीं है।</p>'; $('moreC').hidden = l.length <= lim; };
  const ahead = (c) => {
    const e = $('x-' + c.id); if (!e || !done(c) || g === 'done') return;
    const n = e.nextElementSibling; e.remove(); head(); fill(); show(n || $('cards').lastElementChild);
    toast('⏳ ' + c.t + ': सेव हो रहा है…');
    save(c.id).then((ok) => {
      if (ok) return toast('✅ ' + c.t + ': सेव हो गया', c);
      a(c.id).choice = ''; if (!a(c.id).note) delete A[c.id]; draw(); show($('x-' + c.id)); // सेव न हो तो डिब्बा वापस लिस्ट में
      toast('⚠ ' + c.t + ': सेव नहीं हुआ। इंटरनेट देखें, फिर वही जवाब दोबारा दबाएँ।', null, true);
    });
  };
  const label = (c, o) => (c.it.length > 2 && o === 'दोनों एक ही हैं, जोड़ दो' ? 'ये सब एक ही हैं, जोड़ दो' : o);
  const head = () => {
    const d = C.filter(done).length; $('cnt').textContent = `${C.length} में से ${d} हो गए`; $('left').textContent = `${C.length - d} बाकी`; $('prog').style.width = (100 * d) / C.length + '%';
    $('chips').innerHTML = Object.entries(G).map(([k, v]) => `<button type="button" data-g="${k}" aria-pressed="${g === k}">${v} (${k === 'done' ? d : C.filter((c) => !done(c) && (k === 'all' || c.g === k)).length})</button>`).join('');
  };
  const draw = () => { head(); const l = list(); $('cards').innerHTML = l.slice(0, lim).map(card).join('') || '<p>इसमें कुछ बाकी नहीं है।</p>'; $('moreC').hidden = l.length <= lim; };
  $('chips').onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) { g = b.dataset.g; lim = 12; draw(); } };
  $('moreC').onclick = () => { lim += 12; draw(); };
  $('cards').onclick = (e) => {
    let b = e.target.closest('[data-x]');
    if (b) return ahead(C.find((x) => x.id === b.dataset.x));
    b = e.target.closest('[data-o]');
    if (b) { const c = C.find((x) => x.id === b.dataset.o); open.add(c.id); $('x-' + c.id).outerHTML = card(c); return; }
    b = e.target.closest('[data-k]'); if (!b) return;
    const c = C.find((x) => x.id === b.dataset.k), o = c.o[b.dataset.i], v = a(c.id); v.choice = v.choice === o ? '' : o;
    b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', c.o[x.dataset.i] === v.choice)); head();
    const box = $('x-' + c.id), write = /नीचे लिखूंगा/.test(v.choice); box.querySelector('.next').hidden = !done(c) || g === 'done';
    if (write) $('n-' + c.id).focus();
    if (v.choice === o && !write && g !== 'done') { box.style.pointerEvents = 'none'; setTimeout(() => ahead(c), 250); }
    else save(c.id).then((ok) => { if (ok && write) say(c.id, 'सेव हो गया। अब ऊपर के खाने में लिखिए, फिर "आगे बढ़ो" दबाइए।', true); });
  };
  $('toast').onclick = (e) => {
    const b = e.target.closest('[data-u]'); if (!b) return;
    const c = C.find((x) => x.id === b.dataset.u); a(c.id).choice = ''; save(c.id).then((ok) => { if (!ok) toast('⚠ वापस लाना सेव नहीं हुआ। इंटरनेट देखें।', c, true); });
    $('toast').hidden = true; if (g === 'done') g = 'all'; const keep = a(c.id).note; a(c.id).note = ''; draw(); a(c.id).note = keep;
    if (!$('x-' + c.id)) $('cards').insertAdjacentHTML('afterbegin', card(c)); else $('n-' + c.id).value = keep; show($('x-' + c.id));
  };
  $('cards').addEventListener('input', (e) => { const id = e.target.dataset.n; if (id) { a(id).note = e.target.value; const x = e.target.parentNode.querySelector('.next'); x.hidden = !(a(id).choice || a(id).note.trim()) || g === 'done'; later(id); } });
  $('cards').addEventListener('change', (e) => { const id = e.target.dataset.n; if (id) { a(id).note = e.target.value.trim(); head(); save(id); } });

  // ---- बोली ----
  const box = (id, t, s, w) => { title[id] = t; const v = a(id).boli; return `<div class="card"><h3><label for="y-${id}">${esc(t)}</label></h3>${s ? `<p class="k">${esc(s)}</p>` : ''}<input id="y-${id}" data-y="${id}" maxlength="300" value="${esc(v)}" autocomplete="off" placeholder="मेरी बोली…">${w ? `<button type="button" class="sug" data-a="${id}" data-w="${esc(w)}"${v ? ' hidden' : ''}>सुझाव: ${esc(w)} (यही ठीक है)</button>` : ''}<p class="st" id="s-${id}" aria-live="polite"></p></div>`; };
  const yh = () => { const d = T.filter((x) => a(x.k).boli).length; $('bc').textContent = `${T.length} में से ${d} बोली भरी`; $('bl').textContent = `${T.length - d} बाकी`; $('bp').style.width = (100 * d) / (T.length || 1) + '%'; $('bg').innerHTML = Object.entries(BG).map(([k, v]) => { const l = T.filter((x) => x.g === k); return `<button type="button" data-b="${k}" aria-pressed="${yg === k}">${v} (${l.filter((x) => a(x.k).boli).length}/${l.length})</button>`; }).join(''); };
  const yd = () => { yh(); const l = T.filter((x) => x.g === yg); $('types').innerHTML = l.slice(0, yl).map((x) => box(x.k, x.t, x.s, x.a)).join(''); $('moreT').hidden = l.length <= yl; };
  $('bg').onclick = (e) => { const b = e.target.closest('[data-b]'); if (b) { yg = b.dataset.b; yl = 25; yd(); } };
  $('moreT').onclick = () => { yl += 25; yd(); };
  const put = (i, v) => { a(i.dataset.y).boli = v; const s = i.parentNode.querySelector('.sug'); if (s) s.hidden = !!v; yh(); };
  ['types', 'names'].forEach((n) => {
    $(n).addEventListener('input', (e) => { if (e.target.dataset.y) { put(e.target, e.target.value); later(e.target.dataset.y); } });
    $(n).addEventListener('change', (e) => { if (e.target.dataset.y) { put(e.target, e.target.value.trim()); save(e.target.dataset.y); } });
    $(n).addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) { const i = $('y-' + b.dataset.a); i.value = b.dataset.w; put(i, i.value); save(i.dataset.y); } });
  });

  // ---- एक-एक आइटम ----
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/\u093c/g,'').replace(/[०-९]/g,d=>d.charCodeAt(0)-2406).replace(/½/g,' 1/2').replace(/¾/g,' 3/4').replace(/¼/g,' 1/4').replace(/(\d)\s*[x×*]\s*(?=\d)/g,'$1 ').replace(/(\d)\s*[x×*]\s*(?=\d)/g,'$1 ').replace(/पाईप/g,'पाइप').replace(/इन्च|इंच|inches|inch|"/g,' ').replace(/एमएम/g,'mm').replace(/[()–,:·]/g,' ').replace(/व्हाइट/g,'सफेद').replace(/ब्लैक/g,'काला').replace(/कपलर/g,'सॉकेट').trim();
  const words = (r) => { if (!r.l) { const s = S[r[1]] || []; r.l = [...new Set(norm([r[2], r[1], r[3], ...s].join(' ')).split(/\s+/))]; r.w = new Set(r.l); } return r; };
  const find = () => {
    const t = norm($('q').value).split(/\s+/).filter(Boolean), l = t.length ? P.filter((r) => { words(r); return t.every((w) => (/^[\d./]+$/.test(w) ? r.w.has(w) : r.l.some((x) => x.startsWith(w)))); }) : P;
    $('nc').textContent = `${l.length} आइटम`; $('names').innerHTML = l.slice(0, nl).map((r) => box('p-' + r[0], r[2], [r[1], r[3], rs(r[4])].filter(Boolean).join(' · '), (S[r[1]] || []).join(', '))).join('') || '<p class="warn">कुछ नहीं मिला। शब्द कम करके देखिए।</p>'; $('moreN').hidden = l.length <= nl;
  };
  let ft; $('q').oninput = () => { nl = 30; clearTimeout(ft); ft = setTimeout(find, 200); }; $('moreN').onclick = () => { nl += 30; find(); };

  // पुराना पन्ना browser में अटका हो तो नया अपने आप खुले
  fetch('./discrepancy.html', { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).then((t) => { const m = /discrepancy\.js\?v=(\d+)/.exec(t); if (m && Number(m[1]) > 103 && !location.search.includes(m[1])) location.replace('./discrepancy.html?v=' + m[1]); }).catch(() => {});
  (async () => {
    const bad = (t) => { $('load').textContent = t; $('load').className = 'msg bad'; };
    if (!token()) return bad('पहले ऐप में login करें। ← पीछे दबाइए, login के बाद Discrepancy फिर खोलिए।');
    try {
      const [d, f] = await Promise.all([call(), fetch('./disc-data.bin?v=101').then((r) => { if (!r.ok) throw new Error('file'); return r.arrayBuffer(); })]);
      const k = await crypto.subtle.importKey('raw', Uint8Array.from(atob(d.key), (c) => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
      const gz = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: f.slice(0, 12) }, k, f.slice(12));
      const j = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      C = j.cards; C.forEach((c) => { c.id = 'c-' + c.k; title[c.id] = c.t; }); T = j.types; S = j.sugg; P = d.products; Q = d.qty;
      d.answers.forEach((x) => { A[x.id] = { choice: x.choice, note: x.note, boli: x.boli }; sent[x.id] = JSON.stringify(A[x.id]); });
      $('load').hidden = true; $('p1').hidden = false; draw(); yd(); find();
    } catch (e) { bad(e.status === 403 ? e.message : e.status === 401 ? 'login का समय पूरा हो गया। ← पीछे दबाकर दोबारा login करें, फिर Discrepancy खोलिए।' : 'लिस्ट नहीं खुली। इंटरनेट देखें और 10 सेकंड रुककर यह पन्ना दोबारा खोलें। आपके जवाब सर्वर पर सुरक्षित हैं।'); }
  })();
})();
