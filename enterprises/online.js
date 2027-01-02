// PC वाली screen को online server से जोड़ता है. Screen का अपना code जैसा था वैसा ही है.
(function () {
  var SERVER = window.TSC_TEST_SERVER || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/shop';
  var PBILLS = window.TSC_TEST_PBILLS || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/pbills';
  var MILAN = window.TSC_TEST_MILAN || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/milan';
  var KHATA = window.TSC_TEST_KHATA || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/khata';
  var HISAB = window.TSC_TEST_KHATA || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/hisab';
  var GSTM = window.TSC_TEST_GSTM || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/gstm';
  var SUCHI = PBILLS.replace(/(te-|d-)?pbills/, function (a, b) { return 'suchi/' + (b ? b.slice(0, -1) : 'p'); });
  var LEJAR = SUCHI.replace('/suchi/', '/lejar/'); // Update89: पार्टी के लेजर का सेव मिलान
  var HELP = SUCHI.replace('/suchi/', '/help/'); // Update98: Help के बटनों की सूची
  var OURS = /^\/(health$|api\/|auth\/)/;
  var realFetch = window.fetch.bind(window);
  var kept = null; // { auth, tag, hashes, data }: पिछली बार आया stock, सिर्फ़ इस खुले पन्ने की memory में

  function answer(data) {
    return { ok: true, status: 200, json: function () { return Promise.resolve(Object.assign({}, data)); } };
  }
  function snapshot(init) {
    var auth = ((init && init.headers) || {}).Authorization || '';
    var k = kept && kept.auth === auth ? kept : null;
    if (k && document.hidden) return Promise.resolve(answer(k.data)); // पन्ना सामने न हो तो data मत मँगाओ
    var have = k ? [k.tag].concat(Object.keys(k.hashes).map(function (n) { return k.hashes[n]; })).join('.') : '';
    return realFetch(SERVER + '/api/snapshot?lite=1&have=' + encodeURIComponent(have), init).then(function (res) {
      if (!res.ok) { if (res.status === 401) kept = null; return res; }
      return res.json().then(function (part) {
        if (part.same && k) return answer(k.data);
        var data = {};
        Object.keys(part.hashes).forEach(function (n) { data[n] = n in part.data ? part.data[n] : k.data[n]; });
        kept = { auth: auth, tag: part.tag, hashes: part.hashes, data: data };
        return answer(data);
      });
    });
  }
  // Update83: server अभी जागा हो और एक साथ दो जगह से तैयारी चले तो "tuple concurrently updated" आता है. सिर्फ़ पढ़ने वाले काम (GET) अपने-आप दोबारा; सेव वाला काम कभी दोबारा नहीं
  function again(input, init, left) {
    return route(input, init).then(function (res) {
      if (res.status !== 500 || !left || !res.clone) return res;
      return res.clone().text().then(function (t) {
        if (!/concurrently updated|deadlock detected/i.test(t)) return res;
        return new Promise(function (ok) { setTimeout(ok, 500); }).then(function () { return again(input, init, left - 1); });
      }, function () { return res; });
    });
  }
  window.fetch = function (input, init) {
    if (typeof input !== 'string' || !OURS.test(input)) return realFetch(input, init);
    return again(input, init, /^get$/i.test((init && init.method) || 'GET') ? 3 : 0);
  };
  function route(input, init) {
    if (input === '/api/snapshot?lite=1') return snapshot(init);
    if (/^\/api\/help(\/|\?|$)/.test(input)) return realFetch(HELP + input, init); // Update98, 101
    if (input.indexOf('/api/suchi') === 0) return realFetch(SUCHI + input, init); // Update82: बिल और पुरानी एंट्रियों की लिस्ट (सिर्फ़ पढ़ना)
    if (input.indexOf('/api/lejar') === 0) return realFetch(LEJAR + input, init); // Update89
    if (input.indexOf('/api/pbills') === 0) return realFetch(PBILLS + input, init); // Update23: Purchase बिल का अलग server
    if (input.indexOf('/api/khata/tm/') === 0) return realFetch(HISAB + input, init); // Update77: Tally ↔ Application हिसाब का अलग server
    if (input.indexOf('/api/khata') === 0) return realFetch(KHATA + input, init); // Update73: 📒 अकाउंट का अलग server
    if (input.indexOf('/api/gstm') === 0) return realFetch(GSTM + input, init); // Update74: GST मिलान का अलग server
    if (input.indexOf('/api/milan') === 0) return realFetch(MILAN + input, init); // Update44: Tally + GST मिलान का अलग server
    return realFetch(SERVER + input, init);
  }

  // photo और logo का सही पता; data में लिखा पता नहीं बदलता
  function fix(u) {
    if (typeof u !== 'string') return u;
    if (u.indexOf('/api/product-image/') === 0) return SERVER + u;
    if (u === '/tsc-logo.jpg') return './tsc-logo.jpg';
    return u;
  }
  var P = HTMLImageElement.prototype, own = Object.getOwnPropertyDescriptor(P, 'src'), setA = Element.prototype.setAttribute;
  Object.defineProperty(P, 'src', { configurable: true, enumerable: true, get: own.get, set: function (v) { own.set.call(this, fix(v)); } });
  P.setAttribute = function (n, v) { return setA.call(this, n, String(n).toLowerCase() === 'src' ? fix(v) : v); };
})();

