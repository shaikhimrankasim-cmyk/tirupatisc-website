// हल्के ऐप (tirupatisc.com/dukan) या Admin से सीधे अंदर आना, और मालिक का "Admin का रास्ता" बटन. Corporation में यह फाइल नहीं है.
(function () {
  var R = window.TSC_RAW, S = window.TSC_TEST_SERVER, KEY = 'tsc-local-desktop-jwt';
  function call(m, p, t, b) { return fetch(S + p, { method: m, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: b ? JSON.stringify(b) : undefined }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw Error(j.error || 'Server से जवाब नहीं मिला।'); return j; }); }); }
  if (/^#andar=/.test(location.hash)) {
    var s = null; try { s = JSON.parse(R.get('lite.s')); } catch (e) { /* */ }
    history.replaceState(null, '', location.pathname);
    if (s && s.a) {
      try { localStorage.removeItem(KEY); } catch (e) { /* */ }
      var cover = document.createElement('div'); cover.id = 'te-cover'; cover.setAttribute('style', 'position:fixed;inset:0;z-index:99999;background:#0F2A4A;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;font:600 20px system-ui,sans-serif'); cover.textContent = 'दुकान खुल रही है…';
      document.documentElement.appendChild(cover);
      call('POST', '/auth/door', s.a).then(function (j) {
        localStorage.setItem('tsc-last-active', String(Date.now())); localStorage.setItem(KEY, j.token); R.del('lite.s'); return window.TSC_INFO().catch(function () {}).then(function () { location.reload(); });
      }).catch(function (e) {
        cover.textContent = e.message === 'Failed to fetch' ? 'Internet नहीं मिल रहा। Net देखकर दोबारा खोलिए।' : e.message;
        var b = document.createElement('button'); b.textContent = 'मोबाइल नंबर से login करें'; b.setAttribute('style', 'min-height:48px;padding:8px 20px;border:0;border-radius:12px;background:#fff;color:#0F2A4A;font:700 17px system-ui,sans-serif'); b.onclick = function () { cover.remove(); }; cover.appendChild(b);
      });
    }
  }
  var forT = '', st = '', busy = false;
  setInterval(function () {
    var t = ''; try { t = localStorage.getItem(KEY) || ''; } catch (e) { /* */ }
    var c = {}, el = document.getElementById('te-door'); try { c = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) { /* */ }
    if (!window.TSC_NEECHE || (c.role !== 'ADMIN' && c.role !== 'owner')) { if (el) el.style.display = 'none'; return; }
    if (/^admin-/.test(c.email || '')) { window.TSC_NEECHE('te-door', '⬅️', 'Admin पन्ना', function () { location.href = '../admin/'; }, true); return; }
    if (forT !== c.sub) { forT = c.sub; st = ''; call('GET', '/auth/admin-door', t).then(function (j) { st = j.door; }).catch(function () { forT = ''; }); }
    var name = function (d) { return d === 'ASKED' ? 'Admin: जवाब दें' : 'Admin का रास्ता' + (d ? ': ' + (d === 'ON' ? 'चालू' : 'बंद') : ''); };
    window.TSC_NEECHE('te-door', '🔑', name(st), function () {
      if (!st || busy) return;
      var on = st !== 'ON'; if (!confirm(on ? 'Admin (Imran Kasim) को यह दुकान खोलने दें? आप कभी भी बंद कर सकते हैं।' : 'Admin का रास्ता बंद करें? वे तुरंत बाहर हो जाएँगे।')) return;
      busy = true; call('POST', '/auth/admin-door', localStorage.getItem(KEY), { on: on }).then(function (j) { st = j.door; }).catch(function (e) { alert(e.message); }).then(function () { busy = false; });
    }, true);
  }, 1200);
})();
