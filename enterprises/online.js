// PC वाली screen को online server से जोड़ता है. Screen का अपना code जैसा था वैसा ही है.
(function () {
  var SERVER = window.TSC_TEST_SERVER || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/shop';
  var PBILLS = window.TSC_TEST_PBILLS || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/pbills';
  var MILAN = window.TSC_TEST_MILAN || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/milan';
  var KHATA = window.TSC_TEST_KHATA || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/khata';
  var GSTM = window.TSC_TEST_GSTM || 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1/gstm';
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
  window.fetch = function (input, init) {
    if (typeof input !== 'string' || !OURS.test(input)) return realFetch(input, init);
    if (input === '/api/snapshot?lite=1') return snapshot(init);
    if (input.indexOf('/api/pbills') === 0) return realFetch(PBILLS + input, init); // Update23: Purchase बिल का अलग server
    if (input.indexOf('/api/khata') === 0) return realFetch(KHATA + input, init); // Update73: 📒 अकाउंट का अलग server
    if (input.indexOf('/api/gstm') === 0) return realFetch(GSTM + input, init); // Update74: GST मिलान का अलग server
    if (input.indexOf('/api/milan') === 0) return realFetch(MILAN + input, init); // Update44: Tally + GST मिलान का अलग server
    return realFetch(SERVER + input, init);
  };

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

// Update73: मुख्य स्क्रीन पर "📒 अकाउंट" बटन — सिर्फ़ Owner को (server पूछकर). मुख्य screen का code नहीं बदला.
(function () {
  if (/(bill|accounts)\.html$/.test(location.pathname)) return;
  var KEY = 'tsc-local-desktop-jwt', btn = null, asked = '', ok = '';
  function show(on) {
    var home = on && document.querySelector('section.dashboard-welcome > div');
    if (!home) { if (btn) btn.style.display = 'none'; return; }
    if (!btn) {
      btn = document.createElement('a'); btn.href = './accounts.html'; btn.id = 'tsc-khata-btn'; btn.textContent = '📒 अकाउंट';
      btn.setAttribute('style', 'display:inline-flex;align-items:center;margin-top:10px;min-height:44px;background:#fff;color:#0F2A4A;padding:4px 18px;border-radius:12px;font:700 17px system-ui,sans-serif;text-decoration:none');
    }
    if (btn.parentNode !== home) home.appendChild(btn);
    btn.style.display = 'inline-flex';
  }
  setInterval(function () {
    var t = ''; try { t = localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || ''; } catch (e) { /* */ }
    var who = ''; try { who = t ? JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub : ''; } catch (e) { /* */ }
    if (!who || !document.querySelector('nav.bottom-nav')) { show(false); if (!who) { asked = ''; ok = ''; } return; }
    if (asked === who) { show(ok === who); return; }
    asked = who; show(false);
    window.fetch('/api/khata/me', { headers: { Authorization: 'Bearer ' + t } }).then(function (r) { if (r.ok) ok = who; else if (r.status !== 403) setTimeout(function () { asked = ''; }, 20000); }).catch(function () { setTimeout(function () { asked = ''; }, 20000); });
  }, 1500);
})();

// Update74: "GST हिसाब" के अंदर दो बटन: पोर्टल ↔ Tally और पोर्टल ↔ ऐप (Owner); CA / अकाउंटेंट को अपने पन्ने में "फाइल डालें". मुख्य screen का code नहीं बदला.
(function () {
  if (/(bill|accounts|gst)\.html$/.test(location.pathname)) return;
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
