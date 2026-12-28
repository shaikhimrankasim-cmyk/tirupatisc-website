// Update86: फ़ोन पर कोई टेबल स्क्रीन से बाहर न कटे. जो टेबल चौड़ाई में नहीं समाती, उसकी हर लाइन "नाम: रकम" वाले डिब्बे में दिखती है.
// सिर्फ़ दिखावट बदलती है, data और बटन वही रहते हैं. Computer और print पर कुछ नहीं करता.
(function () {
  var css = document.createElement('style');
  css.textContent = '@media screen{' +
    'table.tsc-cards,table.tsc-cards>tbody,table.tsc-cards>tfoot{display:block!important;width:100%!important;min-width:0!important;border:0}' +
    'table.tsc-cards>thead{position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}' +
    'table.tsc-cards>tbody>tr,table.tsc-cards>tfoot>tr{display:block!important;margin:0 0 10px;padding:6px 10px;border:1px solid #a9b9cb!important;border-radius:12px;background:#fff}' +
    'table.tsc-cards>*>tr>td,table.tsc-cards>*>tr>th{display:flex!important;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:2px 12px;width:auto!important;min-width:0!important;max-width:none!important;padding:6px 0!important;border:0!important;border-top:1px solid #e2e8f0!important;text-align:right!important;white-space:normal!important;overflow-wrap:anywhere;font-size:15px}' +
    'table.tsc-cards>*>tr>:first-child{border-top:0!important}' +
    'table.tsc-cards>*>tr>:empty{display:none!important}' +
    'table.tsc-cards>*>tr>[data-l]::before{content:attr(data-l);flex:0 0 auto;max-width:48%;text-align:left;font-weight:500;font-size:14px;color:#475569}' +
    'table.tsc-cards>*>tr>:not([data-l]){justify-content:flex-start;text-align:left!important}' +
    'table.tsc-cards td>span,table.tsc-cards td>div,table.tsc-cards td>b{min-width:0;max-width:100%}' +
    'table.tsc-cards td .button,table.tsc-cards td button{overflow:visible!important;min-height:44px!important;font-size:15px!important;padding:4px 10px!important}' +
    'table.lt-tight{table-layout:auto!important;font-size:13px!important}table.lt-tight td:not(.lt-empty),table.lt-tight thead th{padding-left:4px!important;padding-right:4px!important;width:auto!important}table.lt-tight td input[type=number]{min-width:46px!important}' +
    'table.tsc-cards td input,table.tsc-cards td select{max-width:60%!important;min-height:44px;font-size:16px}}';
  (document.head || document.documentElement).appendChild(css);
  var SKIP = 'khata-t,lc-t,lt-table,rep'.split(',');
  function zoom() { return parseFloat(document.documentElement.style.zoom) || 1; }
  function phone() { return innerWidth / zoom() <= 700; }
  function cut(t) { // टेबल अपनी जगह से चौड़ी है, या किसी खाने का लिखा हुआ उसमें नहीं समाता
    var p = t.parentElement, r = t.getBoundingClientRect(), b = p.getBoundingClientRect();
    if (!r.width) return null;
    if (r.right > b.right + 2 || t.scrollWidth > p.clientWidth + 2) return true;
    var c = t.querySelectorAll('td,th,td button');
    for (var i = 0; i < c.length && i < 400; i++) if (c[i].scrollWidth > c[i].clientWidth + 2 && getComputedStyle(c[i]).display !== 'inline') return true;
    return false;
  }
  function label(t) {
    var h = t.tHead && t.tHead.rows[0]; if (!h) return false;
    var names = []; for (var i = 0; i < h.cells.length; i++) { for (var k = 0; k < h.cells[i].colSpan; k++) names.push(h.cells[i].textContent.trim()); }
    for (var b = 0; b < t.rows.length; b++) {
      var row = t.rows[b]; if (row.parentNode === t.tHead) continue;
      for (var c = 0, at = 0; c < row.cells.length; c++) {
        var cell = row.cells[c], n = cell.colSpan > 1 ? '' : names[at] || ''; at += cell.colSpan;
        if (n) { if (cell.getAttribute('data-l') !== n) cell.setAttribute('data-l', n); } else if (cell.hasAttribute('data-l')) cell.removeAttribute('data-l');
      }
    }
    return true;
  }
  // Update88: नीचे की पट्टी जितनी ऊँची हो, पन्ने के अंत में उतनी जगह, ताकि आख़िरी लाइन पट्टी के पीछे न छिपे
  var navH = -1;
  function navRoom() {
    var n = document.querySelector('nav.bottom-nav'), sh = document.querySelector('.app-shell'); if (!sh) return;
    var on = n && phone() && getComputedStyle(n).position === 'fixed', h = on ? Math.ceil(n.getBoundingClientRect().height / zoom()) + 16 : 0;
    if (h === navH && (!h || sh.style.paddingBottom)) return; navH = h;
    sh.style.paddingBottom = h ? h + 'px' : ''; document.documentElement.style.scrollPaddingBottom = h ? h + 'px' : '';
  }
  function run() {
    navRoom();
    var l = document.querySelectorAll('table'), ok = phone();
    for (var i = 0; i < l.length; i++) {
      var t = l[i], on = t.classList.contains('tsc-cards');
      if (t.classList.contains('lt-table')) { if (ok && !t.classList.contains('lt-tight') && cut(t)) t.classList.add('lt-tight'); continue; } // आइटम टेबल: बड़ी रकम आए तो खाने अपने-आप फैलें
      if (SKIP.some(function (s) { return t.classList.contains(s); })) continue;
      if (!ok) { if (on) t.classList.remove('tsc-cards'); continue; }
      if (on) { label(t); continue; }
      if (cut(t) && t.tHead && t.tHead.rows.length === 1 && label(t)) t.classList.add('tsc-cards');
    }
  }
  var due = 0;
  function soon() { if (!due) due = setTimeout(function () { due = 0; run(); }, 60); }
  function start() {
    new MutationObserver(soon).observe(document.body, { childList: true, subtree: true, characterData: true });
    var w = innerWidth; addEventListener('resize', function () { if (innerWidth === w) return; w = innerWidth; document.querySelectorAll('table.tsc-cards,table.lt-tight').forEach(function (t) { t.classList.remove('tsc-cards', 'lt-tight'); }); soon(); });
    document.addEventListener('toggle', soon, true); addEventListener('load', soon); soon();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
