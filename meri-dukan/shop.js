// Admin से बनी दुकानें: एक ही स्क्रीन, हर दुकान की अपनी चाबी, अपना server रास्ता और फोन में अपनी अलग याद.
(function () {
  var B = 'https://juvmwicrcrncgvpdrlqu.supabase.co/functions/v1', P = Storage.prototype, G = P.getItem, D = P.removeItem, W = P.setItem, L = null, S = null, ok = /^[0-9a-f]{12}$/;
  try { L = window.localStorage; S = window.sessionStorage; } catch (e) { /* */ }
  var get = function (s, n) { try { return G.call(s, n) || ''; } catch (e) { return ''; } }, put = function (s, n, v) { try { W.call(s, n, v); } catch (e) { /* */ } };
  var m = /^#andar=([0-9a-f]{12})$/.exec(location.hash), key = m ? m[1] : get(S, 'd.key') || get(L, 'd.key');
  if (!ok.test(key)) { key = '000000000000'; location.replace('../dukan/'); }
  put(S, 'd.key', key); put(L, 'd.key', key); // हर tab अपनी दुकान में रहे
  var lite = m && get(L, 'lite.s'), info = {}; try { info = JSON.parse(get(L, 'd.info.' + key)) || {}; } catch (e) { /* */ }
  window.TSC_SHOP = { name: info.name || 'मेरी दुकान', gstin: info.gstin || '', granite: false, key: key };
  window.TSC_T = function (s) {
    if (typeof s !== 'string') return s; var x = window.TSC_SHOP;
    if (x.gstin) s = s.replace(/ZZGSTIN/g, x.gstin); else s = s.replace(/ \(GSTIN ZZGSTIN\)| · GSTIN ZZGSTIN|GSTIN ZZGSTIN( · )?|ZZGSTIN/g, '');
    return s.replace(/ZzShopName/g, function () { return x.name; }).replace(/ZZSHOPNAME/g, function () { return x.name.toUpperCase(); });
  };
  ['shop:SERVER', 'pbills:PBILLS', 'milan:MILAN', 'khata:KHATA', 'gstm:GSTM'].forEach(function (z) { z = z.split(':'); window['TSC_TEST_' + z[1]] = B + '/d-' + z[0] + '/' + key; });
  window.TSC_INFO = function () { return fetch(B + '/d-shop/' + key + '/info').then(function (r) { return r.json().then(function (j) { if (!r.ok) throw Error(j.error || 'दुकान नहीं मिली।'); put(L, 'd.info.' + key, JSON.stringify({ name: j.name, gstin: j.gstin })); return j; }); }); };
  if (info.name) document.title = document.title.replace('Smart Stock', info.name).replace('ZzShopName', info.name);
  var k = 'd_' + key + ':';
  window.TSC_RAW = { get: function (n) { return G.call(L, n); }, del: function (n) { D.call(L, n); } };
  ['getItem', 'setItem', 'removeItem'].forEach(function (n) { var f = P[n]; P[n] = function () { var a = [].slice.call(arguments); a[0] = k + a[0]; return f.apply(this, a); }; });
  if (window.BroadcastChannel) { var C = window.BroadcastChannel; window.BroadcastChannel = function (n) { return new C(k + n); }; }
  // नाम पहले से न हो (नया फोन) तो एक बार लाकर पन्ना दोबारा; हो तो चुपचाप ताज़ा
  if (key !== '000000000000') window.TSC_INFO().then(function (j) { if (!info.name && !(m && lite)) location.reload(); else if (info.name && (j.name !== info.name || (j.gstin || '') !== (info.gstin || ''))) window.TSC_SHOP.name = j.name; }).catch(function () { /* */ });
})();
