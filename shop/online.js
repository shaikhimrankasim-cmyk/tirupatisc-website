// PC वाली screen को online server से जोड़ता है. Screen का अपना code जैसा था वैसा ही है.
(function () {
  var SERVER = window.TSC_TEST_SERVER || 'https://shezajpdvtssnckvrqkz.supabase.co/functions/v1/shop';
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
