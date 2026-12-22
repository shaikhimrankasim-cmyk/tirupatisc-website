// TSC slip matcher: turns AI-read slip lines {item,size,cat,qty,unit} into catalogue rows.
// Works in browser (window.TSCMatch) and in node (module.exports).
(function (G) {
  const FR = { '½': .5, '¼': .25, '¾': .75 };
  const IN_MM = { '0.5': 15, '0.75': 20, '1': 25, '1.25': 32, '1.5': 40, '2': 50, '2.5': 65, '3': 80, '4': 100, '6': 150 };      // CPVC/uPVC nominal
  const SWR_MM = { '1.25': 40, '1.5': 50, '2': 63, '2.5': 75, '3': 75, '4': 110, '5': 125, '6': 160, '8': 200 };              // SWR / pressure OD
  const num = s => { s = String(s).trim(); const m = s.match(/^(\d+)?\s*([½¼¾])$/); if (m) return (+(m[1] || 0)) + FR[m[2]];
    const f = s.match(/^(\d+)\s*\/\s*(\d+)$/); if (f) return +f[1] / +f[2];
    const g = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/); if (g) return +g[1] + +g[2] / +g[3];
    return parseFloat(s); };
  // "1 1/4", "11/4" (slip shorthand for 1¼), "3/4", "314" (=3/4), "1x3/4", "110x75", "25mm"
  function parseSize(raw) {
    let s = String(raw || '').toLowerCase().replace(/litres?|liters?|ltrs?|lit|lt|लीटर|ml/g, ' ').replace(/inch|इंच|इंची|"|”|“|″|''/g, ' ').replace(/×|\*/g, 'x').replace(/\s+/g, ' ').trim();
    s = s.replace(/\b11\/2\b/g, '1 1/2').replace(/\b11\/4\b/g, '1 1/4').replace(/\b21\/2\b/g, '2 1/2').replace(/\b314\b/g, '3/4').replace(/\b112\b/g, '1/2').replace(/\b1114\b/g, '1 1/4');
    const mm = /mm/.test(s);
    const parts = s.replace(/mm/g, '').split(/\s*x\s*/).map(p => p.trim()).filter(Boolean).map(num).filter(v => !isNaN(v));
    return { parts, mm: mm || parts.some(v => v >= 15) };
  }
  // row size like "20 / ¾", "110x75 / 4x2½", "110 mm, 3 MTR S/S", "75 mm (2½"), 3 m", "160 mm, 6 m"
  function rowSize(sz) {
    const s = String(sz || '');
    let mmPart = [], inPart = [];
    const a = s.match(/^\s*([\dXx×.\s]+?)\s*\/\s*([^,]+)/);
    if (a) { mmPart = a[1].split(/[Xx×]/).map(v => parseFloat(v)).filter(v => !isNaN(v)); inPart = a[2].split(/[Xx×]/).map(v => num(v.replace(/\(.*?\)|[a-zA-Z"]/g, '').trim())).filter(v => !isNaN(v)); }
    const b = s.match(/^\s*(\d+)\s*mm/); if (b) mmPart = [+b[1]];
    const c = s.match(/\((\d*\s*[½¼¾]?)"\)/); if (c) inPart = [num(c[1])];
    return { mmPart, inPart };
  }
  const near = (a, b) => Math.abs(a - b) < 0.01;
  function sizeScore(req, row, cat) {
    if (!req.parts.length) return 0;
    if (cat === 'SWR' && !req.parts.some(v => v >= 10)) req = { parts: req.parts.map(v => near(v, 3) ? 2.5 : v), mm: false };  // shop rule: 3" SWR = 75 mm
    const lt = String(row).match(/^(\d+)\s*L\b/); if (lt) return req.parts.length === 1 && near(req.parts[0], +lt[1]) ? 10 : -6;
    const r = rowSize(row);
    const n = req.parts.length;
    const okArr = (want, have) => have.length === want.length && want.every((v, i) => near(v, have[i]));
    if (req.mm && req.parts.every(v => v >= 10)) { if (okArr(req.parts, r.mmPart.slice(0, n)) && r.mmPart.length === n) return 10; if (r.mmPart.length >= 1 && near(req.parts[0], r.mmPart[0]) && n === 1) return 6; }
    if (okArr(req.parts, r.inPart) ) return 10;
    const red = a => a.length === 3 && near(a[0], a[1]) ? [a[0], a[2]] : a;
    if (n === 2 && (okArr(req.parts, red(r.inPart)) || okArr(req.parts, red(r.mmPart)))) return 10;
    if (n === 2 && (okArr(req.parts, r.inPart.slice().reverse()) || okArr(req.parts, r.mmPart.slice().reverse()))) return 9;
    if (n === 1 && r.inPart.length === 1 && near(req.parts[0], r.inPart[0])) return 10;
    // inch request vs mm-only rows (SWR pipes "110 mm, 3 MTR")
    if (!r.inPart.length && r.mmPart.length) { const t = req.parts.map(v => SWR_MM[String(v)] || IN_MM[String(v)]); if (t.every((v, i) => v && near(v, r.mmPart[i] || -1)) && r.mmPart.length >= n) return 9; }
    if (n === 1 && ((r.inPart[0] && near(req.parts[0], r.inPart[0])) || (r.mmPart[0] && near(req.parts[0], r.mmPart[0])))) return 5;
    return -6;
  }
  // item vocabulary -> name rules
  const RULES = [
    [/door\s*tee|tee\s*door|डोर\s*टी/, n => /Tee with Door/.test(n) && !/Reducing|Swept|Double/.test(n)],
    [/door\s*bend|bend\s*door|डोर\s*बेंड|elbow\s*with\s*door/, n => /Elbow with Door|Bend with Door/.test(n)],
    [/reduc(er|ing)\s*tee|\br\.\s*tee|\brtee\b/, n => /Reducing Tee/.test(n) && !/Door/.test(n)],
    [/cross/, n => /Cross Tee/.test(n)],
    [/single\s*y|^y$|\by\b|वाय/, n => /Single Y/.test(n) && !/Door/.test(n)],
    [/45/, n => /45°/.test(n)],
    [/br(ass)?\.?\s*elbow|पीतल.*एल्बो/, n => /Brass Elbow/.test(n)],
    [/br(ass)?\.?\s*tee/, n => /Brass Tee/.test(n)],
    [/(br(ass)?\.?|metal)\s*fta/, n => /Brass FTA/.test(n)],
    [/(br(ass)?\.?|metal)\s*mta/, n => /Brass MTA/.test(n)],
    [/fta/, n => /Plastic FTA/.test(n)],
    [/mta/, n => /Plastic MTA/.test(n)],
    [/tee|टी/, n => ((/(^|\s)Tee$/.test(n) || /Equal Tee$/.test(n)) && !/Double|Swept|Brass|Cross|Reducing/.test(n))],
    [/shoe|long\s*bend/, n => /Long Bend/.test(n)],
    [/step\s*over|क्रॉस\s*ओवर/, n => /Step Over/.test(n)],
    [/reduc|रिड्यू/, n => /Reducer|Reducing (Coupler|Bush)|Bush$/.test(n)],
    [/elbow|एल्बो|कोहनी/, (n, rc) => rc === 'SWR' ? /(^|\s)Bend$/.test(n) && !/45°/.test(n) : (/Elbow 90°|(^|\s)Elbow$/.test(n) && !/Brass|Reducing/.test(n))],
    [/bend|बेंड/, n => /(^|\s)Bend$/.test(n) && !/45°/.test(n)],
    [/coupl|socket(?!\s*plug)|सॉकेट|कपल/, n => /Coupler$/.test(n) && !/Repair|Reduc/.test(n)],
    [/end\s*(cap|plug)|ढक्कन|कैप/, n => /End Cap|Socket Plug|End Plug/.test(n)],
    [/clamp|clip|patra|patti|पत्रा|पट्टी/, n => /Metal Clamp|Pipe Clip/.test(n)],
    [/union/, n => /^Union$/.test(n)],
    [/ball\s*valve|बॉल/, n => /Ball Valve/.test(n)],
    [/tank\s*nipple|टंकी\s*निप/, n => /^Tank Nipple/.test(n)],
    [/nahani|नानी|नहानी/, n => /Nahani/.test(n)],
    [/floor\s*trap|multi/, n => /Floor Trap|Multifloor/.test(n)],
    [/gully/, n => /Gully/.test(n)],
    [/solvent|solution|सॉल्वेंट|cement/, n => /Solvent/.test(n)],
    [/tank|टंकी|टैंक/, n => /Water Tank/.test(n)],
    [/pipe|पाइप/, n => /Pipe$|Pipe\s|Pipe \(|Plumbing Pipe/.test(n) && !/Clip|Cleaning/.test(n)],
  ];
  const DEF_PIPE = { CPVC: /CPVC SDR 11 Pipe 3 m/, uPVC: /uPVC SCH 40 Pipe 3 m/, SWR: /SWR (Pushfit|Solfit) Type B Pipe/ };
  function catOf(line) {
    const t = (line.cat + ' ' + line.item + ' ' + line.text).toLowerCase();
    if (/cpvc|सीपीवीसी/.test(t)) return 'CPVC';
    if (/swr|एसडब्ल्यूआर/.test(t)) return 'SWR';
    if (/upvc|यूपीवीसी/.test(t)) return 'uPVC';
    if (/solvent|सॉल्वेंट/.test(t)) return 'Solvent';
    if (/\bpvc\b/.test(t)) return 'PVC';
    return line.cat || '';
  }
  function match(line, rows, lim = 4) {
    let text = (line.item + ' ' + line.text).toLowerCase();
    const cat = catOf(line);
    const req = parseSize(line.size || '');
    if (req.parts.length >= 2 && /tee|टी/.test(text) && !/door|reduc/.test(text)) text = 'reducing tee ' + text;
    if (req.parts.length < 2 && /tee|टी|elbow|bend|coupl|socket|bush/.test(text)) text = text.replace(/reduc\w*\s*/g, '');  // plain item unless two sizes are written
    const rule = RULES.find(([re]) => re.test(text));
    const out = [];
    rows.forEach((r, i) => {
      const [rc, name, size] = r;
      let sc = 0;
      if (rule) { if (!rule[1](name, rc)) return; sc += 10; } else return;
      if (rc === 'Solvent' && /solvent|solution|cement/.test(text)) sc += 8;
      else if (cat === 'CPVC' || cat === 'uPVC' || cat === 'SWR' || cat === 'Solvent') sc += rc === cat ? 8 : (cat === 'SWR' && /Silent|Underground/.test(rc) ? -2 : -12);
      if (cat === 'PVC') sc += rc === 'uPVC' || /Pressure/.test(rc) ? 4 : -8;
      const big = req.parts.length && req.parts[0] >= 2.5 && req.parts[0] < 15;
      if (!cat && big) sc += rc === 'SWR' ? 8 : -4;
      sc += sizeScore(req, size, rc);
      if (/pipe/.test(text) && DEF_PIPE[rc] && DEF_PIPE[rc].test(name)) sc += 3;
      if (rc === 'SWR' && /Pipe/.test(name) && /3 MTR S\/S/.test(size)) sc += 2;
      if (rc === 'SWR' && new RegExp(api.swrDefault).test(name)) sc += 2;
      out.push([sc, i]);
    });
    out.sort((a, b) => b[0] - a[0]);
    const top = out.slice(0, lim);
    const ok = top.length && top[0][0] >= 22 && (top.length < 2 || top[0][0] > top[1][0] || rows[top[0][1]][4] === rows[top[1][1]][4]);
    return { best: top.length ? top[0][1] : -1, alts: top.map(t => t[1]), sure: !!ok, score: top.length ? top[0][0] : 0 };
  }
  const FAM = [
    [/door\s*(tee|bend)|tee|टी|\by\b|वाय/, /Tee|\bY\b/],
    [/elbow|bend|एल्बो|बेंड|45|shoe/, /Elbow|Bend/],
    [/coupl|socket(?!\s*plug)|सॉकेट|union/, /Coupler|Union/],
    [/reduc|bush/, /Reduc|Bush/],
    [/end\s*(cap|plug)|cap|plug|ढक्कन/, /Cap|Plug/],
    [/clamp|clip|patra|patti|पत्रा|पट्टी/, /Clamp|Clip/],
    [/valve|बॉल/, /Valve/],
    [/trap|nahani|नानी|नहानी|jali/, /Trap|Jali/],
    [/mta|fta|adaptor|adapter|nipple/, /MTA|FTA|Nipple/],
    [/tank|टंकी|टैंक/, /Tank/],
    [/solvent|सॉल्वेंट|primer|cement/, /Solvent|Primer/],
    [/pipe|पाइप/, /Pipe/],
  ];
  const ORDER = ['CPVC', 'uPVC', 'SWR', 'Silent', 'Underground Drainage', 'Foamcore', 'Pressure (Agri)', 'Column Pipe', 'Casing Pipe', 'Rainwater', 'Water Tank', 'Solvent', 'Lubricant'];
  // all catalogue rows of the same kind (all tees, all pipes ...) and all rows of the same size
  function options(line, rows, best) {
    const t = ((line.item || '') + ' ' + (line.text || '')).toLowerCase();
    let f = FAM.find(([re]) => re.test(t));
    if (!f && rows[best]) f = FAM.find(([, nr]) => nr.test(rows[best][1]));
    const fam = [], same = [];
    const req = parseSize(line.size || '');
    rows.forEach((r, i) => {
      if (f && f[1].test(r[1]) && !(f[1].source === 'Pipe' && /Clip|Cleaning/.test(r[1]))) fam.push(i);
      if (req.parts.length && sizeScore(req, r[2], r[0]) >= 9) same.push(i);
    });
    const cat = catOf({ cat: line.cat || '', item: line.item || '', text: line.text || '' });
    const key = i => { const c = rows[i][0]; return [c === cat ? -1 : ORDER.indexOf(c), rows[i][1], rowSize(rows[i][2]).mmPart[0] || 0]; };
    const cmp = (a, b) => { const x = key(a), y = key(b); return x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0) || x[2] - y[2]; };
    return { fam: fam.sort(cmp), same: same.sort(cmp) };
  }
  const api = { match, options, parseSize, rowSize, swrDefault: 'Pushfit' };
  if (typeof module !== 'undefined') module.exports = api; else G.TSCMatch = api;
})(this);