// Chrome में "Desktop site" चालू हो तो phone पर पन्ना PC जितना चौड़ा (980) बनता है और सब कुछ बारीक दिखता है.
// ऐसे में पन्ने को phone के आकार में ही दिखाओ. PC पर यह कुछ नहीं करता.
(function () {
  var wide = window.innerWidth, vv = window.visualViewport;
  // phone की असली चौड़ाई: अलग-अलग phone इसे अलग जगह सही बताते हैं, इसलिए सबसे छोटी
  var w = Math.min(screen.width || 9999, window.outerWidth || 9999, vv && vv.scale < 1 ? wide * vv.scale : 9999);
  if (!(navigator.maxTouchPoints > 0) || w < 200 || w >= 600 || wide < w * 1.3) return;
  var k = wide / w, root = document.documentElement;
  root.style.zoom = k;
  root.classList.add('phone-fit');
  var css = document.createElement('style');
  css.textContent = 'html.phone-fit,html.phone-fit body{max-width:none!important}';
  document.head.appendChild(css);
  function px(m) { return m.replace(/([\d.]+)px/g, function (_, n) { return n * k + 'px'; }); }
  function rules(list) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.media && /width/.test(r.media.mediaText) && !r.fitted) { r.fitted = true; r.media.mediaText = px(r.media.mediaText); }
      if (r.style && !r.fitted && /[\d.](d?vh|vw)/.test(r.cssText)) { // zoom इन नापों को भी बढ़ा देता है
        r.fitted = true;
        Array.prototype.slice.call(r.style).forEach(function (n) {
          var v = r.style.getPropertyValue(n);
          if (/[\d.](d?vh|vw)/.test(v)) r.style.setProperty(n, v.replace(/([\d.]+)(d?vh|vw)/g, function (_, a, u) { return a / k + u; }), r.style.getPropertyPriority(n));
        });
      }
      if (r.cssRules) rules(r.cssRules);
    }
  }
  function fit() { Array.prototype.forEach.call(document.styleSheets, function (s) { try { rules(s.cssRules); } catch (e) { /* बाहर की css */ } }); }
  document.addEventListener('load', function (e) { if (e.target.tagName === 'LINK') fit(); }, true);
  document.addEventListener('DOMContentLoaded', fit);
  window.addEventListener('load', fit);
})();

