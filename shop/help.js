// Help बटन (Update97 से 108): सिर्फ़ रास्ता दिखाता है और पढ़कर बताता है. कोई आंकड़ा नहीं बदलता.
// दो ताले: (1) server से सिर्फ़ GET (पढ़ना); POST सिर्फ़ दो: saveScreen() (किस स्क्रीन पर कौन सा बटन) और smart() (सवाल के शब्द समझना). दोनों किसी आंकड़े को नहीं छूते,
//          (2) सिर्फ़ SAFE वाले बटन दबा सकता है, यानी स्क्रीन खोलने वाले. सेव / मंज़ूर / हटाएँ कभी नहीं (पूरी खाली रो छोड़कर, वह भी मालिक-स्टाफ के दबाने पर).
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
  var SAFE = 'nav.bottom-nav button:not(.voice-nav),[data-testid=flow-in],[data-testid=flow-out],[data-testid=flow-add],.flow-tile,.flow-head button,[data-testid^=gst-tile-],[data-testid=party-row],[data-testid^=party-tab-],[data-testid=view-khata],[data-testid=led-row],[data-testid=t-S],nav.tabs [data-testid^=tab-],.tabs>button';
  function press(e) { if (!e || !e.matches(SAFE) || e.disabled) return false; e.click(); return true; }

  function navs() { return all('nav.bottom-nav button').filter(function (b) { return b.style.display !== 'none'; }); }
  function icon(n) { return function () { return navs().filter(function (b) { return b.querySelector('svg[class*=' + n + ']'); })[0]; }; }
  var NAV = {
    home: function () { return navs()[0]; }, business: function () { return navs()[1]; }, reports: icon('chart'), history: icon('boxes'),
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
    { id: 'pbill', mgr: 1, k: ['purchase bill', 'purchase बिल', 'परचेज', 'परचेस बिल', 'परचेज बिल', 'खरीद बिल', 'खरीदी बिल', 'खरेदी बिल', 'supplier bill'], t: 'Purchase बिल', s: ['Home पर "📥 माल आया" दबाएँ', '"Purchase बिल" दबाएँ', 'बिल की फोटो या PDF डालें, या हाथ से भरें', 'पार्टी, बिल नंबर और आइटम जाँचें, फिर सेव करें'], go: IN.concat(tile(/Purchase बिल/)), tip: 'यहाँ बिल की फोटो या PDF डालें, या नीचे हाथ से भरें।' },
    { id: 'short', mgr: 1, k: ['टूटा', 'टूट', 'तुटल', 'खराब', 'damage', 'broken', 'कम आया', 'कमी आई', 'short', 'नोट्स'], t: 'टूटा या कम आया माल (खरीद में)', s: ['"📥 माल आया" में "Purchase बिल" दबाएँ', 'बिल में आइटम की लाइन पर जाएँ', 'आइटम के पास "📝 नोट्स" दबाएँ', 'कितना कम आया या टूटा, वह नग लिखें'], go: IN.concat(tile(/Purchase बिल/)), el: q1('[data-testid=pb-note]'), tip: 'बिल में आइटम आने के बाद, उसके पास "📝 नोट्स" दबाएँ और टूटा या कम आया माल लिखें।' },
    { id: 'damaged', k: ['टूटा', 'टूट', 'तुटल', 'खराब', 'damage', 'damaged', 'broken', 'damage stock', 'damaged stock', 'गोदाम में टूटा'], t: 'गोदाम में टूटा माल', s: ['Home स्क्रीन खोलें', 'नीचे "Damaged stock" बटन दबाएँ', 'आइटम, गोदाम और कितने नग टूटे, वह भरें'], go: [NAV.home], el: btn(/Damaged|खराब|ख़राब|टूटा|damage/i), tip: 'यह चमकता बटन दबाएँ, फिर आइटम और टूटे हुए नग भरें।' },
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
    { id: 'gst2b', own: 1, k: ['2b फाइल', '2b file', '2बी फाइल', '2बी की फाइल', '2b की फाइल', '2a फाइल', '2a की फाइल'], t: '2B फाइल डालना', s: ['GST पोर्टल से 2B की Excel फाइल डाउनलोड करें', 'ऐप में नीचे "GST हिसाब" दबाएँ', '"2A / 2B फ़ाइल डालें" दबाएँ', 'सही तिमाही के खाने में "📤 फ़ाइल डालें" दबाएँ'], why: 'पोर्टल और ऐप के बिल आपस में मिलेंगे और पता चलेगा कि कौन सा बिल अटका है। स्टॉक नहीं बदलता।', go: [NAV.gst, q1('[data-testid=gst-tile-files]')], tip: 'GSTR-2B वाले हिस्से में सही तिमाही का खाना देखें। फाइल आप खुद डालें।' },
    { id: 'rcm', own: 1, k: ['rcm', 'आरसीएम', 'भाड़ा', 'बैंक चार्ज', 'transport'], t: 'बिना बिल का खर्च और RCM', s: ['नीचे "GST हिसाब" दबाएँ', '"बिना बिल का खर्च और RCM" दबाएँ'], go: [NAV.gst, q1('[data-testid=gst-tile-expense]')], tip: 'बैंक चार्ज और भाड़े के बिल यहाँ हैं।' },
    { id: 'gst', own: 1, k: ['gst', 'जीएसटी'], t: 'GST हिसाब', s: ['नीचे "GST हिसाब" दबाएँ', 'जो काम है, उसका डिब्बा दबाएँ'], go: [NAV.gst], tip: 'हर डिब्बे में लिखा है कि अंदर क्या दिखेगा।' },
    { id: 'susp', own: 1, k: ['सस्पेंस', 'suspense', 'एंट्री कहाँ गई', 'एंट्री नहीं मिल', 'गलत जगह', 'गलत एंट्री'], t: 'अटकी या भटकी हुई एंट्री', s: ['नीचे "अकाउंट" दबाएँ', '"⏳ सस्पेंस" दबाएँ: जिन एंट्री की जगह तय नहीं, वे यहाँ हैं', 'यहाँ न मिले तो "📚 लेजर" में उस खाते को खोलें'], why: 'सही जगह चुनने पर रकम पुराने खाते से हटकर नए खाते में दिखेगी। चुनना और सेव करना आपको है।', page: 'accounts', go: [q1('[data-testid=tab-susp]')], tip: 'जिन एंट्री की जगह तय नहीं हुई, वे यहाँ हैं। सही जगह आप खुद चुनें।' },
    { id: 'heads', own: 1, k: ['हेड', 'बैलेंस शीट', 'balance sheet', 'दूसरे खाते', 'खाता बदल'], t: 'एंट्री का हेड देखना', s: ['नीचे "अकाउंट" दबाएँ', '"📚 लेजर" दबाएँ', 'जिस हेड में एंट्री है, वह खाता खोलें', 'एंट्री वहीं से आप खुद सुधारें'], why: 'एक खर्चे के हेड से दूसरे खर्चे के हेड में डालने पर कुल मुनाफ़ा वही रहता है। खर्चे से किसी और तरह के खाते में डालने पर मुनाफ़ा बदल सकता है, इसलिए CA से पूछ लें।', page: 'accounts', go: [q1('[data-testid=tab-ledger]')], tip: 'जिस हेड में एंट्री है, उस खाते पर दबाएँ।' },
    { id: 'pl', own: 1, k: ['प्रॉफिट', 'profit', 'नफा', 'मुनाफ', 'नुकसान', 'p&l'], t: 'नफा-नुकसान', s: ['नीचे "अकाउंट" दबाएँ', '"📊 नफा-नुकसान" दबाएँ'], page: 'accounts', go: [q1('[data-testid=tab-report]')], tip: 'ऊपर से महीना चुनें।' },
    { id: 'bank', own: 1, k: ['बैंक स्टेटमेंट', 'बैंक', 'bank'], t: 'बैंक की एंट्री', s: ['नीचे "अकाउंट" दबाएँ', '"🏦 बैंक" दबाएँ', 'स्टेटमेंट डालें और हर एंट्री जाँचकर हाँ करें'], page: 'accounts', go: [q1('[data-testid=tab-bank]')], tip: 'बैंक की एंट्री यहाँ हैं। हाँ आप खुद दबाएँ।' },
    { id: 'expense', own: 1, k: ['खर्च', 'खर्चा', 'expense', 'लाइट बिल', 'किराया', 'अकाउंट', 'account'], t: 'खर्च और आमदनी की एंट्री', s: ['नीचे "अकाउंट" दबाएँ', '"✍️ एंट्री" दबाएँ', 'बोलकर या लिखकर एंट्री करें'], page: 'accounts', go: [q1('[data-testid=tab-entry]')], tip: 'यहाँ एंट्री बोलें या लिखें। सेव आप खुद करें।' },
    // Update100: जो बटन छूटे हुए थे
    { id: 'home', k: ['होम', 'home', 'मुख्य स्क्रीन', 'पहली स्क्रीन', 'स्टॉक'], t: 'Home', s: ['नीचे "Home" दबाएँ', 'ऊपर खोज में आइटम का नाम या कोड लिखें'], go: [NAV.home], tip: 'यह पहली स्क्रीन है। ऊपर खोज में आइटम का नाम या कोड लिखें।' },
    { id: 'business', k: ['sales and quotes', 'sales quotes', 'सेल्स एंड कोट्स', 'सेल्स कोट्स', 'सेल्स'], t: 'Sales & Quotes', s: ['नीचे "Sales & Quotes" दबाएँ', 'ऊपर से खाना चुनें: कोटेशन, सेल और वापसी, ग्राहक'], go: [NAV.business], tip: 'ऊपर से जो खाना चाहिए, वह दबाएँ।' },
    { id: 'hand', k: ['हाथ से', 'बोलें लिखें', 'बोलकर माल', 'by hand', 'manual entry'], t: 'बोलकर या हाथ से माल चढ़ाना', s: ['Home पर "📥 माल आया" दबाएँ', '"बोलें / लिखें / हाथ से" दबाएँ', 'आइटम, मात्रा और गोदाम चुनें'], go: IN.concat(tile(/हाथ से/)), tip: 'आइटम, मात्रा और गोदाम चुनें। गए हुए माल के लिए यही बटन "📤 माल गया" में है।' },
    { id: 'voice', k: ['वॉइस', 'वॉयस', 'वाइस', 'voice'], t: 'Voice', s: ['नीचे बीच वाला "Voice" बटन दबाएँ', 'आइटम का नाम बोलें'], go: [NAV.home], el: q1('nav.bottom-nav .voice-nav'), tip: 'यह चमकता "Voice" बटन आप खुद दबाएँ।' },
    { id: 'opening', own: 1, k: ['ओपनिंग स्टॉक', 'ओपनिंग', 'opening stock', 'शुरुआती स्टॉक'], t: 'Opening stock', s: ['Home स्क्रीन खोलें', 'नीचे "Opening stock" बटन दबाएँ'], go: [NAV.home], el: btn(/^(Opening stock|ओपनिंग|शुरुआती)/i), tip: 'यह चमकता बटन आप खुद दबाएँ।' },
    { id: 'fixrep', own: 1, k: ['सुधार रिपोर्ट', 'किसने क्या बदला', 'किसने बदला'], t: 'सुधार Report', s: ['Home स्क्रीन खोलें', '"🧾 सुधार Report" दबाएँ'], go: [NAV.home], el: head(/सुधार Report/), tip: 'इसे दबाएँ। यहाँ दिखेगा कि किसने क्या बदला।' },
    { id: 'newreq', own: 1, k: ['नए आइटम की रिक्वेस्ट', 'item request', 'आइटम की मंजूरी', 'नए item की requests'], t: 'नए आइटम की मंज़ूरी', s: ['Home स्क्रीन खोलें', '"🆕 नए item की requests" दबाएँ'], go: [NAV.home], el: head(/नए item/), tip: 'इसे दबाएँ। मंज़ूरी आप खुद दें।' },
    { id: 'problem', own: 1, k: ['समस्या रिपोर्ट', 'समस्या', 'problem report'], t: 'समस्या रिपोर्ट', s: ['Home स्क्रीन खोलें', '"🛠 समस्या रिपोर्ट" दबाएँ'], go: [NAV.home], el: head(/समस्या रिपोर्ट/), tip: 'इसे दबाएँ। स्टाफ की भेजी हुई समस्याएँ यहाँ हैं।' },
    { id: 'gstmatch', own: 1, k: ['gst मिलान', 'जीएसटी मिलान', 'gst match'], t: 'GST मिलान', s: ['नीचे "GST हिसाब" दबाएँ', '"GST मिलान" दबाएँ'], go: [NAV.gst, q1('[data-testid=gst-tile-match]')], tip: 'हरे बिल मिल गए हैं, लाल बिल नहीं मिले।' },
    { id: 'gstrem', own: 1, k: ['याद सूची', 'आखिरी तारीख', 'due date', 'reminder', 'ca से करवाने', 'ca के काम'], t: 'CA से करवाने के काम', s: ['नीचे "GST हिसाब" दबाएँ', '"CA से करवाने के काम" दबाएँ'], go: [NAV.gst, q1('[data-testid=gst-tile-reminders]')], tip: 'यहाँ हर काम की आखिरी तारीख लिखी है।' },
    { id: 'gstrep', own: 1, k: ['gst रिपोर्ट', 'जीएसटी रिपोर्ट', 'पोर्टल रिपोर्ट'], t: 'GST पोर्टल रिपोर्ट', s: ['नीचे "GST हिसाब" दबाएँ', '"GST पोर्टल रिपोर्ट" दबाएँ'], go: [NAV.gst, q1('[data-testid=gst-tile-reports]')], tip: 'पोर्टल की हर रिपोर्ट का मतलब यहाँ लिखा है।' },
    { id: 'gstwork', own: 1, k: ['काम सूची', 'काम की सूची', 'work list', 'worklist'], t: 'काम-सूची और बातचीत', s: ['नीचे "GST हिसाब" दबाएँ', '"काम-सूची और बातचीत" दबाएँ'], go: [NAV.gst, q1('[data-testid=gst-tile-worklist]')], tip: 'किसको कौन सा काम दिया है, यहाँ दिखेगा।' },
    { id: 'gstppl', own: 1, k: ['अकाउंटेंट', 'accountant', 'ca की अनुमति', 'सीए'], t: 'अकाउंटेंट / CA', s: ['नीचे "GST हिसाब" दबाएँ', '"अकाउंटेंट / CA और रिकॉर्ड" दबाएँ'], go: [NAV.gst, q1('[data-testid=gst-tile-people]')], tip: 'अकाउंटेंट और CA के नाम और अनुमति यहाँ हैं।' },
    { id: 'note', own: 1, k: ['अकाउंट का नोट', 'नोट खोलो', 'डेबिट नोट', 'क्रेडिट नोट', 'debit note', 'credit note'], t: 'अकाउंट के नोट', s: ['नीचे "अकाउंट" दबाएँ', '"🧾 नोट" दबाएँ'], page: 'accounts', go: [q1('[data-testid=tab-note]')], tip: 'नोट यहाँ हैं।' },
    { id: 'ledgers', own: 1, k: ['अकाउंट का लेजर', 'सब खाते', 'सारे खाते', 'all accounts', 'account ledger'], t: 'अकाउंट का लेजर', s: ['नीचे "अकाउंट" दबाएँ', '"📚 लेजर" दबाएँ'], page: 'accounts', go: [q1('[data-testid=tab-ledger]')], tip: 'जो खाता देखना है, उस पर दबाएँ।' }
  ];
  window.TSC_HELP_ADD = function (g) { G = G.filter(function (x) { return x.id !== g.id; }); G.push(g); };
  if (/\/shop\//.test(location.pathname) || document.querySelector('script[src*="disc.js"]')) window.TSC_HELP_ADD({ id: 'disc', own: 1, k: ['discrepancy', 'डिस्क्रिपेंसी', 'डिस्क्रेपेंसी', 'डिस्क्रिपन्सी', 'डबल नाम', 'गलत आइटम', 'मेरी बोली'], t: 'Discrepancy', s: ['Home स्क्रीन खोलें', '"⚠️ Discrepancy" दबाएँ'], go: [NAV.home], el: q1('#tsc-disc-btn'), tip: 'यह चमकता बटन आप खुद दबाएँ।' });

  // ---- स्क्रीन ----
  var css = document.createElement('style');
  css.textContent = '#tsch-fab{position:fixed;right:10px;top:calc(env(safe-area-inset-top,0px) + 11px);z-index:30;min-height:44px;padding:0 12px;border:2px solid #fff;border-radius:22px;background:#1D4ED8;color:#fff;font:700 16px system-ui,sans-serif;white-space:nowrap;box-shadow:0 2px 8px rgba(15,42,74,.4);cursor:pointer}' +
    // ऊपर की पट्टी में Help की जगह खाली रखना, ताकि दुकान का नाम, भाषा, Logout और "पीछे / आगे" न ढकें
    'body.tsch-on header.top{padding-right:116px}@media(max-width:700px){body.tsch-on .app-header .brand-copy{padding-right:98px}body.tsch-on header.top{padding-right:102px}body.tsch-on header.top h1{font-size:17px;line-height:1.25}body.tsch-on header.top small{font-size:12px;line-height:1.3}body.tsch-on [data-testid=backfwd-bar]{padding-right:116px!important}}body.tsch-on:has(.app-header) #tsch-fab{position:absolute}@media(min-width:701px) and (max-width:1099px){body.tsch-on .app-header .brand-copy{padding-right:108px}}@media(max-width:700px){body.tsch-on:has([data-testid=backfwd-bar]) #tsch-fab{position:fixed;z-index:3001}body.tsch-on:has([data-testid=backfwd-bar]) #tsch-fab{top:calc(env(safe-area-inset-top,0px) + 2px)}}' +
    '#tsch{position:fixed;inset:0;z-index:8000;display:none;justify-content:flex-end;align-items:flex-end;pointer-events:none;font:400 16px/1.5 system-ui,sans-serif;color:#0F2A4A}#tsch.on{display:flex}#tsch *{box-sizing:border-box}' +
    '#tsch>div{pointer-events:auto;display:flex;flex-direction:column;width:100%;max-width:460px;height:100%;background:#F1F5FB;box-shadow:0 -4px 20px rgba(15,42,74,.35)}#tsch-grab{display:none}' +
    '@media(max-width:700px){#tsch>div{max-width:none;height:var(--tsch-h,50vh);border-radius:18px 18px 0 0;overflow:hidden}#tsch-grab{display:flex;justify-content:center;align-items:center;height:26px;background:#1D4ED8;cursor:grab;touch-action:none}#tsch-grab i{width:56px;height:6px;border-radius:4px;background:#fff}#tsch header{padding:0 12px 8px!important}#tsch header b,#tsch header small{display:none!important}#tsch header button{min-height:40px}#tsch.ask #tsch-ch{display:none}body.tsch-half{padding-bottom:var(--tsch-h,50vh)!important}#tsch .tsch-lg{margin-top:4px}#tsch-log{padding:10px 12px}}' +
    '@media(min-width:1200px){body.tsch-half{padding-right:460px}body.tsch-half #tsch-fab{display:none!important}}' +
    '#tsch header{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px;background:#1D4ED8;color:#fff}#tsch header b{font-size:19px;display:block}#tsch header small{font-size:14px;color:#fff}' +
    '#tsch button{min-height:46px;border:0;border-radius:12px;padding:6px 14px;font:700 16px system-ui,sans-serif;cursor:pointer;color:#0F2A4A;background:#DBEAFE}#tsch header button{background:#fff}' +
    '#tsch .tsch-lg{display:flex;gap:6px;margin-top:6px}#tsch .tsch-lg button{min-height:36px;padding:2px 12px;font-size:14px;background:transparent;color:#fff;border:1.5px solid #fff}#tsch .tsch-lg button[aria-pressed=true]{background:#fff;color:#1D4ED8}#tsch-log{flex:1;overflow:auto;padding:14px}.tsch-m{background:#fff;border:1px solid #CBD5E1;border-radius:4px 14px 14px 14px;padding:10px 14px;margin:0 0 12px;overflow-wrap:anywhere}.tsch-m.me{margin-left:48px;background:#DBEAFE;border-radius:14px 4px 14px 14px}.tsch-m.bad{border:2px solid #991B1B;background:#FEF2F2;color:#991B1B;font-weight:600}' +
    '.tsch-m ol,.tsch-m ul{margin:6px 0;padding-left:22px}.tsch-m ul{list-style:disc outside}.tsch-m ol{list-style:decimal outside}.tsch-m li{display:list-item;margin:4px 0}.tsch-m p{margin:6px 0}.tsch-m .n{font-size:14px;color:#475569}#tsch .go{display:block;width:100%;margin-top:10px;background:#15803D;color:#fff}#tsch .al{display:block;width:100%;margin-top:8px;text-align:left}' +
    '.tsch-it{border-left:4px solid #1D4ED8;padding:2px 0 2px 10px;margin:10px 0}.tsch-it b{display:block;font-size:16px}#tsch-ch{display:flex;gap:8px;overflow-x:auto;padding:8px 12px}#tsch-ch button{flex:none;background:#fff;border:1px solid #1D4ED8;color:#1D4ED8;font-weight:600;font-size:15px}' +
    '#tsch form{display:flex;gap:6px;padding:8px 10px calc(10px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid #CBD5E1}#tsch input{flex:1;min-width:0;height:48px;border:1.5px solid #94A3B8;border-radius:12px;padding:0 12px;font-size:16px;background:#fff;color:#0F172A}#tsch #tsch-mic{background:#B91C1C;color:#fff;padding:6px 12px}#tsch #tsch-mic.on{background:#15803D}#tsch form [type=submit]{background:#1D4ED8;color:#fff;padding:6px 12px}' +
    '#tsch-tip{position:fixed;left:10px;right:10px;top:calc(64px + env(safe-area-inset-top,0px));z-index:7900;max-width:560px;margin:auto;display:flex;gap:10px;align-items:center;background:#FEF3C7;border:2px solid #B45309;border-radius:14px;padding:10px 12px;color:#451A03;font:600 16px/1.45 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25)}#tsch-tip span{flex:1}#tsch-tip button{flex:none;min-height:44px;border:0;border-radius:10px;padding:0 14px;background:#B45309;color:#fff;font:700 15px system-ui,sans-serif}' +
    '.tsch-bar{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}#tsch-bar{padding:8px 0}.tsch-b{display:inline-flex;align-items:center;min-height:44px;padding:4px 14px;border:1.5px solid #1D4ED8;border-radius:12px;background:#EFF6FF;color:#1D4ED8;font:700 15px system-ui,sans-serif;cursor:pointer}.tsch-b.new{border:3px dashed #15803D;background:#F0FDF4;color:#14532D}.tsch-mini{border:1px solid #94A3B8;border-radius:12px;padding:12px;background:#F8FAFC;margin:8px 0}.tsch-mini b{display:block;margin-bottom:8px}.tsch-mini i{display:block;height:11px;border-radius:6px;background:#CBD5E1;margin:8px 0}#tsch button:disabled{opacity:.6}@media print{#tsch-bar,body.tsch-pr nav.bottom-nav,body.tsch-pr header,body.tsch-pr #tsc-move,body.tsch-pr .flow-head button{display:none!important}}.tsch-glow{outline:4px solid #F59E0B!important;outline-offset:3px;border-radius:10px}.product-row.tsch-glow,.product-card.tsch-glow{outline-offset:-4px}@media print{#tsch-fab,#tsch,#tsch-tip{display:none!important}}';
  document.head.appendChild(css);
  var fab, box, log, inp, mic, last = 0, raw = '', cur = null;
  // ---- भाषा: जवाब हिंदी में बनता है, फिर help-lang.js की लिस्ट से मराठी / English. लिस्ट में न हो तो हिंदी ही दिखे ----
  var LK = 'tsc-help-lang', pickL = 'hi', ansL = 'hi', lp = null;
  try { pickL = localStorage.getItem(LK) || (localStorage.getItem('tsc-language') === 'mr' ? 'mr' : 'hi'); } catch (e) { /* */ }
  if (!/^(hi|mr|en)$/.test(pickL)) pickL = 'hi'; ansL = pickL;
  function needLang() { if (pickL === 'hi' && ansL === 'hi' || window.TSC_HELP_LANG) return Promise.resolve(); return lp || (lp = new Promise(function (ok) { var x = document.createElement('script'); x.src = './help-lang.js?v=108'; x.onload = ok; x.onerror = function () { lp = null; ok(); }; document.head.appendChild(x); })); }
  function tr(t) { var F = window.TSC_HELP_LANG; return ansL === 'hi' || !F ? t : F(String(t), ansL); }
  function langOf(t) { // सवाल की भाषा पहचानना; पक्का न हो तो ऊपर चुनी हुई
    var s = ' ' + t.toLowerCase().replace(/[?!.,।"]/g, ' ').replace(/\s+/g, ' ') + ' ';
    if (/[\u0900-\u097f]/.test(s)) return / (आहे|आहेत|आहेस|मध्ये|बटण|लावा|ची|चे|च्या|\S+च्या|\S+मध्ये|कुठे|कुठं|कसे|कसं|कशी|कसा|काय|किती|नाही|नाहीत|उघडा|उघड|दाखवा|दाखव|सांगा|टाकायच\S*|टाकू|करायच\S*|बनवायच\S*|बघायच\S*|झाला|झाली|झाले|मला|माझ\S+|तुटलेल\S*|गेली|गेला|पाहिजे|कोणत\S+|कोणाच\S+) /.test(s) ? 'mr' : pickL === 'mr' ? 'mr' : 'hi';
    if (/ (kaha|kahan|kaise|kya|hai|hain|kholo|khol|karo|karna|kitna|kitni|mein|ka|ki|ke|batao|dikhao|nahi|kuthe|kasa|kase|aahe|ahe) /.test(s)) return pickL === 'en' ? 'hi' : pickL;
    return /^ (open|show|how|where|what|which|why|is|are|can|find|take|please|check|add|create|make|change|tell) /.test(s) || / (the|my|is|are|how|where|what|which|wrong) /.test(s) ? 'en' : pickL;
  }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = cls === 'raw' ? text : tr(text); if (tag === 'button') e.type = 'button'; return e; }
  function say(parts, cls) { // parts: 'लिखावट' | {ol} | {ul} | {n} | DOM. सब कुछ textContent से, इसलिए नाम में कुछ भी हो, सुरक्षित
    var m = mk('div', 'tsch-m' + (cls ? ' ' + cls : ''));
    [].concat(parts).forEach(function (p) {
      if (!p) return; if (p.nodeType) return m.appendChild(p);
      if (p.ol || p.ul) { var l = mk(p.ol ? 'ol' : 'ul'); (p.ol || p.ul).forEach(function (x) { l.appendChild(mk('li', '', x)); }); return m.appendChild(l); }
      if (p.b) { var t = mk('p'); t.appendChild(mk('b', '', p.b)); return m.appendChild(t); }
      m.appendChild(mk('p', cls === 'me' ? 'raw' : p.n ? 'n' : '', p.n || p));
    });
    log.appendChild(m); log.scrollTop = Math.max(0, m.offsetTop - log.offsetTop - 8); return m;
  }
  function goBtn(text, fn) { var b = mk('button', 'go', text); b.onclick = fn; return b; }
  var NOTE = { n: 'Help ने कुछ नहीं बदला। भरना और सेव करना आपको है।' };
  function no(what) { say(what + ' सिर्फ़ मालिक के login पर खुलता है। क्या करें: मालिक से पूछें।', 'bad'); }

  function build() {
    if (box) return;
    box = mk('div'); box.id = 'tsch'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Help');
    var w = mk('div'), h = mk('header'), t = mk('div'), x = mk('button', '', 'बंद करें'); t.appendChild(mk('b', '', 'Help')); t.appendChild(mk('small', '', 'रास्ता बताता है, कुछ बदलता नहीं'));
    var lg = mk('div', 'tsch-lg'); lg.setAttribute('role', 'group'); lg.setAttribute('aria-label', 'भाषा'); [['hi', 'हिंदी'], ['mr', 'मराठी'], ['en', 'English']].forEach(function (x) { var b = mk('button', 'raw', x[1]); b.setAttribute('data-l', x[0]); b.setAttribute('aria-pressed', String(x[0] === pickL)); b.onclick = function () { cur = null; pickL = ansL = x[0]; try { localStorage.setItem(LK, pickL); } catch (e) { /* */ } needLang().then(function () { box.remove(); box = null; open(); }); }; lg.appendChild(b); }); t.appendChild(lg);
    var grab = mk('div'), gi = mk('i'), y0 = 0, h0 = 0, moved = false; grab.id = 'tsch-grab'; grab.setAttribute('role', 'button'); grab.setAttribute('tabindex', '0'); grab.setAttribute('aria-label', tr('Help को बड़ा या छोटा करें')); grab.appendChild(gi);
    grab.onpointerdown = function (e) { y0 = e.clientY; h0 = w.offsetHeight; moved = false; grab.setPointerCapture(e.pointerId); };
    grab.onpointermove = function (e) { if (!h0) return; if (Math.abs(e.clientY - y0) > 6) moved = true; if (moved) tall((h0 + y0 - e.clientY) / innerHeight); };
    grab.onpointerup = grab.onpointercancel = function () { if (!moved && h0) tall(w.offsetHeight > innerHeight * 0.6 ? 0.5 : 0.88); h0 = 0; }; grab.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tall(w.offsetHeight > innerHeight * 0.6 ? 0.5 : 0.88); } };
    w.appendChild(grab); h.appendChild(t); h.appendChild(x); x.onclick = close;
    log = mk('div'); log.id = 'tsch-log'; log.setAttribute('aria-live', 'polite'); var ch = mk('div'); ch.id = 'tsch-ch';
    var f = mk('form'); inp = mk('input'); inp.placeholder = tr('लिखें या 🎤 दबाकर बोलें'); inp.setAttribute('aria-label', tr('Help से सवाल')); inp.autocomplete = 'off'; mic = mk('button', '', '🎤'); mic.id = 'tsch-mic'; mic.setAttribute('aria-label', 'बोलकर पूछें'); mic.onclick = listen;
    var s = mk('button', '', 'भेजें'); s.type = 'submit'; f.appendChild(inp); f.appendChild(mic); f.appendChild(s);
    f.onsubmit = function (e) { e.preventDefault(); var v = inp.value.trim(); inp.value = ''; if (v) ask(v); };
    [h, log, ch, f].forEach(function (e) { w.appendChild(e); }); box.appendChild(w); document.body.appendChild(box);
    
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('on')) close(); });
  }
  // Help आधी स्क्रीन में; ऊपर वाली स्क्रीन दिखती, खिसकती और दबती रहे
  function tall(f) { f = Math.max(0.34, Math.min(0.92, f)); document.documentElement.style.setProperty('--tsch-h', Math.round(innerHeight * f) + 'px'); }
  function half(on) { document.body.classList.toggle('tsch-half', on); if (!on) document.documentElement.style.removeProperty('--tsch-h'); }
  if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { // कीबोर्ड खुले तो Help उसके ऊपर आ जाए
    if (!box) return; var v = window.visualViewport, k = Math.max(0, innerHeight - v.height - v.offsetTop); box.style.bottom = k > 80 ? k + 'px' : ''; box.firstChild.style.maxHeight = k > 80 ? Math.round(v.height * 0.8) + 'px' : '';
  });
  function open() {
    if (box) ansL = pickL; stock().catch(function () {}); if (ansL !== 'hi' && !window.TSC_HELP_LANG && !lp) return needLang().then(open);
    build(); box.classList.add('on'); half(true); clearTip();
    who().then(function () {
      var list = me.own ? ['पार्टी के लेजर में फर्क कहाँ है?', 'Tally से मिलान में फर्क कहाँ है?', 'बैंक की कितनी एंट्री बाकी हैं?', 'GST में क्या अटका है?', '3B जनरेट करना है', 'कौन सी एंट्री गलत हेड में है?', '5000 की एंट्री कहाँ गई?', 'कोटेशन स्क्रीन पर प्रिंट बटन लगाओ', 'MRP कहाँ बदलेगी?', 'आखिरी एंट्री किसने की?', 'टूटे आइटम कितने हैं?', 'कौन सा माल दो बार चढ़ा?', 'किस पार्टी को कितना देना है?', 'इस महीने कितना खर्च हुआ?', 'बैंक में कितना है?', 'GST कितना भरना है?', 'किस गोदाम में कितना माल है?', 'स्टाफ में कौन-कौन है?'] : ['चालान कहाँ डालूँ?', 'कोटेशन कैसे बनेगा?', 'सेल बिल कहाँ बनेगा?', 'टूटा हुआ माल कहाँ लिखूँ?', 'गोदाम से गोदाम माल कैसे भेजूँ?', 'पर्ची की फोटो कहाँ डालूँ?'];
      var ch = $('#tsch-ch'); ch.textContent = ''; list.forEach(function (x) { var b = mk('button', '', x); b.onclick = function () { ask(x, pickL); }; ch.appendChild(b); });
      if (!log.children.length) say([{ b: 'नमस्ते! क्या मदद करूँ?' }, me.own ? 'दिक्कत बताइए या पूछिए कि काम कहाँ होगा। मैं वहाँ तक ले जाऊँगा।' : 'पूछिए कि कौन सी एंट्री कहाँ होगी। किसी आइटम का स्टॉक या MRP भी पूछ सकते हैं।']);
    });
  }
  function close() { if (rec) try { rec.abort(); } catch (e) { /* */ } box.classList.remove('on'); half(false); cur = null; if (shownG) unshow(); clearTip(); if (fab) fab.focus(); }
  function who() { // server से पूछकर; जवाब न आए तो सबसे कम अनुमति
    var t = token(); if (me.for === t && t) return Promise.resolve();
    return read('/api/pbills/me').then(function (j) { me = { own: !!j.isOwner, mgr: !!j.isManager, for: t }; }, function () { me = { own: false, mgr: false, for: '' }; });
  }

  function listen() {
    var R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return say('इस फोन के browser में बोलने की सुविधा नहीं है। क्या करें: Chrome में खोलें, या लिखकर पूछें।', 'bad');
    if (rec) { try { rec.stop(); } catch (e) { /* */ } return; }
    var lang = { hi: 'hi-IN', mr: 'mr-IN', en: 'en-IN' }[pickL];
    rec = new R(); rec.lang = lang; rec.interimResults = false; rec.maxAlternatives = 1; mic.classList.add('on'); inp.placeholder = tr('सुन रहा हूँ, बोलिए…');
    rec.onresult = function (e) { var s = e.results[0][0].transcript; if (s) ask(s); };
    rec.onerror = function (e) { if (e.error === 'aborted') return; say(e.error === 'not-allowed' ? 'माइक की अनुमति बंद है। क्या करें: browser की सेटिंग में इस साइट का माइक चालू करें।' : 'आवाज़ साफ़ नहीं आई। क्या करें: फिर से 🎤 दबाकर बोलें, या लिखकर पूछें।', 'bad'); };
    rec.onend = function () { rec = null; mic.classList.remove('on'); inp.placeholder = tr('लिखें या 🎤 दबाकर बोलें'); };
    try { rec.start(); } catch (e) { rec = null; mic.classList.remove('on'); }
  }

  // ---- सवाल समझना (फोन में ही, AI को कुछ नहीं जाता) ----
  function norm(s) { return ' ' + String(s).toLowerCase().normalize('NFC').replace(/(\d),(?=\d)/g, '$1').replace(/़/g, '').replace(/[?!।,"“”]/g, ' ').replace(/\s+/g, ' ') + ' '; }
  // एक ही नाम अलग-अलग तरह से बोला या लिखा जाए (परचेज / परचेस / purchase), तो यहाँ एक जैसा बन जाता है. सिर्फ़ रास्ता पहचानने के लिए
  var SAME = [[/पर्?चे[जसझ]ि?ं?ग?|पर्?चै[जस]|पर्चे[जस]|purchas(e|ing)|parchase|parches|परचेज़|खरीदी|खरेदी/g, 'purchase'], [/रेजिस्टर|रजिस्ट्रर|रजिस्ट्रार|रजीस्टर|registers?|rajister|नोंदवही/g, 'रजिस्टर'], [/बील|बिल्स|(^| )bills?(?= )/g, '$1बिल'], [/चलान|चल्लान|challans?|chalan/g, 'चालान'], [/कोटेसन|कोटशन|कोट्स|quotations?|quotes?(?= )|quotes/g, 'कोटेशन'], [/रिपोर्ट्स|रीपोर्ट|reports?|अहवाल/g, 'रिपोर्ट'], [/हिस्टरी|हिस्ट्ररी|history/g, 'हिस्ट्री'], [/सप्लायर्स|सप्लाइयर|suppliers?|पुरवठादार/g, 'सप्लायर'], [/एकाउंट|अकाउन्ट|एकाउन्ट|अकौंट|अकाउंट्स|accounts?(?= )/g, 'अकाउंट'], [/लेजऱ|लेझर|लेज़र|ledgers?/g, 'लेजर'], [/ट्रान्सफर|ट्रांसफ़र|ट्रांस्फर|transfer/g, 'ट्रांसफर'], [/गोडाउन|गोडावून|गोडाऊन|godowns?/g, 'गोदाम'], [/रिटन|रिटर्न्स|returns?/g, 'रिटर्न'], [/सेल्स|सेल्|sales?(?= )|विक्री|बिक्री/g, 'सेल'], [/स्लीप|slips?/g, 'स्लिप'], [/केश|cash/g, 'कैश'], [/जी एस टी|जी\.एस\.टी|gst(?=[ र])/g, 'जीएसटी'], [/स्टाक|स्टोक|stocks?/g, 'स्टॉक'], [/प्रॉडक्ट|प्रोडक्ट|products?|items?(?= )|आयटम|आईटम/g, 'आइटम'], [/कस्टमर्स?|customers?|गिऱ्हाईक|ग्राहकां?/g, 'ग्राहक'], [/स्टाफ़|staff|कर्मचारी/g, 'स्टाफ'], [/नवीन|नवा |नवे |नई |नये |नए |(^| )new /g, '$1नया '], [/बॅंक|बँक|bank/g, 'बैंक'], [/स्टेटमेन्ट|statement/g, 'स्टेटमेंट'], [/suspense|सस्पेन्स/g, 'सस्पेंस'], [/opening|ओपनींग/g, 'ओपनिंग'], [/ओसीआर|ओ सी आर/g, 'ocr'], [/एआई|ए आई/g, 'ai'], [/डैमेज्?ड?|डॅमेज|डेमेज/g, 'damage'], [/ऐड|एड(?= )|ॲड|अॅड/g, 'add'], [/ +/g, ' ']];
  function canon(s) { SAME.forEach(function (x) { s = s.replace(x[0], function (m, a) { return x[1].replace('$1', typeof a === 'string' && a === ' ' ? ' ' : ''); }); }); return s; }
  var OPEN = / (खोल\S*|ओपन|open|ले चल\S*|ले जा\S*|दिखा\S*|show|go to|take me|उघड\S*|दाखव\S*|kholo|khol|dikhao|जाना है) /, HOW = /कैसे|कैसी|कैसा|कहाँ|कहां|किधर|कसे|कसं|कशी|कुठे|कुठं| how | where |kaise|kaha/;
  function hit(g, s) { var n = 0; g.k.forEach(function (w) { var x = canon(norm(w)).trim(); if (/^[a-z0-9 &-]+$/.test(x) ? s.indexOf(' ' + x) >= 0 : s.indexOf(x) >= 0) n = Math.max(n, x.length); }); return n; }
  function near(s) { // सीधा न मिले तो आवाज़ से: बटन के नाम के सारे शब्द सवाल में हों, तभी
    var q = s.trim().split(' ').map(bone).filter(Boolean), b = null, top = 0;
    G.forEach(function (g) { g.k.concat(g.t).forEach(function (w) { var k = canon(norm(w)).trim().split(' ').map(bone).filter(Boolean), n = k.join('').length; if (n > 3 && n > top && allowed(g) && k.every(function (x) { return q.indexOf(x) >= 0; })) { top = n; b = g; } }); }); return b;
  }
  function allowed(g) { return g.own ? me.own : g.mgr ? me.own || me.mgr : true; }
  var FILL = /^(का|की|के|को|में|मे|से|पर|है|हैं|हे|क्या|कितना|कितनी|कितने|कितन|और|मुझे|बताओ|बताइए|बता|दो|दिखाओ|दिखा|चाहिए|स्टॉक|स्टाक|stock|mrp|एमआरपी|रेट|rate|price|भाव|कीमत|नग|पीस|piece|अभी|कहाँ|कहां|कैसे|करना|करनी|करो|कर|बदलना|बदलनी|बदलेगी|बदलेगा|बदल|बदलो|बदलूँ|बदलू|update|आहे|किती|सांगा|कुठे|the|of|is|what|how|much|show|me|रुपये|रुपए|rs|नया|नई|गोदाम|available|बचा|कुल|हमारे|पास|खाली|edit|item|items|आइटम|खोलो|खोल|खोलना|खोलिए|ओपन|open|kholo|उघडा|उघड|दाखवा|दाखव|बघा|चा|ची|चे|च्या|मध्ये|आणि|please|गेली|गेला|गेले|झाली|सापडत|मिळत|नाही|do|we|have|in|many|for|are|there|my|our|\d{2,}|₹\d+)$/;
  function itemWords(s) { return s.trim().split(' ').filter(function (w) { return w && !FILL.test(w); }).join(' '); }

  function ask(text, lang) {
    var id = ++last, s = norm(text); ansL = lang || langOf(text); raw = text; box.classList.add('ask'); say(lang ? tr(text) : text, 'me');
    return needLang().then(who).then(stock).then(function () { if (id === last) return answer(s); }).catch(function (e) { say((e && e.message || 'जानकारी नहीं आई') + ' क्या करें: इंटरनेट देखकर फिर पूछें।', 'bad'); });
  }
  function answer(s) { // पहले 5 बटनों के सवाल; उनका न हो तो माल और रास्ते वाले
    var a = sawal(s); if (!a) return answer2(s); if (!a.then) return;
    return a.then(function (x) { return x === null ? answer2(s) : x; });
  }
  function answer2(s) {
    var has = function (re) { return re.test(s); };
    if (has(/खरीद(ी)? ?(का )?(रेट|भाव|कीमत)|purchase rate|cost|लागत|मार्जिन|margin|खरेदी (दर|किंमत|भाव)|खरेदीचा (दर|भाव)|purchase price|buying (price|rate)/) && !me.own) return no('खरीद का रेट');
    if (has(/पुरानी स्क्रीन|स्क्रीन वापस|पहले जैसी स्क्रीन/) || has(/(बटन|बटण|button).*(लगा|लाव|जोड|हटा|निकाल|काढ|चाहिए|पाहिजे|दो )|(लगाओ|जोडो| add | put | remove | need ).*(बटन|button)/)) return me.own ? screenAsk(s) : no('स्क्रीन पर बटन लगाना');
    var ml = maal(s); if (ml !== null) return ml;
    if (me.own) { var bk = bankTalk(s); if (bk) return bk; }
    var dikkat = has(/फर्क|फरक|अटक|दिक्कत|गलत|गडबड|क्यों|नहीं मिल|मिलान|बाकी|क्या है|problem|mismatch|चुक|चूक|अडक|difference|pending|stuck|wrong|error|काय आहे/);
    if (has(/tally|टैली|टेली|टॅली/)) return !me.own ? no('Tally का हिसाब') : dikkat ? tally(s) : guide(G.filter(function (g) { return g.id === 'tally'; })[0], OPEN.test(s) && !HOW.test(s));
    if (me.own && (has(/3b|3 b|3बी|थ्री बी/) || (has(/gst|जीएसटी|itc|इनपुट| 2b|2बी/) && dikkat))) return gst(s);
    if (me.own && has(/गलत (हेड|खाते|जगह|एंट्री)|(हेड|खाते) में गलत|हेड गलत|wrong head|चुकीच्या (हेड|खात्या)|चुकीचा हेड/)) return heads();
    if (has(/(एंट्री|entry|रकम|पेमेंट|payment|पैसा|पैसे).*(कहाँ|कहां|ढूंढ|ढूँढ|खोज|नहीं मिल|किस (हेड|खाते)|कुठे|कुठं|सापड| where |missing)|where .*(entry|payment)|find .*(entry|payment)/) && !has(/कहाँ (करूँ|करू|डाल|होगी|लिख)|कहां (करू|डाल|होगी|लिख)|कुठे (टाक|कर|लिह)/)) return me.own ? entry(s) : no('अकाउंट की एंट्री');
    if (!(OPEN.test(s) && has(/अकाउंट|account|सब खाते|सारे खाते/)) && has(/पार्टी|लेजर|लेजऱ|ledger|party|बाकी कितना|कितना देना|उधार/) && !has(/नई पार्टी/)) return me.own ? party(s) : no('पार्टी का हिसाब');
    var rate = has(/ (किंमत|दर |mrp|एमआरपी|रेट|rate|भाव|कीमत|price)/), change = has(/बदल|कर दो|करो|update|edit|change|सुधार/), w = itemWords(s);
    if (rate && change) { if (!me.own) return no('MRP या रेट बदलना'); return item(w, true); }
    if (has(/टूट|तुटल|खराब|डैमेज|damage|broken/) && !/स्टॉक/.test(canon(s)) && (me.own || me.mgr) && !has(/गोदाम|बिल|खरीद|नोट्स/)) { // दो जगह होती है, इसलिए पूछो
      var pick = function (id, t) { var b = mk('button', 'al', t); b.onclick = function () { guide(G.filter(function (g) { return g.id === id; })[0]); }; return b; };
      return say([{ b: 'माल कब टूटा?' }, pick('short', 'खरीद में ही टूटा या कम आया'), pick('damaged', 'बाद में गोदाम में टूटा')]);
    }
    var bg = null, top = 0, cs = canon(s), op = OPEN.test(s) && !HOW.test(s); G.forEach(function (g) { var n = hit(g, cs); if (!n) return; if (allowed(g)) n += 0.5; if (n > top) { top = n; bg = g; } });
    if ((rate || has(/स्टॉक|stock|कितन|किती|बचा|how many|how much/)) && w && !(bg && top > 6)) return ix && !items(raw).l.length ? guide(G.filter(function (g) { return g.id === 'home'; })[0]) : item(w, false);
    if (!bg) bg = near(cs);
    if (bg && allowed(bg)) return guide(bg, op);
    if (bg) return bg.own ? no(bg.t) : say(bg.t + ' आपके login में नहीं है। क्या करें: यह काम मैनेजर या मालिक से करवाएँ।', 'bad');
    var nb = navs().filter(function (b) { return !b.classList.contains('voice-nav') && txt(b).toLowerCase().split(/[\s↔&/]+/).some(function (p) { return p.length > 2 && s.indexOf(norm(p).trim()) >= 0; }); })[0]; // आगे जुड़े नए बटन
    if (nb) return guide({ id: 'nav', t: txt(nb), s: ['नीचे "' + txt(nb) + '" दबाएँ'], go: [function () { return nb; }], tip: '"' + txt(nb) + '" खुल गया।' }, op);
    return smart(s);
  }
  function lost(s, why) { // समझ न आए तो मिलते-जुलते काम दिखाओ, अंदाज़े से कुछ खोलो नहीं
    var q = s.trim().split(' ').map(bone).filter(function (x) { return x.length > 2; }), l = G.filter(allowed).map(function (g) { var n = 0, w = g.k.concat(g.t).join(' ').split(' ').map(bone); q.forEach(function (x) { if (w.indexOf(x) >= 0) n += x.length; }); return { g: g, n: n }; }).filter(function (x) { return x.n > 1; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 3).map(function (x) { return [x.g.id, x.g.t]; });
    if (why) say(why, 'bad');
    if (l.length) return choose(l, s);
    say(['यह सवाल मैं समझ नहीं पाया। अंदाज़े से गलत रास्ता नहीं बताऊँगा।', 'क्या करें: काम का नाम बोलें, जैसे "चालान", "कोटेशन", "सेल बिल" या "ट्रांसफर"।'], 'bad');
  }
  // ---- समझ न आए तो Gemini से सिर्फ़ सवाल समझना. उसे सवाल और कामों के नाम जाते हैं (नंबर और पार्टी के नाम server पर हट जाते हैं); हिसाब कभी नहीं ----
  var DO = { bankwait: ['बैंक की बाकी एंट्री देखना, जिन पर मालिक की हाँ बाकी है', function (s) { return bankWait(s, true); }], bankask: ['सामने खुली बैंक एंट्री का पैसा किसका है या कहाँ से आया', function () { return askCur(); }], partychk: ['किसी पार्टी के लेजर में फर्क या दोहरी एंट्री ढूँढना', party], tallychk: ['Tally और ऐप के स्टॉक में फर्क ढूँढना', tally], gstchk: ['GST में कौन से बिल अटके हैं', gst], headchk: ['कौन सी एंट्री गलत हेड में चढ़ी है', function () { return heads(); }], findentry: ['अकाउंट की कोई एंट्री रकम या नाम से ढूँढना', entry] };
  var MQ = { mwhere: ['कोई आइटम किस गोदाम में रखा है, कितना स्टॉक है, MRP क्या है', 'where'], mwho: ['कोई आइटम या माल किस पार्टी ने भेजा, किस बिल से आया', 'who'], mwhen: ['कोई आइटम कब आया था', 'when'], mout: ['कोई आइटम कब गया या किसको गया', 'out'], mdamage: ['टूटे हुए या ब्रेकेज आइटम कितने और कौन से हैं', 'damage'], mlast: ['गोदाम में आखिरी एंट्री किसने और कब की, आज क्या आया या गया', 'last'], mdup: ['कौन सा माल दो बार चढ़ गया है, किसने चढ़ाया', 'dup'], mfix: ['माल की एंट्री में गलती किसने की, क्या रद्द या सुधारा गया', 'fix'] };
  var SQ = { ptop: ['किस पार्टी को सबसे ज़्यादा देना है, कुल कितना बाकी है', function () { return getParties().then(pTop); }], pbal: ['एक पार्टी को कितना देना है, आखिरी बिल या पेमेंट कब हुआ', function (s) { return askParty(pBal); }], pmaal: ['एक पार्टी से क्या-क्या माल आया', function () { return askParty(pMaal); }], gstamt: ['कितना GST भरना है, कितना इनपुट मिलेगा', gstAmt], gstdue: ['GST के काम की आखिरी तारीख', function () { return gstDue(); }], tfile: ['Tally की फाइल आखिरी बार कब डली', function () { return tallyFile(); }], aexp: ['कितना खर्च हुआ और किस चीज़ पर', function (s) { return expense(s); }], aprofit: ['नफा हुआ या नुकसान, कितना', profit], abank: ['बैंक में कितना पैसा है', bankBal], acash: ['नकद कितना है', function () { return cash(); }], adebt: ['ग्राहकों से कितना लेना है', function (s) { return balOf('DEBTORS', s); }], sstaff: ['कौन-कौन स्टाफ है और किसको क्या अनुमति है', staffList], sgodown: ['कितने गोदाम हैं और किसमें कितना माल है', godowns] };
  Object.keys(SQ).forEach(function (k) { DO[k] = SQ[k]; });
  function askParty(fn) { return getParties().then(function (l) { var p = whichParty(raw, l); if (!p.length && hint) p = whichParty(hint, l); hint = ''; return p.length === 1 ? fn(p[0]) : p.length ? pickParty(p, fn) : say([{ b: 'किस पार्टी की बात है?' }, 'इस नाम की पार्टी नहीं मिली। क्या करें: नाम का पहला शब्द बोलें या लिखें।', goSay('पार्टी की लिस्ट खोलो', { id: 'plist', go: [NAV.party], tip: 'यहाँ पार्टी का नाम ढूँढकर उस पर दबाएँ।' })]); }); }
  Object.keys(MQ).forEach(function (k) { DO[k] = [MQ[k][0], function (s) { return maal(s, MQ[k][1]); }]; });
  function act(id, s) { if (id === 'mwhere') return maal(s, 'where'); if (DO[id]) return me.own ? DO[id][1](s) : no(DO[id][0]); var g = G.filter(function (x) { return x.id === id; })[0]; return g && allowed(g) ? guide(g, OPEN.test(s) && !HOW.test(s)) : null; }
  function choose(l, s) { say([{ b: 'क्या आप इनमें से कुछ पूछ रहे हैं?' }].concat(l.map(function (x) { var b = mk('button', 'al', x[1]); b.onclick = function () { Promise.resolve(act(x[0], s)).catch(function (e) { say(e.message, 'bad'); }); }; return b; }), ['कोई भी न हो, तो दूसरे शब्दों में पूछें।'])); }
  function smart(s) {
    if (!me.own && !me.mgr) return lost(s);
    var list = (me.own ? Object.keys(DO) : ['mwhere']).map(function (k) { return [k, DO[k][0]]; }).concat(G.filter(allowed).map(function (g) { return [g.id, g.t]; })), done = wait1('सवाल समझ रहा हूँ…'), id = last;
    return window.fetch('/api/help/ask', { method: 'POST', headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ q: raw.slice(0, 200), list: list }) }).then(function (r) { return r.ok ? r.json() : { down: true }; }, function () { return { down: true }; }).then(function (j) {
      done(); if (id !== last) return;
      if (j.full === 'day') return lost(s, 'AI की आज की लिमिट पूरी हो गई है। क्या करें: काम का सीधा नाम बोलें। बाकी Help पहले जैसा चलता रहेगा।');
      if (j.full) return lost(s, 'एक मिनट में बहुत सवाल हो गए। क्या करें: एक मिनट रुककर पूछें।');
      hint = String(j.item || '');
      if (j.id) { var n = DO[j.id] ? DO[j.id][0] : (G.filter(function (g) { return g.id === j.id; })[0] || {}).t; if (!n) return lost(s); say([{ n: 'मैंने समझा: ' + n }]); return act(j.id, s); }
      var m = (j.maybe || []).map(function (x) { return [x, DO[x] ? DO[x][0] : (G.filter(function (g) { return g.id === x; })[0] || {}).t]; }).filter(function (x) { return x[1]; });
      return m.length ? choose(m, s) : lost(s);
    });
  }

  // ---- Update107: माल के सवाल (कहाँ है, किसने भेजा, कब आया, टूटा, आखिरी एंट्री, दो बार चढ़ा). जवाब ऐप के डेटा से, सिर्फ़ पढ़कर ----
  var ix = null, memo = null, hint = '';
  var RF = /^(k|ka|ki|ke|ko|ha|hai|hain|he|hy|h|ho|hua|hue|hui|kaha|kahan|kahaan|kha|khan|kidhar|kidar|rakh|rakha|rakhi|rakhe|ahai|pada|padi|kisne|kisna|kisni|kisn|kisse|kiska|kisko|kiske|kis|kab|aaya|aya|aai|ayi|aayi|aaye|aye|tha|thi|the|gaya|gayi|gaye|bheja|bheji|bheje|bhej|beja|bejha|bhejahai|diya|laya|maal|mal|item|items|product|products|stock|godown|godam|godaun|kitna|kitne|kitni|kitana|hamare|apna|apne|pass|paas|me|mein|mai|main|se|aur|ye|yeh|wo|woh|batao|bata|bato|dikhao|dikha|do|de|dena|last|lasttime|time|aakhri|akhri|entry|entries|kon|kaun|kaunsa|konsa|konse|kaunse|sa|si|where|is|are|was|were|who|sent|send|supplied|when|did|does|it|come|came|arrive|arrived|received|how|many|much|of|in|the|a|an|we|have|please|show|my|our|to|price|rate|mrp|available|piece|pieces|pcs|nag|nos|chahiye|chaiye|party|supplier|purchase|bill|sab|all|list|duplicate|twice|baar|damage|damaged|break|breakage|broken|brake|toota|tuta|tute|toote|tuti|galti|galati|mistake|wrong|chadaya|chadhaya|chadha|dala|dali|daala|kiya|kisi|kuch|kya|kyu|kyon|nahi|nhi|ab|abhi|aaj|kal|which|by|from|for|on|at|there|with|ahe|aahe|aahet|kuthe|kiti|kadhi|koni|kuna|pathavla|aala|ala|sold|gone|find|open|kholo|help|bhai|ji|balance|baki|baaki|payment|ledger|account|hisab|i|u|you|bro|sir|made|make|makes|entered|enter|recorded|added|give|tell|any|this|that|godowns|goods|stocks|been|has|had|broke|hand)$/;
  var HF = /^(किसने|किसकी|किसका|किसको|किससे|किसी|कब|आया|आई|आए|आये|था|थी|थे|गया|गई|गए|भेजा|भेजी|भेजे|दिया|लाया|माल|रखा|रखी|रखे|पडा|पडी|पडे|मिलेगा|कौन|कौनसा|कौनसे|सा|सी|बार|दो|एक|ही|चढाया|चढाई|चढा|चढी|डाला|डाली|किया|की|थीं|ये|यह|वो|वह|टूटा|टूटे|टूटी|ब्रेक|ब्रेकेज|आखिरी|लास्ट|टाइम|एंट्री|गलती|गलत|आज|कल|परसों|सब|सारे|लिस्ट|पार्टी|सप्लायर|बिल|ने|तो|भी|जो|कहा|किधर|कुछ|आला|आली|आले|कधी|कोणी|पाठवला|पाठवले|पाठवली|कुठून|इस|उस|इसका|उसका|अपने|अपना|बिका|बिके|निकला|आहेत|आहे|देणे|देणं|बाकी|जास्त|कडून|पैसे|वाला|वाले|वाली|दोनदा|चढला|चढले|चूक|केली|केला|कोणता|कोणती|कोणते|तुटला|तुटलेला|तुटलेले|शेवटची|शेवटचा|आणि|मध्ये)$/;
  function toks(t) { return String(t).toLowerCase().normalize('NFC').replace(/़/g, '').split(/[^a-z0-9\u0900-\u0963\u0970-\u097f.\/]+/).map(function (w) { return w.replace(/^[.\/]+|[.\/]+$/g, ''); }).filter(Boolean); }
  // नाम में छोटे शब्द: U.C. = under counter वगैरह. खोज में दोनों तरह से मिलें
  var AB = [[/\bu\.? ?c\b\.?/g, 'under counter'], [/\bw\.? ?b\b\.?/g, 'wash basin'], [/\bw\.? ?h\b\.?/g, 'wall hung'], [/\bo\.? ?p\b\.?/g, 'one piece'], [/\bt\.? ?t\b\.?/g, 'table top'], [/\bw\.? ?c\b\.?/g, 'commode'], [/\bewc\b/g, 'ewc commode'], [/\bltr?\b/g, 'ltr litre']];
  function full(t) { t = String(t).toLowerCase(); var x = t; AB.forEach(function (a) { x = x.replace(a[0], ' ' + a[1] + ' '); }); return x === t ? t : t + ' | ' + x; }
  var VS = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'a', 'ॅ': 'a', 'ो': 'o', 'ौ': 'o', 'ॉ': 'o', 'अ': 'a', 'आ': 'a', 'ॲ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ए': 'e', 'ऐ': 'a', 'ओ': 'o', 'औ': 'o', 'ऑ': 'o' };
  function sound(w) { // छोटे नाम (बिब, कॉक, पाइप) के लिए स्वर के साथ आवाज़
    return w.toLowerCase().replace(/ph/g, 'f').replace(/([bdgjkst])h/g, '$1').replace(/ck|q/g, 'k').replace(/ch/g, '1').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/1/g, 'c').replace(/z/g, 'j').replace(/w/g, 'v').replace(/e$/, '').replace(/[\u0900-\u097f]/g, function (c) { return VS[c] || bone(c); }).replace(/ai|ay/g, 'i').replace(/ee|y/g, 'i').replace(/oo/g, 'u').replace(/au|o|e/g, 'a').replace(/(.)\1+/g, '$1');
  }
  function soft(w) { return bone(w.replace(/c(?=[eiy])/g, 's').replace(/tu(?=r)/g, 'chu')); }
  function lev(a, b, m) { if (Math.abs(a.length - b.length) > m) return m + 1; var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j; for (i = 1; i <= a.length; i++) { var d = p[0], lo; p[0] = lo = i; for (j = 1; j <= b.length; j++) { var x = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = x; if (p[j] < lo) lo = p[j]; } if (lo > m) return m + 1; } return p[b.length]; }
  function stock() {
    if (ix && Date.now() - ix.t < 60000) return Promise.resolve(ix);
    return read('/api/snapshot?lite=1').then(function (d) {
      var P = (d.products || []).filter(function (p) { return p.is_active !== false; }), g = {}, bal = {}, V = {};
      (d.godowns || []).forEach(function (x) { g[x.id] = x.name; }); (d.balances || []).forEach(function (b) { if (Number(b.quantity)) (bal[b.product_id] = bal[b.product_id] || []).push([b.godown_id, Number(b.quantity)]); });
      P.forEach(function (p, i) { var n = toks(full(p.name) + ' ' + (p.size || '')), c = toks(p.code || ''), seen = {}; n.concat(c).concat(n.slice(1).map(function (w, k) { return n[k].length > 2 && w.length > 2 ? n[k] + w : ''; })).concat([toks(p.code || '').join('')]).forEach(function (w) { if (w && !seen[w]) { seen[w] = 1; (Object.prototype.hasOwnProperty.call(V, w) ? V[w] : V[w] = []).push(i); } }); });
      return ix = { t: Date.now(), P: P, g: g, bal: bal, V: V, K: Object.keys(V).map(function (w) { return { w: w, b: /^\d/.test(w) ? '' : bone(w), s: /^\d/.test(w) ? '' : soft(w), v: /^\d/.test(w) ? '' : sound(w) }; }) };
    }, function () { return ix; });
  }
  function qty(p) { return (ix.bal[p.id] || []).reduce(function (a, x) { return a + x[1]; }, 0); }
  function content(t) { return toks(t.replace(/\b(do|2|dono)\s*ba+r\b|(दो|2|दोन)\s*(बार|वेळा)/gi, ' ')).map(function (w) { return w.length > 5 && LRE.test(w) ? w.replace(LR1, function (x) { return LET[x]; }) : w; }).filter(function (w) { return !RF.test(w) && !HF.test(w) && (/^\d/.test(w) || !FILL.test(w)) && (w.length > 2 || /\d/.test(w)); }); }
  function items(text) { // नाम की टूटी-फूटी स्पेलिंग से आइटम. लौटाता है {l: आइटम, sure: कितना पक्का}
    var q = content(text); if (!q.length || !ix) return { l: [], sure: 0, q: q };
    var N = ix.P.length, sc = {}, ct = {}, all = 0, key = false;
    q.forEach(function (w) {
      var num = /^\d/.test(w), dev = /[\u0900-\u097f]/.test(w), wb = num ? '' : bone(w), ws = dev ? wb : soft(w), wv = num ? '' : sound(w), best = {}, top = 0, df = {};
      ix.K.forEach(function (k) {
        var m = 0; if (k.w === w) m = 1; else if (!num && !/^\d/.test(k.w)) {
          if (!dev && w.length > 3 && k.w.length > 3) { var L = w.length > 6 ? 2 : 1, e = lev(w, k.w, L); if (e <= L) m = e === 1 ? 0.85 : 0.72; else if (w.length > 4 && (k.w.indexOf(w) === 0 || (w.indexOf(k.w) === 0 && k.w.length > 4))) m = 0.75; }
          if (wv.length > 1 && wv === k.v) m = Math.max(m, 0.86);
          if (wb.length > 2 && (wb === k.b || ws === k.s) && (dev || /[\u0900-\u097f]/.test(k.w) || lev(w, k.w, 2) < 3)) m = Math.max(m, 0.8); else if (dev && wb.length === 2 && wb === k.b && k.w.length < 6) m = 0.6;
        }
        if (m) { top = Math.max(top, m); ix.V[k.w].forEach(function (i) { if (!(best[i] >= m)) best[i] = m; }); }
      });
      var ids = Object.keys(best).filter(function (i) { return best[i] >= top - 0.14; }), idf = Math.log((N + 1) / (ids.length || 0.5)) * (num ? 0.5 : 1); all += Math.max(idf, 0.1);
      if (ids.length && !num) key = true; ids.forEach(function (i) { sc[i] = (sc[i] || 0) + Math.max(idf, 0.1) * best[i]; ct[i] = (ct[i] || 0) + 1; });
    });
    if (!key) return { l: [], sure: 0, q: q };
    var o = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; }), mx = sc[o[0]] || 0;
    var near1 = o.filter(function (i) { return sc[i] >= mx * 0.93; }), mc = Math.max.apply(null, near1.map(function (i) { return ct[i]; }));
    var l = near1.filter(function (i) { return ct[i] === mc; }).map(function (i) { return ix.P[i]; }).sort(function (a, b) { return qty(b) - qty(a) || a.name.length - b.name.length; });
    return { l: l, sure: mx / all, q: q };
  }
  function intent(s) { // सवाल किस तरह का है; रोमन में शब्द टूटे हों ("ka ha") तो जोड़कर भी देखो
    var z = s.replace(/[^a-z0-9\u0900-\u097f]/g, ''), h = function (r) { return r.test(s); }, j = function (r) { return r.test(z); };
    if (h(/(दो|2|दोन) ?(बार|दफा|वेळा|दा)|डबल (एंट्री|चढ|माल)|डुप्लीकेट|डुप्लिकेट|twice|duplicate|double (entry|entries|chad)/) || j(/(do|2)ba+r/)) return 'dup';
    if (h(/गलती.*(किसन|किसकी|कौन)|(चूक|चुक).*कोणी|(किसन|कोणी).*(गलती|गलत|चूक)|who .*(mistake|wrong)/) || j(/(galti|galati).*(kisn|kiski)|kisn[aei].*(galti|galat)/)) return 'fix';
    if ((h(/टूट|तुट|फूट|ब्रेक|डैमेज|damage|break|broken|brake|toot|tut[aei]/)) && (h(/कितन|किती|कौन|किस|कोणत|लिस्ट|दिखा|दाखव|सब|how many|which|what|list|show|report|kitn|kaun|kon|dikha/))) return 'damage';
    if ((h(/आखिरी|आखरी|लास्ट|शेवट|पिछली|सबसे बाद|ताजा|last|latest|recent|aakhri|akhri/) && h(/एंट्री|entry|entries|चढ|माल|maal|stock|स्टॉक|गोदाम|godown|godam/)) || (h(/किसने|कोणी|who|kisne|kisna/) && h(/एंट्री|entry|entries|चढाय|चढाई|chadha|chada/)) || (h(/ (आज|कल|परसों|today|yesterday|aaj|kal|काल) /) && h(/माल|maal|stock|स्टॉक|एंट्री|entry/) && h(/आया|आई|आए|आला|गया|गेला|चढ|aaya|aya|gaya|came|entry|एंट्री/))) return 'last';
    if (h(/(किसन|किस पार्टी|किस सप्लायर|कोणी|कोणत्या पार्टी).*(भेज|दिया|लाया|पाठव|आया|आला)|किससे (आया|लिया|मंगा|खरीद)|कहाँ से (आया|लिया|मंगा|खरीद)|कहां से (आया|लिया|मंगा|खरीद)|कुठून (आला|आणल)|who (sent|supplied|gave)|(sent|supplied) by|supplier of|from whom|where .*come from/) || j(/kisn?[aeiy]?(party)?(ne|na)?(se)?(bh?ej|diya|laya|aa?ya|mang)|kaha+n?se(aa?y|liy|mang)/)) return 'who';
    if (h(/कब.*(गया|गई|बिका|बिकी|निकल)|किसको (दिया|बेचा|भेजा|गया)|कधी.*गेल|sold to|when .*(sold|go out|went)/) || j(/kab(ga?y|bik)|kisko(diya|bech|bhej)/)) return 'out';
    if (h(/कब.*(आया|आई|आए|आये|मंगा|खरीद|चढ)|(कधी|केव्हा).*(आल|आणल)|when .*(come|came|arrive|received|bought)|आया कब/) || j(/kab(aa?y|aay|aai|mang|li|chad)|aa?yakab/)) return 'when';
    if (h(/कहाँ|कहां|किधर|कुठे|कुठं|where|रखा|रखी|ठेवल|कितन|किती|how many|how much|स्टॉक|stock|एमआरपी|mrp|रेट|rate|भाव|कीमत|price|किंमत|बचा|है क्या|available/) || j(/kaha|kidha?r|rakh|kitn|kuthe|kiti/)) return 'where';
    return '';
  }
  function when(d) { try { return new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).replace(',', '').toUpperCase(); } catch (e) { return ago(d); } }
  function kind1(x) { return /^(रद्द|सुधार)/.test(x.ref || '') ? 'पुरानी एंट्री रद्द हुई' : KT[x.t] || x.t; }
  function gname(i) { return (ix && ix.g[i]) || 'गोदाम ' + i; }
  function card(t, l, p) { var d = mk('div'); d.className = 'tsch-it'; d.appendChild(mk('b', 'raw', t)); l.forEach(function (x) { if (x) d.appendChild(mk('div', '', x)); }); if (p) d.appendChild(small(p)); return d; }
  function home() { return { n: 'Help ने कुछ नहीं बदला। जवाब सीधे आपके ऐप से पढ़ा।' }; }
  function small(p) { var b = showBtn(p); b.className = 'al'; return b; }
  function showBtn(p) { return goBtn('स्क्रीन पर दिखाओ', function () { leave(function () { if (PAGE) run({ id: 'item', find: p.name, go: [NAV.home], tip: 'यह रहा वह आइटम।' }); else showItem(p); }); }); }
  function showItem(p) { // Help खुला रहे और पीछे वही आइटम चमके
    clearTip(); press(NAV.home());
    return sleep(200).then(function un() { var b = $('.flow-head button'); if (b && !$('[data-testid=flow-in]')) { press(b); return sleep(200).then(un); } return wait(q1('input[aria-label="Search Products"]'), 4000); }).then(function (e) {
      if (!e) return; type(e, p.name); shown = p.name; var n = p.name.replace(/\s+/g, ' ').trim();
      return wait(function () { return all('.product-row,.product-card').filter(function (r) { return txt(r).indexOf(n) >= 0; })[0]; }, 3500).then(function (r) { if (r && box.classList.contains('on')) glow(r); });
    });
  }
  var shown = ''; // पिछले सवाल का आइटम पीछे अटका न रहे
  function unshow() { var e = shown && !PAGE && $('input[aria-label="Search Products"]'); if (e && e.value === shown) type(e, ''); shown = ''; if (shownG) { if (shownG.isConnected && shownG.options[0]) pickSel(shownG, shownG.options[0].value); shownG = null; } clearTip(); }
  function auto(l) { if (PAGE && l.length < 5) return goLive({ page: '' }); if (l.length < 5 && !PAGE && !typed && !$('.modal-backdrop') && !($('.flow-head button') && !$('[data-testid=flow-in]'))) showItem(l[0]); } // भरने वाली स्क्रीन खुली हो तो खुद न हटाओ
  function places(p) { var b = (ix.bal[p.id] || []).slice().sort(function (a, c) { return c[1] - a[1]; }); return b.length ? b.map(function (x) { return gname(x[0]) + ': ' + nag(x[1]) + ' नग'; }) : ['किसी गोदाम में नहीं है, 0 नग']; }
  function whichItem(l, kind) { var more = l.length - 6; say([{ b: 'इनमें से कौन सा आइटम?' }].concat(l.slice(0, 6).map(function (p) { var b = mk('button', 'al raw', p.name); b.onclick = function () { Promise.resolve(tell(kind, [p])).catch(function (e) { say(e.message, 'bad'); }); }; return b; }), more > 0 ? [{ n: more + ' और आइटम भी मिलते हैं। पूरा नाम लिखेंगे तो सीधा जवाब आएगा।' }] : [])); }
  function src(r) { return r.party ? r.party + ', बिल ' + r.no : r.t === 'OPENING_STOCK' ? 'शुरुआती स्टॉक में चढ़ा, पार्टी नहीं लिखी' : r.ref && r.ref !== 'Local HTTP Sync' ? 'पर्ची: ' + r.ref : 'पार्टी नहीं लिखी'; }
  function tell(kind, l) {
    memo = { t: Date.now(), l: l }; unshow();
    if (kind === 'where') {
      var sh = l.slice(0, 5), q = sh.length < l.length; auto(l);
      return say([{ b: l.length === 1 ? 'माल यहाँ है' : l.length + ' आइटम मिले' }].concat(sh.map(function (p) { return card(p.name, places(p).concat(Number(p.mrp) ? 'MRP ' + inr(p.mrp) : 'MRP नहीं डली है'), l.length > 1 && p); }), q ? [(l.length - 5) + ' और आइटम भी मिलते हैं। पूरा नाम लिखेंगे तो सीधा जवाब आएगा।'] : [], l.length === 1 ? [showBtn(l[0])] : [], [home()]));
    }
    if (!me.own) return no('माल किसने भेजा और कब आया, यह');
    if (l.length > 4) return whichItem(l, kind);
    return read('/api/help/maal?what=item&ids=' + l.map(function (p) { return p.id; }).join(',')).then(function (j) {
      var out = kind === 'out', any = false, cards = l.map(function (p) {
        var r = (j.rows || []).filter(function (x) { return x.p === p.id && (out ? x.t === 'outward' || /damage/i.test(x.t) : x.t === 'inward' || x.t === 'OPENING_STOCK'); }), ok = r.filter(function (x) { return !x.gone && !x.rev; }), no1 = r.length - ok.length; if (ok.length) any = true;
        var L = []; ok.slice(0, 4).forEach(function (x) {
          L.push(out ? nag(x.q) + ' नग गए: ' + (x.ref || 'वजह नहीं लिखी') : x.party ? x.party + ' ने ' + nag(x.q) + ' नग भेजे, बिल ' + x.no : nag(x.q) + ' नग: ' + src(x));
          if (!out && x.bd) L.push('बिल की तारीख ' + ago(x.bd)); L.push(gname(x.g) + ' में ' + when(x.at) + ' को ' + (out ? 'निकाला' : 'चढ़ाया') + (x.by ? ', ' + x.by + ' ने' : ''));
        });
        if (!ok.length) L.push(out ? 'इसके जाने की कोई एंट्री नहीं है।' : 'इसके आने की कोई एंट्री नहीं है।'); if (ok.length > 4) L.push((ok.length - 4) + ' और पुरानी एंट्री हैं।'); if (no1 && !out) L.push(no1 + ' एंट्री बाद में रद्द हुई, वह यहाँ नहीं गिनी।');
        return card(p.name, L, l.length > 1 && p);
      });
      auto(l); say([{ b: out ? 'यह माल कब गया' : kind === 'who' ? 'यह माल किसने भेजा' : 'यह माल कब आया' }].concat(cards, !out && any ? [{ n: 'चढ़ाने की तारीख ऐप में एंट्री की तारीख है। माल असल में बिल की तारीख के आसपास आया होगा।' }] : [], l.length === 1 ? [showBtn(l[0])] : [], [home()]));
    });
  }
  var KT = { inward: 'माल आया', OPENING_STOCK: 'शुरुआती स्टॉक', outward: 'माल गया', transfer: 'गोदाम बदला', DAMAGED: 'टूटा माल' };
  function day(n) { var d = new Date(Date.now() + 19800000 - n * 86400000); return d.toISOString().slice(0, 10); }
  function maalAll(kind, s, l) { // पूरे गोदाम के सवाल
    unshow();
    if (!me.own) return no({ last: 'एंट्री किसने की, यह', dup: 'दोहरी एंट्री की जाँच', fix: 'गलती और सुधार की लिस्ट', damage: 'टूटे माल की लिस्ट' }[kind]);
    var ids = (l || []).slice(0, 8).map(function (p) { return p.id; }), add = ids.length ? '&ids=' + ids.join(',') : '';
    if (kind === 'last') {
      if (ids.length) return tell('when', l.slice(0, 4));
      var dn = / (आज|today|aaj) /.test(s) ? 0 : / (कल|काल|yesterday|kal) /.test(s) ? 1 : / (परसों|परवा|parso) /.test(s) ? 2 : -1, gd = godownAsked(s), dir = /गया|गेला|gaya|sent out|outward/.test(s) ? 'out' : /आया|आला|aaya|aya|came/.test(s) ? 'in' : '';
      return read('/api/help/maal?what=last' + (dn >= 0 ? '&from=' + day(dn) + '&to=' + day(dn) : '') + (gd.length === 1 ? '&g=' + gd[0] : '') + (dir ? '&dir=' + dir : '')).then(function (j) {
        var r = j.rows || [], sh = r.slice(0, dn >= 0 ? 10 : 5), dw = ['आज', 'कल', 'परसों'][dn];
        if (!r.length) return say([{ b: dw ? dw + ' की कोई एंट्री नहीं है' : 'कोई एंट्री नहीं मिली' }, home()]);
        say([{ b: dw ? dw + ' की ' + j.total + ' एंट्री' : 'आखिरी एंट्री' }].concat(sh.map(function (x) { return card(when(x.at), [kind1(x) + ': ' + (x.g2 ? gname(x.g) + ' से ' + gname(x.g2) : gname(x.g)), x.by ? 'एंट्री ' + x.by + ' ने की' : 'एंट्री करने वाले का नाम नहीं है', x.n === 1 ? (x.names || [])[0] + ', ' + nag(x.q) + ' नग' : x.n + ' आइटम, ' + nag(x.q) + ' नग', x.t === 'inward' || x.t === 'OPENING_STOCK' ? src(x) : x.ref ? 'लिखा है: ' + x.ref : '']); }), j.total > sh.length ? [(j.total - sh.length) + ' और एंट्री हैं।'] : [], [goSay('पूरी History खोलो', { id: 'history', go: [NAV.history], tip: 'यहाँ आने-जाने की पूरी लिस्ट है।' }), home()]));
      });
    }
    var done = wait1('एंट्री देख रहा हूँ…');
    return read('/api/help/maal?what=' + kind + add).then(function (j) {
      done(); var r = j.rows || [];
      if (kind === 'damage') {
        var B = j.bills || [], sum = function (a, k) { return a.reduce(function (t, x) { return t + Number(x[k] || 0); }, 0); }, g = {}; r.forEach(function (x) { (g[x.name] = g[x.name] || []).push(x); });
        var gn = Object.keys(g).sort(function (a, b) { return sum(g[b], 'q') - sum(g[a], 'q'); });
        if (!r.length && !B.length) return say([{ b: 'टूटे माल की कोई एंट्री नहीं है' }, 'माल टूटा है पर यहाँ नहीं दिखता, तो उसकी एंट्री अभी हुई नहीं है।', goSay('टूटा माल कहाँ लिखूँ?', { id: 'damaged', go: [NAV.home], el: btn(/Damaged|खराब|ख़राब|टूटा|damage/i), tip: 'यह चमकता बटन दबाएँ, फिर आइटम और टूटे हुए नग भरें।' }), home()]);
        return say([{ b: 'टूटा माल' }, r.length ? 'गोदाम में टूटा: ' + gn.length + ' आइटम, ' + nag(sum(r, 'q')) + ' नग' : 'गोदाम में टूटे माल की कोई एंट्री नहीं है।'].concat(gn.slice(0, 8).map(function (n) { return card(n, [nag(sum(g[n], 'q')) + ' नग टूटे'].concat(g[n].slice(0, 2).map(function (x) { return gname(x.g) + ' में ' + when(x.at) + ' को लिखा' + (x.by ? ', ' + x.by + ' ने' : ''); }), g[n][0].ref ? 'लिखा है: ' + g[n][0].ref : '')); }), [B.length ? 'खरीद के बिल में टूटा ' + nag(sum(B, 'q')) + ' नग, कम आया ' + nag(sum(B, 'short')) + ' नग' : 'खरीद के किसी बिल में टूटा या कम आया माल नहीं लिखा है।'], B.slice(0, 8).map(function (x) { return card(x.name, [Number(x.q) ? nag(x.q) + ' नग टूटे' : '', Number(x.short) ? nag(x.short) + ' नग कम आए' : '', x.party + ', बिल ' + x.no]); }), [home()]));
      }
      if (kind === 'fix') {
        if (!r.length) return say([{ b: 'रद्द या सुधार की कोई एंट्री नहीं है' }, home()]);
        return say([{ b: 'जो गलत चढ़ा था और सुधारा गया' }].concat(r.slice(0, 6).map(function (x) { return card(when(x.at), [x.no ? x.party + ', बिल ' + x.no : 'लिखा है: ' + x.ref, x.n === 1 ? (x.names || [])[0] + ', ' + nag(x.q) + ' नग' : x.n + ' आइटम, ' + nag(x.q) + ' नग', x.by ? 'पहले ' + x.by + ' ने चढ़ाया था' : 'पहले किसने चढ़ाया, यह नहीं लिखा है', x.why ? 'वजह: ' + x.why : '', x.fixer ? 'सुधारा ' + x.fixer + ' ने' : '']); }), ['दो बार चढ़ा माल देखना हो, तो "दो बार क्या चढ़ा" पूछें।', home()]));
      }
      if (!r.length) return say([{ b: 'दो बार चढ़ा माल नहीं मिला' }, 'एक ही बिल, या एक जैसे नग की शुरुआती एंट्री दो बार नहीं दिखी।', home()]);
      var W = { twice: 'एक ही बिल दो बार चढ़ा लगता है', hand: 'हाथ से एक ही एंट्री दो बार लगती है', open: 'शुरुआती स्टॉक में भी है और बाद में भी चढ़ा', line: 'एक ही बिल में दो लाइन में है' };
      say([{ b: j.total + ' जगह शक है, पक्का नहीं' }].concat(r.slice(0, 8).map(function (x) { return card(x.name, [W[x.kind], nag(x.q) + ' नग + ' + nag(x.q) + ' नग, ' + gname(x.a.g)].concat(x.kind === 'line' ? [src(x.a), when(x.a.at) + ' को चढ़ाया' + (x.a.by ? ', ' + x.a.by + ' ने' : '')] : [x.a, x.b].map(function (e) { return when(e.at) + (e.by ? ', ' + e.by : '') + ': ' + src(e); }))); }), j.total > 8 ? [(j.total - 8) + ' और हैं।'] : [], ['क्या करें: असली बिल से मिलाएँ। दोनों सही हों तो कुछ न करें। गलत हो तो बिल आप खुद सुधारें।', goSay('बिल की लिस्ट खोलो', { id: 'register', go: IN.concat(tile(/Purchase रजिस्टर/)), tip: 'बिल नंबर लिखकर ढूँढें और असली बिल से मिलाएँ।' }), home()]));
    }, function (e) { done(); throw e; });
  }
  function maal(s, force) { // माल का सवाल हो तो यहीं जवाब, नहीं तो null
    if (!ix) return null; var k = force || intent(s), cs = canon(s), w = null;
    if (!force) {
      if (/बैंक|bank|icici|mgb|udaan|उडान|पेमेंट|payment|पैसा|पैसे|paisa|जीएसटी|gst| 2b|3b|tally|टैली|टेली|लेजर|ledger|हेड| head |बदल|change|update|edit|सुधारना|बटन|button|बटण|खर्च|कर दो|करो |कर द्या|kar do|karo /.test(cs) || /कैसे|कसे|कसं|कशी| how (do|to|can)|kaise/.test(s)) return null;
      if (/(डालूँ|डालू|डालना|डालनी|डालें|लिखूँ|लिखू|लिखना|चढाऊँ|चढाना|करूँ|करू|बनाऊँ|बनेगा|बनेगी|होगी|होगा|टाकू|टाकाय|भेजूँ|भेजू|बनव)/.test(s)) return null;
      if (/पार्टी|party/.test(s) && !/किस पार्टी|कोणत्या पार्टी|kis party|which party/.test(s)) return null;
    }
    var it = items(raw); if (!it.l.length && hint) it = items(hint); hint = '';
    if (!force && /गोदाम|गोडाउन|godown|godam/.test(s) && !/किसने|कोणी|who|kisn|कब|कधी|kab|when|ट्रांसफर|transfer|जोड|add|बंद/.test(s) && k !== 'damage' && k !== 'dup' && k !== 'fix' && (/कितन|किती|कौन|कोण|सब|लिस्ट|क्या|काय|kitn|kaun|list|how many|how much|which|what|kya/.test(s)) && (!it.l.length || it.sure < 0.6 || godownAsked(s).length && it.q.every(function (w) { return godownAsked(w).length; }))) return godowns(s);
    if (k === 'damage' || k === 'dup' || k === 'last' || k === 'fix') return maalAll(k, s, it.sure >= 0.6 && (force || it.q.length) ? it.l : []);
    if (!it.q.length && memo && Date.now() - memo.t < 300000 && k && k !== 'where') return tell(k, memo.l); // "और कब आया?" : वही पिछला आइटम
    if (!it.l.length || it.sure < (force ? 0.35 : k ? 0.5 : 0.8)) return force ? say([{ b: 'किस आइटम की बात है?' }, 'इस नाम का आइटम ऐप में नहीं मिला। क्या करें: आइटम का नाम या कोड थोड़ा बदलकर लिखें।']) : null;
    if (!force) { var gk = G.some(function (g) { return hit(g, cs) > 2; }); if (gk && (!k || it.q.every(function (x) { return G.some(function (g) { return g.k.some(function (y) { return canon(norm(y)).indexOf(canon(' ' + x + ' ').trim()) >= 0; }); }); }))) return null; }
    return tell(k || 'where', it.l);
  }

  // ---- Update108: पार्टी, Tally, GST, अकाउंट, कर्मचारी और गोदाम के सवाल. जवाब ऐप के डेटा से, सिर्फ़ पढ़कर; साथ में वही स्क्रीन ----
  function goLive(g) { // जवाब भी दिखे और स्क्रीन भी वहीं खुले. दूसरे पन्ने पर जाना हो तो वही सवाल वहाँ फिर से
    if (typed || $('.modal-backdrop') || (!PAGE && $('.flow-head button') && !$('[data-testid=flow-in]'))) return;
    if ((g.page || '') !== PAGE) { var n = last, q = raw; return sleep(1600).then(function () { if (n !== last || typed || !box.classList.contains('on')) return; keep({ id: 'ask', find: q, page: g.page }); location.href = g.page ? './' + g.page + '.html' : './'; }); }
    return run(Object.assign({}, g, { stay: true }));
  }
  function getParties() { return parties ? Promise.resolve(parties) : Promise.all(['current', 'last'].map(function (t) { return read('/api/parties?tab=' + t + '&q='); })).then(function (r) { var seen = {}; parties = []; r.forEach(function (x, i) { (x.rows || []).forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; p.tab = i ? 'last' : 'current'; parties.push(p); } }); }); setTimeout(function () { parties = null; }, 60000); return parties; }); }
  var PW = /^(ltd|limited|pvt|private|company|corporation|co|and|sales|traders|trader|enterprises|enterprise|agencies|agency|marketing|industries|सेल्स|ट्रेडर्स|एंटरप्राइजेस|कंपनी|लिमिटेड|एजेंसी)$/;
  function whichParty(text, list) { // नाम की स्पेलिंग टूटी हो तब भी
    var q = content(text).filter(function (w) { return !/^\d/.test(w) && !PFILL.test(w); }).map(function (w) { return w.length > 5 ? w.replace(/(कडून|च्या|ला|चा|ची|चे|ने)$/, '') : w; }); if (!q.length) return [];
    var sc = list.map(function (p) {
      var ws = toks(p.name + ' ' + (p.aliases || '')), n = 0, strong = 0;
      q.forEach(function (w) { var m = 0; ws.forEach(function (x) { var a = x === w ? 1 : w.length > 3 && x.length > 3 && lev(w, x, 1) < 2 ? 0.85 : sound(w).length > 1 && sound(w) === sound(x) ? 0.86 : bone(w).length > 2 && bone(w) === bone(x) ? 0.75 : w.length > 3 && x.indexOf(w) === 0 ? 0.75 : 0; if (a > m) m = a; if (a && !PW.test(x)) strong = Math.max(strong, a); }); n += m * (PW.test(w) ? 0.3 : 1); });
      return { p: p, n: strong ? n : 0 };
    }).filter(function (x) { return x.n > 0.7; }).sort(function (a, b) { return b.n - a.n; });
    return sc.filter(function (x) { return x.n >= sc[0].n - 0.05; }).map(function (x) { return x.p; });
  }
  function pgo(p) { return { id: 'party', go: [NAV.party], party: { name: p.name, tab: p.tab }, refs: [], tip: 'यह रहा ' + p.name + ' का लेजर।' }; }
  function pickParty(l, fn) { return say([{ b: 'इनमें से कौन सी पार्टी?' }].concat(l.slice(0, 6).map(function (p) { var b = mk('button', 'al raw', pname(p, l) + (fn === pBal ? ': ' + minus(Number(p.balance || 0)) : '')); b.onclick = function () { Promise.resolve(fn(p)).catch(function (e) { say(e.message, 'bad'); }); }; return b; }))); }
  function pname(p, l) { return l.filter(function (x) { return x.name === p.name; }).length > 1 && p.gstin ? p.name + ' (' + p.gstin + ')' : p.name; }
  function minus(n) { return (n < 0 ? '-' : '') + inr(Math.abs(n)); }
  function pTop(l) {
    var d = l.filter(function (p) { return Number(p.balance) > 1; }).sort(function (a, b) { return b.balance - a.balance; }), x = l.filter(function (p) { return Number(p.balance) < -1; }).sort(function (a, b) { return a.balance - b.balance; }), sum = function (a) { return a.reduce(function (t, p) { return t + Math.abs(Number(p.balance)); }, 0); }, no1 = d.filter(function (p) { return !p.has_opening; }).length;
    say([{ b: 'पार्टियों को कुल देना: ' + inr(sum(d)) }, d.length + ' पार्टियों का पैसा बाकी है। सबसे ज़्यादा:', { ol: d.slice(0, 7).map(function (p) { return pname(p, l) + ': ' + inr(p.balance); }) }, x.length ? x.length + ' पार्टियों के पास हमारा ' + inr(sum(x)) + ' ज़्यादा गया हुआ दिखता है।' : null, no1 ? no1 + ' पार्टियों की 1 अप्रैल की पुरानी बाकी नहीं चढ़ी है, उनका आंकड़ा अधूरा हो सकता है।' : null, PADHA]);
    return goLive({ id: 'plist', go: [NAV.party], tip: 'यहाँ पार्टी का नाम ढूँढकर उस पर दबाएँ।' });
  }
  function pMaal(p) {
    return read('/api/help/maal?what=pmaal&party=' + p.id).then(function (j) {
      if (!j.n) say([{ b: p.name }, 'इस पार्टी का कोई Purchase बिल ऐप में नहीं चढ़ा है, इसलिए माल की लिस्ट नहीं है।', PADHA]);
      else say([{ b: p.name + ' से ' + j.n + ' बिल आए' }, 'कुल ' + inr(j.total) + ', ' + ago(j.first) + ' से ' + ago(j.last) + ' तक।', 'सबसे ज़्यादा आया माल:', { ul: (j.top || []).map(function (x) { return x.n + ': ' + nag(x.q) + ' नग'; }) }, 'पिछले बिल:'].concat((j.bills || []).slice(0, 3).map(function (b) { return card(tr('बिल ' + b.no), [ago(b.d) + ', ' + inr(b.total) + ', ' + b.n + ' आइटम', (b.items || []).slice(0, 3).map(function (i) { return i.n + ' (' + nag(i.q) + ')'; }).join(', ') + (b.n > 3 ? ' …' : '')]); }), [PADHA]));
      return goLive(pgo(p));
    });
  }
  function pInfo(p) { say([{ b: p.name }, 'GST नंबर: ' + (p.gstin || 'नहीं लिखा है'), 'मोबाइल: ' + (p.mobiles || 'नहीं लिखा है'), PADHA]); return goLive(pgo(p)); }
  function billNo(no) {
    return read('/api/help/maal?what=bill&no=' + encodeURIComponent(no)).then(function (j) {
      var r = j.rows || []; if (!r.length) return say([{ b: 'बिल ' + no + ' नहीं मिला' }, 'ऐप में और पोर्टल की फाइल में, दोनों जगह देखा। क्या करें: बिल नंबर फिर से देखकर लिखें।']);
      say([{ b: r.length === 1 ? 'यह रहा बिल' : r.length + ' बिल मिले' }].concat(r.slice(0, 5).map(function (x) { return card(tr('बिल ' + x.no), [x.party, ago(x.d) + ', ' + inr(x.total) + (x.n ? ', ' + x.n + ' आइटम' : ''), x.src === 'app' ? (x.s === 'APPROVED' ? 'ऐप में चढ़ा है' : x.s === 'PENDING' ? 'मंज़ूरी बाकी है' : 'रद्द है') + (x.by ? ', ' + x.by + ' ने चढ़ाया' : '') : 'पोर्टल पर है, ऐप में नहीं चढ़ा']); }), [PADHA]));
      return getParties().then(function (l) { var p = l.filter(function (y) { return y.name.trim().toLowerCase() === r[0].party.trim().toLowerCase(); })[0]; if (p) return goLive(Object.assign(pgo(p), { refs: [r[0].no] })); });
    });
  }
  // ---- तारीख: किस समय का हिसाब ----
  var MN = [/जनवरी|january|janvari|jan /, /फरवरी|फेब्रुवारी|february|farvari|feb /, /मार्च|march/, /अप्रैल|एप्रिल|april|aprail/, /मई|मे महिन| may /, /जून|june|joon/, /जुलाई|जुलै|july|julai/, /अगस्त|ऑगस्ट|august|agast/, /सितंबर|सितम्बर|सप्टेंबर|september|sitambar/, /अक्टूबर|ऑक्टोबर|october|aktubar|october/, /नवंबर|नवम्बर|नोव्हेंबर|november|navambar/, /दिसंबर|दिसम्बर|डिसेंबर|december|disambar/];
  function span(s) {
    var t = day(0), y = Number(t.slice(0, 4)), m = Number(t.slice(5, 7)), fy = m >= 4 ? y : y - 1, last1 = function (a, b) { return new Date(Date.UTC(a, b, 0)).toISOString().slice(0, 10); }, mon = function (a, b) { var f = a + '-' + String(b).padStart(2, '0') + '-01', e = last1(a, b); return { f: f, t: e < t ? e : t, n: HM[b - 1] + ' ' + a }; };
    if (/ (आज|aaj|today) /.test(s)) return { f: t, t: t, n: 'आज' };
    if (/(इस|ह्या|या|is|this) (महीन|महिन|mahin|month)|चालू महीन/.test(s)) return mon(y, m);
    if (/(पिछल|मागच|मागील|गत|pichl|pichhl|last|previous)\S* (महीन|महिन|mahin|month)/.test(s)) return m === 1 ? mon(y - 1, 12) : mon(y, m - 1);
    for (var i = 0; i < 12; i++) if (MN[i].test(s)) { var yr = (i + 1 >= 4 ? fy : fy + 1); if (yr + '-' + String(i + 1).padStart(2, '0') > t.slice(0, 7)) yr--; return mon(yr, i + 1); }
    return { f: fy + '-04-01', t: t, n: 'अप्रैल ' + fy + ' से आज तक' };
  }
  function acct(s) { var p = span(s); return read('/api/help/maal?what=acct&from=' + p.f + '&to=' + p.t).then(function (j) { if (j.off) { say([{ b: 'अकाउंट अभी चालू नहीं है' }, 'इस दुकान के अकाउंट में शुरुआती बाकी अभी नहीं डली है। उसके बाद यह जवाब मिलेगा।', PADHA]); return null; } j.p = p; if (p.f < j.start) p.old = true; j.sum = function (re) { return j.per.filter(function (x) { return re.test(x.acc); }).reduce(function (a, x) { return a + x.b; }, 0); }; return j; }); }
  function gaps(j) { // अधूरे हिसाब को पूरा न दिखाओ
    return [j.waitIn ? j.waitIn + ' बैंक एंट्री पर अभी आपकी हाँ बाकी है, वे इसमें नहीं जुड़ी हैं।' : null, j.left ? j.left + ' नए बिल अभी अकाउंट में नहीं जुड़े। अकाउंट खोलने पर जुड़ जाएँगे।' : null, j.p.old ? 'अकाउंट ' + ago(j.start) + ' से चालू है, उससे पहले का हिसाब इसमें नहीं है।' : null];
  }
  function tab(id, tip) { return { id: 'acc', page: 'accounts', go: [q1('[data-testid=tab-' + id + ']')], tip: tip }; }
  var HX = [[['X_BINT', 'X_INT'], /ब्याज|व्याज|interest|byaj|byaz/], [['X_BANK'], /बैंक चार्ज|bank charge|bank ke charge/]];
  function headOf(s) { var x = HX.filter(function (h) { return h[1].test(s); })[0]; if (x) return x[0]; var w = W.filter(function (h) { return /^X_/.test(h[0]) && h[1].test(s); })[0]; return w ? [w[0]] : null; }
  function expense(s, head) {
    return acct(s).then(function (j) {
      if (!j) return; var X = j.per.filter(function (x) { return /^X_/.test(x.acc) && Math.abs(x.b) > 0.5; }).sort(function (a, b) { return b.b - a.b; });
      if (head) { var h = X.filter(function (x) { return head.indexOf(x.acc) >= 0; }); say((h.length ? h.map(function (x) { return { b: H[x.acc] + ': ' + inr(x.b) }; }).concat([j.p.n + ', ' + h.reduce(function (a, x) { return a + x.n; }, 0) + ' एंट्री']) : [{ b: H[head[0]] + ': ' + inr(0) }, j.p.n + ', कोई एंट्री नहीं है']).concat(gaps(j), [PADHA])); }
      else say([{ b: 'कुल खर्च: ' + inr(j.sum(/^X_/)) }, j.p.n, X.length ? { ul: X.slice(0, 8).map(function (x) { return (H[x.acc] || x.acc) + ': ' + inr(x.b); }) } : 'इस समय में खर्च की कोई एंट्री नहीं है।'].concat(gaps(j), [PADHA]));
      return goLive(tab('report', 'ऊपर से महीना चुनें।'));
    });
  }
  function profit(s) {
    return acct(s).then(function (j) {
      if (!j) return; var sale = -j.sum(/^(SALES|SALE_RET)$/), cogs = j.sum(/^COGS$/), inc = -j.sum(/^(DISC_IN|INT_IN|COMM_IN|OTHER_INC)$/), exp = j.sum(/^X_/), net = sale - cogs + inc - exp;
      if (!j.sale && sale < 1) say([{ b: 'नफा-नुकसान अभी नहीं निकल सकता' }, j.p.n + ' में अकाउंट में एक भी सेल बिल नहीं चढ़ा है। बिक्री के बिना सिर्फ़ खर्च दिखेगा, और वह नुकसान जैसा लगेगा।', { ul: ['खर्च: ' + inr(exp), 'दूसरी आमदनी: ' + minus(inc)] }, 'क्या करें: सेल बिल ऐप में चढ़ाएँ। उसके बाद सही नफा दिखेगा।'].concat(gaps(j), [PADHA]));
      else say([{ b: (net >= 0 ? 'नफा: ' : 'नुकसान: ') + inr(Math.abs(net)) }, j.p.n, { ul: ['बिक्री: ' + inr(sale), 'बिके माल की खरीद: ' + inr(cogs), 'खर्च: ' + inr(exp), 'दूसरी आमदनी: ' + minus(inc)] }].concat(gaps(j), [PADHA]));
      return goLive(tab('report', 'ऊपर से महीना चुनें।'));
    });
  }
  function bankBal(s) {
    return acct('').then(function (j) {
      if (!j) return; var w = whichBank(s, j.stmt.map(function (x) { return x.bank; })), l = w.length ? j.stmt.filter(function (x) { return w.indexOf(x.bank) >= 0; }) : j.stmt, W1 = {}; j.wait.forEach(function (x) { W1[x.bank] = x.n; });
      if (!l.length) say([{ b: 'बैंक का स्टेटमेंट नहीं डला है' }, 'क्या करें: अकाउंट में "🏦 बैंक" खोलकर स्टेटमेंट डालें।', PADHA]);
      else say([{ b: 'बैंक में कितना है' }].concat(l.map(function (x) { return card(x.bank, [(x.b < 0 ? 'बैंक को देना ' : 'जमा ') + inr(Math.abs(x.b)), 'स्टेटमेंट ' + ago(x.d) + ' तक का है', W1[x.bank] ? W1[x.bank] + ' एंट्री पर आपकी हाँ बाकी है' : '']); }), ['यह बैंक के स्टेटमेंट का आखिरी बैलेंस है। उसके बाद का लेन-देन इसमें नहीं है।', PADHA]));
      return goLive(tab('bank', 'बैंक की एंट्री यहाँ हैं।'));
    });
  }
  function cash() {
    return acct('').then(function (j) {
      if (!j) return; var c = j.bal.filter(function (x) { return x.acc === 'CASH'; }).reduce(function (a, x) { return a + x.b; }, 0);
      say([{ b: 'अकाउंट के हिसाब से नकद: ' + inr(c) }, 'यह एंट्री से निकला आंकड़ा है, गल्ला गिनकर नहीं। जो नकद सेल या खर्च चढ़ा नहीं, वह इसमें नहीं है।'].concat(gaps(j), [PADHA])); return goLive(tab('entry', 'नकद की एंट्री यहाँ होती है।'));
    });
  }
  function balOf(acc, s) { // लोन, पार्टनर, डिपॉज़िट, ग्राहकों से लेना
    return acct('').then(function (j) {
      if (!j) return; var l = j.bal.filter(function (x) { return x.acc === acc; }), L = /^(CREDITORS|GST_OUT|LOAN|PAYABLE|IT_PAY|CAPITAL)$/.test(acc), v = function (x) { return L ? -x.b : x.b; }, tot = l.reduce(function (a, x) { return a + v(x); }, 0), pos = l.filter(function (x) { return v(x) > 0; }).sort(function (a, b) { return v(b) - v(a); }), neg = l.filter(function (x) { return v(x) < 0; });
      if (acc === 'DEBTORS') say([{ b: 'ग्राहकों से लेना: ' + inr(pos.reduce(function (a, x) { return a + x.b; }, 0)) }, pos.length ? { ul: pos.slice(0, 8).map(function (x) { return (x.party || H[acc]) + ': ' + inr(x.b); }) } : null, neg.length ? neg.length + ' नाम पर ज़्यादा पैसा आया हुआ है: ' + inr(neg.reduce(function (a, x) { return a - x.b; }, 0)) + '। इनके सेल बिल चढ़ने बाकी हो सकते हैं।' : null].concat(gaps(j), [PADHA]));
      else say([{ b: H[acc] + ': ' + inr(Math.abs(tot)) + (tot < 0 ? ' (उल्टी तरफ)' : '') }, l.length ? { ul: l.slice(0, 8).map(function (x) { return (x.party || H[acc]) + ': ' + inr(Math.abs(v(x))) + (v(x) < 0 ? ' (उल्टी तरफ)' : ''); }) } : 'इस खाते में अभी कुछ नहीं है।'].concat(gaps(j), [PADHA]));
      return goLive(tab('ledger', 'जो खाता देखना है, उस पर दबाएँ।'));
    });
  }
  // ---- GST ----
  function gstAmt(s) {
    var k = quarter(s);
    return Promise.all([read('/api/gst/summary?fy=' + k.fy), me.own ? read('/api/help/maal?what=due').catch(function () { return { rows: [] }; }) : null]).then(function (a) {
      var r = a[0], b = (r.quarters || []).filter(function (x) { return x.quarter === k.q; })[0], i = (r.inputs || {})[k.q], N = Number, itc = N((b || {}).itc_available || 0), led = i && i.ledger_opening_itc !== null ? N(i.ledger_opening_itc) : null, tax = i && i.gstr1_tax !== null && i.gstr1_tax !== undefined ? N(i.gstr1_tax) : null, filed = i && i.gstr3b_tax !== null && i.gstr3b_tax !== undefined, L = [], d = ((a[1] || {}).rows || []).filter(function (x) { return x.fy === k.fy && x.q === k.q && /3B/.test(x.title); })[0];
      if (filed) L = ['3B में टैक्स: ' + inr(i.gstr3b_tax), 'इनपुट से कटा: ' + inr(i.gstr3b_itc_used), 'नकद भरा: ' + inr(i.gstr3b_cash_paid)];
      else { L.push(tax === null ? 'बिक्री का टैक्स (R1): अभी नहीं डला है' : 'बिक्री का टैक्स (R1): ' + inr(tax)); L.push('पोर्टल पर मिला इनपुट: ' + inr(itc) + (b ? ' (' + b.bills + ' बिल)' : '')); L.push(led === null ? 'पिछला बचा इनपुट: नहीं डला है' : 'पिछला बचा इनपुट: ' + inr(led)); if (b && N(b.rcm_tax)) L.push('RCM, अलग से भरना: ' + inr(b.rcm_tax)); }
      var av = itc + (led || 0), net = tax === null ? null : tax - av;
      say([{ b: k.name + (filed ? ': 3B भरी जा चुकी है' : net === null ? ': कितना भरना है, अभी नहीं निकल सकता' : net > 0 ? ': नकद भरना ' + inr(net) : ': नकद कुछ नहीं भरना') }, { ul: L }, !filed && net === null ? 'क्या करें: इस तिमाही की बिक्री का टैक्स (R1) GST हिसाब में डालें। फिर पूरी रकम दिखेगी।' : !filed && net <= 0 ? 'इनपुट ' + inr(-net) + ' बचेगा, जो अगली बार काम आएगा।' : null, !filed && !b ? 'इस तिमाही की 2B फाइल नहीं डली है, इसलिए इनपुट 0 दिख रहा है।' : null, !filed && d ? '3B की आखिरी तारीख: ' + ago(d.d) : null, !filed ? 'पक्का आंकड़ा CA से जँचवाकर ही भरें।' : null, PADHA]);
      return goLive({ id: 'gstr1', go: [NAV.gst, q1('[data-testid=gst-tile-register]')], gq: { fy: k.fy, q: k.q }, tip: 'तिमाही चुनें और आंकड़े देखें।' });
    });
  }
  function gstDue() {
    return read('/api/help/maal?what=due').then(function (j) {
      var t = day(0), r = (j.rows || []).filter(function (x) { return x.s !== 'OWNER_OK'; }), up = r.filter(function (x) { return x.d >= t; }), old = r.filter(function (x) { return x.d < t; }), dd = function (x) { return Math.round((Date.parse(x.d) - Date.parse(t)) / 864e5); };
      say([{ b: up.length ? 'अगली तारीख: ' + ago(up[0].d) : 'आगे की कोई तारीख अभी नहीं बनी है' }, up.length ? { ul: up.slice(0, 5).map(function (x) { return ago(x.d) + ': ' + x.title + (dd(x) ? ' (' + dd(x) + ' दिन बाकी)' : ' (आज)'); }) } : 'क्या करें: GST हिसाब में "CA से करवाने के काम" एक बार खोलें, वहाँ तारीखें बन जाती हैं।', old.length ? old.length + ' पुराने काम पर अब तक "पक्का" नहीं लगा है। हो चुके हों, तो वहाँ निशान लगा दें।' : null, PADHA]);
      return goLive({ id: 'gstrem', go: [NAV.gst, q1('[data-testid=gst-tile-reminders]')], tip: 'यहाँ हर काम की आखिरी तारीख लिखी है।' });
    });
  }
  function tallyFile() {
    return read('/api/khata/tm/home').then(function (h) {
      var K = { STOCK: 'स्टॉक की फाइल', TB: 'ट्रायल बैलेंस' }, f = h.files || [];
      say([{ b: f.length ? 'Tally की फाइलें' : 'Tally की कोई फाइल नहीं डली है' }, f.length ? { ul: f.slice(0, 5).map(function (x) { return (K[x.kind] || 'फाइल') + ': ' + ago(x.d_to) + ' तक की, ' + ago(x.at) + ' को ' + (x.by_name || '') + ' ने डाली'; }) } : 'क्या करें: Tally से स्टॉक की फाइल निकालकर इसी पन्ने पर डालें।', PADHA]);
      return goLive({ id: 'tally', page: 'hisab', go: [], tip: 'यहाँ Tally की फाइल डालें।' });
    });
  }
  // ---- कर्मचारी और गोदाम ----
  var ROLE = { ADMIN: 'मालिक', owner: 'मालिक', incharge: 'मैनेजर', manager: 'मैनेजर', staff: 'स्टाफ', STAFF: 'स्टाफ', ca: 'CA', accountant: 'अकाउंटेंट' };
  function staffList(s) {
    return read('/api/snapshot?lite=1').then(function (d) {
      var P = d.staff_profiles || [], A = d.staff_permissions || [], gs = (d.godowns || []).filter(function (g) { return g.is_active !== false; }), q = content(s), one = P.filter(function (p) { return toks(p.display_name || p.full_name || '').some(function (w) { return q.some(function (x) { return x === w || sound(x) === sound(w) || (bone(w).length > 2 && bone(x) === bone(w)) || (w.length > 3 && lev(x, w, 1) < 2); }); }); }), l = one.length ? one : P, on = P.filter(function (p) { return p.is_active !== false; }).length;
      if (!P.length) return say([{ b: 'स्टाफ की लिस्ट नहीं मिली' }, 'क्या करें: नीचे "Staff & godowns" खोलकर देखें।']);
      say([{ b: one.length ? 'इनकी अनुमति' : on + ' लोगों का login चालू है' }].concat(l.slice(0, 10).map(function (p) {
        var a = A.filter(function (x) { return x.profile_id === p.id && (x.can_view || x.can_inward || x.can_outward || x.can_transfer); }), can = [['can_inward', 'माल चढ़ाना'], ['can_outward', 'माल निकालना'], ['can_transfer', 'गोदाम बदलना']].filter(function (c) { return a.some(function (x) { return x[c[0]]; }); }).map(function (c) { return tr(c[1]); });
        return card(p.display_name || p.full_name || 'नाम नहीं लिखा', [(ROLE[p.role] || p.role) + (p.is_active === false ? ', login बंद है' : ', login चालू है'), /ADMIN|owner/.test(p.role) ? 'सब अनुमति है' : a.length ? 'गोदाम: ' + (a.length >= gs.length ? tr('सभी') : a.map(function (x) { return gname(x.godown_id); }).join(', ')) : 'किसी गोदाम की अनुमति नहीं है', a.length && can.length ? 'कर सकते हैं: ' + can.join(', ') : '']);
      }), [{ n: 'पासवर्ड Help नहीं दिखाता। बदलना हो तो इसी स्क्रीन पर आप खुद बदलें।' }, PADHA]));
      return goLive({ id: 'staff', go: [NAV.staff], tip: 'नीचे जाकर स्टाफ का नाम ढूँढें।' });
    });
  }
  function godownAsked(s) { return Object.keys(ix ? ix.g : {}).filter(function (i) { var f = ix.g[i].toLowerCase().split(/\s+/)[0]; return toks(s).some(function (w) { return w === f || (f.length > 3 && bone(f).length > 2 && bone(w).indexOf(bone(f)) === 0) || (w.length > 4 && f.length > 4 && lev(w, f, 1) < 2); }); }); }
  function godowns(s) {
    var g1 = godownAsked(s), T = {}; ix.P.forEach(function (p) { (ix.bal[p.id] || []).forEach(function (x) { var t = T[x[0]] = T[x[0]] || { n: 0, q: 0, l: [] }; t.n++; t.q += x[1]; t.l.push([p.name, x[1]]); }); });
    var ids = g1.length ? g1 : Object.keys(ix.g);
    say([{ b: g1.length === 1 ? gname(g1[0]) : Object.keys(ix.g).length + ' गोदाम हैं' }].concat(g1.length === 1 ? (function () { var t = T[g1[0]]; return t ? [t.n + ' आइटम, कुल ' + nag(t.q) + ' नग', 'सबसे ज़्यादा:', { ul: t.l.sort(function (a, b) { return b[1] - a[1]; }).slice(0, 7).map(function (x) { return x[0] + ': ' + nag(x[1]) + ' नग'; }) }] : ['इस गोदाम में अभी कोई माल नहीं है।']; })() : ids.map(function (i) { var t = T[i]; return card(gname(i), [t ? t.n + ' आइटम, कुल ' + nag(t.q) + ' नग' : 'खाली है']); }), [home()]));
    if (PAGE) return goLive({ page: '' });
    if (g1.length === 1) { var e = $('select[aria-label*="odown"],main select'); if (!PAGE && !typed && e && Array.prototype.some.call(e.options || [], function (o) { return o.value === g1[0]; }) && NAV.home() && /active/.test(NAV.home().className)) { pickSel(e, g1[0]); glow(e); shownG = e; } return; }
    return me.own ? goLive({ id: 'staff', go: [NAV.staff], tip: 'गोदाम जोड़ने और बंद करने के बटन यहीं ऊपर हैं।' }) : undefined;
  }
  var shownG = null;
  var ACCW = [['LOAN', /लोन|कर्ज|loan|karz/], ['CAPITAL', /पार्टनर|भागीदार|partner|capital|कैपिटल/], ['DEPOSIT', /डिपॉजिट|डिपाजिट|deposit/], ['ADVANCE', /एडवांस|advance/], ['SUSP', /सस्पेंस|suspense/], ['DEBTORS', /ग्राहक\S* (से|के पास|पर).*(लेना|बाकी|उधार|कितना)|grahak\S* (se|par).*(lena|baki|udhar)|customers? owe|(lena|लेना) (hai|है) (kis|किस)|किस\S* से (पैसा )?लेना|येणे/]];
  function sawal(s) { // इन 5 बटनों का सवाल हो तो यहीं जवाब, नहीं तो null
    var h = function (r) { return r.test(s); }, cs = canon(s), how = /कैसे|कसे|कसं|कशी| how (do|to|can)|kaise/.test(s) || /(डालूँ|डालू|डालना|डालनी|लिखूँ|लिखू|लिखना|चढाऊँ|चढाना|करूँ|करू|बनाऊँ|बनेगा|बनेगी|होगी |होगा |जोडूँ|जोडू|टाकू|dalu|likhu|karu)/.test(s), many = h(/कितन|किती|कुल|टोटल|एकूण|kitn|total|how much|how many|बैलेंस|balance|शिल्लक|kiti/);
    if (how || h(/बटन|बटण|button|बदल दो|कर दो|हटा दो|delete|kar do/)) return null;
    var dik = h(/फर्क|फरक|अटक|दिक्कत|गलत|गडबड|क्यों|नहीं मिल|मिलान|mismatch|difference|चुक|चूक|stuck|wrong|farak|fark/), W1 = function (id, t) { return me.own ? true : (no(t), false); }, R = function (p) { return p || true; };
    // कर्मचारी
    if (h(/पासवर्ड|password|paasword/)) { if (!me.own || !h(/क्या है|बताओ|काय आहे|सांगा|kya hai|batao|what is|tell/)) return null; say([{ b: 'पासवर्ड Help नहीं बताता' }, 'ऐप में पासवर्ड किसी को दिखता भी नहीं है। भूल गए हों, तो कर्मचारी के नाम के पास नया पासवर्ड आप खुद लगाएँ।']); return R(goLive({ id: 'staff', go: [NAV.staff], tip: 'नीचे जाकर स्टाफ का नाम ढूँढें।' })); }
    if ((h(/स्टाफ|कर्मचारी|मैनेजर|staff|employee|manager|karmchari|कामगार|लॉगिन|login/) && h(/कौन|कितन|किती|नाम|लिस्ट|अनुमति|परमिशन|permission|access|कोण|who|how many|list|kaun|kitn|naam|चालू|active/)) || h(/(किसको|किसे|किस किस को|कोणाला|kisko|who has).*(अनुमति|परमिशन|परवानगी|permission|access)|(अनुमति|परमिशन|परवानगी|permission|access).*(किस|क्या|कौन|कोण|kis|kya|what|who)|(क्या|कौन|काय|कोणत|kya|what|which).*(अनुमति|परमिशन|परवानगी|permission|access)/)) return W1(0, 'स्टाफ और उनकी अनुमति') ? R(staffList(s)) : true;
    // बिल नंबर
    var bn = /(?:बिल|bill|invoice)\s*(?:नंबर|नं|no|number|nambar|क्रमांक)?\.?\s*([a-z]{0,6}[-\/]?\d[a-z0-9\/-]*)/.exec(' ' + raw.toLowerCase()) || /(\d[a-z0-9\/-]+)\s*(?:नंबर|no|number|nambar)?\s*(?:का|की|ka|ki|वाला)?\s*(?:बिल|bill)/.exec(raw.toLowerCase());
    if (bn && !dik && h(/किसका|किसकी|किसने|कहाँ|कहां|कब|कौन|कोणाच|कोणत्या|कुठे|कधी|दिखा|ढूँढ|ढूंढ|whose|which|where|when|show|find|kiska|kaha|kab|dikha|dhund|kis/)) return W1(0, 'बिल की जानकारी') ? R(billNo(bn[1])) : true;
    // GST
    if (h(/gst|जीएसटी|टैक्स|tax|itc|इनपुट|3b|3बी|gstr|r1|आर वन|pmt/) && !dik) {
      if (!h(/नंबर|number|nambar/) && h(/तारीख|तारख|date|कब (तक|भरना|भरनी|है)|कधी|deadline|tarikh|kab (tak|bharna|bharni|hai)|last day/)) return W1(0, 'GST की तारीखें') ? R(gstDue()) : true;
      if (many || h(/भरना है|भरनी है|bharna hai|भरायच/)) return W1(0, 'GST का हिसाब') ? R(gstAmt(s)) : true;
    }
    // Tally
    if (h(/tally|टैली|टेली|टॅली/)) { if (h(/फाइल|फाईल|file/) && h(/कब|आखिरी|लास्ट|last|when|kab|कधी|शेवट|किसने|who/)) return W1(0, 'Tally का हिसाब') ? R(tallyFile()) : true; if (many && !h(/अंतर/)) return W1(0, 'Tally का हिसाब') ? R(tally(s).then(function () { return goLive({ id: 'tallyS', page: 'hisab', go: [q1('[data-testid=t-S]')] }); })) : true; return null; }
    // अकाउंट
    var pend = /बाकी एंट्री|पेंडिंग|pending|एंट्री|entry|entries|मंजूर|इंतजार|waiting|अगली|next/.test(s);
    if (!pend && h(/बैंक|बॅंक|बँक|bank|icici|mgb/) && (many || h(/कितने पैसे|जमा है|bacha|बचा/)) && !h(/चार्ज|charge|ब्याज|व्याज|byaj|interest|लोन|loan|बाकी|baki|baaki/)) return W1(0, 'बैंक का हिसाब') ? R(bankBal(s)) : true;
    if (!pend && h(/कैश|कॅश|नकद|गल्ल|रोख|cash|nakad|galla/) && many && !h(/स्लिप|slip|discount|सेल |sale/)) return W1(0, 'नकद का हिसाब') ? R(cash()) : true;
    if (h(/नफा|नफ़ा|मुनाफ|प्रॉफिट|नुकसान|तोटा|profit|loss|munafa|nafa|nuksan|कमाई|kamai/) && (many || h(/हुआ|झाला|hua|made|बताओ|batao|क्या है|what is|kya hai|सांगा|काय आहे/) || / (महीन|महिन)/.test(s)) && !OPEN.test(s)) return W1(0, 'नफा-नुकसान') ? R(profit(s)) : true;
    var hd = headOf(s), money = many || h(/दिया|दिए|गया|हुआ|लगा|झाला|दिला|diya|hua|laga|spent|paid/);
    if (!pend && h(/खर्च|expense|kharch|spent/) && (many || h(/सबसे|किस चीज|कहाँ|हुआ|झाला|hua|kis|where|biggest/))) return W1(0, 'खर्च का हिसाब') ? R(expense(s, hd)) : true;
    if (!pend && hd && many && money) return W1(0, 'खर्च का हिसाब') ? R(expense(s, hd)) : true;
    var ac = ACCW.filter(function (x) { return x[1].test(s); })[0]; if (!pend && ac && (many || ac[0] === 'DEBTORS' || h(/किस|कौन|kis|kaun|who/)) && !dik) return W1(0, 'अकाउंट का हिसाब') ? R(balOf(ac[0], s)) : true;
    // पार्टी
    if (!dik && h(/(सबसे|sabse|jyada|ज्यादा|जास्त|most|किस\S*( किस\S*)?|कुल|total|सब|सारी|all|कोणाला|kis\S*|kisko|whom|who).*(बाकी|देना|देने|उधार|द्यायच|baki|dena|udhar|owe|due|payable)|(बाकी|देना|उधार|baki|dena).*(सबसे|किस|किसका|कुल|sabse|kiska|kisko|total)/) && !h(/एंट्री|entry|काम|बिल बाकी/)) { if (!me.own) return no('पार्टी का हिसाब'), true; return getParties().then(function (l) { var p = whichParty(raw, l); return p.length && p.length < 4 ? (p.length === 1 ? pBal(p[0]) : pickParty(p, pBal)) : pTop(l); }); }
    var mny = h(/देना|देने|देणे|देणं|बाकी|उधार|पेमेंट|हिसाब|लेजर|बिल|द्यायच|dena|baki|baaki|udhar|payment|hisab|ledger|bill|owe|due|balance|बैलेंस|पैसा|पैसे|paisa/), info = h(/(जीएसटी|gst|gstin|मोबाइल|मोबाईल|फोन|फ़ोन|mobile|phone|contact|संपर्क) ?(नंबर|नं|number|no|nambar)?/) && h(/नंबर|number|nambar|mobile|मोबाइल|मोबाईल|फोन|phone|gstin/), gave = h(/(goods|items|stock|what) .*(from|by) |(ने|से|se|ne|from|नी|कडून|का|ka) .*(माल|maal|आइटम|item|सामान|goods|क्या क्या|kya kya|काय काय).*|(क्या|kya|काय|what) .*(भेजा|आया|bheja|aaya|aya|मंगा|पाठव|आल|bought|sent|supplied)/) && !h(/किसने|किस पार्टी|kisn|kis party|कोणी|who /);
    if (dik || (OPEN.test(s) && !many && !info && !gave) || h(/अकाउंट|account/) || !(mny || info || gave)) return null;
    if (h(/कोटेशन|चालान|स्लिप|रिटर्न|slip|challan|quotation|बैंक|bank|रजिस्टर|register/)) return null;
    if (!me.own) return h(/देना|देने|देणे|द्यायच|बाकी|उधार|dena|baki|udhar|owe|payment|पेमेंट|ledger|लेजर/) ? (no('पार्टी का हिसाब'), true) : null; var fast = raw;
    return getParties().then(function (l) {
      var p = whichParty(fast, l); if (!p.length) return null; var it = gave && !mny ? items(fast) : null; if (it && it.sure > 0.85 && p.length > 1) return null;
      var fn = info ? pInfo : gave && !h(/देना|बाकी|पेमेंट|उधार|dena|baki|payment/) ? pMaal : pBal; return p.length === 1 ? R(fn(p[0])) : p.length > 6 ? null : R(pickParty(p, fn));
    }, function () { return null; }).then(function (r) { return r === undefined ? true : r; });
  }
  function pBal(p) { return check(p, true).then(function () { return goLive(pgo(p)); }); }

  // ---- बैंक की बाकी एंट्री (सिर्फ़ मालिक, सिर्फ़ पढ़ना) ----
  var LET = { 'आई': 'i', 'सी': 'c', 'बी': 'b', 'डी': 'd', 'ई': 'e', 'एफ': 'f', 'जी': 'g', 'एच': 'h', 'जे': 'j', 'के': 'k', 'एल': 'l', 'एम': 'm', 'एन': 'n', 'ओ': 'o', 'पी': 'p', 'आर': 'r', 'एस': 's', 'टी': 't', 'यू': 'u', 'वी': 'v', 'एक्स': 'x', 'वाई': 'y', 'ए': 'a' }, LRE = new RegExp('^(' + Object.keys(LET).sort(function (a, b) { return b.length - a.length; }).join('|') + ')+$'), LR1 = new RegExp(Object.keys(LET).sort(function (a, b) { return b.length - a.length; }).join('|'), 'g');
  var ALIAS = [[/^ICICI/i, / (icc|icici|आयसीआयसीआय|आइसीआइसीआइ|आईसीसी)/], [/^MGB/i, / (महाराष्ट्र ग्रामीण|ग्रामीण बैंक|एमजीबी)/], [/^UDDA/i, / (उड्+डा|उड्ड?ान|उडा|उडान|उड्डान|udaan|udan|uda )/]];
  function spoken(s) { return ' ' + s.trim().split(' ').map(function (w) { return LRE.test(w) && w !== 'के' && w !== 'की' ? w.replace(LR1, function (x) { return LET[x]; }) : w; }).reduce(function (a, w) { var p = a[a.length - 1]; if (/^[a-z]$/.test(w) && p && p.one) p.t += w; else a.push({ t: w, one: /^[a-z]$/.test(w) }); return a; }, []).map(function (x) { return x.t; }).join(' ') + ' '; }
  function whichBank(s, names) { var t = spoken(s); return names.filter(function (n) { var f = n.toLowerCase().split(/[^a-z\u0900-\u097f]+/).filter(Boolean)[0] || '', d = (/\d{4}$/.exec(n) || [])[0]; return (f.length > 1 && t.indexOf(' ' + f) >= 0) || (d && t.indexOf(d) >= 0) || ALIAS.some(function (a) { return a[0].test(n) && (a[1].test(s) || a[1].test(t)); }); }); }
  var bl = null;
  function bankList(now) { if (bl && !now && Date.now() - bl.t < 15000) return Promise.resolve(bl.r); return read('/api/help/bank').then(function (j) { bl = { t: Date.now(), r: j.rows || [] }; return bl.r; }); }
  var HM = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
  function bankTalk(s) { // बैंक वाला सवाल है तो यहीं जवाब, नहीं तो null
    var W = /बाकी|पेंडिंग|pending|waiting|इंतजार|अटक|अडक|मंजूर|एंट्री|entry|entries|यहाँ ले|यहां ले|ले जा|ले चल|खोल|उघड|open|दिखा|दाखव|कितनी|किती|how many/, B = /बैंक|बॅंक|बँक|bank/, t = spoken(s);
    var am = (s.match(/\d+(\.\d+)?/g) || []).map(Number).filter(function (n) { return n >= 1; });
    if (am.length && /किसका|किसकी|किसने|कहाँ से|कहां से|कोणाच|whose|who/.test(s) && !/पार्टी|party|लेजर/.test(s)) return bankList().then(function (l) { var x = l.filter(function (e) { return am.indexOf(Math.abs(e.a)) >= 0 || am.indexOf(Math.round(Math.abs(e.a))) >= 0; }); if (!x.length) return entry(s); if (x.length === 1) return goEntry(x[0]); return pickE(x, 'इस रकम की ' + x.length + ' एंट्री हैं'); });
    if (cur || onBank()) {
      if (/अगल|पुढ|next/.test(s)) return step1(1); if (/पिछल|मागच|मागील|previous/.test(s)) return step1(-1);
      if (/(^| )(ये|यह|इस|इसका|इसकी|इसके|इसमें|हे|ही|हा|this)( |$)|किसका|किसकी|किसने|कहाँ से|कहां से|कोणाच|कुठून|whose|who sent|where .* from/.test(s) && !B.test(s.replace(/बैंक (ने|की एंट्री)/, ''))) return askCur();
    }
    if (/स्टेटमेंट|statement|चार्ज|charge|ब्याज|interest|जोड/.test(s)) return null;
    if ((B.test(s) && /बाकी|पेंडिंग|pending|waiting|इंतजार|अटक|अडक|मंजूर|एंट्री|entry|entries/.test(s)) || (W.test(s) && /icici|icc|mgb/.test(t)) || (W.test(s) && ALIAS.some(function (a) { return a[1].test(s); }))) return bankWait(s);
    return null;
  }
  function names(l) { return l.reduce(function (a, e) { if (a.indexOf(e.bank) < 0) a.push(e.bank); return a; }, []); }
  function bankWait(s, sure) {
    var done = wait1('बैंक की बाकी एंट्री देख रहा हूँ…');
    return bankList(true).then(function (l) {
      done(); if (!l.length) return say([{ b: 'किसी बैंक में एंट्री बाकी नहीं है' }, 'सब पर आपकी हाँ हो चुकी है।', PADHA]);
      var n = names(l), w = whichBank(s, n); if (n.length === 1) w = n;
      if (w.length !== 1) return say([{ b: 'बैंक की ' + l.length + ' एंट्री आपकी हाँ के इंतज़ार में हैं' }].concat(n.map(function (b) { var k = l.filter(function (e) { return e.bank === b; }); return bBtn(b + ': ' + k.length + ' बाकी', function () { return oneBank(b, l); }); }), [PADHA]));
      if (OPEN.test(s) || / (ले |जाओ|चलो)/.test(s)) return goEntry(l.filter(function (e) { return e.bank === w[0]; })[0]);
      return oneBank(w[0], l);
    }, function (e) { done(); throw e; });
  }
  function bBtn(t, fn, raw_) { var b = mk('button', 'al', raw_ ? '' : t); if (raw_) b.textContent = t; b.onclick = function () { Promise.resolve(fn()).catch(function (e) { say(e.message + ' क्या करें: इंटरनेट देखकर फिर पूछें।', 'bad'); }); }; return b; }
  function bGo(t, fn) { var b = bBtn(t, fn); b.className = 'go'; return b; }
  function oneBank(b, l) {
    var k = l.filter(function (e) { return e.bank === b; }), inn = k.filter(function (e) { return e.a > 0; }), out = k.filter(function (e) { return e.a < 0; }), sum = function (a) { return inr(a.reduce(function (t, e) { return t + Math.abs(e.a); }, 0)); }, ms = {};
    k.forEach(function (e) { var m = e.d.slice(0, 7); ms[m] = (ms[m] || 0) + 1; });
    say([{ b: b + ': ' + k.length + ' एंट्री बाकी' }, { ul: [inn.length ? 'पैसा आया: ' + inn.length + ' एंट्री, ' + sum(inn) : null, out.length ? 'पैसा गया: ' + out.length + ' एंट्री, ' + sum(out) : null].filter(Boolean) }, bGo('सबसे पुरानी से शुरू करो', function () { return goEntry(k[0]); }), 'या महीना चुनें:'].concat(Object.keys(ms).map(function (m) { return bBtn(tr(HM[Number(m.slice(5)) - 1]) + ' ' + m.slice(0, 4) + ': ' + ms[m], function () { return goEntry(k.filter(function (e) { return e.d.slice(0, 7) === m; })[0]); }, true); }), [PADHA]));
  }
  function pickE(x, t) { say([{ b: t }].concat(x.slice(0, 6).map(function (e) { return bBtn(ago(e.d) + ', ' + e.bank + ', ' + (e.a > 0 ? 'आया' : 'गया'), function () { return goEntry(e); }); }), x.length > 6 ? ['और ' + (x.length - 6) + ' हैं।'] : [])); }
  function onBank() { var b = PAGE === 'accounts' && $('[data-testid=tab-bank]'); return b && b.getAttribute('aria-pressed') === 'true'; }
  function rows() { return all('[data-testid=ask-row],[data-testid=b-sug] .gl'); }
  function isRow(x, e) { var t = txt(x), n = Math.abs(e.a).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return t.indexOf(e.d.split('-').reverse().join('-')) >= 0 && t.indexOf('₹' + n) >= 0 && (!e.t || t.indexOf(e.t.replace(/\s+/g, ' ').trim()) >= 0); }
  function glow(x) { clearTip(); x.classList.add('tsch-glow'); var y = x.getBoundingClientRect().top + window.scrollY - 76; window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }
  function goEntry(e) {
    return new Promise(function (ok, bad) { leave(function () {
      if (PAGE !== 'accounts') { keep({ id: 'bankE', page: 'accounts', find: String(e.id) }); location.href = './accounts.html'; return ok(); }
      if (!onBank()) press($('[data-testid=tab-bank]'));
      cur = e; var done = wait1('एंट्री खोल रहा हूँ…');
      wait(q1('[data-testid=month]')).then(function (m) { if (m) pickSel(m, e.d.slice(0, 7)); return wait(function () { return rows().filter(function (x) { return isRow(x, e); })[0]; }, 12000); }).then(function (x) {
        done(); if (!x) { cur = null; return say('यह एंट्री स्क्रीन पर नहीं मिली। हो सकता है, इस पर हाँ हो चुकी हो। क्या करें: "अगली दिखाओ" बोलें या "बैंक की बाकी एंट्री" फिर पूछें।', 'bad'); }
        glow(x); return about(e, x);
      }).then(ok, bad);
    }); });
  }
  function step1(d) { return bankList(true).then(function (l) { var k = cur ? l.filter(function (e) { return e.bank === cur.bank; }) : l, c = cur, key = function (e) { return e.d + String(e.id).padStart(12, '0'); }, n = !c ? k[0] : d > 0 ? k.filter(function (e) { return key(e) > key(c); })[0] : k.filter(function (e) { return key(e) < key(c); }).pop(); if (!n) return say(k.length ? d > 0 ? 'इस बैंक में इसके बाद कोई एंट्री बाकी नहीं है।' : 'इस बैंक में इससे पहले कोई एंट्री बाकी नहीं है।' : 'इस बैंक की सब एंट्री पूरी हो गईं।'); return goEntry(n); }); }
  function askCur() {
    return bankList().then(function (l) {
      var x = cur && rows().filter(function (y) { return isRow(y, cur); })[0];
      if (!x) { var v = rows().filter(function (y) { var q = y.getBoundingClientRect(); return q.bottom > 90 && q.top < innerHeight * 0.45; })[0], e = v && l.filter(function (z) { return isRow(v, z); })[0]; if (!e) return say('किस एंट्री की बात है? क्या करें: ऊपर स्क्रीन में उस एंट्री पर दबाएँ, फिर पूछें।', 'bad'); cur = e; x = v; }
      glow(x); return about(cur, x);
    });
  }
  // एंट्री पर दबाने से वही चुनी जाए (Help खुला हो तभी). बटन और खाने पहले जैसे ही काम करें
  document.addEventListener('click', function (ev) {
    if (!me.own || !box || !box.classList.contains('on') || !onBank() || !ev.target.closest || ev.target.closest('button,input,select,label,a,#tsch')) return;
    var x = ev.target.closest('[data-testid=ask-row],[data-testid=b-sug] .gl'); if (!x) return;
    bankList().then(function (l) { var e = l.filter(function (z) { return isRow(x, z); })[0]; if (!e) return; cur = e; ansL = pickL; clearTip(); x.classList.add('tsch-glow'); say([{ b: 'आपने यह एंट्री चुनी: ' + inr(Math.abs(e.a)) + ', ' + ago(e.d) }, bGo('यह किसका पैसा है?', function () { return askCur(); })]); }, function () { /* */ });
  });
  function about(e, x) { // जो सबूत मिले वही बताओ; न मिले तो साफ कहो कि पक्का नहीं पता
    return read('/api/help/bank?id=' + e.id).then(function (r) {
      var L = [], go = '', hard = false, T = String(e.t || ''), U = T.toUpperCase(), A = inr(Math.abs(e.a)), inn = e.a > 0, done = r.same && r.same.done[0], sug = x && x.matches('.gl') && $('.row .mut,.row .dark', x.querySelector('.row:last-of-type') || x);
      var P = '"यह पैसा किसका है?" में ';
      if (x && x.matches('.gl')) { var gr = x.closest('.grp'), nm = gr && $('.tick.head>span', gr), wy = all('.row>span', x).filter(function (y) { return !$('b', y) && /^(mut|dark)$/.test(y.className); })[0]; if (nm) { L.push('ऐप का सुझाव: ' + txt(nm) + (wy ? '। वजह: ' + txt(wy).replace(/^⚠️ /, '') : '')); hard = !(wy && wy.className === 'dark'); go = hard ? 'सही लगे, तो ऊपर टिक रखकर हरा "✅ हाँ" बटन आप खुद दबाएँ। गलत हो, तो "बदलें" दबाएँ।' : 'ऐप को खुद पक्का नहीं है। पहले जाँचें, सही हो तभी टिक करें।'; } }
      (r.quick || []).slice(0, 1).forEach(function (q) { L.push('यही रकम आप ' + ago(q.d) + ' को हाथ से डाल चुके हैं: ' + q.t); go = go || 'यह वही एंट्री हो सकती है। दो बार न चढ़े, यह देख लें।'; });
      (r.other || []).slice(0, 1).forEach(function (o) { L.push(o.bank + ' में ' + ago(o.d) + ' को यही रकम उल्टी तरफ है। अपने ही एक बैंक से दूसरे में गया पैसा लगता है।'); go = go || P + '"🏦 अपना दूसरा बैंक" चुनें।'; });
      if (done) { L.push('पहले ऐसी एंट्री यहाँ डाली गई थी: ' + (done.party || H[done.head] || done.head)); go = go || 'वही सही हो, तो ' + P + 'वही चुनें।'; }
      (r.names || []).forEach(function (n) { L.push('एंट्री में इस पार्टी का नाम मिलता है: ' + n); }); if ((r.names || []).length) go = go || P + '"👤 पार्टी" दबाकर यह नाम चुनें।';
      (r.cust || []).forEach(function (n) { L.push('यह नंबर इस ग्राहक का है: ' + n.p); go = go || P + '"👤 पार्टी" दबाकर यह नाम चुनें।'; });
      (r.bills || []).slice(0, 2).forEach(function (b) { L.push('इतनी ही रकम का खरीद बिल है: ' + b.p + ', बिल ' + b.no + ', ' + ago(b.d)); go = go || 'उसी बिल का पैसा हो, तो ' + P + '"👤 पार्टी" में वह नाम चुनें।'; });
      (r.sales || []).slice(0, 2).forEach(function (b) { L.push('इतनी ही रकम का सेल बिल है: ' + (b.p || '') + ', बिल ' + b.no + ', ' + ago(b.d)); });
      if ((r.own || []).length) { L.push('इसमें पार्टनर का नाम है: ' + r.own[0]); go = go || 'निजी पैसा हो, तो ' + P + '"🤝 पार्टनर" चुनें। दुकान का खर्च हो, तो "🧾 खर्चा" चुनें। यह आप ही बता सकते हैं।'; }
      if (!inn && /\bCH(R?G|ARGE)|MAINT|SMS|ALRT/.test(U)) { L.push('यह बैंक का अपना चार्ज लगता है।'); go = go || P + '"🧾 खर्चा" में "बैंक चार्ज" चुनें।'; }
      else if (!inn && /DTAX/.test(U)) { L.push('यह इनकम टैक्स जैसे सीधे टैक्स का पेमेंट लगता है।'); go = go || P + '"⋯ बाकी" में "इनकम टैक्स" देखें। पक्का करने के लिए CA से पूछें।'; }
      else if (!inn && /\/GST\//.test(U)) { L.push('यह GST भरने का पेमेंट लगता है।'); go = go || P + '"⋯ बाकी" में "GST भरा" चुनें।'; }
      else if (inn && /CLEARING|^CLG/.test(U)) { var c = /^CLG\/([^/]+)\//.exec(T); L.push(c ? 'यह चेक जमा हुआ है। चेक पर नाम: ' + c[1] : 'यह चेक जमा हुआ है।' + (e.ref ? ' चेक नंबर: ' + e.ref : '')); go = go || 'चेक जिसने दिया, ' + P + '"👤 पार्टी" में उसका नाम चुनें।'; }
      else if (inn && /GOOGLE/.test(U)) { L.push('यह Google Pay की तरफ से आया पैसा है। किस ग्राहक ने दिया, यह बैंक ने नहीं लिखा।'); go = go || 'दुकान की बिक्री हो, तो ' + P + '"💰 इनकम" में "छुटकर नकद सेल" चुनें।'; }
      else if (inn && /^UPI/.test(U)) { L.push('यह UPI (PhonePe या Google Pay जैसे ऐप) से आया पैसा है।'); go = go || 'दुकान की बिक्री हो, तो ' + P + '"💰 इनकम" में "छुटकर नकद सेल" चुनें। उधार वाले ग्राहक का हो, तो "👤 पार्टी" चुनें।'; }
      if (r.from) L.push((/^\d{10}$/.test(r.from) ? 'भेजने या लेने वाले का नंबर: ' : 'भेजने या लेने वाले की ID: ') + r.from + (r.same && r.same.n ? '। इसी की ' + r.same.n + ' और एंट्री हैं।' : ''));
      var soft = (r.other || []).length || (r.own || []).length || (r.bills || []).length || (r.quick || []).length || (x && x.matches('.gl')) || /चार्ज लगता|पेमेंट लगता/.test(L.join()), ev = hard || (r.names || []).length || done || (r.cust || []).length, all_ = bl ? bl.r.filter(function (z) { return z.bank === e.bank; }) : [], at = all_.map(function (z) { return z.id; }).indexOf(e.id) + 1;
      say([{ b: A + ' ' + (inn ? 'आया' : 'गया') + ', ' + ago(e.d) + ', ' + e.bank }, 'बैंक ने लिखा है: ' + (T || '-'), L.length ? { ul: L } : null, ev ? null : soft ? 'यह अंदाज़ा है। पक्का आप देख लें।' : 'किसका पैसा है, यह पक्का नहीं पता।', 'क्या करें: ' + (go || 'याद हो, तो ' + P + 'सही जगह चुनें।') + (ev ? '' : ' बिल्कुल पता न चले, तो "⏳ सस्पेंस" में रख सकते हैं।'), bGo('अगली दिखाओ', function () { return step1(1); }), at > 1 ? bBtn('पिछली दिखाओ', function () { return step1(-1); }) : null, { n: (at ? 'बाकी ' + all_.length + ' में से ' + at + ' नंबर। ' : '') + 'Help ने कुछ नहीं बदला। चुनना और "हाँ" दबाना आपको है।' }]);
    });
  }
  function guide(g, op) {
    if (op) return leave(function () { run(g); }); // "खोलो" कहा है, तो बीच में बटन न दबवाओ
    say([{ b: g.t }, { ol: g.s }, g.why ? 'क्या होगा: ' + g.why : null, goBtn('वहाँ ले चलो', function () { leave(function () { run(g); }); }), NOTE]); }
  function item(w, edit) {
    if (!w) return say('किस आइटम का? क्या करें: नाम या कोड भी बोलें, जैसे "बिब कॉक की MRP"।', 'bad');
    guide({ id: 'item', t: edit ? 'MRP आप खुद बदलेंगे, मैं जगह दिखाता हूँ' : '"' + w + '" का स्टॉक और MRP', s: edit ? ['Home पर आइटम ढूँढें', 'सही आइटम पर "Edit" दबाएँ', 'नई MRP लिखकर सेव करें'] : ['Home पर खोज में "' + w + '" लिखें', 'हर आइटम के सामने स्टॉक, गोदाम और MRP दिखेगी'], why: edit ? 'नई MRP आगे के कोटेशन और बिल में आएगी। पुराने बिल नहीं बदलेंगे।' : null, find: w, edit: edit, go: [NAV.home], tip: edit ? 'सही आइटम देखकर "Edit" आप खुद दबाएँ।' : 'नीचे देखें: हर आइटम के सामने स्टॉक और MRP है।' });
  }

  // ---- पार्टी के लेजर की जाँच ----
  function bone(w) { // हिंदी और अंग्रेज़ी नाम मिलाने के लिए: सिर्फ़ व्यंजन की आवाज़
    var D = { 'क': 'k', 'ख': 'k', 'ग': 'g', 'घ': 'g', 'च': 'c', 'छ': 'c', 'ज': 'j', 'झ': 'j', 'ट': 't', 'ठ': 't', 'ड': 'd', 'ढ': 'd', 'ण': 'n', 'त': 't', 'थ': 't', 'द': 'd', 'ध': 'd', 'न': 'n', 'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'b', 'म': 'n', 'र': 'r', 'ल': 'l', 'ळ': 'l', 'व': 'v', 'श': 's', 'ष': 's', 'स': 's', 'ं': 'n', 'ँ': 'n' };
    return w.toLowerCase().replace(/ph/g, 'f').replace(/ch/g, 'C').replace(/sh/g, 's').replace(/([bdgjkt])h/g, '$1').replace(/ck|q|c/g, 'k').replace(/C/g, 'c').replace(/z/g, 'j').replace(/x/g, 'ks').replace(/w/g, 'v').replace(/m/g, 'n').replace(/[\u0900-\u097F]/g, function (c) { return D[c] || ''; }).replace(/[^a-z0-9]|[aeiouyh]/g, '').replace(/(.)\1+/g, '$1');
  }
  var PFILL = /^(पार्टी|party|लेजर|ledger|फर्क|फरक|गलती|गडबड|दिक्कत|कहाँ|कहां|क्यों|हिसाब|खाता|खाते|बाकी|बकाया|उधार|देना|लेना|मिल|नहीं|रहा|रही|आ|हो|गई|गया|देखो|देखना|जाँच|चेक|check|कोई|किस|क्यूँ|एंट्री|difference|where|wrong|in|of|the|खात्यात|खात्याचा|पार्टीच्या|लेजरमध्ये|कुठे|चूक|balance|statement|काय|इथे)$/;
  function party(s) {
    var ws = s.trim().split(' ').filter(function (w) { return w && !PFILL.test(w) && !FILL.test(w) && !RF.test(w) && bone(w).length > 1; });
    var get = parties ? Promise.resolve(parties) : Promise.all(['current', 'last'].map(function (t) { return read('/api/parties?tab=' + t + '&q='); })).then(function (r) { var seen = {}; parties = []; r.forEach(function (x, i) { (x.rows || []).forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; p.tab = i ? 'last' : 'current'; parties.push(p); } }); }); setTimeout(function () { parties = null; }, 60000); return parties; });
    var op = OPEN.test(s) && !HOW.test(s) && !/फर्क|फरक|अटक|गलत|चुक|चूक|दिक्कत|difference|wrong/.test(s);
    if (!ws.length && op) return leave(function () { run({ id: 'plist', go: [NAV.party], tip: 'यहाँ पार्टी का नाम ढूँढकर उस पर दबाएँ।' }); });
    var see = op ? function (p) { return Promise.resolve(leave(function () { run({ id: 'party', go: [NAV.party], party: { name: p.name, tab: p.tab }, refs: [], tip: 'यह रहा ' + p.name + ' का लेजर।' }); })); } : check;
    if (!ws.length) return say([{ b: 'किस पार्टी का लेजर देखूँ?' }, 'पार्टी का नाम भी बोलें, जैसे "राज ट्रेडर्स के लेजर में फर्क कहाँ है"।', goBtn('पार्टी की लिस्ट खोलो', function () { leave(function () { run({ id: 'plist', go: [NAV.party], tip: 'यहाँ पार्टी का नाम ढूँढकर उस पर दबाएँ।' }); }); })]);
    return get.then(function (list) {
      var q = ws.map(bone), sc = list.map(function (p) { var b = (p.name + ' ' + (p.aliases || '')).split(/[\s.,&()/-]+/).map(bone).filter(Boolean), n = 0; q.forEach(function (x) { if (b.indexOf(x) >= 0) n += 2; else if (x.length > 2 && b.some(function (y) { return y.length > 2 && (y.indexOf(x) === 0 || x.indexOf(y) === 0); })) n += 1; }); return { p: p, n: n }; }).filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; });
      if (!sc.length) return say('इस नाम की पार्टी नहीं मिली। क्या करें: नाम का पहला शब्द बोलें या लिखें।', 'bad');
      var top = sc.filter(function (x) { return x.n === sc[0].n; });
      if (top.length === 1) return see(top[0].p);
      say([{ b: 'इनमें से कौन सी पार्टी?' }].concat(top.slice(0, 6).map(function (x) { var b = mk('button', 'al', x.p.name); b.onclick = function () { see(x.p).catch(function () { say('लेजर नहीं आया। क्या करें: इंटरनेट देखकर फिर पूछें।', 'bad'); }); }; return b; })));
    });
  }
  function lastOf(rows, bill) { var r = rows.filter(function (x) { return bill ? x.is_bill : x.type === 'PAYMENT'; }).sort(function (a, b) { return String(a.d) < String(b.d) ? 1 : -1; })[0]; return r ? (bill ? 'आखिरी बिल: ' + r.ref + ', ' : 'आखिरी पेमेंट: ') + ago(r.d) + ', ' + inr(Math.abs(Number(r.plus) - Number(r.minus))) : null; }
  function check(p, brief) {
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
      say([{ b: p.name }, 'ऐप में बाकी: ' + inr(Math.abs(bal)) + (bal < 0 ? ' (हमारा पैसा उनके पास ज़्यादा है)' : ''), lastOf(rows, true), lastOf(rows, false), out.length ? { ul: out } : brief ? null : 'दोहरी एंट्री नहीं मिली और opening चढ़ी हुई है। फिर भी फर्क हो, तो पार्टी का स्टेटमेंट लेकर इसी पन्ने पर मिलान करें।',
        dup.length ? 'क्या होगा: अगर ये सच में दोहरी हैं और आप एक-एक हटाते हैं, तो बाकी ' + inr(Math.abs(bal - sum)) + (bal - sum < 0 ? ' (उनके पास ज़्यादा)' : '') + ' हो जाएगी। हटाने से पहले असली बिल ज़रूर देखें।' : null,
        goBtn('पार्टी का लेजर खोलो', function () { leave(function () { run({ id: 'party', go: [NAV.party], party: { name: p.name, tab: p.tab }, refs: refs, tip: refs.length ? 'पीले घेरे वाली एंट्री देखें। सुधार आप खुद करें।' : 'यह रहा ' + p.name + ' का लेजर।' }); }); }), { n: 'Help ने कुछ नहीं बदला। हिसाब सीधे आपके ऐप से पढ़ा, AI को नहीं भेजा।' }]);
    });
  }


  // ---- Tally: सिर्फ़ स्टॉक का मिलान पढ़ता है ----
  function wordsOf(s, skip) { return s.trim().split(' ').filter(function (w) { return w && !skip.test(w) && !FILL.test(w) && !PFILL.test(w) && !RF.test(w) && bone(w).length > 1; }).map(bone); }
  function match(q, text) { var b = String(text).split(/[\s.,&()\/-]+/).map(bone).filter(Boolean), n = 0; q.forEach(function (x) { if (b.indexOf(x) >= 0) n += 2; else if (x.length > 2 && b.some(function (y) { return y.length > 2 && (y.indexOf(x) === 0 || x.indexOf(y) === 0); })) n++; }); return n; }
  function best(q, list, f) { var sc = list.map(function (x) { return { x: x, n: match(q, f(x)) }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }); return sc.filter(function (x) { return x.n === sc[0].n; }).map(function (x) { return x.x; }); }
  function byName(q, list, f) { var sc = list.map(function (x) { var t = toks(full(f(x))), n = 0; q.forEach(function (w) { var m = 0; t.forEach(function (y) { var a = y === w ? 1 : w.length > 3 && y.length > 3 && lev(w, y, 1) < 2 ? 0.85 : sound(w).length > 1 && sound(w) === sound(y) ? 0.86 : bone(w).length > 2 && bone(w) === bone(y) ? 0.75 : 0; if (a > m) m = a; }); n += m; }); return { x: x, n: n }; }).filter(function (x) { return x.n >= q.length * 0.6; }).sort(function (a, b) { return b.n - a.n; }); return sc.filter(function (x) { return x.n > sc[0].n - 0.1; }).map(function (x) { return x.x; }); }
  function nag(n) { return Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
  function wait1(t) { var m = say('⏳ ' + t); return function () { m.remove(); }; }
  function goSay(text, g) { return goBtn(text, function () { leave(function () { run(g); }); }); }
  var PADHA = { n: 'Help ने कुछ नहीं बदला। आंकड़े सीधे आपके ऐप से पढ़े, AI को नहीं भेजे।' };
  function tally(s) {
    var done = wait1('Tally और ऐप का स्टॉक मिला रहा हूँ…'), go = { id: 'tallyS', page: 'hisab', go: [q1('[data-testid=t-S]')] };
    return read('/api/khata/tm/home').then(function (h) {
      var f = (h.files || []).filter(function (x) { return x.kind === 'STOCK'; })[0];
      return read('/api/khata/tm/stock' + (f ? '?to=' + f.d_to : ''));
    }).then(function (r) {
      done(); var all = r.rows || [], n = r.n || {}, q = wordsOf(s, /^(tally|टैली|टेली|टॅली|ऐप|app|application|मिलान|स्टॉक|फर्क|है)$/);
      if (!all.length) return say([{ b: 'Tally की स्टॉक फाइल अभी नहीं डली है' }, 'क्या करें: Tally से स्टॉक की फाइल निकालकर इस पन्ने पर डालें। उसके बाद मैं बता पाऊँगा कि फर्क कहाँ है।', goSay('वहाँ ले चलो', Object.assign({ tip: 'यहाँ Tally की स्टॉक फाइल डालें।' }, go)), PADHA]);
      if (!r.cmp) return say([{ b: 'इस फाइल से फर्क नहीं निकल सकता' }, 'Tally की फाइल ' + (ago(r.to) || 'पुरानी तारीख') + ' की है। ऐप में स्टॉक ' + (ago(r.stockFrom) || 'बाद') + ' से चालू हुआ, इसलिए उस तारीख का ऐप का स्टॉक है ही नहीं।', 'क्या करें: Tally से आज की तारीख की स्टॉक फाइल निकालकर इसी पन्ने पर डालें, फिर मुझसे दोबारा पूछें।', goSay('वहाँ ले चलो', Object.assign({ tip: 'यहाँ Tally की नई स्टॉक फाइल डालें।' }, go)), PADHA]);
      var bad = all.filter(function (x) { return x.s === 'MORE' || x.s === 'LESS' || x.s === 'MINUS'; }), cq = content(raw).filter(function (w) { return !/^(tally|टैली|टेली|टॅली|ऐप|app|application|मिलान|फर्क|फरक|अंतर|difference|farak|fark|ज्यादा|कम|jyada|kam|more|less)$/.test(w) && !/^\d/.test(w); }), pick = cq.length ? byName(cq, all, function (x) { return x.name + ' ' + (x.p ? x.p.name + ' ' + x.p.code : ''); }) : []; q = cq;
      var line = function (x) { return x.name + ': Tally में ' + nag(x.qty) + (x.app === null ? '' : ', ऐप में ' + nag(x.app)) + (x.s === 'OK' ? '। बराबर है।' : x.s === 'MINUS' ? '। Tally में स्टॉक माइनस में है।' : x.d === null ? '। ऐप के किसी आइटम से जुड़ा नहीं है।' : '। Tally में ' + nag(Math.abs(x.d)) + (x.d > 0 ? ' ज़्यादा' : ' कम') + (x.worth ? ' (' + inr(Math.abs(x.worth)) + ')' : '') + '।'); };
      var show = pick.length ? pick.slice(0, 5) : bad.slice(0, 5);
      return say([{ b: pick.length ? 'इस आइटम का मिलान (' + ago(r.to) + ')' : bad.length ? bad.length + ' आइटम में फर्क है (' + ago(r.to) + ')' : 'जुड़े हुए आइटम में फर्क नहीं मिला' }, q.length && !pick.length ? 'आपका बताया आइटम Tally की फाइल में नहीं मिला। सबसे बड़े फर्क ये हैं:' : null, show.length ? { ul: show.map(line) } : null,
        n.LINK ? n.LINK + ' आइटम ऐप से जुड़े नहीं हैं, इसलिए उनका फर्क अभी पता नहीं चलता।' : null,
        bad.length ? 'क्या करने से क्या होगा: पहले गोदाम में माल गिनें। गिनती ऐप से मिले तो Tally सुधारें, Tally से मिले तो ऐप में छूटी एंट्री करें। सही जगह सुधारने पर फर्क 0 हो जाएगा।' : null,
        goSay('वहाँ ले चलो', Object.assign({ mark: show[0] && show[0].name, tip: show[0] ? '"' + show[0].name + '" यहाँ देखें। सुधार आप खुद करें।' : 'यहाँ पूरी लिस्ट है।' }, go)), PADHA]);
    }).catch(function (e) { done(); throw e; });
  }

  // ---- GST: पोर्टल और ऐप के बिल ----
  function quarter(s) {
    var d = new Date(Date.now() - 45 * 864e5), m = d.getMonth() + 1, y = m >= 4 ? d.getFullYear() : d.getFullYear() - 1, q = m <= 3 ? 4 : m <= 6 ? 1 : m <= 9 ? 2 : 3; // तिमाही खत्म होने के 45 दिन बाद तक पिछली तिमाही का काम चलता है
    var w = / q([1-4]) /.exec(s); if (w) q = Number(w[1]);
    [[/अप्रैल|मई|जून|april|june/, 1], [/जुलाई|अगस्त|सितंबर|july|august|september/, 2], [/अक्टूबर|नवंबर|दिसंबर|october|november|december/, 3], [/जनवरी|फरवरी|मार्च|january|february|march/, 4]].forEach(function (x) { if (x[0].test(s)) q = x[1]; });
    return { fy: y + '-' + String((y + 1) % 100).padStart(2, '0'), q: 'Q' + q, name: ['अप्रैल से जून', 'जुलाई से सितंबर', 'अक्टूबर से दिसंबर', 'जनवरी से मार्च'][q - 1] + ' (' + y + '-' + String((y + 1) % 100).padStart(2, '0') + ')' };
  }
  function gst(s) {
    var k = quarter(s), b3 = /3b|3 b|3बी|थ्री बी/.test(s), done = wait1('GST के बिल मिला रहा हूँ…');
    return read('/api/billmatch/v2?fy=' + k.fy + '&q=' + k.q).then(function (r) {
      done(); var N = Number, sum = function (x, p) { return N(x[p + 'cgst'] || 0) + N(x[p + 'sgst'] || 0) + N(x[p + 'igst'] || 0); }, rows = r.rows || [], tot = function (a) { return a.reduce(function (t, x) { return t + x.g; }, 0); };
      var wait_ = rows.filter(function (x) { return !x.portal_id; }).map(function (x) { return { p: x.party_name, no: x.bill_no, d: x.bill_date, g: sum(x, 'a_') }; });
      var diff = rows.filter(function (x) { return x.portal_id && ['cgst', 'sgst', 'igst'].some(function (t) { return Math.abs(N(x['a_' + t] || 0) - N(x['p_' + t] || 0)) > 1; }); }).map(function (x) { return { p: x.party_name, no: x.bill_no, d: x.bill_date, g: Math.abs(sum(x, 'a_') - sum(x, 'p_')), a: sum(x, 'a_'), b: sum(x, 'p_') }; });
      var miss = (r.only_portal || []).map(function (x) { return { p: x.party_name, no: x.bill_no, d: x.bill_date, g: sum(x, ''), c: x.kind === 'Credit Note' }; }), noitc = rows.filter(function (x) { return x.portal_id && x.p_itc_ok === 'N'; }).length;
      var q = wordsOf(s, /^(gst|जीएसटी|itc|इनपुट|2b|3b|3बी|2बी|जनरेट|generate|बनाना|बनाओ|तैयार|पोर्टल|portal|मिलान|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|जनवरी|फरवरी|मार्च|q\d)$/), mine = q.length ? best(q, miss.concat(wait_, diff), function (x) { return x.p; }).map(function (x) { return x.p; }) : [];
      var only = function (a) { return (mine.length ? a.filter(function (x) { return mine.indexOf(x.p) >= 0; }) : a).sort(function (x, y) { return y.g - x.g; }); }; miss = only(miss); wait_ = only(wait_); diff = only(diff);
      var top = function (a) { return a.slice(0, 2).map(function (x) { return x.p + ', ' + (x.c ? 'क्रेडिट नोट ' : 'बिल ') + x.no + ' (GST ' + inr(x.g) + ')'; }).join('; ') + (a.length > 2 ? ' और ' + (a.length - 2) + ' और' : ''); }, L = [];
      if (miss.length) L.push('पोर्टल पर हैं, ऐप में नहीं: ' + miss.length + ' (GST ' + inr(tot(miss)) + ')। ' + top(miss));
      if (wait_.length) L.push('ऐप में हैं, पोर्टल पर नहीं: ' + wait_.length + ' (GST ' + inr(tot(wait_)) + ')। ' + top(wait_));
      if (diff.length) L.push('दोनों जगह हैं पर टैक्स अलग: ' + diff.length + '। ' + top(diff));
      if (noitc && !mine.length) L.push(noitc + ' बिल पर पोर्टल इनपुट नहीं दे रहा। इनके लिए CA से पूछें।');
      // 2B डली ही न हो तो "पार्टी ने नहीं डाला" कहना गलत होगा
      if (rows.length && !(r.only_portal || []).length && !N((r.b2b || {}).bills || 0) && !rows.some(function (x) { return x.portal_id; })) {
        var qi = Number(k.q.slice(1)), y0 = Number(k.fy.slice(0, 4)) + (qi >= 3 ? 1 : 0), bana = new Date(y0, [6, 9, 0, 3][qi - 1], 14);
        return say([{ b: k.name + ': 2B फाइल अभी ऐप में नहीं है' }, 'इसलिए अभी नहीं बता सकता कि कौन सा बिल अटका है। ऐप में इस तिमाही के ' + rows.length + ' Purchase बिल हैं (GST ' + inr(rows.reduce(function (t, x) { return t + sum(x, 'a_'); }, 0)) + ')। पार्टियों ने इन्हें पोर्टल पर डाला या नहीं, यह 2B से ही पता चलेगा।',
          'क्या करें: GST पोर्टल से इस तिमाही की 2B फाइल डाउनलोड करके ऐप में डालें।' + (new Date() < bana ? ' पोर्टल पर यह फाइल आम तौर पर ' + bana.getDate() + ' ' + ['जनवरी', '', '', 'अप्रैल', '', '', 'जुलाई', '', '', 'अक्टूबर'][bana.getMonth()] + ' को बनती है।' : ''), 'क्या होगा: बिल आपस में मिल जाएँगे। फिर यही सवाल पूछने पर अटके बिल दिखेंगे।',
          goSay('2B डालने की जगह दिखाओ', { id: 'gst2b', slot: k.q, go: [NAV.gst, q1('[data-testid=gst-tile-files]')], tip: 'GSTR-2B वाले हिस्से में "' + k.name.split(' (')[0] + '" का खाना देखें। फाइल आप खुद डालें।' }),
          b3 ? goSay('3B की शीट खोलो', { id: 'gst3b', go: [NAV.gst, q1('[data-testid=gst-tile-sheet3b]')], gq: { fy: k.fy, q: k.q }, tip: 'आंकड़े देखें। 2B डलने तक खरीद का इनपुट पक्का नहीं है।' }) : null, PADHA]);
      }
      var nothing = !rows.length && !(r.only_portal || []).length;
      return say([{ b: (mine.length ? mine[0] + ', ' : '') + k.name + (nothing ? ': अभी कोई बिल नहीं है' : L.length ? ': ये बाकी हैं' : ': सब मिल रहा है') }, nothing ? 'क्या करें: GST हिसाब में इस तिमाही की 2B फाइल डालें और Purchase बिल चढ़ाएँ।' : L.length ? { ul: L } : 'ऐप और पोर्टल के बिल बराबर हैं।',
        miss.length ? 'पोर्टल वाले बिल पार्टी से मँगाकर ऐप में चढ़ाएँगे, तो खरीद का हिसाब पूरा होगा।' : null, wait_.length ? 'जो पोर्टल पर नहीं हैं, उनका इनपुट तभी मिलेगा जब पार्टी अपने R1 में बिल डालेगी। अभी 3B बनाने पर यह इनपुट रुका रहेगा।' : null,
        L.length ? goSay('बाकी बिल दिखाओ', { id: 'gstpend', go: [NAV.gst, q1('[data-testid=gst-tile-tasks]')], gq: { fy: k.fy, q: k.q }, tip: 'यह ' + k.name + ' की लिस्ट है। जो करना है, आप खुद करें।' }) : null,
        b3 || !L.length ? goSay('3B की शीट खोलो', { id: 'gst3b', go: [NAV.gst, q1('[data-testid=gst-tile-sheet3b]')], gq: { fy: k.fy, q: k.q }, tip: 'आंकड़े देखें, फिर Excel या प्रिंट आप खुद निकालें।' }) : null, b3 ? 'शीट सिर्फ़ हिसाब दिखाती है। पोर्टल पर अपने आप कुछ जमा नहीं होता।' : null, PADHA]);
    }).catch(function (e) { done(); throw e; });
  }

  // ---- अकाउंट: एंट्री ढूँढना और गलत हेड पकड़ना ----
  var H = { CASH: 'नकद', BANK: 'बैंक', DEBTORS: 'ग्राहकों से लेना', STOCK: 'स्टॉक', ASSET: 'दुकान की संपत्ति', DEPOSIT: 'डिपॉज़िट', ADVANCE: 'एडवांस दिया', GST_IN: 'खरीद पर मिला GST', TDS: 'कटा हुआ TDS', TRANSIT: 'नकद-बैंक के बीच का पैसा', SUSP: 'सस्पेंस', CREDITORS: 'सप्लायर को देना', GST_OUT: 'GST देना', LOAN: 'लोन', PAYABLE: 'बाकी खर्च देना', IT_PAY: 'इनकम टैक्स', CAPITAL: 'पार्टनर का पैसा', SALES: 'बिक्री', DISC_IN: 'मिला डिस्काउंट', INT_IN: 'ब्याज मिला', COMM_IN: 'कमीशन मिला', OTHER_INC: 'दूसरी इनकम', SALE_RET: 'सेल वापसी', COGS: 'बिके माल की खरीद कीमत', X_SALARY: 'तनख्वाह / मजदूरी', X_RENT: 'दुकान किराया', X_OTHER: 'दूसरा खर्च', X_ELEC: 'लाइट बिल', X_WATER: 'पानी बिल', X_TRANS: 'भाड़ा / ट्रांसपोर्ट', X_DEP: 'घिसाई', X_BANK: 'बैंक चार्ज', X_SHOP: 'दुकान खर्च', X_ACCT: 'अकाउंटिंग फीस', X_LOAD: 'लोडिंग / फॉरवर्डिंग', X_GSTFEE: 'GST रिटर्न फीस', X_INS: 'बीमा', X_AUDIT: 'ऑडिट फीस', X_DISC: 'दी हुई छूट', X_COMM: 'कमीशन दिया', X_ITR: 'ITR फीस', X_PROF: 'प्रोफेशनल फीस', X_TAX: 'सरकारी टैक्स / लाइसेंस', X_INT: 'ब्याज दिया', X_REP: 'मरम्मत', X_BINT: 'बैंक ब्याज', X_DIFF: 'कैश कम-ज़्यादा' };
  // server (khata/words.ts) वाली ही पहचान
  var W = [['X_REP', 'मरम्मत|रिपेयर|रिपेयरिंग|repair|repairing|servicing|सर्विसिंग'], ['X_AUDIT', 'audit|audit fees|ऑडिट'], ['X_ACCT', 'accounting|accountant|अकाउंटिंग|अकाउंटेंट'], ['X_ELEC', 'light bill|electric|electricity|msedcl|mahavitaran|bijli|लाइट बिल|लाईट बिल|बिजली|महावितरण'], ['X_WATER', 'water bill|pani bill|पानी बिल|पानी का बिल'], ['X_RENT', 'rent|kiraya|किराया|किराए'], ['X_SALARY', 'salary|pagar|wages|तनख्वाह|तनखा|पगार|वेतन|मजदूरी'], ['X_LOAD', 'loading|unloading|hamali|लोडिंग|अनलोडिंग'], ['X_TRANS', 'transport|transportation|tempo|rickshaw|freight|bhada|ट्रांसपोर्ट|टेम्पो|टेंपो|रिक्शा|भाडा|petrol|diesel|पेट्रोल|डीजल'], ['X_INS', 'insurance|bima|बीमा|इंश्योरेंस'], ['X_BANK', 'bank charge|bank charges|बैंक चार्ज|चेक बुक'], ['X_TAX', 'license|licence|property tax|professional tax|लाइसेंस|घरपट्टी'], ['X_SHOP', 'chai|nashta|stationery|चाय|नाश्ता|स्टेशनरी|रिचार्ज|recharge|internet|wifi']].map(function (x) { return [x[0], new RegExp('(^|[^a-z\\u0900-\\u097f])(' + x[1] + ')(?![a-z\\u0900-\\u097f])')]; });
  var book = null;
  function books(tell) { // इस साल की सब एंट्री, महीने-महीने (सिर्फ़ पढ़ना)
    if (book && Date.now() - book.t < 120000) return Promise.resolve(book);
    var now = new Date(Date.now() + 198e5).toISOString().slice(0, 7), y = Number(now.slice(0, 4)) - (now.slice(5) < '04' ? 1 : 0), ms = [], m = y + '-04'; while (m <= now) { ms.push(m); var a = m.split('-').map(Number); m = a[1] === 12 ? a[0] + 1 + '-01' : a[0] + '-' + String(a[1] + 1).padStart(2, '0'); }
    var map = new Map(), cut = [], i = 0;
    return (function go() {
      if (i >= ms.length) { book = { t: Date.now(), v: Array.from(map.values()), cut: cut, from: ms[0] + '-01' }; return book; }
      var x = ms[i++], e = new Date(Date.UTC(Number(x.slice(0, 4)), Number(x.slice(5)), 0)).getUTCDate(); tell(i + ' / ' + ms.length);
      return read('/api/khata/ledger?acc=&from=' + x + '-01&to=' + x + '-' + e).then(function (r) { if ((r.rows || []).length >= 3000) cut.push(x); (r.rows || []).forEach(function (l) { var v = map.get(l.id); if (!v) map.set(l.id, v = { id: l.id, d: l.d, t: l.narration || l.kind || '', sk: l.sk, L: [] }); v.L.push(l); }); return go(); });
    })();
  }
  function amt(v) { return v.L.reduce(function (a, l) { return a + Number(l.dr || 0); }, 0); }
  function side(v) { return v.L.filter(function (l) { return !/^(BANK|CASH|GST_IN|GST_OUT)$/.test(l.acc); })[0] || v.L[0]; }
  function where(l) { return (l.party ? l.party + ', ' : '') + (H[l.acc] || l.acc); }
  function fix(v) { return v.sk === 'BANK' ? 'सुधारने की जगह: अकाउंट में "🏦 बैंक", उसी महीने की चढ़ी हुई एंट्री।' : v.sk === 'QUICK' ? 'सुधारने की जगह: अकाउंट में "✍️ एंट्री", उसी महीने में वह एंट्री खोलकर वापस लें और सही हेड में फिर डालें।' : v.sk === 'PBILL' ? 'यह Purchase बिल से अपने आप आई है, इसलिए बिल में ही सुधरेगी।' : ''; }
  function ledGo(text, v) { var l = side(v); return goSay(text, { id: 'led', page: 'accounts', go: [q1('[data-testid=tab-ledger]')], led: { n: l.party || H[l.acc] || l.acc, d: v.d, a: Number(l.dr || l.cr) }, tip: 'यह रही वह एंट्री। ' + fix(v) }); }
  function withBooks(fn) { var m = say('⏳ इस साल की एंट्री पढ़ रहा हूँ…'); return books(function (t) { m.textContent = tr('⏳ इस साल की एंट्री पढ़ रहा हूँ: महीना ' + t); }).then(function (b) { m.remove(); return fn(b); }, function (e) { m.remove(); throw e; }); }
  function entry(s) {
    var nums = (s.match(/\d+(\.\d+)?/g) || []).map(Number).filter(function (n) { return n >= 10; }), q = wordsOf(s, /^(एंट्री|entry|रकम|पेमेंट|payment|पैसा|पैसे|वाली|वाला|ढूंढो|ढूँढो|खोजो|हेड|खाते|₹.*|रु)$/);
    if (!nums.length && !q.length) return say([{ b: 'कौन सी एंट्री ढूँढूँ?' }, 'रकम या नाम बोलें, जैसे "5000 की एंट्री कहाँ गई" या "लाइट बिल की एंट्री कहाँ है"।', goSay('सस्पेंस देखो', G.filter(function (g) { return g.id === 'susp'; })[0])]);
    return withBooks(function (b) {
      var l = b.v.filter(function (v) { return !nums.length || v.L.some(function (x) { return nums.indexOf(Math.round(Number(x.dr || x.cr))) >= 0 || nums.indexOf(Number(x.dr || x.cr)) >= 0; }); });
      if (q.length) l = l.length ? best(q, l, function (v) { return v.t + ' ' + v.L.map(function (x) { return x.party + ' ' + (H[x.acc] || ''); }).join(' '); }) : l;
      l.sort(function (x, y) { return x.d < y.d ? 1 : -1; });
      if (!l.length) return say(['ऐसी एंट्री इस साल के अकाउंट में नहीं मिली।' + (b.cut.length ? ' कुछ महीनों में एंट्री बहुत ज़्यादा हैं, इसलिए सब नहीं देख पाया।' : ''), 'क्या करें: सिर्फ़ रकम बोलकर देखें। बैंक की एंट्री पर अभी "हाँ" बाकी हो, तो वह भी यहाँ नहीं दिखेगी। उसे "🏦 बैंक" में देखें।'], 'bad');
      return say([{ b: l.length + ' एंट्री मिली' }].concat(l.slice(0, 4).reduce(function (a, v) { return a.concat([ago(v.d) + ', ' + inr(amt(v)) + ': ' + v.t.slice(0, 70) + '। अभी यहाँ है: ' + where(side(v)) + '।', ledGo('यह एंट्री खोलो', v)]); }, []), l.length > 4 ? ['और ' + (l.length - 4) + ' हैं। नाम या सही रकम भी बोलें, तो कम दिखेंगी।'] : [], [PADHA]));
    });
  }
  function heads() {
    return withBooks(function (b) {
      var bad = [], quick = b.v.filter(function (v) { return v.sk === 'QUICK'; }), dup = [];
      b.v.forEach(function (v) { if (v.sk !== 'BANK' && v.sk !== 'QUICK') return; var l = side(v); if (!/^X_|^SUSP$|^OTHER_INC$/.test(l.acc)) return; var t = norm(v.t), k = W.filter(function (w) { return w[1].test(t); })[0]; if (k && k[0] !== l.acc && !(/^X_(LOAD|TRANS)$/.test(k[0]) && /^X_(LOAD|TRANS)$/.test(l.acc))) bad.push([v, l, k[0]]); });
      quick.forEach(function (v) { var l = side(v); b.v.some(function (u) { if (u.sk !== 'BANK' || Math.abs(amt(u) - amt(v)) > 0.5 || Math.abs(Date.parse(u.d) - Date.parse(v.d)) > 3 * 864e5) return false; var o = side(u); if (o.acc !== l.acc || o.party !== l.party) return false; dup.push([v, u]); return true; }); });
      var susp = b.v.filter(function (v) { return v.L.some(function (l) { return l.acc === 'SUSP'; }); }).length, out = [];
      bad.slice(0, 4).forEach(function (x) { out.push(ago(x[0].d) + ', ' + inr(amt(x[0])) + ': ' + x[0].t.slice(0, 60) + '। अभी "' + H[x[1].acc] + '" में है, "' + H[x[2]] + '" की लगती है।', ledGo('यह एंट्री खोलो', x[0])); });
      dup.slice(0, 2).forEach(function (x) { out.push(ago(x[0].d) + ', ' + inr(amt(x[0])) + ': एक बार हाथ से और एक बार बैंक से, दो बार चढ़ी लगती है।', ledGo('यह एंट्री खोलो', x[0])); });
      if (!out.length) return say([{ b: 'गलत हेड वाली एंट्री नहीं मिली' }, b.v.length + ' एंट्री देखीं। मैं सिर्फ़ उन्हीं को पकड़ पाता हूँ जिनके नाम में काम लिखा हो, जैसे "light bill" या "salary"।', 'किसी एक एंट्री पर शक हो तो रकम बोलें, जैसे "5000 की एंट्री कहाँ गई"।', susp ? goSay('सस्पेंस देखो', G.filter(function (g) { return g.id === 'susp'; })[0]) : null, PADHA]);
      return say([{ b: bad.length + dup.length + ' एंट्री पर शक है' }].concat(out, bad.length + dup.length > 6 ? ['बाकी इन्हें सुधारने के बाद फिर पूछें।'] : [], [bad.length ? 'क्या करने से क्या होगा: खर्चे के एक हेड से दूसरे में डालने पर मुनाफ़ा वही रहता है, सिर्फ़ हेड की रकम बदलती है। सस्पेंस या इनकम से खर्चे में डालने पर मुनाफ़ा बदलेगा।' : 'क्या करने से क्या होगा: दोहरी एंट्री वापस लेने पर खर्च उतना कम हो जाएगा।', 'यह मेरा अंदाज़ा है। पक्का आप करें, या CA से पूछ लें।', PADHA]));
    });
  }
  function openLed(g) {
    return wait(function () { return $('[data-testid=led-q]') || $('[data-testid=led-one]'); }).then(function () { if (!$('[data-testid=led-q]')) { var b = btn(/^← सब खाते/)(); if (b) b.click(); } return wait(q1('[data-testid=led-q]')); }).then(function (e) {
      if (!e) return tip('लेजर नहीं खुला। क्या करें: "📚 लेजर" दबाकर देखें।'); type(e, g.led.n);
      return wait(function () { return all('[data-testid=led-row]').filter(function (r) { var t = txt(r); return t.indexOf(g.led.n + ' (') === 0 || t.indexOf(g.led.n + ' ₹') === 0 || t.indexOf(g.led.n) === 0; })[0]; }, 5000).then(function (r) {
        if (!press(r)) return tip('खाता नहीं मिला। क्या करें: ऊपर "' + g.led.n + '" लिखकर ढूँढें।');
        return wait(q1('[data-testid=led-line]'), 9000).then(function () { var d = g.led.d.split('-').reverse().join('-'), a = Number(g.led.a).toLocaleString('en-IN'); tip(g.tip, all('[data-testid=led-line]').filter(function (x) { var t = txt(x); return t.indexOf(d) >= 0 && t.indexOf('₹' + a) >= 0; }).slice(0, 1)); });
      });
    });
  }

  // ---- मालिक के कहने पर स्क्रीन पर बटन ----
  var KIND = { print: ['🖨️ प्रिंट', /प्रिंट|print|छाप/], back: ['← Back', /back|बैक|पीछे/], undo: ['↩️ Undo', /undo|अंडू|अनडू|अंडो/], empty: ['🧹 खाली रो हटाएँ', /खाली (रो|row|लाइन|पंक्ति)|blank|empty row/] };
  var SCR = { quote: ['कोटेशन / नया सेल बिल', /कोटेशन|quotation|नया सेल|सेल बिल बना/, 'quote', 1], sale: ['सेल और वापसी की लिस्ट', /सेल|sale|बिक्री/, 'return'], customer: ['ग्राहक', /ग्राहक|customer/, 'customer'], challan: ['चालान', /चालान|challan/, 'challan', 1], slip: ['कैश स्लिप', /कैश स्लिप|cash slip/, 'slipin', 1], pbill: ['Purchase बिल', /purchase (बिल|bill)|परचेस बिल|परचेज बिल|खरीद बिल/, 'pbill', 1], reg: ['Purchase रजिस्टर', /रजिस्टर|register/, 'register'], hand: ['बोलें / लिखें / हाथ से', /हाथ से|बोलें लिखें/, '', 1], history: ['History', /history|हिस्ट्री|इतिहास/, 'history'], reports: ['Reports', /report|रिपोर्ट/, 'reports'], party: ['पार्टी', /पार्टी|party|लेजर/, 'plist'], gst: ['GST हिसाब', /gst|जीएसटी/, 'gst'], staff: ['Staff & godowns', /staff|स्टाफ/, 'staff'], acc: ['अकाउंट', /अकाउंट|account/, 'expense'], tally: ['Tally ↔ Application हिसाब', /tally|टैली/, 'tally'], home: ['Home', /home|होम|मुख्य/, ''] };
  var cfg = { screens: {}, last: null, n: 0 }, bar, barKey = '', undo = [], before = null;
  function curScr() {
    if (PAGE) return { accounts: 'acc', hisab: 'tally', gst: 'gst' }[PAGE] || '';
    var h = $('.flow-head h2'); if (h) { var t = txt(h); return /चालान/.test(t) ? 'challan' : /कैश स्लिप/.test(t) ? 'slip' : /रजिस्टर/.test(t) ? 'reg' : /Purchase बिल/.test(t) ? 'pbill' : /हाथ से/.test(t) ? 'hand' : ''; }
    if ($('[data-testid=flow-in]')) return 'home'; var on = function (f) { var b = f(); return b && /active/.test(b.className); };
    if (on(NAV.business)) { var i = all('main .tabs>button').findIndex(function (b) { return /active/.test(b.className); }); return ['quote', 'sale', 'customer'][i] || ''; }
    return on(NAV.history) ? 'history' : on(NAV.reports) ? 'reports' : on(NAV.party) ? 'party' : on(NAV.gst) ? 'gst' : on(NAV.staff) && me.own ? 'staff' : '';
  }
  function loadCfg(now) {
    var K = 'tsc-help-scr'; try { var c = JSON.parse(localStorage.getItem(K) || 'null'); if (c && c.screens) { cfg = c; if (!now && Date.now() - c.t < 600000) return Promise.resolve(); } } catch (e) { /* */ }
    return read('/api/help').then(function (j) { cfg = { screens: j.screens || {}, last: j.last || null, n: j.n || 0, t: Date.now() }; try { localStorage.setItem(K, JSON.stringify(cfg)); } catch (e) { /* */ } }, function () { /* सूची न आए तो ऐप पहले जैसा चलता रहे */ });
  }
  function saveScreen(screen, buttons) { // Help का अकेला लिखने वाला काम: सिर्फ़ बटनों की सूची. server भी मालिक की जाँच करता है
    return window.fetch('/api/help', { method: 'POST', headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ screen: screen, buttons: buttons, n: cfg.n }) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'बटन सेव नहीं हुआ।'); cfg = { screens: j.screens || {}, last: j.last || null, n: j.n, t: Date.now() }; try { localStorage.setItem('tsc-help-scr', JSON.stringify(cfg)); } catch (e) { /* */ } barKey = ''; drawBar(); }); });
  }
  function screenAsk(s) {
    return loadCfg(true).then(function () {
      if (/पुरानी स्क्रीन|स्क्रीन वापस|पहले जैसी/.test(s)) return cfg.last ? preview(cfg.last.screen, cfg.last.buttons, '') : say('अभी स्क्रीन में कोई बदलाव नहीं हुआ है।');
      var k = Object.keys(KIND).filter(function (x) { return KIND[x][1].test(s); }); k = k.indexOf('empty') >= 0 ? 'empty' : k[0];
      if (!k) return say(['यह बटन तैयार लिस्ट में नहीं है, इसलिए अभी नहीं लग सकता।', 'अभी ये लग सकते हैं: प्रिंट, Back, Undo, खाली रो हटाएँ।', 'क्या करें: नया बटन चाहिए तो Claude की चैट में लिखें। बनकर और जाँच के बाद वह इस लिस्ट में जुड़ जाएगा।'], 'bad');
      var t = s.replace(KIND[k][1], ' '), at = Object.keys(SCR).filter(function (x) { return SCR[x][1].test(t); })[0] || curScr();
      if (!at) return say('कौन सी स्क्रीन पर? क्या करें: स्क्रीन का नाम भी बोलें, जैसे "कोटेशन स्क्रीन पर प्रिंट बटन लगाओ"।', 'bad');
      var have = cfg.screens[at] || [], off = /(बटन|बटण|button) *(को )?(हटा|निकाल|काढ)| remove .*button/.test(s);
      if ((k === 'undo' || k === 'empty') && !SCR[at][3]) return say('"' + SCR[at][0] + '" स्क्रीन पर भरने वाली लाइनें नहीं हैं, इसलिए यह बटन वहाँ काम नहीं करेगा।', 'bad');
      if (k === 'back' && at === 'home') return say('Home सबसे पहली स्क्रीन है, वहाँ Back बटन का काम नहीं है।', 'bad');
      if ((have.indexOf(k) >= 0) !== off) return say(off ? 'यह बटन उस स्क्रीन पर है ही नहीं।' : 'यह बटन "' + SCR[at][0] + '" पर पहले से लगा है।');
      return preview(at, off ? have.filter(function (x) { return x !== k; }) : have.concat(k), off ? '' : k);
    });
  }
  var TELL = { print: 'यह स्क्रीन जैसी दिख रही है, वैसी छपेगी। कुछ सेव नहीं होगा।', back: 'एक कदम पीछे ले जाएगा।', undo: 'सेव से पहले की आखिरी लिखाई वापस लाएगा। सेव हो चुकी एंट्री नहीं बदलेगी।', empty: 'सिर्फ़ पूरी खाली रो हटेगी। जिसमें कुछ भी भरा है, वह रहेगी।' };
  function chipRow(list, nk) { var r = mk('div', 'tsch-bar'); list.forEach(function (k) { var b = mk('span', 'tsch-b' + (k === nk ? ' new' : ''), KIND[k][0]); r.appendChild(b); }); if (!list.length) r.appendChild(mk('span', '', 'कोई अतिरिक्त बटन नहीं')); return r; }
  function preview(at, next, nk) {
    var mini = mk('div', 'tsch-mini'); mini.appendChild(mk('b', '', SCR[at][0])); mini.appendChild(chipRow(next, nk)); [100, 80, 60].forEach(function (w) { var i = mk('i'); i.style.width = w + '%'; mini.appendChild(i); });
    var yes = goBtn('Confirm (पक्का करें)', function () {
      yes.disabled = no_.disabled = true; yes.textContent = tr('लग रहा है…');
      saveScreen(at, next).then(function () { yes.remove(); no_.remove(); m.appendChild(mk('p', 'n', 'Confirm दबाया गया।')); var id = SCR[at][2], g = G.filter(function (x) { return x.id === id; })[0]; say([{ b: 'स्क्रीन बदल गई' }, 'दूसरे फोन में 10 मिनट के अंदर या Refresh करने पर दिखेगी।', g && at !== 'sale' ? goSay('स्क्रीन खोलकर देखो', { id: g.id, page: g.page, go: g.go, tip: 'बटन ऊपर लगे हैं।' }) : null]); }, function (e) { yes.disabled = no_.disabled = false; yes.textContent = tr('Confirm (पक्का करें)'); say(e.message + ' क्या करें: इंटरनेट देखकर फिर Confirm दबाएँ।', 'bad'); });
    }), no_ = mk('button', 'al', 'रद्द करें'); no_.onclick = function () { yes.remove(); no_.remove(); say('ठीक है, कुछ नहीं बदला।'); };
    var m = say([{ b: 'प्रीव्यू: "' + SCR[at][0] + '" ऐसी दिखेगी' }, mini, { ul: [nk ? TELL[nk] : 'बाकी बटन वैसे ही रहेंगे।', 'सिर्फ़ स्क्रीन बदलेगी, कोई आंकड़ा नहीं।', 'जिसके login में यह स्क्रीन खुलती है, उसे दिखेगा।'] }, yes, no_]);
  }
  function drawBar() {
    var at = curScr(), list = (cfg.screens[at] || []).filter(function (k) { return KIND[k]; }), key = at + ':' + list.join(), host = $('main'); if (!host || $('.login-card')) return;
    if (bar && bar.isConnected && key === barKey) return; if (bar) bar.remove(); barKey = key; if (!list.length) return;
    bar = mk('div', 'tsch-bar'); bar.id = 'tsch-bar'; list.forEach(function (k) { var b = mk('button', 'tsch-b', KIND[k][0]); b.setAttribute('data-help-text', TELL[k]); b.onclick = function () { ACT[k](); }; b.onmousedown = function (e) { e.preventDefault(); }; bar.appendChild(b); }); host.insertBefore(bar, host.firstChild);
  }
  function rowEmpty(r) { // पूरी खाली हो तभी: कोई आइटम नहीं, और GST / गोदाम की पहले से चुनी चीज़ छोड़कर कोई खाना भरा नहीं
    if (r.matches('[data-testid=pb-desk-row]')) return !$('td:nth-child(3) b', r) && !/➕/.test(txt(r.cells[2])) && all('input', r).every(function (i) { return !i.value.trim() || (i.type === 'number' && Number(i.value) === 0) || (i.getAttribute('aria-label') === 'मात्रा' && i.value === '1'); }); // नई रो में मात्रा 1 पहले से लिखी आती है
    return /आइटम चुनें/.test(txt(r.firstElementChild || r)) && all('input', r).every(function (i) { return !i.value.trim() || Number(i.value) === 0; });
  }
  var ACT = {
    print: function () { document.body.classList.add('tsch-pr'); window.print(); setTimeout(function () { document.body.classList.remove('tsch-pr'); }, 1500); },
    back: function () { var b = $('[data-testid=nav-back]'); if (b) return b.click(); if (PAGE) { location.href = './'; return; } press(NAV.home()); },
    undo: function () { var x; while ((x = undo.pop())) if (x.e.isConnected && x.e.value !== x.v) { type(x.e, x.v); before = { e: x.e, v: x.v, done: false }; return tip('पिछली लिखाई वापस आ गई।', [x.e]); } tip('वापस लाने को कुछ नहीं है। सेव हो चुकी एंट्री इससे नहीं बदलती।'); },
    empty: function () { var n = 0; (function go() { var r = all('[data-testid=pb-desk-row],[data-testid=pb-line]').filter(rowEmpty)[0], b = r && $('button[title="लाइन हटाएँ"]', r); if (!b || n > 60) return tip(n ? n + ' खाली रो हटीं। भरी हुई रो वैसी ही हैं।' : 'कोई पूरी खाली रो नहीं है।'); n++; b.click(); sleep(80).then(go); })(); }
  };
  function typable(e) { return e && e.matches && e.matches('main input:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=search]):not([readonly]),main textarea'); }
  document.addEventListener('focusin', function (e) { if (typable(e.target)) before = { e: e.target, v: e.target.value, done: false }; }, true);
  document.addEventListener('input', function (e) { if (!e.isTrusted || !typable(e.target) || !before || before.e !== e.target || before.done) return; before.done = true; undo.push({ e: before.e, v: before.v }); if (undo.length > 50) undo.shift(); }, true);

  // ---- वहाँ ले जाना ----
  document.addEventListener('input', function (e) { if (e.isTrusted && e.target.closest && e.target.closest('main') && !e.target.closest('#tsch') && e.target.type !== 'search' && !/search|खोज/i.test((e.target.getAttribute('aria-label') || '') + (e.target.placeholder || ''))) typed = true; }, true);
  document.addEventListener('click', function (e) { if (e.isTrusted && e.target.closest && e.target.closest('nav.bottom-nav,.flow-head button')) typed = false; }, true);
  function leave(fn) { // अधूरी लिखाई हो तो पहले पूछो
    if (!typed || (!$('main input,main textarea') && !$('.modal-backdrop'))) { typed = false; return fn(); }
    say([{ b: 'रुकिए, इस स्क्रीन पर आपने कुछ लिखा है।' }, 'सेव नहीं किया है, तो यहाँ से जाने पर वह मिट सकता है।', goBtn('पहले सेव करूँगा, यहीं रहो', close), (function () { var b = mk('button', 'al', 'सेव हो चुका है, वहाँ ले चलो'); b.onclick = function () { typed = false; fn(); }; return b; })()]);
  }
  function clearTip() { var t = $('#tsch-tip'); if (t) t.remove(); all('.tsch-glow').forEach(function (e) { e.classList.remove('tsch-glow'); }); }
  function tip(text, els) {
    if (quiet) { quiet = false; els = (els || []).filter(Boolean); if (els[0]) { glow(els[0]); els.forEach(function (e) { e.classList.add('tsch-glow'); }); } return; }
    clearTip(); var t = mk('div'), b = mk('button', '', 'ठीक है'); t.id = 'tsch-tip'; t.setAttribute('role', 'status'); t.appendChild(mk('span', '', text)); t.appendChild(b); b.onclick = clearTip; document.body.appendChild(t);
    els = (els || []).filter(Boolean); els.forEach(function (e) { e.classList.add('tsch-glow'); }); if (els[0]) els[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function keep(g) { try { sessionStorage.setItem(PEND, JSON.stringify({ id: g.id, find: g.find, edit: g.edit, party: g.party, refs: g.refs, tip: g.tip, led: g.led, gq: g.gq, mark: g.mark, slot: g.slot, page: g.page, l: ansL, t: Date.now() })); } catch (e) { /* */ } }
  var quiet = false; // Help खुला रहे तो ऊपर की पीली पट्टी नहीं, सिर्फ़ चमक
  function run(g) {
    quiet = !!g.stay; if (box && !quiet) { box.classList.remove('on'); half(false); } clearTip();
    var want = g.page || '';
    if (want !== PAGE) { keep(g); location.href = want ? './' + want + '.html' : './'; return Promise.resolve(); }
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
      if (g.slot || g.id === 'gst2b') return wait(function () { return $('[data-testid=gst-slot-2B-' + (g.slot || quarter('').q) + ']'); }, 5000).then(function (e) { tip(g.tip, [e]); });
      if (g.led) return openLed(g);
      if (g.gq) return wait(function () { return $('main select[aria-label="तिमाही"]'); }, 4000).then(function (q) { var y = $('main select[aria-label="साल"]'); if (y) pickSel(y, g.gq.fy); return sleep(150).then(function () { if (q) pickSel($('main select[aria-label="तिमाही"]') || q, g.gq.q); tip(g.tip, [q]); }); });
      if (g.mark) return wait(function () { return all('[data-testid=item],main tr,main article,main .card button').filter(function (x) { return txt(x).indexOf(g.mark) >= 0; }).pop(); }, 7000).then(function (e) { tip(g.tip, [e]); });
      return (g.el ? wait(g.el, 2500) : sleep(300)).then(function (e) { tip(g.tip, e && e.nodeType ? [e] : []); });
    });
  }
  function pickSel(e, v) { if (e.value === v || !Array.prototype.some.call(e.options, function (o) { return o.value === v; })) return; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('change', { bubbles: true })); } // सिर्फ़ देखने की तिमाही चुनना
  function type(e, v) { Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }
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
    document.body.classList.toggle('tsch-on', !!ready); if (!ready) { if (fab) fab.style.display = 'none'; return; }
    if (!fab) { fab = mk('button', '', '💬 Help'); fab.id = 'tsch-fab'; fab.title = 'पूछें कि कौन सा काम कहाँ होगा'; fab.onclick = open; document.body.appendChild(fab); }
    drawBar(); fab.style.display = ''; seat();
  }
  // Update104: मुख्य पन्ने पर (चौड़ी screen) Help ऊपर की पट्टी के बीच में, नाम और दाएँ बटनों के बीच की खाली जगह में. कुछ न ढके.
  function seat() {
    if (!fab) return; var h = $('.app-header'), t = h && $('.brand-copy', h), r = h && $('.header-right', h);
    if (!t || !r || innerWidth < 701) { fab.style.left = fab.style.right = fab.style.top = ''; return; }
    var g = document.createRange(), a = 0;
    all('*', t).forEach(function (e) { [].forEach.call(e.childNodes, function (n) { if (n.nodeType !== 3) return; g.selectNodeContents(n); [].forEach.call(g.getClientRects(), function (x) { a = Math.max(a, x.right); }); }); });
    var b = h.getBoundingClientRect(), z = r.getBoundingClientRect().left, w = fab.offsetWidth;
    fab.style.right = 'auto'; fab.style.left = Math.round((a + z - w) / 2 + scrollX) + 'px'; fab.style.top = Math.round(b.top + scrollY + (b.height - fab.offsetHeight) / 2) + 'px';
  }
  function start() {
    if (token()) { loadCfg(); who(); }
    place(); setInterval(place, 800); addEventListener('resize', seat); document.addEventListener('click', function () { setTimeout(function () { drawBar(); seat(); }, 120); });
    var p = null; try { p = JSON.parse(sessionStorage.getItem(PEND) || 'null'); sessionStorage.removeItem(PEND); } catch (e) { /* */ }
    if (!p || Date.now() - p.t > 60000) return;
    if (/^(mr|en)$/.test(p.l)) ansL = p.l;
    if (p.id === 'ask') { wait(function () { return PAGE ? $('nav,[data-testid^=tab-],[data-testid=t-S],main h1,main h2') : navs()[0]; }, 15000).then(function () { return sleep(500); }).then(who).then(function () { if (!me.own) return; var L = p.l; return needLang().then(function () { open(); return sleep(150); }).then(function () { ask(p.find, L); }); }); return; }
    if (p.id === 'bankE') { wait(q1('[data-testid=tab-bank]'), 15000).then(function (ok) { if (ok) needLang().then(who).then(function () { if (!me.own) return; var L = ansL; return bankList().then(function (l) { var e = l.filter(function (x) { return String(x.id) === p.find; })[0]; open(); return Promise.resolve(needLang()).then(function () { ansL = L; box.classList.add('ask'); return e && goEntry(e); }); }); }).catch(function (e) { tip(e.message + ' क्या करें: इंटरनेट देखकर फिर पूछें।'); }); }); return; }
    var kg = G.filter(function (x) { return x.id === p.id; })[0], g = kg ? Object.assign({}, kg, { tip: p.tip || kg.tip, gq: p.gq, slot: p.slot }) : p.id === 'led' ? { id: 'led', own: 1, page: 'accounts', go: [q1('[data-testid=tab-ledger]')], led: p.led, tip: p.tip } : p.id === 'tallyS' ? { id: 'tallyS', own: 1, page: 'hisab', go: [q1('[data-testid=t-S]')], mark: p.mark, tip: p.tip } : { id: p.id, go: [p.party || p.id === 'plist' ? NAV.party : NAV.home], find: p.find, edit: p.edit, party: p.party, refs: p.refs, tip: p.tip };
    wait(function () { return PAGE === 'accounts' ? $('nav.tabs') : PAGE ? $('header.top') : navs().length > 2; }, 15000).then(function (ok) { if (ok) needLang().then(who).then(function () { if (allowed(g) && (!p.party || me.own)) run(g); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
