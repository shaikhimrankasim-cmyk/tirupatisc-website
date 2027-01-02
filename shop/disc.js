// Update101: Home पर "माल गया" के ठीक नीचे "Discrepancy" बटन, सिर्फ़ Owner को. मुख्य screen का code नहीं बदला.
// Owner की पहचान वही है जो 📒 अकाउंट के लिए server ने मानी है; फोल्डर का data server दोबारा जाँचकर ही देता है.
(function () {
  if (/\.html$/.test(location.pathname) && !/index\.html$/.test(location.pathname)) return;
  var btn = null;
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function token() { var t = get('tsc-local-desktop-jwt'); if (!t) try { t = sessionStorage.getItem('tsc-local-desktop-jwt') || ''; } catch (e) { /* */ } return t; }
  function kholo() {
    if (navigator.onLine === false) { alert('अभी इंटरनेट नहीं है, इसलिए Discrepancy नहीं खुल सकता।\n\nक्या करें: Wi-Fi या मोबाइल data चालू करके फिर दबाइए।\n\nआपके पुराने जवाब सर्वर पर सुरक्षित हैं।'); return; }
    location.href = './discrepancy.html?v=108';
  }
  function show() {
    var f = document.querySelector('[data-testid="flow-out"]'), box = f && f.parentNode; if (!box) return;
    if (!btn) {
      btn = document.createElement('button'); btn.type = 'button'; btn.id = 'tsc-disc-btn'; btn.onclick = kholo;
      btn.setAttribute('style', 'display:block;box-sizing:border-box;width:100%;min-height:56px;margin:12px 0 0;padding:8px 16px;border:2px solid #991B1B;border-radius:14px;background:#fff;color:#991B1B;text-align:left;font:700 18px/24px system-ui,sans-serif;cursor:pointer');
      btn.innerHTML = '⚠️ Discrepancy<span style="display:block;font-weight:500;font-size:14px;line-height:20px;color:#334155">बिल में जो समझ न आए, सिर्फ वही सवाल</span>';
    }
    if (btn.previousSibling !== box) box.parentNode.insertBefore(btn, box.nextSibling);
    btn.style.display = 'block';
  }
  setInterval(function () {
    var who = ''; try { who = JSON.parse(atob(token().split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch (e) { /* */ }
    if (who && get('tsc-khata-owner') === who) show(); else if (btn) btn.style.display = 'none';
  }, 700);
})();
