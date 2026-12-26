// Update54: हर एरर आसान हिंदी में — क्या हुआ / क्या करें / करने से क्या होगा + "👉 वहाँ ले चलो".
// मुख्य screen का code नहीं बदलता: यह ऐप के लाल डिब्बे को पढ़कर उसकी जगह पूरा डिब्बा दिखाता है. मोबाइल और कंप्यूटर दोनों.
(function () {
  var NAME_MAX = 120, CODE_MAX = 50;
  var SAVED = 'ठीक होने पर काम आगे बढ़ेगा। तब तक इसे सेव हुआ न मानें।';
  var BILLOK = 'बिल सेव हो जाएगा और आगे बढ़ेगा।';
  // go: { f: 'खाने का नाम' (regex), line: कौन-सी लाइन } | { b: 'बटन का नाम' (regex) } | { s: 'css' } | { fn: function }
  // हर नियम: [पहचान, क्या हुआ, क्या करें, क्या होगा, कहाँ जाना है]. $1 $2 = संदेश का हिस्सा
  var R = [
    // Update61: GST हिसाब वाले संदेश पहले से तीन हिस्सों में आते हैं — "…। क्या करें: …। करने से (क्या होगा): …"
    [/^(.+?)\s*क्या करें:\s*(.+?)\s*करने से(?: क्या होगा)?:\s*(.+)$/, '$1', '$2', '$3'],
    [/^(.+?)\s*क्या करें:\s*(.+)$/, '$1', '$2', SAVED],
    // ---- Purchase बिल: नया आइटम ----
    [/(?:लाइन (\d+): )?नए आइटम का नाम (\d+) अक्षर/, 'नए आइटम का नाम बहुत लंबा है ($2 अक्षर)। ऐप में ' + NAME_MAX + ' अक्षर तक चलता है।', 'नाम के खाने को खाली करके सिर्फ़ आइटम का छोटा नाम लिखें, फिर सेव दबाएँ।', BILLOK, { f: /^नया नाम$/, tooLong: NAME_MAX, line: 1 }],
    [/(?:लाइन (\d+): )?नए आइटम का कोड (\d+) अक्षर/, 'नए आइटम का कोड बहुत लंबा है ($2 अक्षर)। ऐप में ' + CODE_MAX + ' अक्षर तक चलता है।', 'कोड के खाने में पूरा नाम नहीं, सिर्फ़ छोटा कोड लिखें (जैसे कैटलॉग नंबर), फिर सेव दबाएँ।', BILLOK, { f: /^नया कोड$/, tooLong: CODE_MAX, line: 1 }],
    [/products_name_check/, 'नए आइटम का नाम बहुत लंबा या खाली है। ऐप में नाम ' + NAME_MAX + ' अक्षर तक चलता है।', 'बिल को 👁️ देखें → ✏️ सुधारें से खोलें, नाम छोटा करें और सेव दबाएँ।', 'बिल पक्का होगा और स्टॉक चढ़ेगा। अभी बिल "मंज़ूरी बाकी" में रुका है, स्टॉक नहीं चढ़ा।', { fn: openStuck, f: /^नया नाम$/, tooLong: NAME_MAX }],
    [/products_code_check/, 'नए आइटम का कोड बहुत लंबा या खाली है। ऐप में कोड ' + CODE_MAX + ' अक्षर तक चलता है।', 'बिल को 👁️ देखें → ✏️ सुधारें से खोलें, कोड छोटा करें और सेव दबाएँ।', 'बिल पक्का होगा और स्टॉक चढ़ेगा। अभी बिल "मंज़ूरी बाकी" में रुका है, स्टॉक नहीं चढ़ा।', { fn: openStuck, f: /^नया कोड$/, tooLong: CODE_MAX }],
    [/products_code_key|Code .* pehle se hai|कोड .*पहले से/, 'इस कोड का आइटम ऐप में पहले से है।', 'नया आइटम न बनाएँ; खोजकर वही पुराना आइटम चुनें। सच में अलग आइटम हो तो दूसरा कोड लिखें।', 'स्टॉक सही आइटम में चढ़ेगा और डबल आइटम नहीं बनेगा।', { f: /^नया कोड$|कोड|code/i }],
    // ---- Purchase बिल: फ़ोटो और AI ----
    [/मोबाइल पर बिल की फ़ोटो या PDF/, 'बिल की फ़ोटो या PDF जुड़ी नहीं है। मोबाइल पर इसके बिना बिल सेव नहीं होता।', 'बिल की फ़ोटो या PDF एक बार जोड़ें, फिर नीचे सेव दबाएँ। "बिल पढ़ें" दोबारा न दबाएँ।', 'आपके भरे हुए आइटम वैसे ही रहेंगे और बिल सेव होगा।', { s: '[data-testid=pb-file-input]' }],
    [/पहले बिल की फ़ोटो|पहले चालान के पेज/, 'पढ़ने के लिए अभी कोई फ़ोटो या PDF नहीं जोड़ी है।', 'पहले फ़ोटो या PDF चुनें, फिर पढ़ने वाला बटन दबाएँ।', 'AI आइटम पढ़कर खुद भर देगा।', { s: '[data-testid=pb-file-input],[data-testid=rc-gallery],[data-testid=rc-camera]' }],
    [/AI (बिल|चालान)? ?नहीं पढ़ पाया|AI ने समय पर|बिल नहीं पढ़ा गया|Photo reading failed|Bill photo scan failed|Could not read the photo|पढ़ी नहीं गई: /, 'AI इस बार फ़ोटो / PDF नहीं पढ़ पाया। आपकी फ़ाइल ठीक जुड़ी है।', 'आधा मिनट रुककर पढ़ने वाला बटन एक बार और दबाएँ। फिर भी न पढ़े तो आइटम हाथ से भरें।', 'आम तौर पर दूसरी बार में आइटम खुद भर जाते हैं। फ़ाइल दोबारा जोड़ने की ज़रूरत नहीं।', { b: /बिल पढ़ें|चालान पढ़ें|पढ़ें/ }],
    [/8 ?MB|बहुत बड़ी|bahut badi|too large|File बहुत/i, 'फ़ाइल बहुत बड़ी है। एक फ़ाइल 8 MB तक चलती है।', 'बिल की सीधी फ़ोटो खींचें, या कम साइज़ की PDF चुनें।', 'फ़ाइल जुड़ जाएगी और पढ़ी जा सकेगी।', { s: '[data-testid=pb-file-input],[data-testid=rc-gallery]' }],
    [/सिर्फ़ फ़ोटो|Unsupported or corrupted image|^(?!Report).*नहीं खुली$|फ़ाइल नहीं खुली|Photo नहीं मिली|फ़ाइल नहीं मिली/, 'यह फ़ाइल नहीं खुली। यहाँ सिर्फ़ फ़ोटो (JPG, PNG) या PDF चलती है।', 'सही फ़ोटो या PDF दोबारा चुनें।', 'फ़ाइल जुड़ जाएगी।', { s: '[data-testid=pb-file-input],[data-testid=rc-gallery]' }],
    [/पेज (\d+) नहीं गया/, 'बिल सेव हो गया, पर पेज $1 की फ़ोटो सर्वर तक नहीं पहुँची।', 'इंटरनेट देखें, फिर वही बिल सुधार में खोलकर पेज $1 दोबारा जोड़ें। नया बिल न बनाएँ।', 'फ़ोटो बिल के साथ जुड़ जाएगी और बिल डबल नहीं होगा।'],
    // ---- Purchase बिल: लाइन ----
    [/लाइन (\d+): गोदामों में कुल (\d+) रखा, पर आया (\d+)/, 'लाइन $1: माल $3 आया है, पर गोदाम में $2 ही रखा है।', 'लाइन $1 में गोदाम चुनें और मात्रा इतनी भरें कि कुल $3 हो जाए।', 'पूरा माल सही गोदाम में चढ़ेगा।', { f: /^गोदाम$/, line: 1 }],
    [/लाइन (\d+): आइटम चुनें/, 'लाइन $1 में आइटम चुना नहीं है।', 'लाइन $1 में खोजकर आइटम चुनें। ऐप में न हो तो "नया आइटम" दबाकर कोड और नाम, दोनों भरें।', 'उसी आइटम का स्टॉक बढ़ेगा।', { f: /^आइटम खोजें$|^नया कोड$/, line: 1 }],
    [/लाइन (\d+): HSN/, 'लाइन $1 का HSN कोड गलत है।', 'HSN में 4 से 8 अंक लिखें। न पता हो तो खाना खाली छोड़ दें।', BILLOK, { f: /^HSN$/, line: 1 }],
    [/लाइन (\d+): rate या GST/, 'लाइन $1 में रेट या GST गलत है।', 'बिल देखकर रेट और GST सही भरें।', BILLOK, { f: /^Rate$/, line: 1 }],
    [/लाइन (\d+): कम आया/, 'लाइन $1: "कम आया" और "खराब" मिलाकर बिल की मात्रा से ज़्यादा है।', 'दोनों गिनती कम करें, ताकि बिल की मात्रा से ज़्यादा न हो।', 'बाकी सही माल स्टॉक में चढ़ेगा।', { f: /^कम आया$/, line: 1 }],
    [/लाइन (\d+): गोदाम या मात्रा/, 'लाइन $1 में गोदाम या उसकी मात्रा गलत है।', 'गोदाम चुनें और पूरी गिनती (1, 2, 3…) लिखें।', BILLOK, { f: /^गोदाम$/, line: 1 }],
    [/लाइन (\d+): मात्रा/, 'लाइन $1 की मात्रा गलत है।', 'पूरी गिनती लिखें, 1 या उससे ज़्यादा।', BILLOK, { f: /^मात्रा$/, line: 1 }],
    [/लाइन (\d+): पास बिल के सुधार में नया/, 'लाइन $1: पक्के बिल के सुधार में नया आइटम नहीं बनता।', 'लाइन $1 में खोजकर ऐप का मौजूदा आइटम चुनें।', 'स्टॉक में सिर्फ़ फ़र्क जाएगा।', { f: /^आइटम खोजें$/, line: 1 }],
    [/लाइन (\d+)/, 'लाइन $1 में कुछ गलत है।', 'लाइन $1 का आइटम, मात्रा, रेट और गोदाम देखकर ठीक करें।', BILLOK, { line: 1 }],
    [/कम से कम 1 आइटम|1 से 300 आइटम|items zaroori|कम से कम 1 product|1 item (hona|rakhna)|1 se 300 items|add at least one product|At least one quotation|Select at least one product/i, 'अभी एक भी आइटम नहीं डाला है।', 'कम से कम एक आइटम जोड़ें, फिर सेव दबाएँ।', 'आगे का काम चल पड़ेगा।', { b: /आइटम जोड़ें|\+ ?आइटम|हाथ से बिल डालें/ }],
    // ---- बिल का ऊपर का हिस्सा ----
    [/डबल हो रहा है.*?(बिल [^,]+),|यही बिल नंबर पहले से/, 'यह बिल ऐप में पहले से चढ़ा हुआ है।', 'पुराना बिल "मंज़ूर" लिस्ट में देख लें। वही बिल हो तो यह दोबारा न चढ़ाएँ। नंबर गलत हो तो ठीक करें।', 'स्टॉक और पार्टी का हिसाब दो बार नहीं चढ़ेगा।', { f: /^बिल नंबर$/ }],
    [/purchases_bill_no_key/, 'इसी नंबर का बिल ऐप में पहले से पक्का हो चुका है। वह दूसरी पार्टी के नाम पर भी हो सकता है।', '"मंज़ूर" लिस्ट में यह बिल नंबर देखें। वही बिल हो तो इसे कारण लिखकर वापस करें। सच में अलग बिल हो तो Owner को बताएँ।', 'स्टॉक दो बार नहीं चढ़ेगा। इस बिल का स्टॉक अभी नहीं चढ़ा है।', { s: '[data-testid=pb-row]' }],
    [/पार्टी का नाम ज़रूरी|Party ka naam|Supplier ka naam|Supplier name is required|Enter Supplier Name|Supplier और/, 'पार्टी (सप्लायर) का नाम खाली है।', 'पार्टी का नाम भरें या लिस्ट से चुनें।', 'बिल सही पार्टी के खाते में जाएगा।', { f: /^पार्टी$|supplier|पार्टी/i }],
    [/बिल नंबर ज़रूरी|Bill number zaroori|Bill no\./, 'बिल नंबर खाली है।', 'बिल पर छपा नंबर वैसा का वैसा लिखें।', 'GST पोर्टल से मिलान सही होगा।', { f: /^बिल नंबर$|bill no/i }],
    [/बिल की तारीख़|Tareekh 1 April/, 'बिल की तारीख़ खाली या गलत है।', 'बिल पर छपी तारीख़ चुनें।', 'बिल सही महीने और तिमाही में जाएगा।', { f: /^तारीख़$|date|तारीख/i }],
    [/GST नंबर|GST number/, 'GST नंबर गलत है। यह 15 अक्षर का होता है।', 'बिल देखकर पूरा नंबर लिखें। न हो तो खाना खाली छोड़ दें।', 'बिल सही पार्टी से जुड़ेगा।', { f: /^GST नंबर$|gst/i }],
    [/राउंड-ऑफ/, 'राउंड-ऑफ बहुत बड़ा है। ₹1000 से ज़्यादा नहीं चलता।', 'राउंड-ऑफ में सिर्फ़ पैसों का फ़र्क लिखें, जैसे 0.20।', BILLOK, { f: /^राउंड-ऑफ$/ }],
    [/खर्च \/ छूट/, 'खर्च या छूट की लाइन अधूरी या गलत है।', 'उसका नाम, रकम और GST भरें। ज़रूरत न हो तो ✖ से हटा दें।', 'बिल का कुल सही बनेगा।', { f: /^खर्च रकम$/ }],
    [/पिछले साल|पुराने साल|पुराने बिल के लिए/, 'यह बिल पिछले साल का है, इसलिए ताला लगा है।', 'चढ़ाना ज़रूरी हो तो Owner अनुमति चालू करे और कारण लिखे।', 'अनुमति के बाद सिर्फ़ यही बिल चढ़ेगा।', { s: '[data-testid=pb-oldfy-open],[data-testid=pb-oldfy-on]' }],
    [/(सुधारने का कारण|सुधार का कारण|वापस करने का कारण|हटाने का कारण|बदलने का कारण|अनुमति का कारण|कारण लिखना|kaaran|reason (is )?required)/i, 'कारण का खाना खाली है।', 'छोटा सा कारण लिखें, जैसे "रेट गलत था", फिर बटन दोबारा दबाएँ।', 'बाद में पता रहेगा कि किसने और क्यों बदला।', { f: /कारण|नोट|reason/i }],
    [/बिल की हालत बदल|पहले ही तय|pehle hi (decide|faisla)|already (decided|approved)|changed while|CONFLICT|Entry was already|pehle hi cancel/i, 'यह काम पहले ही हो चुका है, या किसी और ने इसे बदल दिया है।', 'पन्ना दोबारा खोलकर लिस्ट में इसकी हालत देखें। दोबारा न चढ़ाएँ।', 'डबल एंट्री नहीं होगी।'],
    // ---- खास हालत (नीचे के आम नियमों से पहले) ----
    [/10 मिनट से कोई काम/, '10 मिनट से कोई काम नहीं हुआ, इसलिए सुरक्षा के लिए ऐप बंद हो गया।', 'दोबारा login करें।', 'ऐप फिर खुल जाएगा। जो सेव नहीं हुआ था, वह "📥 अधूरा काम" में देख लें।'],
    [/DRAFT|WAITING_APPROVAL|Only Draft or Waiting|Only Waiting|Finalized or converted|Converted or cancelled|Cannot request cancel|cannot be deleted. Request/i, 'यह कोटेशन अभी इस हालत में नहीं है कि यह बदलाव हो सके।', 'कोटेशन लिस्ट में इसकी हालत देखें। पक्का हो चुका हो तो नया कोटेशन बनाएँ, या Owner से इसे वापस Draft करवाएँ।', 'पुराना कोटेशन सुरक्षित रहेगा और बदलाव सही जगह होगा।'],
    [/पहले कोटेशन मंज़ूर|approved quotation|approval needed to (transfer|approve)|approval needed to finalize/i, 'यह कोटेशन अभी मंज़ूर नहीं हुआ है।', 'पहले Owner या Manager से मंज़ूर करवाएँ, फिर आगे का बटन दबाएँ।', 'मंज़ूरी के बाद बिल बन सकेगा।'],
    [/कोटेशन का माल ग्राहक के पास/, 'इस कोटेशन का माल ग्राहक के पास जा चुका है।', '"📦 माल / 💵 कैश" खोलें, वहाँ ✅ फ़ाइनल करें, फिर बिल बनाएँ।', 'जितना माल ग्राहक ने रखा, उसी का बिल बनेगा।'],
    [/बिल बन चुका \/ रद्द/, 'इस कोटेशन का बिल बन चुका है, या यह रद्द है।', 'और माल देना हो तो नया कोटेशन बनाएँ।', 'पुराना बिल और स्टॉक नहीं बिगड़ेगा।'],
    [/मंज़ूर\/वापस हो चुका|Manzoor ho chuka|manzoor ho chuka|challan par ab|rakha ja chuka hai|ab jaanch me nahin|अब जोड़ा नहीं/, 'यह पहले ही मंज़ूर हो चुका है, या इसका माल रखा जा चुका है।', 'इसे हटाएँ नहीं। सिर्फ़ गिनती गलत हो तो "सुधारें" से ठीक करें, या Owner से कहें।', 'चढ़ा हुआ स्टॉक सही रहेगा।'],
    [/अभी पास नहीं हुआ/, 'यह बिल अभी पक्का नहीं हुआ है।', '"मंज़ूरी बाकी" में बिल खोलकर ✏️ सुधारें दबाएँ।', 'बिल वहीं बदल जाएगा।'],
    [/challan अभी जाँच में|Owner ki manzoori me|Pehle saara maal|manzoori me baaki/, 'इस काम से पहले की मंज़ूरी या जाँच अभी बाकी है।', 'पहले बाकी एंट्री Manager या Owner से मंज़ूर करवाएँ।', 'मंज़ूरी के बाद यह काम हो जाएगा।'],
    [/Manager (ka badlav|ki entry)|Naya item sirf|Purchase sirf/, 'इसकी मंज़ूरी सिर्फ़ Owner दे सकता है।', 'Owner से मंज़ूरी लें।', 'Owner के पास करते ही यह पक्का होगा। तब तक स्टॉक नहीं बदलेगा।'],
    [/Select an invoice/i, 'कौन-से बिल का पैसा आया, वह बिल नहीं चुना है।', 'पहले लिस्ट से बिल चुनें, फिर रकम लिखें।', 'पैसा सही बिल में जमा होगा।'],
    [/Select a purchase bill/i, 'कौन-सा खरीद बिल वापस करना है, वह नहीं चुना है।', 'पहले लिस्ट से खरीद बिल चुनें।', 'वापसी सही बिल से जुड़ेगी।', { f: /purchase|बिल|bill/i }],
    [/Return items required|Invalid (sales |purchase )?return|Invalid purchase entry/i, 'वापसी या खरीद की जानकारी अधूरी है।', 'बिल, आइटम और मात्रा तीनों भरें।', 'एंट्री सही बिल से जुड़ेगी।', { f: /मात्रा|qty|quantity/i }],
    [/Kaam chunein|Entry ki kism/, 'कौन-सा काम करना है, वह नहीं चुना है।', 'Inward, Outward, Transfer, Sale या Damaged में से एक चुनें।', 'स्टॉक सही तरफ़ बदलेगा।'],
    [/छोटा नोट लिखें|Samasya likhein|समस्या का थोड़ा/, 'नोट का खाना खाली है।', 'एक लाइन में लिखें कि क्या गड़बड़ है।', 'देखने वाला तुरंत समझ जाएगा।', { f: /नोट|note|समस्या|विवरण/i }],
    [/kya maal diya/, 'दिए हुए माल की जानकारी खाली है।', 'बिल नंबर लिखें, या क्या माल दिया वह लिखें।', 'पार्टी के हिसाब में साफ़ दिखेगा।', { f: /नोट|बिल|note|माल/i }],
    [/Naam 1 se 120/, 'नाम खाली है या बहुत लंबा है।', '1 से 120 अक्षर का नाम लिखें।', 'नाम सेव हो जाएगा।', { f: /नाम|name/i }],
    [/Koi report nahin|Koi sudhar nahin/, 'अभी कुछ चुना नहीं है।', 'पहले लिस्ट से चुनें, फिर बटन दबाएँ।', 'सिर्फ़ चुनी हुई चीज़ पर काम होगा।'],
    [/तारीखों में कोई purchase नहीं/, 'इन तारीख़ों में कोई खरीद नहीं मिली।', 'तारीख़ बदलकर दोबारा देखें।', 'उस समय की खरीद दिखेगी।', { f: /तारीख|date|से|तक/i }],
    [/साल \/ तिमाही|Saal \/ timahi/, 'साल या तिमाही गलत चुनी है।', 'सही साल और तिमाही चुनें।', 'सही समय का हिसाब दिखेगा।', { f: /साल|तिमाही/ }],
    [/Pehle purchase bill/, 'पहले खरीद का बिल डालना ज़रूरी है।', 'पहले Purchase बिल चढ़ाएँ, फिर यह काम करें।', 'माल सही बिल से जुड़ेगा।'],
    [/item challan me badlein|sirf challan wale|challan ka nahin/, 'यह काम चालान के आइटम से जुड़ा है।', 'चालान खोलकर "✏️ सुधारें" से वहीं बदलें।', 'चालान और स्टॉक बराबर रहेंगे।'],
    [/WhatsApp recipient|phone numbers/, 'WhatsApp नंबर गलत है।', '10 अंक का सही मोबाइल नंबर लिखें।', 'संदेश सही नंबर पर जाएगा।', { f: /मोबाइल|mobile|whatsapp|phone/i }],
    [/GST अलग \(breakup\)/, 'यह नहीं चुना है कि ग्राहक के कोटेशन में GST अलग दिखाना है या नहीं।', 'ऊपर "हाँ" या "नहीं" चुनें, फिर सेव दबाएँ। कुल रकम दोनों में एक ही रहेगी।', 'कोटेशन सेव होगा और ग्राहक को वैसा ही दिखेगा।', { b: /हाँ/ }],
    [/Manual item name/i, 'आइटम का नाम खाली है।', 'आइटम का नाम लिखें, फिर जोड़ें।', 'आइटम कोटेशन में जुड़ जाएगा।', { f: /manual item name|item name|नाम/i }],
    [/No lines detected/i, 'फ़ोटो में कोई आइटम लाइन नहीं मिली।', 'बिल की साफ़, सीधी और उजाले में फ़ोटो दोबारा खींचें।', 'आइटम पढ़े जाएँगे।'],
    [/No clear speech/i, 'आवाज़ साफ़ नहीं सुनाई दी।', '🎤 दबाकर मोबाइल पास रखें और दोबारा बोलें, या लिख दें।', 'बोला हुआ काम समझ में आ जाएगा।'],
    [/ठीक नहीं पढ़ी गई|Select matching catalogue/, 'कुछ लाइनें फ़ोटो से साफ़ नहीं पढ़ी गईं।', 'पीली लाइन में सही आइटम चुनें, लिखें या 🎤 बोलें। नाम सही हो तो "✔ नाम सही है" दबाएँ।', 'सही आइटम का कोटेशन बनेगा।', { b: /नाम सही है|Item बदलें/ }],
    [/12 pages/, 'एक चालान में 12 पेज तक ही जुड़ते हैं।', 'ज़रूरी 12 पेज रखें और बाकी हटाएँ।', 'चालान पढ़ा जा सकेगा।'],
    [/Duplicate product|Ek godown ek hi/i, 'एक ही चीज़ दो बार चुनी गई है।', 'दोहराई हुई लाइन हटाएँ और गिनती एक ही लाइन में लिखें।', 'स्टॉक दो बार नहीं चढ़ेगा।'],
    [/Yeh item pehle se/, 'यह आइटम ऐप में पहले से है।', 'नया न बनाएँ; खोजकर वही आइटम चुनें।', 'डबल आइटम नहीं बनेगा।'],
    [/Ginti pehle jaisi/, 'नई गिनती पुरानी जितनी ही है।', 'गिनती सच में बदली हो तभी नई गिनती लिखें।', 'बिना ज़रूरत एंट्री नहीं बनेगी।', { f: /गिनती|मात्रा/ }],
    [/बिका ही नहीं/, 'इतना माल इस ग्राहक को बिका नहीं है, या पहले लौट चुका है।', 'ग्राहक का बिल देखकर वापसी की मात्रा कम करें।', 'वापसी सही बिल से जुड़ेगी।', { f: /मात्रा|qty|quantity/i }],
    [/Kam se kam ek godown chalu/, 'यह आख़िरी चालू गोदाम है, इसे बंद नहीं कर सकते।', 'पहले दूसरा गोदाम चालू करें।', 'स्टॉक रखने की जगह बनी रहेगी।'],
    [/kis godown me/, 'माल जिस गोदाम से जा रहा है, उसी में जाना चुना है।', '"किस गोदाम में" में दूसरा गोदाम चुनें।', 'माल एक गोदाम से घटेगा और दूसरे में बढ़ेगा।', { f: /गोदाम|godown/i }],
    [/anumati nahin|No permission for this godown/, 'इस गोदाम में आपको यह काम करने की अनुमति नहीं है।', 'Owner से इस गोदाम की अनुमति लें, या अपना गोदाम चुनें।', 'अनुमति मिलते ही एंट्री हो जाएगी।'],
    [/only 1 Manager/i, 'दुकान में एक Manager पहले से है।', 'पहले पुराने Manager का खाता बंद करें, फिर नया बनाएँ।', 'नया Manager login कर सकेगा।'],
    [/Password badal gaya|Password not set/i, 'इस खाते का पासवर्ड बदल गया है या लगा नहीं है।', 'नए पासवर्ड से login करें। न पता हो तो Owner से लगवाएँ।', 'सही पासवर्ड से ऐप खुल जाएगा।', { s: 'input[type=password]' }],
    [/नया गोदाम बनाने के लिए दोबारा/, 'नया गोदाम बनाने से पहले दोबारा login करना है।', 'बाहर निकलकर दोबारा login करें, फिर गोदाम बनाएँ।', 'नया गोदाम बन जाएगा।'],
    [/पहले से .* के खाते में/, 'यह मोबाइल नंबर दूसरे खाते में लगा हुआ है।', 'दूसरा नंबर लिखें, या पुराने खाते से यह नंबर हटाएँ।', 'हर नंबर एक ही खाते में रहेगा।', { f: /मोबाइल|mobile/i }],
    [/^(?!.*नहीं बदला)(?!.*DRAFT).*(सिर्फ़|sirf|only).*(owner|admin|manager)/i, 'यह काम आपके खाते से नहीं हो सकता।', 'Owner से कहें कि वह यह काम करे, या मंज़ूरी दे।', 'सही व्यक्ति के करने पर काम हो जाएगा। अभी कुछ नहीं बदला है।'],
    [/AI चालू नहीं|Photo reading works on/, 'फ़ोटो पढ़ने वाला AI अभी चालू नहीं है।', 'आइटम हाथ से भरें और Owner को बताएँ।', 'काम रुकेगा नहीं। भरा हुआ सेव होगा।'],
    [/Report नहीं खुली|Backup verification/, 'यह रिपोर्ट अभी नहीं खुली।', 'इंटरनेट देखें और थोड़ी देर बाद दोबारा खोलें।', 'रिपोर्ट खुल जाएगी। आपका डेटा नहीं बदला है।'],
    [/^(Invalid (id|customerId|JSON|5)|kind |action |status |decision |काम गलत|Unknown |Missing |productId)/i, 'ऐप से सर्वर को अधूरी जानकारी गई।', 'पन्ना दोबारा खोलकर फिर से करें। फिर भी आए तो इस डिब्बे का स्क्रीनशॉट भेजें।', 'आपका पुराना डेटा नहीं बदला है।'],
    [/^(Failed to|.*failed\b)|(save|सेव|Entry|Authorize|Challan|Request|Note|मिलान|सुधार|ओपनिंग स्टॉक|बैकअप|नाम|Password|मोबाइल नंबर)?\s*नहीं (हुआ|हुई|हटा|हटा।|गई|बदला|हो पाया|भेजा)/i, 'यह काम पूरा नहीं हुआ।', 'इंटरनेट देखें। पहले लिस्ट में देख लें कि एंट्री चढ़ी या नहीं, न चढ़ी हो तभी दोबारा करें।', 'डबल एंट्री नहीं होगी और काम पूरा हो जाएगा।'],
    // ---- स्टॉक ----
    [/इतना स्टॉक घटाया|इतना माल नहीं|में सिर्फ़ .* है|me sirf .* hai|insufficient|negative|ZYADA_MAAL|के पास सिर्फ़/i, 'इतना माल वहाँ नहीं है।', 'मात्रा कम करें, या वह गोदाम चुनें जिसमें माल है।', 'स्टॉक माइनस में नहीं जाएगा और एंट्री हो जाएगी।', { f: /मात्रा|quantity|qty|गिनती/i }],
    [/godown me abhi|गोदाम में माल बचा/, 'इस गोदाम में अभी माल है, इसलिए यह बंद नहीं होगा।', 'पहले सारा माल दूसरे गोदाम में Transfer करें।', 'गोदाम खाली होने पर बंद हो जाएगा।'],
    [/KAM_NAHIN|पहले ही रखा जा चुका|pehle hi rakha/, 'यह माल गोदाम में पहले ही रखा जा चुका है।', 'गिनती उतनी या उससे ज़्यादा रखें जितना माल रखा जा चुका है।', 'चालान और स्टॉक बराबर रहेंगे।', { f: /मात्रा|qty|quantity/i }],
    [/opening stock pehle|opening pehle/i, 'इस आइटम का ओपनिंग स्टॉक इस गोदाम में पहले से डाला हुआ है।', 'दोबारा न डालें। गिनती गलत हो तो पुरानी एंट्री का सुधार करें।', 'स्टॉक दो बार नहीं चढ़ेगा।'],
    // ---- आम नियम: सिर्फ़ छोटे संदेश पर. लंबा हिंदी संदेश खुद पूरी बात बताता है, उस पर अंदाज़ा नहीं (BROAD से आगे) ----
    null,
    [/मात्रा|quantity|qty|ginti|गिनती|gintee/i, 'मात्रा खाली या गलत है।', 'पूरी गिनती लिखें (1, 2, 3…), फिर बटन दोबारा दबाएँ।', 'स्टॉक में ठीक उतनी ही गिनती जाएगी।', { f: /मात्रा|quantity|qty|गिनती/i }],
    [/रकम|rakam|payment amount/i, 'रकम खाली या गलत है।', 'सही रकम अंकों में लिखें, 0 से ज़्यादा।', 'हिसाब में सही रकम चढ़ेगी।', { f: /रकम|amount|₹/i }],
    [/Item (का नाम|चुनें|, काम)|item और गिनती|Item ka naam|Item, काम|Select an active|catalogue me nah|Product nahin|Item nah/i, 'आइटम चुना नहीं है या ऐप में नहीं मिला।', 'नाम या कोड लिखकर या 🎤 बोलकर लिस्ट से आइटम चुनें।', 'एंट्री सही आइटम में होगी।', { f: /आइटम|item|product|खोज|search/i }],
    [/godown (aur|chun)|गोदाम|godown/i, 'गोदाम चुनने में गलती है, या उस गोदाम की अनुमति नहीं है।', 'सही गोदाम चुनें। अनुमति न हो तो Owner से कहें।', 'माल सही गोदाम में दिखेगा।', { f: /गोदाम|godown/i }],
    [/customer name|ग्राहक का नाम/i, 'ग्राहक का नाम खाली है।', 'ग्राहक का नाम लिखें, फिर सेव दबाएँ।', 'कोटेशन उसी नाम से सेव होगा।', { f: /customer|ग्राहक|नाम/i }],
    // ---- login, अनुमति, internet ----
    [/मोबाइल नंबर \/ Email या पासवर्ड गलत/, 'मोबाइल नंबर, Email या पासवर्ड गलत है।', 'दोनों ध्यान से दोबारा लिखें। पासवर्ड याद न हो तो Owner से नया लगवाएँ।', 'सही होते ही ऐप खुल जाएगा।', { s: 'input[type=password]' }],
    [/10 मिनट से कोई काम|दोबारा login|phir se login|Session purana|token|नया गोदाम बनाने के लिए दोबारा/i, 'आपका login बंद हो गया है।', 'दोबारा login करें।', 'ऐप फिर खुल जाएगा। जो सेव नहीं हुआ था, वह "📥 अधूरा काम" में देख लें।'],
    [/पासवर्ड|password/i, 'पासवर्ड ठीक नहीं है। कम से कम 8 अक्षर चाहिए।', '8 या उससे ज़्यादा अक्षर का पासवर्ड लिखें।', 'खाता सुरक्षित रहेगा।', { s: 'input[type=password]' }],
    [/मोबाइल/, 'मोबाइल नंबर गलत है, पहले से लगा है, या उसका रिकॉर्ड नहीं मिला।', '10 अंक का सही नंबर लिखें (6, 7, 8 या 9 से शुरू)।', 'सही ग्राहक या खाता मिल जाएगा।', { f: /मोबाइल|mobile/i }],
    [/(सिर्फ़|sirf|only).*(owner|admin|manager)|owner.*(approval|manzoor|approve)|permission|anumati|not allowed|अनुमति|approval needed|चालू नहीं|active nahin|Account band|inactive account|Active (signed-in )?profile/i, 'यह काम आपके खाते से नहीं हो सकता।', 'Owner से कहें कि वह यह काम करे, या मंज़ूरी दे।', 'सही व्यक्ति के करने पर काम हो जाएगा। अभी कुछ नहीं बदला है।'],
    [/Server से|server|Failed to fetch|network|connection|Load failed|timeout|sync error|नहीं आई|नहीं आया|नहीं खुला|नहीं खुली|नहीं मिला$/i, 'सर्वर से जवाब नहीं आया। इंटरनेट धीमा या बंद हो सकता है।', 'इंटरनेट देखें और थोड़ी देर बाद दोबारा करें। सेव दबाया था, तो पहले लिस्ट में देख लें कि एंट्री चढ़ी या नहीं।', 'डबल एंट्री नहीं होगी और काम पूरा हो जाएगा।'],
    [/DRAFT|Finalized|Converted|quotation|कोटेशन/i, 'यह कोटेशन अभी इस हालत में नहीं है कि यह काम हो सके।', 'कोटेशन लिस्ट में इसकी हालत देखें: मंज़ूरी बाकी है, पक्का है या बिल बन चुका है।', 'सही हालत में यही बटन काम करेगा।'],
    [/JSON|Excel|2A|2B|फ़ाइल/, 'यह फ़ाइल सही नहीं है या इसमें काम का डेटा नहीं मिला।', 'GST पोर्टल या Tally से सही महीने की फ़ाइल दोबारा उतारें और वही चुनें।', 'मिलान बन जाएगा। आपका स्टॉक और बिल नहीं बदलेंगे।', { s: 'input[type=file]' }],
    [/नहीं मिला|nahi(n)? mil|not found/i, 'यह रिकॉर्ड नहीं मिला। शायद हट गया या बदल गया है।', 'पन्ना दोबारा खोलकर लिस्ट से फिर चुनें।', 'ताज़ा रिकॉर्ड खुलेगा।']
  ];
  // जो संदेश ऊपर न मिले
  var REST = ['ऐप ने यह काम रोक दिया है।', 'लाल निशान वाला खाना देखकर ठीक करें और एक बार फिर दबाएँ। फिर भी आए तो इस डिब्बे का स्क्रीनशॉट भेजें।', SAVED];

  function fill(t, m) { return t.replace(/\$(\d)/g, function (_, i) { return m[i] || ''; }); }
  function explain(raw) {
    var msg = String(raw || '').replace(/^\s*(BADLA_NAHI|KAM_NAHIN|NOT_FOUND)\s*:\s*/, '').trim();
    var full = msg.length > 75 && /[ऀ-ॿ]/.test(msg);
    for (var i = 0; i < R.length; i++) {
      if (!R[i]) { if (full) break; continue; }
      var m = msg.match(R[i][0]);
      if (!m) continue;
      var go = R[i][4] ? Object.assign({}, R[i][4]) : null;
      if (go && go.line) go.line = Number(m[1]);
      return { msg: msg, what: fill(R[i][1], m), act: fill(R[i][2], m), then: fill(R[i][3], m), go: go, rule: i };
    }
    return { msg: msg, what: /[ऀ-ॿ]/.test(msg) ? msg : REST[0], act: /[ऀ-ॿ]/.test(msg) ? 'ऊपर लिखी बात पूरी करें और बटन एक बार फिर दबाएँ। फिर भी आए तो इस डिब्बे का स्क्रीनशॉट भेजें।' : REST[1], then: REST[2], go: { s: '.need-fix,[aria-invalid=true]' }, rule: -1 };
  }

  // ---- जगह ढूँढना ----
  function seen(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function all(css, root) { return Array.prototype.slice.call((root || document).querySelectorAll(css)); }
  function nameOf(el) { var l = el.closest('label'); return [el.getAttribute('aria-label') || '', el.placeholder || '', l ? l.textContent : '']; }
  function lineBox(n) {
    var rows = all('[data-testid=pb-line]').filter(seen);
    if (!rows.length) rows = all('[data-testid=pb-desk-row]').filter(seen);
    if (!rows[n - 1]) return null;
    var parts = [rows[n - 1]], x = rows[n - 1].nextElementSibling; // कंप्यूटर पर नया आइटम अगली पंक्ति में खुलता है
    while (x && x !== rows[n] && x.tagName === 'TR') { parts.push(x); x = x.nextElementSibling; }
    return parts;
  }
  // जो बटन अभी दबाया, उसी के फ़ॉर्म का खाना पहले; न मिले तो बाहर की तरफ़ बढ़ते जाना
  var pressed = null;
  window.addEventListener('click', function (ev) { var b = ev.target && ev.target.closest && ev.target.closest('button'); if (b && b.id !== 'tsc-err') pressed = b; }, true);
  function find(go) {
    if (!go || go.line || !pressed || !pressed.isConnected) return findIn(go, document);
    for (var box = pressed.parentElement; box && box !== document.body; box = box.parentElement) { var x = findIn(go, box); if (x && x !== pressed) return x; }
    return findIn(go, document);
  }
  function findIn(go, area) {
    if (!go) return null;
    var boxes = go.line ? lineBox(go.line) : [area];
    if (!boxes) return null;
    var i, k, list, hit;
    if (go.f) {
      list = [];
      boxes.forEach(function (b) { list = list.concat(all('input:not([type=hidden]):not([type=file]),select,textarea', b)); });
      list = list.filter(seen);
      if (go.tooLong) { hit = list.filter(function (e) { return go.f.test(e.getAttribute('aria-label') || '') && (e.value || '').trim().length > go.tooLong; })[0]; if (hit) return hit; }
      for (k = 0; k < 3; k++) for (i = 0; i < list.length; i++) if (go.f.test(nameOf(list[i])[k].trim())) return list[i];
    }
    if (go.s) {
      list = all(go.s, area);
      for (i = 0; i < list.length; i++) { hit = seen(list[i]) && list[i].type !== 'file' ? list[i] : list[i].closest('label,button,div'); if (seen(hit)) return hit; }
    }
    if (go.b) { hit = all('button,label.button,a.button', area).filter(function (b) { return seen(b) && !b.disabled && go.b.test(b.textContent); })[0]; if (hit) return hit; }
    return go.line ? boxes[0] : null;
  }

  // "मंज़ूरी बाकी" में अटका बिल: सिर्फ़ खोलना (देखें → सुधारें). कुछ सेव या मंज़ूर नहीं करता.
  var lastBill = '', told = 0;
  var fetch0 = window.fetch;
  window.fetch = function (u, init) {
    try { if (typeof u === 'string' && /^\/api\/pbills(\/update)?$/.test(u) && init && typeof init.body === 'string') lastBill = String(JSON.parse(init.body).billNo || '').trim(); } catch (e) { /* */ }
    var before = told, out = fetch0.apply(this, arguments);
    // बिल सेव रुका पर ऐप ने कुछ नहीं दिखाया (जैसे डबल बिल की सूची खाली आई) तो भी वजह बताना
    if (typeof u === 'string' && /^\/api\/pbills(\/update|\/revise)?$/.test(u) && init && init.method === 'POST') out.then(function (r) {
      if (r.ok || r.status === 401 || !r.clone) return;
      r.clone().json().then(function (j) {
        setTimeout(function () { if (j && j.error && told === before && !document.querySelector('[data-testid^="toast-"],[data-testid=pb-dup-modal],[data-testid=pb-oldfy-modal]')) show(j.error); }, 1800);
      }).catch(function () {});
    }).catch(function () {});
    return out;
  };
  function button(re, root) { return all('button', root).filter(function (b) { return seen(b) && re.test(b.textContent); })[0]; }
  function wait(test, done, left) { var x = test(); if (x) return done(x); if (left <= 0) return done(null); setTimeout(function () { wait(test, done, left - 1); }, 150); }
  function stuckRow() {
    var rows = all('[data-testid=pb-row]').filter(seen);
    var open = rows.filter(function (r) { return r.querySelector('[data-testid=pb-approve]'); });
    if (open.length === 1) return open[0];
    var same = lastBill ? rows.filter(function (r) { return r.textContent.indexOf(lastBill) >= 0; }) : [];
    return same.length === 1 ? same[0] : rows.length === 1 ? rows[0] : null;
  }
  function openStuck(done) {
    var row = stuckRow();
    if (!row) return done(all('[data-testid=pb-row]').filter(seen)[0] || null);
    if (!row.querySelector('[data-testid=pb-approve]')) { var v = button(/देखें/, row); if (v) v.click(); }
    wait(function () { return button(/सुधारें/, row); }, function (b) { if (!b) return done(row); b.click(); done('form'); }, 40);
  }

  // ---- डिब्बा (अलग shadow में, ताकि ऐप की css और पीली मदद इससे न टकराए) ----
  var host, root, cur = null, marked = null;
  var CSS = ':host{all:initial}*{box-sizing:border-box;font-family:system-ui,"Noto Sans Devanagari",sans-serif}' +
    '.box{position:fixed;left:10px;right:10px;bottom:12px;margin:auto;max-width:560px;max-height:calc(100% - 24px);overflow:auto;background:#7f1d1d;color:#fff;border:2px solid #fca5a5;border-radius:14px;padding:14px;box-shadow:0 10px 34px rgba(0,0,0,.45);z-index:2147483000}' +
    '.top{display:flex;gap:10px;align-items:flex-start}.what{flex:1;font-size:17px;font-weight:700;line-height:1.45}' +
    '.x{flex:none;width:44px;height:44px;border-radius:10px;border:1px solid #ffffff99;background:transparent;color:#fff;font-size:18px;cursor:pointer}' +
    '.row{margin-top:10px;background:#fff;color:#111827;border-radius:10px;padding:9px 12px;font-size:16px;line-height:1.5}.row b{display:block;font-size:13px;color:#7f1d1d}.row.ok b{color:#14532d}' +
    '.go{margin-top:12px;width:100%;min-height:50px;border:0;border-radius:10px;background:#fde047;color:#111827;font-size:17px;font-weight:700;cursor:pointer}' +
    '.raw{margin-top:9px;font-size:12px;color:#fecaca;word-break:break-word}' +
    '.bar{padding:10px 12px}.bar .what{font-size:15px}button:focus-visible{outline:3px solid #fff;outline-offset:2px}';
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function draw() {
    if (!host) {
      host = mk('div'); host.id = 'tsc-err'; root = host.attachShadow({ mode: 'open' });
      var st = mk('style'); st.textContent = CSS; root.appendChild(st);
      document.body.appendChild(host);
      var out = mk('style'); out.textContent = '[data-testid="toast-error"]{visibility:hidden!important}.tsc-here{outline:4px solid #b91c1c!important;outline-offset:3px!important;border-radius:6px}';
      document.head.appendChild(out);
    }
    while (root.childNodes.length > 1) root.removeChild(root.lastChild);
  }
  // डिब्बा नीचे के बटन (सेव) को न ढके: पन्ने के नीचे उतनी खाली जगह, ताकि ऊपर सरका सकें
  function room() { var b = root && root.querySelector('.box'), h = b ? b.offsetHeight + 24 : 0; document.body.style.paddingBottom = h ? h + 'px' : ''; document.documentElement.style.scrollPaddingBottom = h ? h + 'px' : ''; }
  function unmark() { if (marked) marked.classList.remove('tsc-here'); marked = null; }
  function closeToast() { var b = document.querySelector('[data-testid="toast-error"] button'); if (b) b.click(); }
  function clear() { cur = null; unmark(); if (root) { draw(); room(); } }
  function xBtn() { var x = mk('button', 'x', '✖'); x.type = 'button'; x.setAttribute('aria-label', 'यह संदेश बंद करें'); x.onclick = function () { clear(); closeToast(); }; return x; }
  function row(cls, h, t) { var r = mk('div', 'row ' + cls); r.appendChild(mk('b', '', h)); r.appendChild(document.createTextNode(t)); return r; }
  function show(msg) {
    told++;
    unmark(); draw();
    var e = cur = explain(msg), box = mk('div', 'box'), top = mk('div', 'top');
    box.setAttribute('role', 'alert'); box.setAttribute('data-testid', 'err-box');
    top.appendChild(mk('div', 'what', '⛔ ' + e.what)); top.appendChild(xBtn()); box.appendChild(top);
    box.appendChild(row('', 'क्या करें', e.act)); box.appendChild(row('ok', 'करने से क्या होगा', e.then));
    if (e.go && (find(e.go) || (e.go.fn && document.querySelector('[data-testid=pb-row],[data-testid=pb-tab-PENDING]')))) {
      var g = mk('button', 'go', '👉 वहाँ ले चलो'); g.type = 'button'; g.setAttribute('data-testid', 'err-go'); g.onclick = function () { travel(e); }; box.appendChild(g);
    }
    if (e.msg !== e.what) box.appendChild(mk('div', 'raw', 'ऐप का संदेश: ' + e.msg));
    root.appendChild(box); room();
  }
  function land(e, el) {
    draw(); closeToast(); unmark();
    if (el) {
      marked = el; el.classList.add('tsc-here');
      if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName)) el.focus({ preventScroll: true });
    }
    var bar = mk('div', 'box bar'), top = mk('div', 'top'); bar.setAttribute('role', 'status'); bar.setAttribute('data-testid', 'err-bar');
    top.appendChild(mk('div', 'what', (el ? '👆 लाल घेरे में ठीक करें: ' : '') + e.act)); top.appendChild(xBtn()); bar.appendChild(top); root.appendChild(bar); room();
    if (el) el.scrollIntoView({ block: 'center' });
  }
  // कंप्यूटर की तालिका में "नया आइटम" के खाने ▼ के अंदर हैं: ज़रूरत हो तो वही पंक्ति खोलना
  function field(go) { var x = find(go); return x && (!go.f || /^(INPUT|SELECT|TEXTAREA)$/.test(x.tagName)) ? x : null; }
  function reach(go, done) {
    var x = field(go); if (x) return done(x);
    if (!go.f) return done(find(go));
    var rows = go.line ? lineBox(go.line) || [] : all('[data-testid=pb-desk-row]').filter(seen);
    rows.forEach(function (r) { var b = r.querySelector('button[title^="पूरा खोलें"]'); if (b && b.textContent.indexOf('▼') >= 0) b.click(); });
    wait(function () { return field(go); }, function (y) { done(y || find(go)); }, rows.length ? 10 : 0);
  }
  function travel(e) {
    var go = e.go, plain = { f: go.f, tooLong: go.tooLong };
    if (!go.fn) return reach(go, function (x) { land(e, x); });
    if (field(plain)) return land(e, field(plain));
    go.fn(function (r) {
      if (r !== 'form') return land(e, r);
      wait(function () { return all('[data-testid=pb-line],[data-testid=pb-desk-row]').filter(seen)[0]; }, function () { reach(plain, function (x) { land(e, x); }); }, 40);
    });
  }

  // ऐप का लाल डिब्बा दिखे तो हमारा; हरा (काम हो गया) दिखे तो हमारा बंद
  var shown = '', shownEl = null;
  function textOf(t) { var s = t.querySelector('span'); return (s ? s.textContent : t.textContent.replace(/^[⛔\s]+|[✖✕\s]+$/g, '')).trim(); }
  function look() {
    var t = document.querySelector('[data-testid="toast-error"]');
    if (!t) { shown = ''; shownEl = null; if (cur && document.querySelector('[data-testid="toast-success"]')) clear(); return; }
    var m = textOf(t);
    if (m && (m !== shown || t !== shownEl)) { shown = m; shownEl = t; show(m); }
  }
  // सेव से पहले ही बताना: नए आइटम का नाम / कोड बहुत लंबा
  function tooLong() {
    var bad = null;
    all('input').some(function (i) {
      var a = i.getAttribute('aria-label'), n = (i.value || '').trim().length;
      if (a === 'नया नाम' && n > NAME_MAX) bad = 'नए आइटम का नाम ' + n + ' अक्षर';
      else if (a === 'नया कोड' && n > CODE_MAX) bad = 'नए आइटम का कोड ' + n + ' अक्षर';
      return !!bad;
    });
    return bad;
  }
  function start() {
    new MutationObserver(look).observe(document.body, { childList: true, subtree: true, characterData: true });
    look();
    window.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest && ev.target.closest('[data-testid=pb-save]'); if (!b) return;
      var bad = tooLong(); if (bad) { ev.preventDefault(); ev.stopImmediatePropagation(); show(bad); }
    }, true);
    document.addEventListener('change', function (ev) {
      var a = ev.target && ev.target.getAttribute && ev.target.getAttribute('aria-label');
      if ((a === 'नया नाम' || a === 'नया कोड') && tooLong()) show(tooLong());
    }, true);
  }
  window.TSC_EXPLAIN = explain;
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