// Update23: मुख्य स्क्रीन पर "🧾 Purchase बिल" बटन — सिर्फ़ Owner / Manager को (server पूछकर). मुख्य screen का code नहीं बदला.
(function () {
  // Update39: Purchase बिल अब "📥 माल आया" के अंदर है — यह पुराना अलग बटन बंद (डबल बटन नहीं)
  if (true) return;
  if (/bill\.html$/.test(location.pathname)) return;
  var KEY = 'tsc-local-desktop-jwt', btn = null, checkedFor = '', okFor = '';
  // Update25: बटन अब "Smart Stock" वाले नीले डिब्बे के अंदर, लिखे हुए के नीचे — किसी चीज़ को ढकता नहीं
  function show(on) {
    if (on && !btn) {
      btn = document.createElement('a');
      btn.href = './bill.html'; btn.textContent = '🧾 Purchase बिल'; btn.id = 'tsc-pbill-btn';
      btn.setAttribute('style', 'display:inline-block;margin-top:10px;background:#18825a;color:#fff;padding:8px 14px;border-radius:20px;font:600 15px system-ui,sans-serif;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.25)');
    }
    if (!btn) return;
    var home = document.querySelector('section.dashboard-welcome > div');
    if (on && home) { if (btn.parentNode !== home) home.appendChild(btn); btn.style.display = 'inline-block'; }
    else btn.style.display = 'none';
  }
  function tick() {
    var t = '';
    try { t = localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || ''; } catch (e) { /* */ } // login अब localStorage में रहता है
    // बटन तभी जब app पूरा खुल चुका हो (नीचे वाली menu दिखे); login / "data आ रहा है" वाली screen पर नहीं
    var ready = !!document.querySelector('nav.bottom-nav');
    if (!t || !ready) { show(false); if (!t) { checkedFor = ''; okFor = ''; } return; }
    if (t === checkedFor) { if (okFor === t) show(true); return; }
    checkedFor = t;
    window.fetch('/api/pbills/me', { headers: { Authorization: 'Bearer ' + t } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (me) { var ok = !!(me && (me.isOwner || me.isManager)); okFor = ok ? t : ''; show(ok && !!document.querySelector('nav.bottom-nav')); })
      .catch(function () { checkedFor = ''; });
  }
  setInterval(tick, 1500);
  document.addEventListener('DOMContentLoaded', tick);
})();

// सबसे नीचे वाले बटनों (Tally, GST हिसाब) की कतार में नया बटन. 📒 अकाउंट GST हिसाब के ठीक बाद; aakhir = true हो तो सबसे आखिर में (ताकि पहले 10 बटन हर दुकान में एक जैसे रहें)
window.TSC_NEECHE = function (id, icon, text, fn, aakhir) {
  var nav = document.querySelector('nav.bottom-nav'), g = nav && nav.querySelector('[data-testid="nav-gst"]'); if (!g) return null;
  var b = document.getElementById(id);
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = id; b.innerHTML = '<span style="font-size:18px"></span><span></span>'; }
  b.firstChild.textContent = icon; if (b.lastChild.textContent !== text) b.lastChild.textContent = text; b.onclick = fn;
  if (b.parentNode !== nav) nav.insertBefore(b, aakhir ? null : g.nextSibling);
  b.style.display = ''; return b;
};

// Update73: मुख्य स्क्रीन पर "📒 अकाउंट" बटन — सिर्फ़ Owner को (server पूछकर). मुख्य screen का code नहीं बदला.
(function () {
  if (/(bill|accounts)\.html$/.test(location.pathname)) return;
  // Update93: सर्वर ने एक बार Owner मान लिया तो इसी फोन में याद रहता है, इसलिए नेटवर्क जाने पर बटन गायब नहीं होता. data की रोक पहले जैसी सर्वर पर ही है.
  var KEY = 'tsc-local-desktop-jwt', YAAD = 'tsc-khata-owner', btn = null, asked = '', ok = '';
  try { ok = localStorage.getItem(YAAD) || ''; } catch (e) { /* */ }
  function yaad(v) { ok = v; try { if (v) localStorage.setItem(YAAD, v); else localStorage.removeItem(YAAD); } catch (e) { /* */ } }
  function kholo() {
    if (navigator.onLine === false) { alert('अभी इंटरनेट नहीं है, इसलिए अकाउंट नहीं खुल सकता।\n\nक्या करें: Wi-Fi या मोबाइल data चालू करके 📒 अकाउंट फिर दबाइए।\n\nआपका हिसाब सर्वर पर सुरक्षित है।'); return; }
    location.href = './accounts.html';
  }
  window.addEventListener('online', function () { asked = ''; });
  function show(on) {
    if (!on) { if (btn) btn.style.display = 'none'; return; }
    btn = window.TSC_NEECHE('tsc-khata-btn', '📒', 'अकाउंट', kholo) || btn;
  }
  setInterval(function () {
    var t = ''; try { t = localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || ''; } catch (e) { /* */ }
    var who = ''; try { who = t ? JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub : ''; } catch (e) { /* */ }
    if (!who || !document.querySelector('nav.bottom-nav')) { show(false); if (!who) asked = ''; return; }
    show(ok === who); if (asked === who) return;
    asked = who;
    window.fetch('/api/khata/me', { headers: { Authorization: 'Bearer ' + t } }).then(function (r) { if (r.ok) yaad(who); else if (r.status === 403) { if (ok === who) yaad(''); } else setTimeout(function () { asked = ''; }, 6000); }).catch(function () { setTimeout(function () { asked = ''; }, 6000); });
  }, 1500);
})();

