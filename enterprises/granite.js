// ग्रेनाइट का नाप, सिर्फ पत्थर वाली दुकान में. मुख्य स्क्रीन वही है; यह डिब्बा सिर्फ नया सामान और Purchase बिल की लाइन भरने में मदद करता है.
// हर पत्थर का हर नाप अलग सामान है, गिनती शीट में होती है: Lakha Red 96×30 (20 वर्ग फुट). रेट प्रति वर्ग फुट भरते हैं, ऐप प्रति शीट बनाती है.
(function () {
  if (!(window.TSC_SHOP && window.TSC_SHOP.granite)) return;
  var set = function (el, v) { if (!el) return; var d = Object.getOwnPropertyDescriptor(el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  var r2 = function (n) { return Math.round(n * 100) / 100; }, num = function (s) { var n = Number(String(s).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; };
  var one = function (l, w) { return r2(l * w / 144); };
  function box(kind) {
    var b = document.createElement('div'); b.className = 'granite-box'; b.setAttribute('data-testid', 'granite');
    b.style.cssText = 'max-width:620px;border:2px solid #18825a;border-radius:12px;background:#F0FDF4;padding:10px 12px;margin:8px 0;display:grid;gap:8px;font:16px/24px system-ui,sans-serif;color:#0F172A';
    var f = [['g-name', 'पत्थर का नाम', 'जैसे Lakha Red', 1], ['g-len', 'लंबाई (इंच)', '96'], ['g-wid', 'ऊँचाई (इंच)', '30']];
    if (kind === 'bill') f.push(['g-qty', 'कितनी शीट', '10'], ['g-buy', 'खरीद रेट ₹ / वर्ग फुट', '80']); f.push(['g-sell', 'बेचने का रेट ₹ / वर्ग फुट', '120']);
    var h = document.createElement('b'); h.textContent = '📐 ग्रेनाइट शीट का नाप'; b.appendChild(h); var g = document.createElement('div'); g.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px'; b.appendChild(g);
    f.forEach(function (x) { var l = document.createElement('label'); l.style.cssText = 'display:block;font-weight:600' + (x[3] ? ';grid-column:1/-1' : ''); l.textContent = x[1]; var i = document.createElement('input'); i.setAttribute('data-testid', x[0]); i.placeholder = x[2]; i.style.cssText = 'display:block;width:100%;box-sizing:border-box;min-height:46px;border:1.5px solid #64748B;border-radius:9px;padding:8px 10px;font-size:17px;background:#fff'; if (!x[3]) i.inputMode = 'decimal'; l.appendChild(i); g.appendChild(l); });
    var out = document.createElement('div'); out.setAttribute('data-testid', 'g-out'); out.style.cssText = 'font-weight:700'; out.setAttribute('role', 'status'); b.appendChild(out);
    var btn = document.createElement('button'); btn.type = 'button'; btn.setAttribute('data-testid', 'g-fill'); btn.textContent = '✔ नीचे भर दें'; btn.style.cssText = 'min-height:48px;border-radius:10px;border:0;background:#18825a;color:#fff;font-weight:700;font-size:17px'; b.appendChild(btn);
    var v = function (id) { var e = b.querySelector('[data-testid="' + id + '"]'); return e ? e.value.trim() : ''; };
    b.calc = function () { var L = num(v('g-len')), W = num(v('g-wid')), a = one(L, W); return { name: v('g-name'), L: L, W: W, a: a, q: Math.floor(num(v('g-qty'))), buy: num(v('g-buy')), sell: num(v('g-sell')) }; };
    b.addEventListener('input', function (e) { e.stopPropagation(); var c = b.calc(); out.style.color = '#14532D'; out.textContent = c.a ? c.L + ' × ' + c.W + ' ÷ 144 = ' + c.a + ' वर्ग फुट / शीट' + (c.q ? ' · कुल ' + r2(c.a * c.q) + ' वर्ग फुट' : '') + (c.buy ? ' · ₹' + r2(c.a * c.buy) + ' / शीट' : '') : ''; });
    b.addEventListener('change', function (e) { e.stopPropagation(); });
    btn.onclick = function () { var c = b.calc(), m = !c.name ? 'पत्थर का नाम लिखिए।' : !c.a ? 'लंबाई और ऊँचाई इंच में भरिए।' : kind === 'bill' && !c.q ? 'कितनी शीट आईं, भरिए।' : kind === 'bill' && !c.buy ? 'खरीद का रेट भरिए।' : !c.sell ? 'बेचने का रेट भरिए।' : ''; if (m) { out.style.color = '#7F1D1D'; out.textContent = m; return; } b.fill(c); out.style.color = '#14532D'; out.textContent = '✔ भर दिया। नीचे देखकर सेव कीजिए।'; };
    return b;
  }
  var full = function (c) { return c.name + ' ' + c.L + '×' + c.W + ' (' + c.a + ' वर्ग फुट)'; }, code = function (c) { return (c.name.toUpperCase().replace(/[^A-Z0-9\u0900-\u097F]+/g, '').slice(0, 24) + '-' + c.L + 'X' + c.W).slice(0, 40); };
  setInterval(function () {
    // 1) नया सामान (मुख्य ऐप)
    var br = document.querySelector('form input[placeholder^="असली ग्रेनाइट"]'), fm = br && br.closest('form');
    if (fm && !fm.querySelector('.granite-box')) {
      var L = function (re) { var ls = [].slice.call(fm.querySelectorAll('label')); for (var i = 0; i < ls.length; i++) { var t = (ls[i].firstChild && ls[i].firstChild.textContent || '').trim(); if (re.test(t)) return ls[i].querySelector('input'); } return null; };
      var nm = L(/^(product name|name|उत्पाद|नाम|उत्पादन)/i), cd = L(/code|कोड/i);
      if (nm && cd && !cd.value) { var b = box('item'); b.fill = function (c) { set(cd, code(c)); set(nm, full(c)); set(L(/^(size|आकार|साइज)/i), c.L + '×' + c.W + ' इंच'); set(L(/^(unit|इकाई|एकक|यूनिट)/i), 'शीट'); set(L(/^MRP|एमआरपी/i), String(r2(c.a * c.sell))); set(L(/^(specifications|विवरण|विशेष|स्पे)/i), c.a + ' वर्ग फुट / शीट, रेट ₹' + c.sell + ' / वर्ग फुट'); set(L(/^(category|श्रेणी|वर्ग)/i), 'Granite'); set(L(/GST/i), '18'); set(L(/HSN/i), '6802'); }; fm.insertBefore(b, fm.firstChild); }
    }
    // 2) Purchase बिल की "नया आइटम" लाइन
    [].slice.call(document.querySelectorAll('input[aria-label="नया नाम"]')).forEach(function (n) {
      var g = n.parentNode.parentNode, c = g; if (g.parentNode.querySelector('.granite-box')) return; while (c && !c.querySelector('input[aria-label="मात्रा"]')) c = c.parentNode; if (!c) return;
      var q = function (a) { return c.querySelector('[aria-label="' + a + '"]'); }, b = box('bill');
      b.fill = function (x) { set(q('नया कोड'), code(x)); set(q('नया नाम'), full(x)); set(q('नया MRP'), String(r2(x.a * x.sell))); set(q('मात्रा'), String(x.q)); set(q('Rate'), String(r2(x.a * x.buy))); set(q('HSN'), '6802'); set(q('GST'), '18'); };
      g.parentNode.insertBefore(b, g);
    });
  }, 600);
})();
