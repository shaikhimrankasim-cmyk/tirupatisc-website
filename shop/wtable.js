// WhatsApp का मैसेज टेबल की फोटो (या लंबा हो तो PDF) बनकर जाता है. सिर्फ भेजने का तरीका: कोई बिल, स्टॉक या हिसाब यहाँ नहीं बदलता.
// जो मैसेज टेबल में ठीक न बैठे वह पहले की तरह लिखावट में ही जाता है.
(function () {
  'use strict';
  var ME = /*SHOP*/{ name: 'TIRUPATI SALES Corporation', addr: 'Shop No. 1-5-702, Ramchandra Complex, Anand Nagar Road, Sharda Nagar, Nanded-431605', phone: '+91 98603 16374', gstin: '27AALFT7386B1ZT' }/*END*/;
  var WA = /^https:\/\/(?:wa\.me|api\.whatsapp\.com)\//;
  var realOpen = window.open.bind(window);
  var num = function (s) { return Number(String(s).replace(/[^\d.]/g, '')) || 0; };
  var rs = function (n) { return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var clean = function (s) { return s.replace(/\*/g, '').trim(); };
  var C = function (t, o) { return Object.assign({ t: t }, o || {}); }; // a: 'r' दाएँ, w: लंबी लिखावट, b: मोटा
  var NO = C('नं.', { a: 'c' });
  var MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), day = function (s) { var x = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); return x ? x[3] + ' ' + MON[x[2] - 1] + ' ' + x[1] : s; };

  /* ---------- मैसेज से टेबल ---------- */
  function all(lines, re, make) { // हर लाइन मिले तभी
    var out = [];
    for (var i = 0; i < lines.length; i++) { var m = re.exec(lines[i]); if (!m) return null; out.push(make(m, i)); }
    return out.length ? out : null;
  }
  var isItem = function (l) { return /^(?:\d+\.|[•-])\s+/.test(l); };
  function parse(text) {
    var L = text.split('\n').map(function (x) { return x.trim(); }), items = L.filter(isItem), m, r, t = clean(text), find = function (re) { m = re.exec(t); return m ? m[1].trim() : ''; };

    // CA को GST काम की याद
    if (/GST काम की याद/.test(t)) {
      r = all(items, /^• (.+?) — आख़िरी तारीख़ (.+?) \((\d+) दिन (देर|बाकी)\)( — सबूत.*)?$/, function (x, i) {
        var k = x[1].split(' — '), late = x[4] === 'देर';
        return { red: late, c: [i + 1, k[0], (k.slice(1).join(' — ') || '-').replace(/ का टैक्स$/, ''), x[2], x[3] + ' दिन ' + x[4], x[5] ? 'भेजना है' : 'आ गया'] };
      });
      if (r) return { title: 'GST काम की याद', meta: [['साल', find(/याद \(([^)]*)\)/)], ['GSTIN', ME.gstin], ['कुल काम', r.length + ' (देर ' + r.filter(function (x) { return x.red; }).length + ')']], cols: [NO, C('काम', { w: 1, b: 1 }), C('कब का', { w: 1 }), C('आख़िरी तारीख'), C('देर / बाकी', { red: 1 }), C('सबूत')], rows: r, note: 'सबूत = चालान या ARN वाली पावती। काम होते ही PDF या स्क्रीनशॉट भेज दीजिए।', cap: 'नमस्ते डाकोरे जी, GST का बाकी काम टेबल में है। काम होते ही चालान / पावती भेज दीजिए। धन्यवाद 🙏' };
    }
    // पार्टी से बिल मँगाना / GSTR-1 में डलवाना
    if (/^Dear /.test(t) && /GSTR-2B/.test(t)) {
      var gst = false;
      r = all(items, /^\d+\. Bill (.+) dt (.*?) · Amount Rs ([\d,.]+)(?: · GST Rs ([\d,.]+))?$/, function (x, i) { if (x[4]) gst = true; return { v: num(x[3]), g: num(x[4] || 0), c: [i + 1, x[1], x[2] || '-', rs(num(x[3])), x[4] ? rs(num(x[4])) : '-'] }; });
      if (r) {
        var up = /upload \/ correct/.test(t), sum = function (k) { return r.reduce(function (a, x) { return a + x[k]; }, 0); };
        if (!gst) r.forEach(function (x) { x.c.pop(); });
        return { title: up ? 'Bills to upload in GSTR-1' : 'Bill copy required', meta: [['To', find(/^Dear (.+),/)], ['Our GSTIN', ME.gstin]], cols: [C('No.', { a: 'c' }), C('Bill No.', { w: 1, b: 1 }), C('Date'), C('Amount', { a: 'r' })].concat(gst ? [C('GST', { a: 'r' })] : []), rows: r,
          foot: r.length > 1 ? [['Total', rs(sum('v'))]].concat(gst ? [['Total GST', rs(sum('g'))]] : []) : [],
          note: up ? 'These bills are not showing correctly in our GSTR-2B. Please upload / correct them in your GSTR-1 so that we get the Input Tax Credit.' : 'These bills are showing in our GSTR-2B but we have not received the bill copy. Please send the bill copy (PDF / photo) on WhatsApp.',
          cap: 'नमस्ते 🙏 ' + (up ? 'Please upload / correct these bills in your GSTR-1.' : 'Please send the copy of these bills.') + ' Thank you, ' + ME.name };
      }
    }
    // Update88: पार्टी का खाता, पेमेंट की सूचना, एंट्री, लेजर मँगाना
    if (/^Dear /.test(t) && /\n(Account Statement|Payment Details|Entry Details|Ledger Required): ?/.test(t)) {
      var to = ['To', find(/^Dear (.+),/)], us = ['Our GSTIN', ME.gstin], thx = ' Thank you, ' + ME.name;
      if (/\nLedger Required: /.test(t)) return { title: 'Ledger Required', meta: [to, us], cols: [C('Details', { b: 1 }), C('Required', { w: 1 })], rows: [{ c: ['Ledger', 'Our ledger from your Tally (PDF)'] }, { c: ['Period', find(/\nLedger Required: (.+)/)] }], note: 'Please send the ledger for this period, so that we can match it with our books.', cap: 'नमस्ते 🙏 Please send our ledger from your Tally (PDF) for ' + find(/\nLedger Required: (.+)/) + '.' + thx };
      if (/\nPayment Details: /.test(t)) {
        var ps = 0; r = all(items, /^\d+\. (.+?) · Mode (.+?) · Ref (.+) · Amount Rs ([\d,.]+)$/, function (x, i) { ps += num(x[4]); return { c: [i + 1, x[1], x[2], x[3], rs(num(x[4]))] }; });
        if (r) return { title: 'Payment Details', meta: [to], cols: [C('No.', { a: 'c' }), C('Date'), C('Mode'), C('UTR / Cheque No.', { w: 1 }), C('Amount', { a: 'r', b: 1 })], rows: r, foot: r.length > 1 ? [['Total paid', rs(ps)]] : [], note: 'We have made this payment to you. Please check and confirm the receipt.', cap: 'नमस्ते 🙏 हमने यह पेमेंट की है, कृपया देखकर बताइए। Please confirm the receipt.' + thx };
      }
      if (/\nEntry Details: /.test(t)) {
        r = all(items, /^\d+\. (.+?) · (.+) · Amount Rs ([\d,.]+)$/, function (x, i) { return { c: [i + 1, x[1], x[2], rs(num(x[3]))] }; });
        if (r) return { title: 'Entry Details', meta: [to, us], cols: [C('No.', { a: 'c' }), C('Date'), C('Details', { w: 1, b: 1 }), C('Amount', { a: 'r', b: 1 })], rows: r, note: 'This entry is in our books for your account. Please check and confirm.', cap: 'नमस्ते 🙏 यह एंट्री हमारे खाते में है, कृपया मिलाकर बताइए। Please check and confirm.' + thx };
      }
      var sb = 0, sp = 0;
      r = all(items, /^\d+\. (.+?) · (.+) · (Bill|Paid) Rs ([\d,.]+)$/, function (x, i) { var v = num(x[4]), b = x[3] === 'Bill'; if (b) sb += v; else sp += v; return { c: [i + 1, x[1], x[2], b ? rs(v) : '-', b ? '-' : rs(v)] }; });
      if (r) {
        var bl = /\n(Balance payable to you|Advance with you|Balance due from you|Your advance with us): Rs ([\d,.]+)/.exec(t), ft = [[/· Opening balance /.test(t) ? 'Total bills + opening' : 'Total bills', rs(sb)], ['Total paid', rs(sp)]]; if (bl) ft.push([bl[1] + ' (Total)', rs(num(bl[2]))]);
        return { title: 'Account Statement', meta: [to, ['Period', find(/\nAccount Statement: (.+)/)], us], cols: [C('No.', { a: 'c' }), C('Date'), C('Details', { w: 1, b: 1 }), C('Amount', { a: 'r' }), C('Paid', { a: 'r' })], rows: r, foot: ft, note: (bl ? '' : 'Opening balance of 1 April 2026 is not included in this statement. ') + 'This is as per our books. Please check and confirm.', cap: 'नमस्ते 🙏 आपके खाते की टेबल भेज रहे हैं, कृपया मिलाकर बताइए। Please check and confirm.' + thx };
      }
    }
    // कंपनी को ऑर्डर
    if (/^PURCHASE ORDER/.test(t)) {
      r = all(items, /^\d+\. (.+?) - (.+) — ([\d.,]+) (.+)$/, function (x, i) { return { c: [i + 1, x[1], x[2], x[3] + ' ' + x[4]] }; });
      if (r) return { title: 'Purchase Order', meta: [['Order No.', find(/^PURCHASE ORDER (.+)/)], ['Date', find(/\nDate: (.+)/)], ['Brand', find(/\nBrand: (.+)/)], ['To', find(/\nTo: (.+)/)]], cols: [C('No.', { a: 'c' }), C('Code', { b: 1 }), C('Item', { w: 1 }), C('Qty', { a: 'r', b: 1 })], rows: r, foot: [['Total items', find(/Total items: (\d+)/)], ['Total qty', find(/Total qty: ([\d.,]+)/)]], note: 'Please confirm availability and dispatch date. Thank you.', cap: 'Purchase Order from ' + ME.name + '. Please confirm availability and dispatch date. Thank you.' };
    }
    // कोटेशन
    if (/\nQuotation: /.test(t)) {
      var g2 = false;
      r = all(items, /^\d+\. (.+) \(([\d.,]+ ?[^()]*)\) @ ₹([\d.,]+)(?: \(incl\. ([\d.]+)% GST\))? = ₹([\d.,]+)$/, function (x, i) { if (x[4]) g2 = true; return { c: [i + 1, x[1], x[2], rs(num(x[3])), x[4] ? x[4] + '%' : '-', rs(num(x[5]))] }; });
      if (r) {
        if (!g2) r.forEach(function (x) { x.c.splice(4, 1); });
        var f = [], tx = find(/\nTaxable: ₹([\d.,]+)/), gt = find(/\nGST \(CGST\+SGST\): ₹([\d.,]+)/);
        if (tx) f.push(['Taxable', rs(num(tx))]); if (gt) f.push(['GST (CGST + SGST)', rs(num(gt))]);
        f.push(['Grand Total', rs(num(find(/\nGrand Total: ₹([\d.,]+)/)))]);
        return { title: 'Quotation', meta: [['Quotation No.', find(/\nQuotation: (.+?) \|/)], ['Date', day(find(/\| Date: (.+)/))], ['Customer', find(/\nCustomer: (.+)/)], ['Valid until', day(find(/\nValid Until: (.+)/))]], cols: [C('No.', { a: 'c' }), C('Item', { w: 1, b: 1 }), C('Qty'), C('Rate', { a: 'r' })].concat(g2 ? [C('GST', { a: 'r' })] : []).concat([C('Amount', { a: 'r', b: 1 })]), rows: r, foot: f, note: /inclusive of all taxes/.test(t) ? 'Rates inclusive of all taxes' : '', cap: 'नमस्ते 🙏 आपका कोटेशन भेज रहे हैं। ' + ME.name };
      }
    }
    // माल वापसी (Credit Note)
    if (/\nCredit Note: /.test(t)) {
      var g3 = false;
      r = all(items, /^\d+\. (.+) × ([\d.,]+) = ₹([\d.,]+)(?: \(incl\. ([\d.]+)% GST\))?$/, function (x, i) { if (x[4]) g3 = true; return { c: [i + 1, x[1], x[2], x[4] ? x[4] + '%' : '-', rs(num(x[3]))] }; });
      if (r) {
        if (!g3) r.forEach(function (x) { x.c.splice(3, 1); });
        return { title: 'Credit Note', meta: [['Credit Note No.', find(/\nCredit Note: (.+)/)], ['Customer', find(/\nCustomer: (.+)/)], ['Against Bill', find(/\nAgainst Bill: (.+)/)], ['Refund', find(/\nRefund: (.+)/)]], cols: [C('No.', { a: 'c' }), C('Returned item', { w: 1, b: 1 }), C('Qty', { a: 'r' })].concat(g3 ? [C('GST', { a: 'r' })] : []).concat([C('Amount', { a: 'r', b: 1 })]), rows: r, foot: [['Total Credit', rs(num(find(/\nTotal Credit: ₹([\d.,]+)/)))]], note: /inclusive of all taxes/.test(t) ? 'Amounts inclusive of all taxes' : '', cap: 'नमस्ते 🙏 माल वापसी का Credit Note भेज रहे हैं। ' + ME.name };
      }
    }
    // पार्टी के लेजर का फर्क
    if (/लेजर में और हमारे खाते में/.test(t)) {
      r = [];
      items.forEach(function (l, i) {
        var x;
        if ((x = /^- रकम अलग: (.+) \(([^()]*)\) ₹[\d,.]+ — पार्टी (₹[\d,.]+), हमारा (₹[\d,.]+) \(फ़र्क (₹[\d,.]+)\)$/.exec(l))) r.push({ c: [i + 1, x[1].trim(), x[2], x[3], x[4], 'रकम अलग: ' + x[5]] });
        else if ((x = /^- पार्टी के लेजर में है, हमारे खाते में नहीं: (.+) \(([^()]*)\) (₹[\d,.]+)( — .*)?$/.exec(l))) r.push({ c: [i + 1, x[1].trim(), x[2], x[3], 'नहीं है', 'हमारे खाते में नहीं'] });
        else if ((x = /^- हमारे खाते में है, पार्टी के लेजर में नहीं: (.+) \(([^()]*)\) (₹[\d,.]+)( — .*)?$/.exec(l))) r.push({ c: [i + 1, x[1].trim(), x[2], 'नहीं है', x[3], 'आपके लेजर में नहीं'] });
      });
      if (r.length && r.length === items.length) { var z = /बाकी: आपका (.+?) \/ हमारा (.+)/.exec(t) || []; return { title: 'लेजर का मिलान', meta: [['फर्क वाली लाइनें', r.length], ['हमारा GSTIN', ME.gstin]], cols: [NO, C('बिल / पेमेंट', { w: 1, b: 1 }), C('तारीख'), C('आपका', { a: 'r' }), C('हमारा', { a: 'r' }), C('क्या फर्क है', { w: 1 })], rows: r, foot: z[1] ? [['बाकी: आपके लेजर में', z[1]], ['बाकी: हमारे खाते में', z[2]]] : [], note: 'कृपया ये लाइनें देखकर बताइए।', cap: 'नमस्ते 🙏 आपके लेजर और हमारे खाते का फर्क टेबल में है, कृपया देखें। धन्यवाद, ' + ME.name }; }
    }
    // GST मिलान: किसका कौन सा काम बाकी
    if (/GST का बाकी काम: /.test(t)) {
      var who = '', red; r = [];
      L.forEach(function (l) { var x = /^\*(.+) के लिए:\*$/.exec(l); if (x) { who = x[1]; return; } if (!isItem(l)) return; l = l.replace(/^• /, ''); red = /: फाइल डालनी है$/.test(l); r.push({ c: [r.length + 1, who, l.replace(/: फाइल डालनी है$/, ''), red ? 'फाइल डालनी है' : 'काम करना है'] }); });
      if (r.length) return { title: 'GST का बाकी काम', meta: [['अवधि', find(/बाकी काम: (.+)/)], ['GSTIN', ME.gstin]], cols: [NO, C('किसे करना है', { b: 1 }), C('काम', { w: 1 }), C('क्या करना है')], rows: r, foot: find(/आखिरी तारीख: (.+)/).split(', ').filter(Boolean).map(function (x) { var k = x.lastIndexOf(': '); return ['आखिरी तारीख, ' + x.slice(0, k), x.slice(k + 2)]; }), note: 'ऐप में अपने login से डालिए: tirupatisc.com', cap: 'नमस्ते 🙏 GST का बाकी काम टेबल में है। ऐप में अपने login से डालिए: tirupatisc.com' };
    }
    // एक काम का सबूत मँगाना
    if (/याद दिलाना:/.test(t) && /चाहिए सबूत: /.test(t)) {
      var need = find(/याद दिलाना:\n([\s\S]+?)\nचाहिए सबूत:/), p = /^(.+?) — आख़िरी तारीख़ (.+)$/.exec(need);
      return { title: 'याद दिलाना', meta: [['GSTIN', ME.gstin]], cols: [C('क्या', { b: 1 }), C('जानकारी', { w: 1 })], rows: (p ? [['काम', p[1]], ['आख़िरी तारीख', p[2]]] : [['काम', need.replace(/^काम: /, '')]]).concat([['चाहिए सबूत', find(/चाहिए सबूत: (.+)/)], ['न मिले तो', find(/न मिले तो: (.+)/)]]).map(function (c) { return { c: c }; }), cap: 'नमस्ते 🙏 यह काम बाकी है, टेबल देखिए और सबूत भेज दीजिए। धन्यवाद, ' + ME.name };
    }
    return plain(L, items);
  }
  // बाकी कोई भी सूची वाला मैसेज: हर लाइन जैसी की तैसी
  function plain(L, items) {
    if (!items.length) return null;
    var a = L.findIndex(isItem), b = L.length - 1; while (!isItem(L[b])) b--;
    return { title: clean(L[0]) || 'जानकारी', meta: [], intro: L.slice(1, a).map(clean).filter(Boolean).join('\n'), cols: [NO, C('विवरण', { w: 1 })], rows: L.slice(a, b + 1).filter(Boolean).map(function (l, i) { return { c: [i + 1, clean(l.replace(/^(?:\d+\.|[•-])\s+/, ''))] }; }), note: L.slice(b + 1).map(clean).filter(Boolean).join('\n'), cap: ME.name };
  }
  // पक्का करना: सूची का हर अंक टेबल में है
  function safe(text) {
    var m; try { m = parse(text); } catch (e) { m = null; }
    var L = text.split('\n').map(function (x) { return x.trim(); }), items = L.filter(isItem), N = function (s) { return (String(s).replace(/,/g, '').match(/\d+(?:\.\d+)?/g) || []).map(Number); };
    if (m && m.rows.length >= items.length && items.length) {
      var have = {}; JSON.stringify([m.rows.map(function (r) { return r.c; }), m.foot || [], m.meta]).replace(/\d[\d,.]*/g, function (x) { N(x).forEach(function (n) { have[n] = 1; }); return ''; });
      if (!items.every(function (l) { return N(l.replace(/^\d+\.\s/, '')).every(function (n) { return have[n]; }); })) m = plain(L, items);
    }
    if (m) m.meta = m.meta.filter(function (x) { return x[1]; });
    return m;
  }

  /* ---------- टेबल की तस्वीर ---------- */
  var F = '"Noto Sans Devanagari","Nirmala UI",system-ui,Roboto,"Segoe UI",Arial,sans-serif';
  var logo = null; (function () { var i = new Image(); i.onload = function () { logo = i; }; i.src = './tsc-logo.jpg'; })();
  function wrap(g, s, w) {
    var out = [];
    String(s).split('\n').forEach(function (p) {
      var line = '';
      p.split(/\s+/).forEach(function (word) {
        while (g.measureText(word).width > w && word.length > 1) { // लंबा कोड बीच से तोड़ना
          var n = word.length; while (n > 1 && g.measureText(word.slice(0, n)).width > w) n--;
          while (n > 1 && /[\u0900-\u0903\u093A-\u094F\u200D]/.test(word[n])) n--;
          if (line) { out.push(line); line = ''; } out.push(word.slice(0, n)); word = word.slice(n);
        }
        var tr = line ? line + ' ' + word : word;
        if (line && g.measureText(tr).width > w) { out.push(line); line = word; } else line = tr;
      });
      out.push(line);
    });
    return out;
  }
  function pages(m, pageH) { // pageH न हो तो एक ही लंबी फोटो
    var W = pageH ? 1480 : 1080, M = 32, S = 29, LH = 42, PX = 14, PY = 15, cv = document.createElement('canvas'), g = cv.getContext('2d'), IN = W - 2 * M;
    var font = function (b, s) { g.font = (b ? '700 ' : '400 ') + (s || S) + 'px ' + F; };
    var mw = function (s, b, z) { font(b, z); return g.measureText(String(s)).width; };
    // कॉलम की चौड़ाई
    var fit = function () {
      var nat = m.cols.map(function (c, i) { return Math.ceil(Math.max(mw(c.t, 1, S - 3), Math.max.apply(null, m.rows.map(function (r) { return mw(r.c[i], c.b || c.red); }))) + 2 * PX); });
      var tot = nat.reduce(function (a, b) { return a + b; }, 0), flex = m.cols.map(function (c, i) { return c.w ? i : -1; }).filter(function (i) { return i >= 0; });
      if (tot <= IN) { flex.forEach(function (i) { nat[i] += (IN - tot) / flex.length; }); return nat; }
      var room = IN - nat.reduce(function (a, b, i) { return a + (m.cols[i].w ? 0 : b); }, 0), fs = flex.reduce(function (a, i) { return a + nat[i]; }, 0);
      if (room < 150 * flex.length) return null;
      var small = flex.filter(function (i) { return nat[i] <= room / flex.length; }), big = flex.filter(function (i) { return small.indexOf(i) < 0; }), left = room - small.reduce(function (a, i) { return a + nat[i]; }, 0), bs = big.reduce(function (a, i) { return a + nat[i]; }, 0);
      big.forEach(function (i) { nat[i] = left * nat[i] / bs; });
      return nat;
    };
    var cw = fit(); while (!cw && S > 21) { S -= 2; LH = Math.round(S * 1.45); PX = 10; cw = fit(); }
    if (!cw) { var k = m.cols.length; cw = m.cols.map(function (c) { return IN / k; }); }
    var rows = m.rows.map(function (r) { var c = m.cols.map(function (x, i) { font(x.b || x.red); return wrap(g, r.c[i], cw[i] - 2 * PX); }); return { r: r, c: c, h: Math.max.apply(null, c.map(function (x) { return x.length; })) * LH + 2 * PY }; });
    font(1, S - 3); var hc = m.cols.map(function (c, i) { return wrap(g, c.t, cw[i] - 2 * PX); }), hh = Math.max.apply(null, hc.map(function (x) { return x.length; })) * (LH - 3) + 2 * PY;
    font(0, 24); var tx = M + 134, addr = wrap(g, ME.addr, W - tx - M);
    var headH = Math.max(150, 40 + 50 + addr.length * 33 + 16);
    font(0, S); var meta = []; m.meta.forEach(function (x) { meta.push([x[0] + ': ', String(x[1])]); });
    var mlines = [], cur = null; meta.forEach(function (x) { var w = mw(x[0], 0, 27) + mw(x[1], 1, 27) + 44; if (!cur || cur.w + w > IN) { cur = { w: 0, x: [] }; mlines.push(cur); } cur.x.push([x, cur.w]); cur.w += w; });
    font(0, 27); var intro = m.intro ? wrap(g, m.intro, IN) : [], topH = 74 + mlines.length * 42 + intro.length * 40 + 14;
    font(0, 26); var note = m.note ? wrap(g, m.note, IN) : [], foot = m.foot || [], endH = foot.length * 56 + (note.length ? note.length * 38 + 26 : 0) + 12, stripH = 66;
    // पन्नों में बाँटना
    var P = [[]], y = headH + topH + hh, lim = pageH ? pageH - stripH - 16 : 1e9;
    rows.forEach(function (r) { if (y + r.h > lim && P[P.length - 1].length) { P.push([]); y = 100 + hh; } P[P.length - 1].push(r); y += r.h; });
    if (y + endH > lim) { var lp = P[P.length - 1]; P.push(lp.length > 1 ? [lp.pop()] : []); }
    return P.map(function (pr, pi) {
      var first = pi === 0, last = pi === P.length - 1, H = pageH || headH + topH + hh + rows.reduce(function (a, r) { return a + r.h; }, 0) + endH + stripH + 8;
      var c = document.createElement('canvas'); c.width = W; c.height = Math.ceil(H); g = c.getContext('2d'); g.textBaseline = 'middle';
      var T = function (s, x, yy, col, b, z, al) { font(b, z); g.fillStyle = col; g.textAlign = al || 'left'; g.fillText(s, x, yy); };
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height); var y = 0;
      if (first) {
        g.fillStyle = '#112F4C'; g.fillRect(0, 0, W, headH); g.fillStyle = '#fff'; g.fillRect(M, 20, 110, 110); if (logo) g.drawImage(logo, M + 4, 24, 102, 102);
        T(ME.name, tx, 46, '#fff', 1, 40); addr.forEach(function (a, i) { T(a, tx, 90 + i * 33, '#DCE7F2', 0, 24); }); y = headH;
        T(m.title, M, y + 42, '#112F4C', 1, 38); y += 74;
        mlines.forEach(function (l) { l.x.forEach(function (q) { T(q[0][0], M + q[1], y + 21, '#475569', 0, 27); T(q[0][1], M + q[1] + mw(q[0][0], 0, 27), y + 21, '#0F172A', 1, 27); }); y += 42; });
        intro.forEach(function (l) { T(l, M, y + 20, '#0F172A', 0, 27); y += 40; }); y += 14;
      } else { g.fillStyle = '#112F4C'; g.fillRect(0, 0, W, 76); T(ME.name + '  ·  ' + m.title, M, 38, '#fff', 1, 28); y = 100; }
      var top = y, xs = [M]; cw.forEach(function (w) { xs.push(xs[xs.length - 1] + w); });
      var cell = function (ls, i, yy, h, col, b, z, lh) { var a = m.cols[i].a, x = a === 'r' ? xs[i + 1] - PX : a === 'c' ? (xs[i] + xs[i + 1]) / 2 : xs[i] + PX, y0 = yy + h / 2 - (ls.length - 1) * lh / 2; ls.forEach(function (l, n) { T(l, x, y0 + n * lh, col, b, z, a === 'r' ? 'right' : a === 'c' ? 'center' : 'left'); }); };
      if (pr.length) {
        g.fillStyle = '#1E4E79'; g.fillRect(M, y, IN, hh); hc.forEach(function (h, i) { cell(h, i, y, hh, '#fff', 1, S - 3, LH - 3); }); y += hh;
        pr.forEach(function (r) {
          g.fillStyle = r.r.red ? '#FDECEC' : rows.indexOf(r) % 2 ? '#F1F5F9' : '#fff'; g.fillRect(M, y, IN, r.h);
          r.c.forEach(function (ls, i) { var cc = m.cols[i]; cell(ls, i, y, r.h, cc.red && r.r.red ? '#B42318' : '#0F172A', cc.b || (cc.red && r.r.red), S, LH); }); y += r.h;
          g.strokeStyle = '#94A3B8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(M, y); g.lineTo(M + IN, y); g.stroke();
        });
        g.beginPath(); xs.forEach(function (x) { g.moveTo(x, top); g.lineTo(x, y); }); g.moveTo(M, top); g.lineTo(M + IN, top); g.stroke();
      }
      if (last) {
        foot.forEach(function (f, i) { var big = i === foot.length - 1 && /total|Total/.test(f[0]); g.fillStyle = big ? '#DCE9F5' : '#F8FAFC'; g.fillRect(M, y, IN, 56); g.strokeStyle = '#94A3B8'; g.strokeRect(M, y, IN, 56); T(f[0], M + PX, y + 28, '#0F172A', 1, 28); T(f[1], M + IN - PX, y + 28, '#0F172A', 1, big ? 32 : 28, 'right'); y += 56; });
        if (note.length) { y += 20; note.forEach(function (l) { T(l, M, y + 18, '#334155', 0, 26); y += 38; }); }
      }
      g.fillStyle = '#112F4C'; g.fillRect(0, c.height - stripH, W, stripH);
      if (ME.phone) T('मोबाइल / WhatsApp: ' + ME.phone, M, c.height - stripH / 2, '#fff', 1, 27);
      T(P.length > 1 ? 'पन्ना ' + (pi + 1) + ' / ' + P.length : new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), W - M, c.height - stripH / 2, '#fff', 0, 25, 'right');
      return c;
    });
  }
  var blob = function (c, t, q) { return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error('photo')); }, t, q); }); };
  function pdf(cs) { // हर पन्ना एक साफ तस्वीर, A4
    return Promise.all(cs.map(function (c) { return blob(c, 'image/jpeg', 0.93).then(function (b) { return b.arrayBuffer(); }); })).then(function (js) {
      var E = new TextEncoder(), parts = [], at = 0, off = [], n = cs.length, add = function (x) { var u = typeof x === 'string' ? E.encode(x) : new Uint8Array(x); parts.push(u); at += u.length; }, obj = function (i, s) { off[i] = at; add(i + ' 0 obj\n' + s + '\nendobj\n'); };
      add('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Count ' + n + '/Kids[' + cs.map(function (_, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + ']>>');
      cs.forEach(function (c, i) {
        var k = 3 + i * 3, s = 'q 595 0 0 842 0 0 cm /I Do Q';
        obj(k, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ' + (k + 2) + ' 0 R>>>>/Contents ' + (k + 1) + ' 0 R>>'); obj(k + 1, '<</Length ' + s.length + '>>\nstream\n' + s + '\nendstream');
        off[k + 2] = at; add((k + 2) + ' 0 obj\n<</Type/XObject/Subtype/Image/Width ' + c.width + '/Height ' + c.height + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + js[i].byteLength + '>>\nstream\n'); add(js[i]); add('\nendstream\nendobj\n');
      });
      var x = at, t = 'xref\n0 ' + off.length + '\n0000000000 65535 f \n'; for (var i = 1; i < off.length; i++) t += String(off[i]).padStart(10, '0') + ' 00000 n \n';
      add(t + 'trailer\n<</Size ' + off.length + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF'); return new Blob(parts, { type: 'application/pdf' });
    });
  }

  /* ---------- भेजने का पन्ना ---------- */
  var openNow = null;
  function el(tag, css, txt) { var e = document.createElement(tag); e.style.cssText = css; if (txt) e.textContent = txt; return e; }
  function show(m, url, text) {
    if (openNow) openNow(true);
    var phone = (/(?:wa\.me\/|phone=)(\d{10,13})/.exec(url) || [])[1] || '', one = pages(m, 0), long = one[0].height > 2600, cs = long ? pages(m, 2094) : one;
    var name = (m.title + ' ' + (m.meta[0] ? m.meta[0][1] : '')).replace(/[^\p{L}\p{M}\d]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) + (long ? '.pdf' : '.png'), file = null, urls = [];
    var box = el('div', 'position:fixed;inset:0;z-index:2147483600;background:#F3F6FA;display:flex;flex-direction:column;font-family:' + F.replace(/"/g, "'") + ';color:#0F172A'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'WhatsApp पर टेबल भेजें'); box.id = 'wtable';
    var head = el('div', 'display:flex;gap:12px;align-items:center;background:#112F4C;color:#fff;padding:10px 12px;flex:none'), back = el('button', 'min-height:44px;padding:0 14px;border:1.5px solid #fff;border-radius:10px;background:none;color:#fff;font:700 16px inherit;font-family:inherit;cursor:pointer', '← पीछे'), ti = el('div', 'font-weight:700;font-size:18px;line-height:1.3', 'WhatsApp पर टेबल भेजें'); head.append(back, ti);
    var mid = el('div', 'flex:1;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch'), inner = el('div', 'max-width:720px;margin:0 auto'); mid.append(inner);
    cs.forEach(function (c, i) { var im = el('img', 'display:block;width:100%;height:auto;margin:0 0 12px;border:1px solid #CBD5E1;border-radius:6px;background:#fff'); im.alt = m.title + ' की टेबल' + (cs.length > 1 ? ', पन्ना ' + (i + 1) : ''); c.toBlob(function (b) { if (b) { var u = URL.createObjectURL(b); urls.push(u); im.src = u; } }); inner.append(im); });
    var bar = el('div', 'flex:none;background:#fff;border-top:1px solid #CBD5E1;padding:10px 12px calc(10px + env(safe-area-inset-bottom));'), bi = el('div', 'max-width:720px;margin:0 auto;display:grid;gap:8px'); bar.append(bi);
    var msg = el('div', 'font-size:15px;line-height:1.45;color:#334155'), B = function (t, main) { return el('button', 'min-height:50px;border-radius:12px;font-weight:700;font-size:17px;font-family:inherit;cursor:pointer;padding:8px 12px;' + (main ? 'background:#0B7A3E;color:#fff;border:0' : 'background:#fff;color:#112F4C;border:1.5px solid #64748B;font-size:15px'), t); };
    msg.setAttribute('role', 'status');
    var go = B('तैयार हो रहा है…', 1), two = el('div', 'display:grid;grid-template-columns:1fr 1fr;gap:8px'), save = B(long ? 'PDF रखें' : 'फोटो रखें'), old = B('सिर्फ लिखावट भेजें'); two.append(save, old); bi.append(msg, go, two); go.disabled = true;
    box.append(head, mid, bar); document.body.append(box); var keep = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; go.focus({ preventScroll: true });
    var closed = false; history.pushState(Object.assign({}, history.state, { wtable: 1 }), '');
    function close(quiet) { if (closed) return; closed = true; openNow = null; document.documentElement.style.overflow = keep; box.remove(); setTimeout(function () { urls.forEach(function (u) { URL.revokeObjectURL(u); }); }, 60000); if (!quiet && history.state && history.state.wtable) { skip = true; history.back(); } }
    openNow = close; back.onclick = function () { close(); };
    var touch = matchMedia('(pointer:coarse)').matches, who = phone ? ' (नंबर ' + phone.slice(-10) + ')' : '';
    var down = function () { var a = document.createElement('a'), u = URL.createObjectURL(file); urls.push(u); a.href = u; a.download = name; a.click(); };
    var chat = function () { realOpen('https://wa.me/' + phone + (phone ? '' : '?text=' + encodeURIComponent(m.cap)), '_blank', 'noopener'); };
    save.onclick = function () { if (file) { down(); msg.textContent = (long ? 'PDF' : 'फोटो') + ' आपके Downloads में आ गई।'; } };
    old.onclick = function () { realOpen(url, '_blank', 'noopener'); };
    (long ? pdf(cs) : blob(cs[0], 'image/png')).then(function (b) {
      file = new File([b], name, { type: b.type }); go.disabled = false;
      var data = { files: [file], text: m.cap }, can = false; try { can = touch && !!navigator.canShare && navigator.canShare(data); } catch (e) { /* */ }
      if (can) {
        go.textContent = 'WhatsApp पर भेजें'; msg.textContent = 'आगे WhatsApp चुनिए, फिर नाम चुनकर भेज दीजिए' + who + '।';
        go.onclick = function () { navigator.share(data).then(function () { msg.textContent = 'टेबल WhatsApp को दे दी गई।'; }, function (e) { if (e && e.name !== 'AbortError') { down(); msg.textContent = 'सीधे नहीं खुला। ' + (long ? 'PDF' : 'फोटो') + ' आपके Downloads में है, WhatsApp में 📎 से लगा दीजिए।'; } }); };
      } else if (!long && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        go.textContent = 'टेबल कॉपी करें और WhatsApp खोलें'; msg.textContent = 'WhatsApp की चैट खुलेगी' + who + '। वहाँ Ctrl + V दबाइए, फिर Send।';
        go.onclick = function () { navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]).then(function () { msg.textContent = 'टेबल कॉपी हो गई। WhatsApp की चैट में Ctrl + V दबाइए, फिर Send।'; chat(); }, function () { down(); msg.textContent = 'कॉपी नहीं हुई। फोटो आपके Downloads में है, चैट में 📎 से लगा दीजिए।'; chat(); }); };
      } else {
        go.textContent = (long ? 'PDF' : 'फोटो') + ' रखें और WhatsApp खोलें'; msg.textContent = 'फाइल Downloads में आएगी और चैट खुलेगी' + who + '। चैट में 📎 दबाकर वही फाइल लगाइए।';
        go.onclick = function () { down(); setTimeout(chat, 400); };
      }
    }).catch(function () { close(); realOpen(url, '_blank', 'noopener'); });
  }
  var skip = false;
  window.addEventListener('popstate', function (e) { if (skip) { skip = false; e.stopImmediatePropagation(); return; } if (openNow) { e.stopImmediatePropagation(); openNow(true); } }, true);
  window.addEventListener('keydown', function (e) { if (openNow && e.key === 'Escape') { e.stopImmediatePropagation(); openNow(); } }, true);
  function take(url) { // true = टेबल वाला पन्ना खुल गया
    if (typeof url !== 'string' || !WA.test(url)) return false;
    try { var text = new URL(url).searchParams.get('text') || '', m = text && safe(text); if (!m) return false; show(m, url, text); return true; } catch (e) { if (openNow) openNow(); console.error('wtable', e); return false; }
  }
  window.open = function (u) { if (take(u == null ? u : String(u))) return null; return realOpen.apply(null, arguments); };
  document.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[href]'); if (a && take(a.href)) { e.preventDefault(); e.stopPropagation(); } }, true);
  window.TSC_WTABLE = { parse: safe };
})();