// Update74: "GST हिसाब" के अंदर दो बटन: पोर्टल ↔ Tally और पोर्टल ↔ ऐप (Owner); CA / अकाउंटेंट को अपने पन्ने में "फाइल डालें". मुख्य screen का code नहीं बदला.
(function () {
  if (/(bill|accounts|gst|hisab)\.html$/.test(location.pathname)) return;
  function tile(id, href, title, text) {
    var a = document.createElement('a'); a.id = id; a.href = href; a.setAttribute('data-testid', id);
    a.setAttribute('style', 'display:block;box-sizing:border-box;text-align:left;min-height:86px;padding:12px 14px;border-radius:12px;border:2px solid #1D4ED8;background:#EFF6FF;color:#0F2A4A;text-decoration:none;font:600 15px/22px system-ui,sans-serif');
    var b = document.createElement('b'); b.style.cssText = 'display:block;font-size:18px;line-height:26px'; b.textContent = title; a.appendChild(b); a.appendChild(document.createTextNode(text)); return a;
  }
  setInterval(function () {
    var own = document.querySelector('[data-testid="gst-tile-reminders"]'), g = own && own.parentNode;
    if (g && !document.getElementById('gstm-tally')) {
      g.insertBefore(tile('gstm-app', './gst.html?vs=app', '🔁 GST पोर्टल ↔ ऐप', 'पोर्टल की फाइल और ऐप में चढ़े बिल का मिलान। ऐप का डेटा अपने आप आता है।'), g.firstChild);
      g.insertBefore(tile('gstm-tally', './gst.html?vs=tally', '🔁 GST पोर्टल ↔ Tally', 'पोर्टल की हर फाइल और Tally की फाइल डालें, और देखें कि कहाँ क्या छूट रहा है।'), g.firstChild);
    }
    var r = document.querySelector('[data-testid="gst-role-home"]'), n = r && r.querySelector('[data-testid="gst-role-name"]');
    if (n && n.textContent && !document.getElementById('gstm-role')) r.appendChild(tile('gstm-role', './gst.html', '📥 फाइल डालें और अपना काम देखें', n.textContent === 'CA' ? 'GST पोर्टल की फाइलें यहाँ डालिए।' : 'Tally की फाइलें यहाँ डालिए।'));
  }, 700);
})();

