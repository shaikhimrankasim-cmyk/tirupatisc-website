// Help बटन (Update97): सिर्फ़ रास्ता दिखाता है और पढ़कर बताता है. कोई आंकड़ा नहीं बदलता.
// दो ताले: (1) server से सिर्फ़ GET (पढ़ना), (2) सिर्फ़ SAFE वाले बटन दबा सकता है, यानी स्क्रीन खोलने वाले. सेव / मंज़ूर / हटाएँ कभी नहीं.
// नया बटन बने तो यहीं G में एक लाइन जोड़ें, या उस बटन की फ़ाइल से: window.TSC_HELP_ADD({ id, k, t, s, go, el, tip, own })
(function () {
  'use strict';
  var PAGE = (/(bill|accounts|gst|hisab)\.html$/.exec(location.pathname) || [])[1] || '';
  if (PAGE === 'bill') return;
  var KEY = 'tsc-local-desktop-jwt', PEND = 'tsc-help-go';
  var me = { own: false, mgr: false, for: '' }, parties = null, typed = false, rec = null;
  function $(s, r) { return (r || document).querySelector(s); }
  function all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function txt(e) { return (e.textContent || '').replace(/\s+/g, ' ').trim(); }
  function token() { try { return localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function wait(fn, ms) { var end = Date.now() + (ms || 6000); return (function go() { var v = fn(); if (v) return Promise.resolve(v); if (Date.now() > end) return Promise.resolve(null); return sleep(120).then(go); })(); }
  function inr(n) { return '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
  function ago(d) { var p = String(d || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }

  // ताला 1: सिर्फ़ पढ़ना
  function read(path) {
    return window.fetch(path, { method: 'GET', headers: { Authorization: 'Bearer ' + token() } }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'जानकारी नहीं आई'); return j; });
    });
  }
  // ताला 2: सिर्फ़ ये बटन (स्क्रीन खोलने वाले)
  var SAFE = 'nav.bottom-nav button:not(.voice-nav),[data-testid=flow-in],[data-testid=flow-out],[data-testid=flow-add],.flow-tile,.flow-head button,[data-testid^=gst-tile-],[data-testid=party-row],[data-testid^=party-tab-],[data-testid=view-khata],nav.tabs [data-testid^=tab-],.tabs>button';
  function press(e) { if (!e || !e.matches(SAFE) || e.disabled) return false; e.click(); return true; }

  function navs() { return all('nav.bottom-nav button').filter(function (b) { return b.style.display !== 'none'; }); }
  var NAV = {
    home: function () { return navs()[0]; }, business: function () { return navs()[1]; }, reports: function () { return navs()[3]; }, history: function () { return navs()[4]; },
    party: function () { return navs().filter(function (b) { return /पार्टी/.test(txt(b)); })[0]; }, gst: function () { return $('[data-testid=nav-gst]'); },
    staff: function () { return navs().filter(function (b) { return /Staff|कर्मचारी|More/.test(txt(b)); })[0]; }
  };
  function tile(re) { return function () { return all('.flow-tile').filter(function (b) { return re.test(txt(b)); })[0]; }; }
  function btn(re) { return function () { return all('main button').filter(function (b) { return !b.closest('nav') && re.test(txt(b)) && b.offsetParent; })[0]; }; }
  function head(re) { return function () { return all('main h2,main h3,main summary').filter(function (b) { return re.test(txt(b)) && b.offsetParent; })[0]; }; }
  function q1(s) { return function () { return $(s); }; }

  // रास्तों की किताब. k = पहचान के शब्द, s = कदम, go = खोलने का रास्ता, el = जो चमकेगा
  var IN = [NAV.home, q1('[data-testid=flow-in]')], OUT = [NAV.home, q1('[data-testid=flow-out]')];
  var G = [
    { id: 'pbill', mgr: 1, k: ['purchase bill', 'purchase बिल', 'परचेस बिल', 'परचेज बिल', 'खरीद बिल', 'खरीदी बिल', 'खरेदी बिल', 'supplier bill'], t: 'Purchase बिल', s: ['Home पर "📥 माल आया" दबाएँ', '"Purchase बिल" दबाएँ', 'बिल की फोटो या PDF डालें, या हाथ से भरें', 'पार्टी, बिल नंबर और आइटम जाँचें, फिर सेव करें'], go: IN.concat(tile(/Purchase बिल/)), tip: 'यहाँ बिल की फोटो या PDF डालें, या नीचे हाथ से भरें।' },
    { id: 'short', mgr: 1, k: ['टूटा', 'टूट', 'तुटल', 'खराब', 'damage', 'broken', 'कम आया', 'कमी आई', 'short', 'नोट्स'], t: 'टूटा या कम आया माल (खरीद में)', s: ['"📥 माल आया" में "Purchase बिल" दबाएँ', 'बिल में आइटम की लाइन पर जाएँ', 'आइटम के पास "📝 नोट्स" दबाएँ', 'कितना कम आया या टूटा, वह नग लिखें'], go: IN.concat(tile(/Purchase बिल/)), el: q1('[data-testid=pb-note]'), tip: 'बिल में आइटम आने के बाद, उसके पास "📝 नोट्स" दबाएँ और टूटा या कम आया माल लिखें।' },
    { id: 'damaged', k: ['टूटा', 'टूट', 'तुटल', 'खराब', 'damage', 'damaged', 'broken', 'गोदाम में टूटा'], t: 'गोदाम में टूटा माल', s: ['Home स्क्रीन खोलें', 'नीचे "Damaged stock" बटन दबाएँ', 'आइटम, गोदाम और कितने नग टूटे, वह भरें'], go: [NAV.home], el: btn(/Damaged|खराब|ख़राब|टूटा|damage/i), tip: 'यह चमकता बटन दबाएँ, फिर आइटम और टूटे हुए नग भरें।' },
    { id: 'challan', k: ['चालान', 'चलान', 'challan', 'delivery'], t: 'चालान', s: ['Home पर "📥 माल आया" दबाएँ', '"चालान" दबाएँ', '"नया चालान" दबाएँ', 'पार्टी का नाम, आइटम और मात्रा भरें'], go: IN.concat(tile(/चालान/)), el: btn(/नया चालान/), tip: 'नया चालान डालने के लिए यह चमकता बटन दबाएँ।' },
    { id: 'slipin', k: ['कैश स्लिप', 'cash slip', 'कच्चा बिल', 'बिना बिल'], t: 'कैश स्लिप', s: ['माल आया हो तो "📥 माल आया", गया हो तो "📤 माल गया" दबाएँ', '"कैश स्लिप" दबाएँ', 'पर्ची नंबर, आइटम और मात्रा भरें'], go: IN.concat(tile(/कैश स्लिप/)), tip: 'आए हुए माल की कैश स्लिप यहाँ भरें। गए हुए माल की स्लिप "📤 माल गया" में है।' },
    { id: 'ocr', k: ['पर्ची', 'चिट्ठी', 'slip ocr', 'ocr', 'फोटो से', 'फ़ोटो से', 'handwritten'], t: 'पर्ची की फोटो पढ़वाना', s: ['Home पर "📤 माल गया" दबाएँ', '"AI Slip OCR" दबाएँ', 'पर्ची की फोटो डालें', 'पढ़े हुए आइटम जाँचें, फिर आगे बढ़ें'], go: OUT, el: tile(/AI Slip OCR/), tip: '"AI Slip OCR" दबाएँ और पर्ची की फोटो डालें।' },
    { id: 'inward', k: ['माल आया', 'आवक', 'inward', 'इनवर्ड', 'माल चढ़ा', 'माल आला', 'माल जमा'], t: 'आया हुआ माल चढ़ाना', s: ['Home पर "📥 माल आया" दबाएँ', 'पक्का बिल हो तो Purchase बिल, बिल बाद में आएगा तो चालान, बिना बिल का हो तो कैश स्लिप चुनें'], go: IN, tip: 'आपके पास जो कागज़ है, उसी का डिब्बा दबाएँ।' },
    { id: 'outward', k: ['माल गया', 'जावक', 'outward', 'आउटवर्ड', 'माल गेला', 'माल निकाल'], t: 'गया हुआ माल', s: ['Home पर "📤 माल गया" दबाएँ', 'कोटेशन, सेल बिल या कैश स्लिप चुनें'], go: OUT, tip: 'जो काम करना है, उसका डिब्बा दबाएँ।' },
    { id: 'quote', k: ['कोटेशन', 'कोटेसन', 'quotation', 'quote', 'estimate', 'एस्टीमेट', 'भाव पत्र'], t: 'कोटेशन', s: ['Home पर "📤 माल गया" दबाएँ', '"कोटेशन" दबाएँ', 'ग्राहक का नाम और आइटम भरें, MRP अपने आप आएगी', 'जाँचकर सेव करें। कोटेशन से स्टॉक कम नहीं होता'], go: OUT.concat(tile(/कोटेशन/)), el: q1('[data-testid=mk-quote]'), tip: 'यहाँ ग्राहक का नाम और आइटम भरें। कोटेशन से स्टॉक कम नहीं होता।' },
    { id: 'sale', k: ['सेल बिल', 'सेल', 'sale bill', 'बिक्री बिल', 'विक्री बिल', 'invoice', 'ग्राहक का बिल', 'बिल बना'], t: 'सेल बिल', s: ['Home पर "📤 माल गया" दबाएँ', '"सेल बिल" दबाएँ', 'ग्राहक का नाम, आइटम और मात्रा भरें', 'जाँचकर सेव करें। सेल बिल से स्टॉक कम होता है'], go: OUT.concat(tile(/सेल बिल/)), el: q1('[data-testid=new-sale],[data-testid=mk-sale]'), tip: 'नया सेल बिल बनाने के लिए यह चमकता बटन दबाएँ। ध्यान रखें, सेल बिल से स्टॉक कम होता है।' },
    { id: 'return', k: ['सेल रिटर्न', 'रिटर्न', 'वापसी', 'माल वापस', 'return', 'परत'], t: 'ग्राहक का माल वापस', s: ['नीचे "Sales & Quotes" दबाएँ', 'ऊपर दूसरा खाना "Sales & Returns" दबाएँ', 'ग्राहक का बिल ढूँढें', 'उस बिल पर Return दबाएँ और नग भरें'], go: [NAV.business, function () { return all('main .tabs>button')[1]; }], tip: 'ग्राहक का बिल ढूँढें, फिर उसी बिल पर Return दबाएँ।' },
    { id: 'customer', k: ['ग्राहक', 'कस्टमर', 'customer'], t: 'ग्राहक', s: ['नीचे "Sales & Quotes" दबाएँ', 'ऊपर तीसरा खाना "Customers" दबाएँ'], go: [NAV.business, function () { return all('main .tabs>button')[2]; }], tip: 'यहाँ ग्राहकों के नाम और नंबर हैं।' },
    { id: 'transfer', k: ['ट्रांसफर', 'transfer', 'एक गोदाम से दूसरे', 'दूसरे गोदाम', 'गोदाम बदल'], t: 'एक गोदाम से दूसरे में माल', s: ['Home स्क्रीन खोलें', 'नीचे "Transfer" बटन दबाएँ', 'आइटम, किस गोदाम से और किस गोदाम में, और मात्रा भरें'], go: [NAV.home], el: btn(/Transfer|ट्रांसफर|ट्रान्सफर|स्थानांतर/i), tip: 'यह चमकता बटन दबाएँ और दोनों गोदाम चुनें।' },
    { id: 'history', k: ['हिस्ट्री', 'इतिहास', 'history', 'कब आया', 'कब गया', 'पुरानी एंट्री'], t: 'पुरानी एंट्री', s: ['नीचे "History" दबाएँ', 'यहाँ दिखेगा कि कौन सा माल कब आया और कब गया'], go: [NAV.history], tip: 'यहाँ आने-जाने की पूरी लिस्ट है।' },
    { id: 'register', mgr: 1, k: ['purchase रजिस्टर', 'परचेस रजिस्टर', 'खरीद रजिस्टर', 'पुराने बिल', 'पुराना बिल', 'register'], t: 'खरीद के पुराने बिल', s: ['Home पर "📥 माल आया" दबाएँ', '"Purchase रजिस्टर" दबाएँ', 'पार्टी या बिल नंबर लिखकर ढूँढें'], go: IN.concat(tile(/Purchase रजिस्टर/)), tip: 'पार्टी का नाम या बिल नंबर लिखकर ढूँढें।' },
    { id: 'supplier', own: 1, k: ['नया सप्लायर', 'सप्लायर', 'supplier', 'नई पार्टी', 'नई कंपनी'], t: 'नया सप्लायर', s: ['Home पर "📥 माल आया" दबाएँ', '"नया सप्लायर" दबाएँ', 'नाम और GST नंबर भरें'], go: IN.concat(tile(/नया सप्लायर/)), tip: 'यहाँ नई कंपनी का नाम और GST नंबर भरें।' },
    { id: 'additem', own: 1, k: ['नया आइटम', 'आइटम जोड़', 'add product', 'नया प्रोडक्ट', 'product add', 'कैटलॉग डाल'], t: 'नया आइटम जोड़ना', s: ['Home पर "＋ Add product" दबाएँ', 'एक आइटम हाथ से, या पूरी फाइल से चुनें'], go: [NAV.home, q1('[data-testid=flow-add]')], tip: 'एक आइटम के लिए पहला, पूरी फाइल के लिए दूसरा बटन दबाएँ।' },
    { id: 'reports', own: 1, k: ['रिपोर्ट', 'report', 'अहवाल', 'कम स्टॉक', 'low stock'], t: 'माल की रिपोर्ट', s: ['नीचे "Reports" दबाएँ', 'गोदाम, ब्रांड, दिन या महीने का खाना चुनें'], go: [NAV.reports], tip: 'ऊपर से जो रिपोर्ट चाहिए, उसका खाना दबाएँ।' },
    { id: 'staff', own: 1, k: ['स्टाफ', 'staff', 'कर्मचारी', 'पासवर्ड', 'password', 'मैनेजर जोड़', 'अनुमति'], t: 'स्टाफ और उनकी अनुमति', s: ['नीचे "Staff & godowns" दबाएँ', 'स्टाफ का नाम ढूँढें', 'वहीं से पासवर्ड, काम और गोदाम की अनुमति बदलती है'], go: [NAV.staff], tip: 'नीचे जाकर स्टाफ का नाम ढूँढें।' },
    { id: 'godown', own: 1, k: ['नया गोदाम', 'गोदाम जोड़', 'गोडाउन जोड़', 'गोदाम बंद', 'add godown'], t: 'गोदाम जोड़ना या बंद करना', s: ['नीचे "Staff & godowns" दबाएँ', 'सबसे ऊपर गोदाम की लिस्ट है'], go: [NAV.staff], tip: 'गोदाम जोड़ने और बंद करने के बटन यहीं ऊपर हैं।' },
    { id: 'tally', own: 1, k: ['tally', 'टैली', 'टेली', 'टॅली'], t: 'Tally और ऐप का मिलान', s: ['नीचे "Tally ↔ Application हिसाब" दबाएँ', 'Tally की फाइल डालें', 'जिन आइटम में फर्क है, वे लिस्ट में दिखेंगे'], why: 'यहाँ फाइल डालने से सिर्फ़ मिलान दिखता है। ऐप का स्टॉक नहीं बदलता।', page: 'hisab', tip: 'यहाँ Tally की फाइल डालें। फर्क वाले आइटम नीचे लिस्ट में आएँगे।' },
    { id: 'gst3b', own: 1, k: ['3b', '3 b', '3बी', 'थ्री बी', 'जीएसटी भर', 'gst भर', 'कितना टैक्स'], t: 'GSTR-3B की तैयारी', s: ['नीचे "GST हिसाब" दबाएँ', '"3B तैयारी शीट" दबाएँ', 'तिमाही चुनें और आंकड़े जाँचें', 'Excel या प्रिंट CA को दें'], why: 'यह सिर्फ़ शीट बनाता है। GST पोर्टल पर अपने आप कुछ जमा नहीं होता।', go: [NAV.gst, q1('[data-testid=gst-tile-sheet3b]')], tip: 'तिमाही चुनें, आंकड़े देखें, फिर Excel या प्रिंट आप खुद निकालें।' },
    { id: 'gstr1', own: 1, k: ['r1', 'r 1', 'आर वन', 'आर 1', 'gstr1', 'gstr-1', 'gstr 1'], t: 'GSTR-1 के आंकड़े', s: ['नीचे "GST हिसाब" दबाएँ', '"2B · GSTR-1 · 3B · ITC रजिस्टर" दबाएँ', 'तिमाही चुनकर आंकड़े देखें'], why: 'यहाँ R1 के भरे हुए आंकड़े दिखते हैं। R1 की फाइल पोर्टल पर जमा करना CA का काम है, ऐप खुद जमा नहीं करता।', go: [NAV.gst, q1('[data-testid=gst-tile-register]')], tip: 'तिमाही चुनें और GSTR-1 के आंकड़े देखें।' },
    { id: 'gstpend', own: 1, k: ['2b', '2 b', '2बी', 'itc', 'इनपुट', 'बिल नहीं आया', 'gst में फर्क', 'gst फर्क', 'gst दिक्कत', 'जीएसटी में', 'gst में', 'gst मिलान', 'बाकी काम'], t: 'GST में क्या अटका है', s: ['नीचे "GST हिसाब" दबाएँ', '"बाकी काम" दबाएँ', 'लाल: पोर्टल पर है पर ऐप में नहीं। नीला: ऐप में है पर पोर्टल पर नहीं'], why: 'लाल वाले बिल पार्टी से मँगाकर चढ़ाने पर इनपुट मिल सकता है। नीले वाले में पार्टी को अपने R1 में बिल डालना होगा।', go: [NAV.gst, q1('[data-testid=gst-tile-tasks]')], tip: 'हर डिब्बे में पार्टी और बिल नंबर लिखा है। पहले लाल वाले देखें।' },
    { id: 'rcm', own: 1, k: ['rcm', 'आरसीएम', 'भाड़ा', 'बैंक चार्ज', 'transport'], t: 'बिना बिल का खर्च और RCM', s: ['नीचे "GST हिसाब" दबाएँ', '"बिना बिल का खर्च और RCM" दबाएँ'], go: [NAV.gst, q1('[data-testid=gst-tile-expense]')], tip: 'बैंक चार्ज और भाड़े के बिल यहाँ हैं।' },
    { id: 'gst', own: 1, k: ['gst', 'जीएसटी'], t: 'GST हिसाब', s: ['नीचे "GST हिसाब" दबाएँ', 'जो काम है, उसका डिब्बा दबाएँ'], go: [NAV.gst], tip: 'हर डिब्बे में लिखा है कि अंदर क्या दिखेगा।' },
    { id: 'susp', own: 1, k: ['सस्पेंस', 'suspense', 'एंट्री कहाँ गई', 'एंट्री नहीं मिल', 'गलत जगह', 'गलत एंट्री'], t: 'अटकी या भटकी हुई एंट्री', s: ['नीचे "अकाउंट" दबाएँ', '"⏳ सस्पेंस" दबाएँ: जिन एंट्री की जगह तय नहीं, वे यहाँ हैं', 'यहाँ न मिले तो "📚 लेजर" में उस खाते को खोलें'], why: 'सही जगह चुनने पर रकम पुराने खाते से हटकर नए खाते में दिखेगी। चुनना और सेव करना आपको है।', page: 'accounts', go: [q1('[data-testid=tab-susp]')], tip: 'जिन एंट्री की जगह तय नहीं हुई, वे यहाँ हैं। सही जगह आप खुद चुनें।' },
    { id: 'heads', own: 1, k: ['हेड', 'बैलेंस शीट', 'balance sheet', 'दूसरे खाते', 'खाता बदल'], t: 'एंट्री का हेड देखना', s: ['नीचे "अकाउंट" दबाएँ', '"📚 लेजर" दबाएँ', 'जिस हेड में एंट्री है, वह खाता खोलें', 'एंट्री वहीं से आप खुद सुधारें'], why: 'एक खर्चे के हेड से दूसरे खर्चे के हेड में डालने पर कुल मुनाफ़ा वही रहता है। खर्चे से किसी और तरह के खाते में डालने पर मुनाफ़ा बदल सकता है, इसलिए CA से पूछ लें।', page: 'accounts', go: [q1('[data-testid=tab-ledger]')], tip: 'जिस हेड में एंट्री है, उस खाते पर दबाएँ।' },
    { id: 'pl', own: 1, k: ['प्रॉफिट', 'profit', 'नफा', 'मुनाफ', 'नुकसान', 'p&l'], t: 'नफा-नुकसान', s: ['नीचे "अकाउंट" दबाएँ', '"📊 नफा-नुकसान" दबाएँ'], page: 'accounts', go: [q1('[data-testid=tab-report]')], tip: 'ऊपर से महीना चुनें।' },
    { id: 'bank', own: 1, k: ['बैंक स्टेटमेंट', 'बैंक', 'bank'], t: 'बैंक की एंट्री', s: ['नीचे "अकाउंट" दबाएँ', '"🏦 बैंक" दबाएँ', 'स्टेटमेंट डालें और हर एंट्री जाँचकर हाँ करें'], page: 'accounts', go: [q1('[data-testid=tab-bank]')], tip: 'बैंक की एंट्री यहाँ हैं। हाँ आप खुद दबाएँ।' },
    { id: 'expense', own: 1, k: ['खर्च', 'खर्चा', 'expense', 'लाइट बिल', 'किराया', 'अकाउंट', 'account'], t: 'खर्च और आमदनी की एंट्री', s: ['नीचे "अकाउंट" दबाएँ', '"✍️ एंट्री" दबाएँ', 'बोलकर या लिखकर एंट्री करें'], page: 'accounts', go: [q1('[data-testid=tab-entry]')], tip: 'यहाँ एंट्री बोलें या लिखें। सेव आप खुद करें।' }
  ];
  window.TSC_HELP_ADD = function (g) { G = G.filter(function (x) { return x.id !== g.id; }); G.push(g); };

  // ---- स्क्रीन ----
  var css = document.createElement('style');
  css.textContent = '#tsch-fab{position:fixed;right:14px;bottom:18px;z-index:30;min-height:52px;padding:0 20px;border:2px solid #fff;border-radius:28px;background:#1D4ED8;color:#fff;font:700 17px system-ui,sans-serif;box-shadow:0 4px 14px rgba(15,42,74,.4);cursor:pointer}' +
    '#tsch{position:fixed;inset:0;z-index:8000;display:none;justify-content:flex-end;background:rgba(13,32,50,.45);font:400 16px/1.5 system-ui,sans-serif;color:#0F2A4A}#tsch.on{display:flex}#tsch *{box-sizing:border-box}' +
    '#tsch>div{display:flex;flex-direction:column;width:100%;max-width:460px;height:100%;background:#F1F5FB}' +
    '#tsch header{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px;background:#1D4ED8;color:#fff}#tsch header b{font-size:19px;display:block}#tsch header small{font-size:14px;color:#fff}' +
    '#tsch button{min-height:46px;border:0;border-radius:12px;padding:6px 14px;font:700 16px system-ui,sans-serif;cursor:pointer;color:#0F2A4A;background:#DBEAFE}#tsch header button{background:#fff}' +
    '#tsch-log{flex:1;overflow:auto;padding:14px}.tsch-m{background:#fff;border:1px solid #CBD5E1;border-radius:4px 14px 14px 14px;padding:10px 14px;margin:0 0 12px;overflow-wrap:anywhere}.tsch-m.me{margin-left:48px;background:#DBEAFE;border-radius:14px 4px 14px 14px}.tsch-m.bad{border:2px solid #991B1B;background:#FEF2F2;color:#991B1B;font-weight:600}' +
    '.tsch-m ol,.tsch-m ul{margin:6px 0;padding-left:22px}.tsch-m p{margin:6px 0}.tsch-m .n{font-size:14px;color:#475569}#tsch .go{display:block;width:100%;margin-top:10px;background:#15803D;color:#fff}#tsch .al{display:block;width:100%;margin-top:8px;text-align:left}' +
    '#tsch-ch{display:flex;gap:8px;overflow-x:auto;padding:8px 12px}#tsch-ch button{flex:none;background:#fff;border:1px solid #1D4ED8;color:#1D4ED8;font-weight:600;font-size:15px}' +
    '#tsch form{display:flex;gap:6px;padding:8px 10px calc(10px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid #CBD5E1}#tsch input{flex:1;min-width:0;height:48px;border:1.5px solid #94A3B8;border-radius:12px;padding:0 12px;font-size:16px;background:#fff;color:#0F172A}#tsch #tsch-mic{background:#B91C1C;color:#fff;padding:6px 12px}#tsch #tsch-mic.on{background:#15803D}#tsch form [type=submit]{background:#1D4ED8;color:#fff;padding:6px 12px}' +
    '#tsch-tip{position:fixed;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top,0px));z-index:7900;max-width:560px;margin:auto;display:flex;gap:10px;align-items:center;background:#FEF3C7;border:2px solid #B45309;border-radius:14px;padding:10px 12px;color:#451A03;font:600 16px/1.45 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25)}#tsch-tip span{flex:1}#tsch-tip button{flex:none;min-height:44px;border:0;border-radius:10px;padding:0 14px;background:#B45309;color:#fff;font:700 15px system-ui,sans-serif}' +
    '.tsch-glow{outline:4px solid #F59E0B!important;outline-offset:3px;border-radius:10px}@media print{#tsch-fab,#tsch,#tsch-tip{display:none!important}}';
  document.head.appendChild(css);
  var fab, box, log, inp, mic, last = 0;
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; }
  function say(parts, cls) { // parts: 'लिखावट' | {ol} | {ul} | {n} | DOM. सब कुछ textContent से, इसलिए नाम में कुछ भी हो, सुरक्षित
    var m = mk('div', 'tsch-m' + (cls ? ' ' + cls : ''));
    [].concat(parts).forEach(function (p) {
      if (!p) return; if (p.nodeType) return m.appendChild(p);
      if (p.ol || p.ul) { var l = mk(p.ol ? 'ol' : 'ul'); (p.ol || p.ul).forEach(function (x) { l.appendChild(mk('li', '', x)); }); return m.appendChild(l); }
      if (p.b) { var t = mk('p'); t.appendChild(mk('b', '', p.b)); return m.appendChild(t); }
      m.appendChild(mk('p', p.n ? 'n' : '', p.n || p));
    });
    log.appendChild(m); m.scrollIntoView({ block: 'nearest' }); return m;
  }
  function goBtn(text, fn) { var b = mk('button', 'go', text); b.onclick = fn; return b; }
  var NOTE = { n: 'Help ने कुछ नहीं बदला। भरना और सेव करना आपको है।' };
  function no(what) { say(what + ' सिर्फ़ मालिक के login पर खुलता है। क्या करें: मालिक से पूछें।', 'bad'); }

  function build() {
    if (box) return;
    box = mk('div'); box.id = 'tsch'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Help');
    var w = mk('div'), h = mk('header'), t = mk('div'), x = mk('button', '', 'बंद करें'); t.appendChild(mk('b', '', 'Help')); t.appendChild(mk('small', '', 'रास्ता बताता है, कुछ बदलता नहीं')); h.appendChild(t); h.appendChild(x); x.onclick = close;
    log = mk('div'); log.id = 'tsch-log'; log.setAttribute('aria-live', 'polite'); var ch = mk('div'); ch.id = 'tsch-ch';
    var f = mk('form'); inp = mk('input'); inp.placeholder = 'लिखें या 🎤 दबाकर बोलें'; inp.setAttribute('aria-label', 'Help से सवाल'); inp.autocomplete = 'off'; mic = mk('button', '', '🎤'); mic.id = 'tsch-mic'; mic.setAttribute('aria-label', 'बोलकर पूछें'); mic.onclick = listen;
    var s = mk('button', '', 'भेजें'); s.type = 'submit'; f.appendChild(inp); f.appendChild(mic); f.appendChild(s);
    f.onsubmit = function (e) { e.preventDefault(); var v = inp.value.trim(); inp.value = ''; if (v) ask(v); };
    [h, log, ch, f].forEach(function (e) { w.appendChild(e); }); box.appendChild(w); document.body.appendChild(box);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('on')) close(); });
  }
  function open() {
    build(); box.classList.add('on'); clearTip();
    who().then(function () {
      var list = me.own ? ['पार्टी के लेजर में फर्क कहाँ है?', 'Tally से मिलान कहाँ होगा?', '3B कहाँ बनेगा?', 'GST में क्या अटका है?', 'एंट्री कहाँ गई?', 'MRP कहाँ बदलेगी?', 'Purchase बिल कहाँ डालूँ?'] : ['चालान कहाँ डालूँ?', 'कोटेशन कैसे बनेगा?', 'सेल बिल कहाँ बनेगा?', 'टूटा हुआ माल कहाँ लिखूँ?', 'गोदाम से गोदाम माल कैसे भेजूँ?', 'पर्ची की फोटो कहाँ डालूँ?'];
      var ch = $('#tsch-ch'); ch.textContent = ''; list.forEach(function (x) { var b = mk('button', '', x); b.onclick = function () { ask(x); }; ch.appendChild(b); });
      if (!log.children.length) say([{ b: 'नमस्ते! क्या मदद करूँ?' }, me.own ? 'दिक्कत बताइए या पूछिए कि काम कहाँ होगा। मैं वहाँ तक ले जाऊँगा।' : 'पूछिए कि कौन सी एंट्री कहाँ होगी। किसी आइटम का स्टॉक या MRP भी पूछ सकते हैं।']);
    });
  }
  function close() { if (rec) try { rec.abort(); } catch (e) { /* */ } box.classList.remove('on'); if (fab) fab.focus(); }
  function who() { // server से पूछकर; जवाब न आए तो सबसे कम अनुमति
    var t = token(); if (me.for === t && t) return Promise.resolve();
    return read('/api/pbills/me').then(function (j) { me = { own: !!j.isOwner, mgr: !!j.isManager, for: t }; }, function () { me = { own: false, mgr: false, for: '' }; });
  }

  function listen() {
    var R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return say('इस फोन के browser में बोलने की सुविधा नहीं है। क्या करें: Chrome में खोलें, या लिखकर पूछें।', 'bad');
    if (rec) { try { rec.stop(); } catch (e) { /* */ } return; }
    var lang = 'hi-IN'; try { if (localStorage.getItem('tsc-language') === 'mr') lang = 'mr-IN'; } catch (e) { /* */ }
    rec = new R(); rec.lang = lang; rec.interimResults = false; rec.maxAlternatives = 1; mic.classList.add('on'); inp.placeholder = 'सुन रहा हूँ, बोलिए…';
    rec.onresult = function (e) { var s = e.results[0][0].transcript; if (s) ask(s); };
    rec.onerror = function (e) { if (e.error === 'aborted') return; say(e.error === 'not-allowed' ? 'माइक की अनुमति बंद है। क्या करें: browser की सेटिंग में इस साइट का माइक चालू करें।' : 'आवाज़ साफ़ नहीं आई। क्या करें: फिर से 🎤 दबाकर बोलें, या लिखकर पूछें।', 'bad'); };
    rec.onend = function () { rec = null; mic.classList.remove('on'); inp.placeholder = 'लिखें या 🎤 दबाकर बोलें'; };
    try { rec.start(); } catch (e) { rec = null; mic.classList.remove('on'); }
  }

  // ---- सवाल समझना (फोन में ही, AI को कुछ नहीं जाता) ----
  function norm(s) { return ' ' + String(s).toLowerCase().normalize('NFC').replace(/़/g, '').replace(/[?!।,"“”]/g, ' ').replace(/\s+/g, ' ') + ' '; }
  function hit(g, s) { var n = 0; g.k.forEach(function (w) { var x = norm(w).trim(); if (/^[a-z0-9 &-]+$/.test(x) ? s.indexOf(' ' + x) >= 0 : s.indexOf(x) >= 0) n = Math.max(n, x.length); }); return n; }
  function allowed(g) { return g.own ? me.own : g.mgr ? me.own || me.mgr : true; }
  var FILL = /^(का|की|के|को|में|मे|से|पर|है|हैं|हे|क्या|कितना|कितनी|कितने|कितन|और|मुझे|बताओ|बताइए|बता|दो|दिखाओ|दिखा|चाहिए|स्टॉक|स्टाक|stock|mrp|एमआरपी|रेट|rate|price|भाव|कीमत|नग|पीस|piece|अभी|कहाँ|कहां|कैसे|करना|करनी|करो|कर|बदलना|बदलनी|बदलेगी|बदलेगा|बदल|बदलो|बदलूँ|बदलू|update|आहे|किती|सांगा|कुठे|the|of|is|what|how|much|show|me|रुपये|रुपए|rs|नया|नई|गोदाम|available|बचा|कुल|हमारे|पास|खाली|edit|item|आइटम|\d{2,}|₹\d+)$/;
  function itemWords(s) { return s.trim().split(' ').filter(function (w) { return w && !FILL.test(w); }).join(' '); }

  function ask(text) {
    say(text, 'me'); var id = ++last, s = norm(text);
    return who().then(function () { if (id === last) return answer(s); }).catch(function (e) { say((e && e.message || 'जानकारी नहीं आई') + ' क्या करें: इंटरनेट देखकर फिर पूछें।', 'bad'); });
  }
  function answer(s) {
    var has = function (re) { return re.test(s); };
    if (has(/खरीद(ी)? ?(का )?(रेट|भाव|कीमत)|purchase rate|cost|लागत|मार्जिन|margin/) && !me.own) return no('खरीद का रेट');
    if (me.own && has(/(बटन|button).*(लगा|जोड|हटा|चाहिए)|(लगाओ|जोडो).*(बटन|button)/)) return say('स्क्रीन पर नया बटन लगाने की सुविधा अभी बन रही है। क्या करें: तब तक बटन की बात Claude की चैट में लिखें।', 'bad');
    if (has(/पार्टी|लेजर|लेजऱ|ledger|party|बाकी कितना|कितना देना|उधार/) && !has(/नई पार्टी/)) return me.own ? party(s) : no('पार्टी का हिसाब');
    var rate = has(/ (mrp|एमआरपी|रेट|rate|भाव|कीमत|price)/), change = has(/बदल|कर दो|करो|update|edit|सुधार/), w = itemWords(s);
    if (rate && change) { if (!me.own) return no('MRP या रेट बदलना'); return item(w, true); }
    if (has(/टूट|तुटल|खराब|damage|broken/) && (me.own || me.mgr) && !has(/गोदाम|बिल|खरीद|नोट्स/)) { // दो जगह होती है, इसलिए पूछो
      var pick = function (id, t) { var b = mk('button', 'al', t); b.onclick = function () { guide(G.filter(function (g) { return g.id === id; })[0]); }; return b; };
      return say([{ b: 'माल कब टूटा?' }, pick('short', 'खरीद में ही टूटा या कम आया'), pick('damaged', 'बाद में गोदाम में टूटा')]);
    }
    var best = null, top = 0; G.forEach(function (g) { var n = hit(g, s); if (!n) return; if (allowed(g)) n += 0.5; if (n > top) { top = n; best = g; } });
    if ((rate || has(/स्टॉक|stock|कितन|किती|बचा/)) && w && !(best && top > 6)) return item(w, false);
    if (best && allowed(best)) return guide(best);
    if (best) return best.own ? no(best.t) : say(best.t + ' आपके login में नहीं है। क्या करें: यह काम मैनेजर या मालिक से करवाएँ।', 'bad');
    var nb = navs().filter(function (b) { return !b.classList.contains('voice-nav') && txt(b).toLowerCase().split(/[\s↔&/]+/).some(function (p) { return p.length > 2 && s.indexOf(norm(p).trim()) >= 0; }); })[0]; // आगे जुड़े नए बटन
    if (nb) return guide({ id: 'nav', t: txt(nb), s: ['नीचे "' + txt(nb) + '" दबाएँ'], go: [function () { return nb; }], tip: '"' + txt(nb) + '" खुल गया।' });
    say(['यह सवाल मैं समझ नहीं पाया। अंदाज़े से गलत रास्ता नहीं बताऊँगा।', 'क्या करें: काम का नाम बोलें, जैसे "चालान", "कोटेशन", "सेल बिल" या "ट्रांसफर"।'], 'bad');
  }
  function guide(g) { say([{ b: g.t }, { ol: g.s }, g.why ? 'क्या होगा: ' + g.why : null, goBtn('वहाँ ले चलो', function () { leave(function () { run(g); }); }), NOTE]); }
  function item(w, edit) {
    if (!w) return say('किस आइटम का? क्या करें: नाम या कोड भी बोलें, जैसे "बिब कॉक की MRP"।', 'bad');
    guide({ id: 'item', t: edit ? 'MRP आप खुद बदलेंगे, मैं जगह दिखाता हूँ' : '"' + w + '" का स्टॉक और MRP', s: edit ? ['Home पर आइटम ढूँढें', 'सही आइटम पर "Edit" दबाएँ', 'नई MRP लिखकर सेव करें'] : ['Home पर खोज में "' + w + '" लिखें', 'हर आइटम के सामने स्टॉक, गोदाम और MRP दिखेगी'], why: edit ? 'नई MRP आगे के कोटेशन और बिल में आएगी। पुराने बिल नहीं बदलेंगे।' : null, find: w, edit: edit, go: [NAV.home], tip: edit ? 'सही आइटम देखकर "Edit" आप खुद दबाएँ।' : 'नीचे देखें: हर आइटम के सामने स्टॉक और MRP है।' });
  }

  // ---- पार्टी के लेजर की जाँच ----
  function bone(w) { // हिंदी और अंग्रेज़ी नाम मिलाने के लिए: सिर्फ़ व्यंजन की आवाज़
    var D = { 'क': 'k', 'ख': 'k', 'ग': 'g', 'घ': 'g', 'च': 'c', 'छ': 'c', 'ज': 'j', 'झ': 'j', 'ट': 't', 'ठ': 't', 'ड': 'd', 'ढ': 'd', 'ण': 'n', 'त': 't', 'थ': 't', 'द': 'd', 'ध': 'd', 'न': 'n', 'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'b', 'म': 'n', 'र': 'r', 'ल': 'l', 'ळ': 'l', 'व': 'v', 'श': 's', 'ष': 's', 'स': 's', 'ं': 'n', 'ँ': 'n' };
    return w.toLowerCase().replace(/ph/g, 'f').replace(/ch/g, 'C').replace(/sh/g, 's').replace(/([bdgjkt])h/g, '$1').replace(/ck|q|c/g, 'k').replace(/C/g, 'c').replace(/z/g, 'j').replace(/x/g, 'ks').replace(/w/g, 'v').replace(/m/g, 'n').replace(/[\u0900-\u097F]/g, function (c) { return D[c] || ''; }).replace(/[^a-z0-9]|[aeiouyh]/g, '').replace(/(.)\1+/g, '$1');
  }
  var PFILL = /^(पार्टी|party|लेजर|ledger|फर्क|फरक|गलती|गडबड|दिक्कत|कहाँ|कहां|क्यों|हिसाब|खाता|खाते|बाकी|बकाया|उधार|देना|लेना|मिल|नहीं|रहा|रही|आ|हो|गई|गया|देखो|देखना|जाँच|चेक|check|कोई|किस|क्यूँ|एंट्री)$/;
  function party(s) {
    var ws = s.trim().split(' ').filter(function (w) { return w && !PFILL.test(w) && !FILL.test(w) && bone(w).length > 1; });
    var get = parties ? Promise.resolve(parties) : Promise.all(['current', 'last'].map(function (t) { return read('/api/parties?tab=' + t + '&q='); })).then(function (r) { var seen = {}; parties = []; r.forEach(function (x, i) { (x.rows || []).forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; p.tab = i ? 'last' : 'current'; parties.push(p); } }); }); setTimeout(function () { parties = null; }, 60000); return parties; });
    if (!ws.length) return say([{ b: 'किस पार्टी का लेजर देखूँ?' }, 'पार्टी का नाम भी बोलें, जैसे "राज ट्रेडर्स के लेजर में फर्क कहाँ है"।', goBtn('पार्टी की लिस्ट खोलो', function () { leave(function () { run({ id: 'plist', go: [NAV.party], tip: 'यहाँ पार्टी का नाम ढूँढकर उस पर दबाएँ।' }); }); })]);
    return get.then(function (list) {
      var q = ws.map(bone), sc = list.map(function (p) { var b = (p.name + ' ' + (p.aliases || '')).split(/[\s.,&()/-]+/).map(bone).filter(Boolean), n = 0; q.forEach(function (x) { if (b.indexOf(x) >= 0) n += 2; else if (x.length > 2 && b.some(function (y) { return y.length > 2 && (y.indexOf(x) === 0 || x.indexOf(y) === 0); })) n += 1; }); return { p: p, n: n }; }).filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; });
      if (!sc.length) return say('इस नाम की पार्टी नहीं मिली। क्या करें: नाम का पहला शब्द बोलें या लिखें।', 'bad');
      var top = sc.filter(function (x) { return x.n === sc[0].n; });
      if (top.length === 1) return check(top[0].p);
      say([{ b: 'इनमें से कौन सी पार्टी?' }].concat(top.slice(0, 6).map(function (x) { var b = mk('button', 'al', x.p.name); b.onclick = function () { check(x.p).catch(function () { say('लेजर नहीं आया। क्या करें: इंटरनेट देखकर फिर पूछें।', 'bad'); }); }; return b; })));
    });
  }
  function check(p) {
    return read('/api/parties/khata?id=' + encodeURIComponent(p.id)).then(function (k) {
      var rows = (k.rows || []).filter(function (r) { return Number(r.plus) || Number(r.minus); }), seen = {}, dup = [], out = [], refs = [];
      rows.forEach(function (r) {
        var ref = String(r.ref || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(^|[A-Z])0+(?=\d)/g, '$1'), amt = Number(r.plus) - Number(r.minus);
        var key = r.is_bill ? (ref ? 'B' + r.type + ref + '|' + amt : '') : r.type === 'PAYMENT' ? 'P' + r.d + '|' + amt : ''; if (!key) return;
        if (seen[key]) dup.push([seen[key], r, amt]); else seen[key] = r;
      });
      dup.slice(0, 5).forEach(function (d) { var r = d[1]; refs.push(r.ref || inr(Math.abs(d[2]))); out.push(r.is_bill ? 'बिल ' + d[0].ref + ' और ' + r.ref + ' एक जैसे लग रहे हैं: दोनों ' + inr(Math.abs(d[2])) + ' के हैं (' + ago(r.d) + ')।' : ago(r.d) + ' को ' + inr(Math.abs(d[2])) + ' के दो पेमेंट हैं। देख लें कि एक ही पेमेंट दो बार तो नहीं चढ़ा।'); });
      if (dup.length > 5) out.push('ऐसी ' + (dup.length - 5) + ' और जोड़ी हैं।');
      if (!k.has_opening) out.push('1 अप्रैल 2026 की शुरुआती बाकी (opening) नहीं चढ़ी है। पार्टी से फर्क इसी वजह से भी आ सकता है।');
      var bal = Number(k.balance || 0), sum = dup.reduce(function (a, d) { return a + d[2]; }, 0);
      say([{ b: p.name }, 'ऐप में बाकी: ' + inr(Math.abs(bal)) + (bal < 0 ? ' (हमारा पैसा उनके पास ज़्यादा है)' : ''), out.length ? { ul: out } : 'दोहरी एंट्री नहीं मिली और opening चढ़ी हुई है। फिर भी फर्क हो, तो पार्टी का स्टेटमेंट लेकर इसी पन्ने पर मिलान करें।',
        dup.length ? 'क्या होगा: अगर ये सच में दोहरी हैं और आप एक-एक हटाते हैं, तो बाकी ' + inr(Math.abs(bal - sum)) + (bal - sum < 0 ? ' (उनके पास ज़्यादा)' : '') + ' हो जाएगी। हटाने से पहले असली बिल ज़रूर देखें।' : null,
        goBtn('पार्टी का लेजर खोलो', function () { leave(function () { run({ id: 'party', go: [NAV.party], party: { name: p.name, tab: p.tab }, refs: refs, tip: refs.length ? 'पीले घेरे वाली एंट्री देखें। सुधार आप खुद करें।' : 'यह रहा ' + p.name + ' का लेजर।' }); }); }), { n: 'Help ने कुछ नहीं बदला। हिसाब सीधे आपके ऐप से पढ़ा, AI को नहीं भेजा।' }]);
    });
  }

  // ---- वहाँ ले जाना ----
  document.addEventListener('input', function (e) { if (e.isTrusted && e.target.closest && e.target.closest('main') && !e.target.closest('#tsch') && e.target.type !== 'search' && !/search|खोज/i.test((e.target.getAttribute('aria-label') || '') + (e.target.placeholder || ''))) typed = true; }, true);
  document.addEventListener('click', function (e) { if (e.isTrusted && e.target.closest && e.target.closest('nav.bottom-nav,.flow-head button')) typed = false; }, true);
  function leave(fn) { // अधूरी लिखाई हो तो पहले पूछो
    if (!typed || (!$('main input,main textarea') && !$('.modal-backdrop'))) { typed = false; return fn(); }
    say([{ b: 'रुकिए, इस स्क्रीन पर आपने कुछ लिखा है।' }, 'सेव नहीं किया है, तो यहाँ से जाने पर वह मिट सकता है।', goBtn('पहले सेव करूँगा, यहीं रहो', close), (function () { var b = mk('button', 'al', 'सेव हो चुका है, वहाँ ले चलो'); b.onclick = function () { typed = false; fn(); }; return b; })()]);
  }
  function clearTip() { var t = $('#tsch-tip'); if (t) t.remove(); all('.tsch-glow').forEach(function (e) { e.classList.remove('tsch-glow'); }); }
  function tip(text, els) {
    clearTip(); var t = mk('div'), b = mk('button', '', 'ठीक है'); t.id = 'tsch-tip'; t.setAttribute('role', 'status'); t.appendChild(mk('span', '', text)); t.appendChild(b); b.onclick = clearTip; document.body.appendChild(t);
    els = (els || []).filter(Boolean); els.forEach(function (e) { e.classList.add('tsch-glow'); }); if (els[0]) els[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function keep(g) { try { sessionStorage.setItem(PEND, JSON.stringify({ id: g.id, find: g.find, edit: g.edit, party: g.party, refs: g.refs, tip: g.tip, t: Date.now() })); } catch (e) { /* */ } }
  function run(g) {
    if (box) box.classList.remove('on'); clearTip();
    var want = g.page || '';
    if (want !== PAGE) { keep(g); location.href = want ? './' + want + '.html' : './'; return Promise.resolve(); }
    all('.modal-backdrop').length; // खुली खिड़की हो तो उसे नहीं छेड़ते
    var i = 0, back = function () { var b = $('.flow-head button'); return b && !$('[data-testid=flow-in]'); };
    function step() {
      if (i >= (g.go || []).length) return Promise.resolve(true);
      var f = g.go[i++];
      if (f === NAV.home && !PAGE) { press(NAV.home()); return sleep(200).then(function unwind() { if (back()) { press($('.flow-head button')); return sleep(200).then(unwind); } return step(); }); }
      return wait(f).then(function (e) {
        if (!press(e)) return false;
        return sleep(350).then(function () { if (f === NAV.gst && $('[data-testid=gst-tile-back]')) { press($('[data-testid=gst-tile-back]')); return sleep(250).then(step); } return step(); });
      });
    }
    return step().then(function (ok) {
      if (!ok) return tip('वह जगह अभी नहीं खुली। क्या करें: स्क्रीन Refresh करके Help से फिर पूछें।');
      if (g.find) return wait(q1('input[aria-label="Search Products"]')).then(function (e) {
        if (!e) return tip('खोज का खाना नहीं मिला। क्या करें: Home दबाकर फिर पूछें।'); type(e, g.find);
        return sleep(900).then(function () { var ed = btn(/^(Edit|सुधार|बदल)/)(), p = $('.product-row') || $('.product-card'); if (!p && !ed) return tip('"' + g.find + '" नाम का आइटम नहीं मिला। क्या करें: ऊपर खोज में छोटा नाम या कोड लिखें।', [e.closest('label') || e]); tip(g.tip, [g.edit ? ed || p : p]); });
      });
      if (g.party) return openParty(g);
      return (g.el ? wait(g.el, 2500) : sleep(300)).then(function (e) { tip(g.tip, e && e.nodeType ? [e] : []); });
    });
  }
  function type(e, v) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }
  function openParty(g) {
    return wait(function () { return $('input[aria-label="Search party"]') || $('[data-testid=view-khata]'); }).then(function () {
      var inside = $('[data-testid=party-ledger]'); if (inside) { var b = btn(/^← सभी पार्टी/)(); if (b) b.click(); }
      return wait(q1('input[aria-label="Search party"]'));
    }).then(function (e) {
      if (!e) return tip('पार्टी की लिस्ट नहीं खुली। क्या करें: नीचे "पार्टी" दबाकर देखें।');
      press($('[data-testid=party-tab-' + g.party.tab + ']')); type(e, g.party.name);
      return wait(function () { return all('[data-testid=party-row]').filter(function (r) { var s = $('strong', r); return s && txt(s) === g.party.name.replace(/\s+/g, ' ').trim(); })[0]; }).then(function (r) {
        if (!press(r)) return tip('पार्टी नहीं मिली। क्या करें: ऊपर नाम लिखकर ढूँढें।');
        return wait(function () { return $('main table tbody tr'); }).then(function () { return sleep(300); }).then(function () {
          var rows = all('main table tbody tr'); tip(g.tip, rows.filter(function (x) { return (g.refs || []).some(function (f) { return f && all('td', x).some(function (c) { var t = txt(c); return t === f || t.split(/[\s·]+/).indexOf(f) >= 0; }); }); }));
        });
      });
    });
  }

  // ---- बटन दिखाना ----
  function place() {
    var nav = $('nav.bottom-nav'), ready = token() && (PAGE ? $('header.top') : nav && nav.children.length);
    if (!ready) { if (fab) fab.style.display = 'none'; return; }
    if (!fab) { fab = mk('button', '', '💬 Help'); fab.id = 'tsch-fab'; fab.setAttribute('data-help-text', 'पूछें कि कौन सा काम कहाँ होगा'); fab.onclick = open; document.body.appendChild(fab); }
    var r = nav && nav.getBoundingClientRect(), low = r && r.width > innerWidth * 0.7 && r.bottom > innerHeight - 30;
    fab.style.display = ''; fab.style.bottom = (low ? innerHeight - r.top + 12 : 90 * (innerWidth >= 900 && PAGE ? 2 : 0.2) + 0) + 'px';
  }
  function start() {
    place(); setInterval(place, 800);
    var p = null; try { p = JSON.parse(sessionStorage.getItem(PEND) || 'null'); sessionStorage.removeItem(PEND); } catch (e) { /* */ }
    if (!p || Date.now() - p.t > 60000) return;
    var g = G.filter(function (x) { return x.id === p.id; })[0] || { id: p.id, go: [p.party || p.id === 'plist' ? NAV.party : NAV.home], find: p.find, edit: p.edit, party: p.party, refs: p.refs, tip: p.tip };
    wait(function () { return PAGE === 'accounts' ? $('nav.tabs') : PAGE ? $('header.top') : navs().length > 2; }, 15000).then(function (ok) { if (ok) who().then(function () { if (allowed(g) && (!p.party || me.own)) run(g); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
