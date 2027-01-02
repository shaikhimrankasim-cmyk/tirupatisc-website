// Update105: खुले हुए बिल पर सिर्फ़ Owner को 🗑️ डिलीट, ✏️ एडिट, ↩️ अंडू. मुख्य screen का code नहीं बदला; तीनों दुकानों में यही फ़ाइल.
// हिसाब server (/api/radd) करता है: बिल सच में मिटता नहीं, "रद्द" होता है, इसलिए अंडू हो सकता है. Owner की जाँच भी server पर है.
(function () {
  if (/\.html$/.test(location.pathname) && !/(index|bill)\.html$/.test(location.pathname)) return;
  var KEY = 'tsc-local-desktop-jwt', seen = [], notOwner = '';
  function token() { try { return localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function $(q, r) { return (r || document).querySelector(q); }
  function all(q, r) { return [].slice.call((r || document).querySelectorAll(q)); }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; }
  function rs(n) { return '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
  function din(d) { return String(d).slice(0, 10).split('-').reverse().join('-'); }
  function kab(t) { try { return new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }

  // ऐप ने अभी कौन सा बिल खोला: उसी की id चाहिए
  var f0 = window.fetch;
  window.fetch = function (u) {
    var out = f0.apply(this, arguments);
    if (typeof u === 'string' && u.indexOf('/api/pbills/one?') === 0) out.then(function (r) {
      if (r.ok && r.clone) r.clone().json().then(function (j) { if (j && j.bill) { seen = seen.filter(function (b) { return b.id !== j.bill.id; }); seen.unshift({ id: j.bill.id, no: String(j.bill.bill_no), party: String(j.bill.party_name), status: j.bill.status }); seen.length = Math.min(seen.length, 30); } }).catch(function () {});
    }).catch(function () {});
    return out;
  };
  function api(path, body) {
    return window.fetch(path, { method: body ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + token(), 'X-TSC-Active': '1' }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, s: r.status, d: j, error: j.error || 'सर्वर से जवाब नहीं आया। क्या करें: 10 सेकंड बाद फिर दबाएँ।' }; }); })
      .catch(function () { return { ok: false, s: 0, d: {}, error: 'इंटरनेट नहीं मिला। क्या करें: नेट देखकर बिल बंद करके दोबारा खोलें, और देखें कि काम हुआ या नहीं।' }; });
  }

  var css = mk('style'); css.textContent = '.radd{scroll-margin-top:170px;display:grid;gap:10px;margin:0 0 12px;font-size:16px;color:#0f172a;text-align:left}.radd .bt-row{grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr))}.radd .bt-btn.red.yes{background:#991b1b;color:#fff;border-color:#991b1b}' +
    '.radd-box{border:2px solid #991b1b;border-radius:12px;padding:12px;background:#fff;display:grid;gap:10px}.radd-box.g{border-color:#0b7a3e}.radd-box h4{margin:0;font-size:18px;line-height:1.35}.radd-box ul{margin:0;padding:0;list-style:none}.radd-box li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #e2e8f0;line-height:1.4}.radd-box li b{text-align:right;flex:none;max-width:48%}.radd-box input{width:100%;box-sizing:border-box;min-height:48px;border:1.5px solid #64748b;border-radius:10px;padding:0 12px;font:inherit;background:#fff;color:#0f172a}' +
    '.radd-c{display:flex;flex-wrap:wrap;gap:8px}.radd-c button{min-height:44px;border:1.5px solid #64748b;border-radius:22px;background:#f8fafc;color:#0f172a;padding:4px 14px;font:600 15px system-ui,sans-serif;cursor:pointer}.radd-c button[aria-pressed=true]{background:#0f2a4a;color:#fff;border-color:#0f2a4a}' +
    '.radd-in [data-testid=pb-revise],.radd-in [data-testid=pb-revise]+small,.radd-in .radd-old,.radd-off [data-testid=preg-ret],.radd-off .preg-act .radd-old{display:none!important}@media print{.radd{display:none!important}}';
  document.head.appendChild(css);

  function row(host) { return host.closest('[data-testid=pb-row],.preg-list article'); }
  function which(host) { var r = row(host), t = r ? r.textContent : ''; if (!r) return seen[0]; return seen.filter(function (b) { return t.indexOf(b.party) >= 0 && t.indexOf('बिल ' + b.no) >= 0; })[0]; }
  // बिल बंद करके फिर खोलना, ताकि नई हालत दिखे; ऊपर का स्टॉक भी ताज़ा
  function refresh(host) {
    var r = row(host), again = function () { return r && $('.preg-row', r) || r && all('button', r).filter(function (b) { return /^(बंद|👁️ देखें)$/.test(b.textContent.trim()); })[0]; };
    var up = all('button').filter(function (b) { return /^(Refresh|रिफ्रेश|ताज़ा करें|रीफ्रेश)/i.test(b.textContent.trim()) && !b.closest('.radd'); })[0]; if (up) up.click();
    try { if (window.parent !== window) window.parent.postMessage({ tsc: 'bill-embed', changed: true }, location.origin); } catch (e) { /* */ }
    var b = again(); if (!b) return setTimeout(function () { location.reload(); }, 1600);
    b.click(); setTimeout(function () { var x = again(); if (x) x.click(); }, 200);
  }
  var done = null; // { id, text }: दोबारा खुलने पर यही संदेश दिखे

  function draw(host, id) {
    var bar = $('.radd', host) || mk('div', 'radd'); if (!bar.parentNode) host.insertBefore(bar, host.firstChild);
    bar.setAttribute('data-testid', 'radd'); var v = null, busy = false;
    function clear() { bar.textContent = ''; if (done && done.id === id) { var k = mk('div', 'bt-ok', '✅ ' + done.text); k.setAttribute('role', 'status'); bar.appendChild(k); } }
    function add(p, t, cls, fn, id2) { var b = mk('button', 'bt-btn ' + cls, t); b.onclick = fn; if (id2) b.setAttribute('data-testid', id2); p.appendChild(b); return b; }
    function bad(box, t) { var e = $('.bt-err', box) || box.insertBefore(mk('div', 'bt-err'), box.lastChild); e.setAttribute('role', 'alert'); e.textContent = '⛔ ' + t; }
    function item(ul, a, b) { var l = mk('li'); l.appendChild(mk('span', '', a)); l.appendChild(mk('b', '', b)); ul.appendChild(l); }
    function send(box, btns, body, text, url) {
      if (busy) return; busy = true; btns.forEach(function (b) { b.disabled = true; }); var old = btns[0].textContent; btns[0].textContent = '⏳ हो रहा है…';
      api(url || '/api/radd', body).then(function (r) {
        busy = false; btns.forEach(function (b) { b.disabled = false; }); btns[0].textContent = old;
        if (!r.ok) return bad(box, r.error);
        done = { id: id, text: text }; refresh(host);
      });
    }
    function editBtn() { return $('[data-testid=pb-revise]', host) || all('.preg-act button', host).filter(function (b) { return /बिल सुधारें/.test(b.textContent); })[0]; }

    function main() {
      clear(); var r = mk('div', 'bt-row'), e = editBtn(); bar.appendChild(r);
      if (e && !e.matches('[data-testid=pb-revise]')) e.classList.add('radd-old');
      if (v.bill.status === 'REJECTED') {
        host.classList.add('radd-off');
        var b = mk('div', 'bt-err'); b.textContent = (v.undo === 'DELETE' ? '🗑️ यह बिल डिलीट है।' : '↩️ यह बिल वापस किया हुआ है।') + (v.why ? ' कारण: ' + v.why + '.' : '') + (v.who ? ' (' + v.who + ', ' + kab(v.at) + ')' : ''); bar.insertBefore(b, r);
        if (v.undo) bar.appendChild(mk('small', '', 'यह बिल बाद में यहाँ मिलेगा: माल आया → Purchase बिल → 🗑️ डिलीट / वापस'));
        if (v.undo) add(r, '↩️ अंडू: बिल वापस लाएँ', 'yes', askUndo, 'radd-undo'); else b.textContent += ' इसका अंडू नहीं है। क्या करें: सही बिल "माल आया" से नया चढ़ाएँ।';
        return;
      }
      if (e) { host.classList.add('radd-in'); add(r, '✏️ एडिट करें', '', function () { var x = editBtn(); if (x) x.click(); }, 'radd-edit'); }
      if (v.edit) add(r, '↩️ पिछला एडिट अंडू', '', askEdit, 'radd-edit-undo');
      add(r, '🗑️ डिलीट करें', 'red', askDel, 'radd-del');
    }
    function box(cls, title) { bar.textContent = ''; var x = mk('div', 'radd-box ' + cls); x.appendChild(mk('h4', '', title)); bar.appendChild(x); setTimeout(function () { bar.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 30); return x; }
    function name() { return v.bill.party + ' · बिल ' + v.bill.no + ' · ' + din(v.bill.d) + ' · ' + rs(v.bill.total); }

    function askDel() {
      var x = box('', '🗑️ यह बिल डिलीट करना है?'); x.appendChild(mk('div', '', name()));
      var stop = v.stop || ''; if (!stop && v.short && v.short.length) { var m = v.short[0]; stop = m.name + ': ' + m.godown + ' में ' + m.have + ' है, इस बिल के ' + m.qty + ' घटाने हैं। क्या करें: ' + (m.total >= m.qty ? 'माल दूसरे गोदाम में है, पहले Transfer करके ' + m.godown + ' में लाएँ, फिर डिलीट दबाएँ।' : 'माल बिक चुका है, इसलिए डिलीट की जगह "एडिट करें" से बिल सुधारें।'); }
      var r = mk('div', 'bt-row');
      if (stop) { var e = mk('div', 'bt-err', '⛔ अभी डिलीट नहीं हो सकता। ' + stop); e.setAttribute('role', 'alert'); x.appendChild(e); x.appendChild(r); add(r, 'ठीक है', '', main); return; }
      var ul = mk('ul'); x.appendChild(mk('b', '', 'डिलीट करने से यह होगा:')); x.appendChild(ul);
      v.moves.forEach(function (m) { item(ul, '📦 ' + m.name + ' (' + m.godown + ')', m.have + ' → ' + (m.have - m.qty)); });
      if (v.challan) item(ul, '📦 स्टॉक', 'नहीं घटेगा, माल चालान से आया है');
      else if (!v.moves.length) item(ul, '📦 स्टॉक', 'नहीं बदलेगा');
      if (v.bill.status === 'APPROVED') {
        item(ul, '🏢 पार्टी का खाता', v.portal ? 'GST पोर्टल की लाइन रहेगी' : rs(v.bill.total) + ' कम');
        item(ul, '🧾 GST हिसाब', rs(v.bill.gst) + ' कम');
        if (v.ret) item(ul, '↩️ पहले की वापसी', rs(v.ret) + ' भी हटेगी');
      }
      x.appendChild(mk('b', '', 'कारण (ज़रूरी):')); var c = mk('div', 'radd-c'), i = mk('input'); i.placeholder = 'कारण चुनें, लिखें या बोलें'; i.setAttribute('aria-label', 'डिलीट का कारण'); i.maxLength = 200;
      ['गलत GST नंबर', 'डबल चढ़ गया', 'गलत पार्टी', 'गलत बिल'].forEach(function (t) { var b = mk('button', '', t); b.onclick = function () { i.value = t; on(); }; c.appendChild(b); });
      function on() { all('button', c).forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === i.value); }); } i.oninput = on;
      x.appendChild(c); x.appendChild(i); x.appendChild(mk('small', '', 'बिल की फोटो और पुराना हिसाब सुरक्षित रहेगा। बाद में अंडू करके वापस ला सकते हैं।')); x.appendChild(r);
      var y = add(r, '🗑️ हाँ, डिलीट करें', 'red yes', function () { if (i.value.trim().length < 3) { bad(x, 'कारण नहीं लिखा। क्या करें: ऊपर से एक कारण चुनें, फिर डिलीट दबाएँ।'); return; } send(x, [y, n], { act: 'delete', bill: id, why: i.value.trim(), total: v.bill.total }, 'बिल डिलीट हो गया। गलती से हुआ हो तो नीचे "अंडू" दबाएँ।'); }, 'radd-yes'), n = add(r, '❌ नहीं, रहने दें', '', main);
    }
    function askUndo() {
      var x = box('g', '↩️ यह बिल वापस लाना है?'); x.appendChild(mk('div', '', name())); var ul = mk('ul'); x.appendChild(ul);
      v.moves.forEach(function (m) { item(ul, '📦 ' + m.name + ' (' + m.godown + ')', m.have + ' → ' + (m.have + m.qty)); });
      if (v.undo === 'DELETE') item(ul, '🏢 पार्टी, GST और अकाउंट', 'पहले जैसा'); else item(ul, 'बिल', '"मंज़ूरी बाकी" में जाएगा');
      var r = mk('div', 'bt-row'); x.appendChild(r); var y = add(r, '↩️ हाँ, वापस लाएँ', 'yes', function () { send(x, [y, n], { act: 'undo', bill: id }, 'बिल वापस आ गया। सब पहले जैसा है।'); }, 'radd-yes'), n = add(r, '❌ नहीं', '', main);
    }
    function askEdit() {
      var b = v.edit.before, x = box('g', '↩️ पिछला एडिट हटाकर बिल पहले जैसा करना है?'), ul = mk('ul'); x.appendChild(mk('div', '', 'एडिट: ' + v.edit.why + ' (' + v.edit.who + ', ' + kab(v.edit.at) + ')')); x.appendChild(ul);
      function diff(t, a, c) { if (a !== c) item(ul, t, a + ' → ' + c); }
      diff('बिल नंबर', v.bill.no, b.bill_no); diff('तारीख', din(v.bill.d), din(b.bill_date)); diff('कुल रकम', rs(v.bill.total), rs(b.total));
      var sum = function (l) { return l.reduce(function (a, z) { return a + Number(z.qty || 0); }, 0); }, now = sum(v.moves), old = sum([].concat.apply([], (b.lines || []).map(function (l) { return l.splits || []; })));
      if (!v.challan && !v.ret) diff('कुल नग (स्टॉक में)', now, old);
      if (!ul.children.length) item(ul, 'आइटम / भाव / नोट', 'पहले जैसे');
      var r = mk('div', 'bt-row'); x.appendChild(r);
      var y = add(r, '↩️ हाँ, पहले जैसा करें', 'yes', function () {
        send(x, [y, n], { id: id, reason: 'अंडू: पिछला एडिट हटाया', partyName: b.party_name, gstin: b.gstin || '', billNo: b.bill_no, billDate: din(din(b.bill_date)), total: Number(b.total), note: b.note || '', lines: b.lines, charges: b.charges || [], roundOff: Number(b.round_off || 0), allowDuplicate: true }, 'एडिट अंडू हो गया। बिल पहले जैसा है।', '/api/pbills/revise');
      }, 'radd-yes'), n = add(r, '❌ नहीं', '', main);
    }
    api('/api/radd?bill=' + id).then(function (r) {
      if (r.s === 403) { notOwner = token(); bar.remove(); return; }
      if (!r.ok) { clear(); var e = mk('div', 'bt-err', '⛔ डिलीट और अंडू के बटन नहीं आए। ' + r.error); bar.appendChild(e); return; }
      v = r.d; main();
    });
  }

  setInterval(function () {
    var t = token(); if (!t || notOwner === t) return;
    all('[data-testid=pb-row] table,.preg-in,[data-testid=bill-tools]').forEach(function (e) {
      var host = e.matches('.preg-in') ? e : e.matches('table') ? e.parentNode : e.parentNode;
      if (!host || host.getAttribute('data-radd') || $('[data-testid=pb-readonly-note]', host)) return;
      if (e.matches('table') && !$('[data-testid=pb-detail-amt]', e)) return;
      var b = which(host); if (!b) return;
      host.setAttribute('data-radd', b.id); draw(host, b.id);
    });
    // सूची के बटन का नाम: डिलीट किए बिल भी यहीं मिलते हैं
    all('button').forEach(function (b) { var n = b.firstChild; if (n && n.nodeType === 3 && /^↩️ वापस \(\d+\)$/.test(b.textContent)) n.nodeValue = b.textContent.replace('↩️ वापस', '🗑️ डिलीट / वापस'); });
  }, 400);
})();