// Update75: साफ "← पीछे" और computer पर "▲ ऊपर / ▼ नीचे" बटन; माउस का पहिया अटके तो भी पन्ना चले. मुख्य screen का code नहीं बदला.
(function () {
  var page = (/(bill|accounts|gst|hisab)\.html$/.exec(location.pathname) || [])[1] || '';
  var st = document.createElement('style');
  st.textContent = '#tsc-move{position:fixed;right:18px;bottom:18px;z-index:2900;display:none;flex-direction:column;gap:8px}' +
    '#tsc-move button,.tsc-back{min-height:48px;padding:4px 16px;border-radius:12px;border:2px solid #fff;background:#0F2A4A;color:#fff;font:700 17px system-ui,sans-serif;cursor:pointer}' +
    '#tsc-move button{box-shadow:0 2px 8px rgba(0,0,0,.35)}#tsc-move button:disabled{background:#CBD5E1;color:#475569;cursor:default}#tsc-move button[hidden]{display:none}#tsc-move.side{right:auto;left:12px;bottom:10px;width:193px;flex-flow:row wrap;gap:6px}#tsc-move.side button{flex:1 1 40%;min-height:42px;padding:2px 6px;font-size:16px;border-width:1px;box-shadow:none}#tsc-move.side button:first-child{flex-basis:100%}@media(max-height:690px){#tsc-move.side{gap:4px;bottom:8px}#tsc-move.side button,#tsc-move.side button:first-child{flex:1 1 0;min-height:38px;padding:0 2px;font-size:14px;white-space:nowrap}}' +
    'header.top .tsc-back{flex:none;min-height:44px;width:auto;padding:4px 12px;font-size:16px;white-space:nowrap}' +
    '@media (min-width:900px) and (hover:hover) and (pointer:fine){#tsc-move{display:flex}[data-testid="nav-back"]{visibility:hidden}}@media print{#tsc-move{display:none}}';
  document.head.appendChild(st);
  function own() { return document.querySelector('[data-testid="nav-back"]'); }
  function tabs() { return document.querySelectorAll('nav.bottom-nav button'); }
  function back() {
    var b = own(); if (b) return b.click();
    if (page) { if (page === 'gst') try { sessionStorage.setItem('tsc-go', 'GST'); } catch (e) { /* */ } location.href = './'; return; }
    var t = tabs(); if (t[0]) t[0].click();
  }
  // जिस हिस्से को पढ़ रहे हैं वही चले: खुली खिड़की (popup) हो तो वह, वरना पूरा पन्ना
  function box() {
    var e = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    for (; e && e !== document.body && e !== document.documentElement; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e;
    return document.scrollingElement || document.documentElement;
  }
  function mk(text, fn) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = fn; return b; }
  var wrap = document.createElement('div'); wrap.id = 'tsc-move'; if (!page) wrap.className = 'side';
  var bk = mk('← पीछे', back), up = mk('▲ ऊपर', function () { var e = box(); e.scrollBy({ top: -e.clientHeight * 0.8, behavior: 'smooth' }); }), dn = mk('▼ नीचे', function () { var e = box(); e.scrollBy({ top: e.clientHeight * 0.8, behavior: 'smooth' }); });
  wrap.appendChild(bk); wrap.appendChild(up); wrap.appendChild(dn);
  function tick() {
    if (!wrap.parentNode && document.body) document.body.appendChild(wrap);
    var t = tabs(), home = t[0] && (t[0].getAttribute('aria-current') || /active/.test(t[0].className));
    bk.hidden = !(own() || page || (t.length && !home));
    var e = box(), room = e.scrollHeight - e.clientHeight; up.hidden = dn.hidden = room < 12;
    up.disabled = e.scrollTop < 4; dn.disabled = e.scrollTop > room - 4;
    var h = page && document.querySelector('header.top > div');
    if (h && !h.querySelector('.tsc-back')) { var b = mk('← पीछे', back); b.className = 'tsc-back'; h.insertBefore(b, h.firstChild); }
    var go = ''; try { go = !page && sessionStorage.getItem('tsc-go'); } catch (x) { /* */ }
    if (go && t.length) { try { sessionStorage.removeItem('tsc-go'); } catch (x) { /* */ } for (var i = 0; i < t.length; i++) if (t[i].textContent.indexOf(go) >= 0) { t[i].click(); break; } }
  }
  setInterval(tick, 400); addEventListener('scroll', tick, { passive: true, capture: true });
  var moved = 0, stuck = false; addEventListener('scroll', function () { moved++; }, { passive: true, capture: true });
  // पहिया घुमाया पर पन्ना नहीं हिला (browser या माउस की अड़चन): खुद चला दो
  addEventListener('wheel', function (ev) {
    if (ev.ctrlKey || ev.shiftKey || !ev.deltaY || ev.defaultPrevented) return;
    var a = document.activeElement; if (a && a === ev.target && /^(SELECT|INPUT|TEXTAREA)$/.test(a.tagName)) return;
    var e = box(), y = e.scrollTop, d = ev.deltaY * (ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? e.clientHeight : 1);
    for (var x = ev.target; x && x !== e && x.parentElement; x = x.parentElement) if (x !== document.body && x !== document.documentElement && x.scrollHeight > x.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(x).overflowY)) return;
    var n = moved; setTimeout(function () { if (moved === n && e.scrollTop === y) { stuck = true; e.scrollTop = y + d; } else stuck = false; }, stuck ? 60 : 600);
  }, { passive: true });
})();

// Update77: "Tally / हिसाब" का नाम "Tally ↔ Application हिसाब", और बटन सीधे नए मिलान वाले पन्ने पर. मुख्य screen का code नहीं बदला.
(function () {
  if (/\.html$/.test(location.pathname) && !/index\.html$/.test(location.pathname)) return;
  var OLD = 'Tally / हिसाब', NEW = 'Tally ↔ Application हिसाब';
  function btn(e) { var b = e && e.closest && e.closest('button'); return b && (b.textContent.indexOf(OLD) >= 0 || b.textContent.indexOf(NEW) >= 0) ? b : null; }
  setInterval(function () { var l = document.querySelectorAll('nav button span, aside button span'); for (var i = 0; i < l.length; i++) if (!l[i].children.length && l[i].textContent === OLD) l[i].firstChild.nodeValue = NEW; }, 400);
  document.addEventListener('click', function (e) { if (btn(e.target)) { e.preventDefault(); e.stopPropagation(); location.href = './hisab.html'; } }, true);
})();
