// Öne çıkan özellikler: ürünün gerçek özelliklerinden (products.attrs) kısa değerliler seçilir. Hiçbir değer uydurulmaz; özellik yoksa liste
// boştur. Saf modül.
const PRIORITY = [
  'Güç', 'Maksimum güç', 'Motor gücü', 'Motor tipi', 'Batarya', 'Akü', 'Voltaj', 'Gerilim', 'Hız', 'Maksimum hız', 'Derinlik', 'Maksimum derinlik',
  'Ekran', 'Ekran boyutu', 'Kapasite', 'Debi', 'Çap', 'Boy', 'Uzunluk', 'Genişlik', 'Malzeme', 'Hacim', 'Taşıma kapasitesi', 'Kişi sayısı', 'Beden',
  'Şaft boyu', 'Marş', 'Kumanda', 'Ağırlık', 'Yakıt', 'Yakıt sistemi', 'Silindir hacmi', 'Renk',
];
const SKIP = /^(marka|model|model kodu|ürün kodu|kod|barkod|gtin|mpn|menşei|garanti)$/;
const norm = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
const RANK = new Map(PRIORITY.map((k, i) => [norm(k), i])); // toLocaleLowerCase pahalıdır: bir kez hesaplanır
const valueOf = (v) => [].concat(v ?? []).map((x) => String(x ?? '').trim()).filter(Boolean).join(', ');

/** → [{ k, v }] en çok `max`; önce bilinen önemli özellikler, sonra kaynaktaki sıra. */
export function specBadges(attrs, max = 6, maxLen = 26) {
  const all = Object.entries(attrs && typeof attrs === 'object' && !Array.isArray(attrs) ? attrs : {})
    .map(([k, v]) => ({ k: String(k).trim(), v: valueOf(v) }))
    .filter((x) => x.k && x.v && x.v.length <= maxLen && !SKIP.test(norm(x.k)));
  // "Güç" (Hp) varken aynı bilginin kW karşılığı ayrıca öne çıkarılmaz (teknik tabloda durur).
  const list = all.some((x) => norm(x.k) === 'güç') ? all.filter((x) => norm(x.k) !== 'maksimum güç') : all;
  const rank = (x) => RANK.get(norm(x.k)) ?? PRIORITY.length;
  return list.map((x, i) => ({ ...x, i, r: rank(x) })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, max).map(({ k, v }) => ({ k, v }));
}

/** En çok `max` özelliğin değerleri: "6 Hp, 4 zamanlı, Uzun (L)". */
export const specLine = (attrs, max = 3) => specBadges(attrs, max, 22).map((x) => x.v).join(', ');

// Kart notu: yalnız tek başına okununca anlaşılan özellikler. [özellik adı, birimsiz sayıya eklenecek söz, dolu değere eklenecek söz]
const NOTE = [
  [/^güç$/], [/^motor gücü$/], [/^motor tipi$/], [/^batarya$/], [/^(boy|uzunluk) \(cm\)$/, ' cm'], [/^boy$/, null, null, /\d (m|cm)$/],
  [/^ağırlık$/, null, null, /\d ?kg$/i], [/^ağırlık \(kg\)$/, ' kg'], [/^(maksimum )?kişi( sayısı)?$/, ' kişi'], [/^en yüksek hız$/], [/^derinlik sınırı$/, null, ' derinlik'],
  [/^kapasite$/, null, null, /\d ?(l|lt|litre)$/i], [/^hacim$/, null, null, /\d ?(l|lt|litre)$/i], [/^hacim \(l\)$/, ' L'], [/^ekran (ebadı|boyutu)$/, null, ' ekran'], [/^şaft boyu$/, null, ' şaft'],
];
const NUM = /^\d+([.,]\d+)?(\+\d+)?$/;
// Kaynakta yalnız harfle yazılan şaft boyu ("L (527 mm)") kartta sözcükle yazılır.
const SHAFT_WORD = { s: 'kısa', l: 'uzun', x: 'ekstra uzun', u: 'ultra uzun' };
/** Ana sayfa kartının notu: 2-3 anlamlı özellik ("2,90 m, 39 kg, 4 kişi"); ölçü dizisi, açı, desibel, akım gibi değerler yazılmaz. İkiden azsa ''. */
export function cardNote(attrs, max = 3) {
  const all = Object.entries(attrs && typeof attrs === 'object' && !Array.isArray(attrs) ? attrs : {}).map(([k, v]) => [norm(k), valueOf(v)]);
  const out = [];
  for (const [re, unit, word, must] of NOTE) {
    let v = all.find(([k]) => re.test(k))?.[1];
    if (!v || out.length >= max) continue;
    if (/şaft/.test(re.source)) { v = v.replace(/\s*\([^)]*\)/g, '').toLocaleLowerCase('tr-TR'); v = SHAFT_WORD[v] || v; }
    if (/ekran/.test(re.source)) v = v.split('/')[0].trim();
    if (unit) v = NUM.test(v) ? v + unit : '';
    else if (NUM.test(v)) v = '';
    if (!v || v.length > 22 || (must && !must.test(v)) || /\d\s*[x×]\s*\d|\d-\d+-|°|\bdb\b|@|[;,] /i.test(v) || (/şaft/.test(re.source) && /\d/.test(v))) continue;
    out.push((word ? v + word : v).replace(/(\d) (?=\S)/g, '$1\u00a0'));
  }
  return out.length > 1 ? out.join(', ') : '';
}

// ---------------------------------------------------------------------------------------------------------------------
// Kategori listesi: satırdaki simgeli özellik kutusu (listSpecs, mergeFamily) ve özellik süzgeçleri (buildFacets, facetCounts).

/** Adres ve süzgeç anahtarı: "Şaft boyu" → "saft-boyu". */
export const specSlug = (s) => norm(s).replace(/[çğıöşüâîûø]/g, (c) => 'cgiosuaiuo'['çğıöşüâîûø'.indexOf(c)]).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const FIRST_NUM = /-?\d+(?:\.\d{3})*(?:,\d+)?/;
const numOf = (v) => { const m = FIRST_NUM.exec(String(v)); return m ? Number(m[0].replace(/\./g, '').replace(',', '.')) : NaN; };
const weigh = (l) => numOf(l) / (/\d g$/.test(l) ? 1000 : 1); // "890 g", "1,1 kg"den önce gelir
const ONE_NUM = /^(\d+(?:\.\d{3})*(?:,\d+)?)( ?[^\d\s].*)?$/;

/**
 * Aynı ürünün çeşitleri tek satırda gösterilirken özellikler: hepsinde aynı olan değer aynen, farklı olanlar kısa liste ("12 V / 24 V"),
 * aynı birimli sayılarsa aralık ("10 – 40 mm"), değilse "5 seçenek". Çeşitlerin birinde bile yoksa yazılmaz.
 */
export function mergeFamily(list, maxLen = 40) {
  const sets = list.map((a) => (a && typeof a === 'object' && !Array.isArray(a) ? a : {}));
  if (sets.length < 2) return sets[0] || {};
  const out = {};
  for (const k of Object.keys(sets[0])) {
    const vals = sets.map((a) => valueOf(a[k]));
    if (vals.some((v) => !v)) continue;
    const uniq = [...new Set(vals)];
    if (uniq.length > 1 && SKIP.test(norm(k))) continue;
    const nums = uniq.map((v) => ONE_NUM.exec(v));
    const unit = nums[0]?.[2] || '';
    if (uniq.length === 1) out[k] = uniq[0];
    else if (!/renk|kod/.test(norm(k)) && nums.every((m) => m && (m[2] || '') === unit) && uniq.length > 2) {
      const s = uniq.map((v, i) => [numOf(v), nums[i][1]]).sort((a, b) => a[0] - b[0]);
      out[k] = `${s[0][1]} – ${s[s.length - 1][1]}${unit}`;
    } else if (uniq.length === 2 && nums.every(Boolean) && uniq.join(' / ').length <= maxLen) out[k] = uniq.sort((a, b) => numOf(a) - numOf(b)).join(' / ');
    else out[k] = uniq.length <= 3 && uniq.join(' / ').length <= maxLen ? uniq.join(' / ') : `${uniq.length} seçenek`;
  }
  return out;
}

/** Liste satırının özellikleri: [[özellik adı, değer]], en çok `max`. Marka, model ve kod ayrı gösterilir. */
export const listSpecs = (attrs, max = 12, maxLen = 44) => specBadges(attrs, max, maxLen).map(({ k, v }) => [k, v]);

const HP = [[5, '5 hp ve altı'], [10, '5 – 10 hp'], [30, '10 – 30 hp'], [100, '30 – 100 hp'], [200, '100 – 200 hp'], [Infinity, '200 hp üzeri']];
function hpBucket(v) {
  const m = /(\d+(?:\.\d{3})*(?:,\d+)?) ?(hp|bg|kw)\b/i.exec(v);
  if (!m) return [];
  const n = numOf(m[1]) * (/kw/i.test(m[2]) ? 1.341 : 1);
  return [HP.find(([max]) => n <= max)[1]];
}
// Akü ve Güneş Enerjisi: panel ve cihaz gücü watt ile seçilir (hp değil).
const WATT = [[100, '100 W ve altı'], [500, '100 – 500 W'], [1000, '500 – 1.000 W'], [3000, '1 – 3 kW'], [10000, '3 – 10 kW'], [30000, '10 – 30 kW'], [Infinity, '30 kW üzeri']];
function wattBucket(v) {
  const m = /(\d+(?:\.\d{3})*(?:,\d+)?) ?(kw|w)\b/i.exec(v);
  if (!m) return [];
  const n = numOf(m[1]) * (/kw/i.test(m[2]) ? 1000 : 1);
  return [WATT.find(([max]) => n <= max)[1]];
}
const VOLTS = [12, 24, 36, 48, 110, 230, 400];
function voltBucket(v) {
  const s = v.replace(/multivolt|nominal|™/gi, '');
  const range = /(\d+(?:,\d+)?) ?(?:v ?)?[-–~] ?(\d+(?:,\d+)?)/i.exec(s);
  if (range) return VOLTS.slice(0, 4).filter((x) => x >= numOf(range[1]) && x <= numOf(range[2])).map((x) => `${x} V`);
  return [...new Set((s.split('(')[0].match(/\d+(?:,\d+)?/g) || []).map((x) => (x === '220' ? 230 : numOf(x))).filter((x) => VOLTS.includes(x)))].map((x) => (x === 230 ? '220 – 230 V' : `${x} V`));
}
function shaftBucket(v) {
  return [...new Set(v.split(/[/,]/).map((x) => x.trim()).map((x) => (/^ekstra kısa/i.test(x) ? 'Ekstra kısa' : /^(kısa|S\b)/i.test(x) ? 'Kısa (S)' : /^(uzun|L\b)/i.test(x) ? 'Uzun (L)' : /^(ekstra uzun|X\b)/i.test(x) ? 'Ekstra uzun (X)' : /^(ultra uzun|XX\b|U\b)/i.test(x) ? 'Ultra uzun' : '')).filter(Boolean))];
}
const cap = (s) => (s ? s[0].toLocaleUpperCase('tr-TR') + s.slice(1) : s);
const plain = (v) => [cap(v.replace(/\s*\([^)]*\)\s*$/, '').replace(/^yaklaşık /i, '').trim())].filter((x) => x && x.length <= 34);
// Aynı anlama gelen özellikler tek süzgeçte toplanır. [süzgeç adı, özellik adları, değer → süzgeç seçenekleri]
const FACETS = [
  ['Güç', /^(güç|motor gücü)$/, hpBucket],
  ['Voltaj', /^(volt|voltaj|çalışma voltajı|gerilim|nominal voltajı|giriş voltajı)$/, voltBucket],
  ['Şaft boyu', /^şaft boyu$/, shaftBucket],
  ['Motor tipi', /^motor tipi$/, (v) => (/zamanlı/.test(v) ? plain(v) : [])],
  ['Kumanda', /^kumanda$/, (v) => (/^yeke/i.test(v) ? ['Yekeli'] : /uzaktan/i.test(v) ? ['Uzaktan kumandalı'] : /elektronik/i.test(v) ? ['Elektronik kumandalı'] : plain(v))],
  ['Renk', /^renk$/, (v) => (/^[a-zçğıöşü]/i.test(v) && !/\d/.test(v.replace(/\(.*\)/, '')) ? plain(v) : [])],
  ['Malzeme', /^(malzeme|materyal)$/, plain],
  ['Kişi sayısı', /^(maksimum )?kişi( sayısı)?$/, (v) => (/^\d+(\+\d+)?$/.test(v) ? [`${v} kişi`] : plain(v))],
  ['Beden', /^beden$/, (v) => plain({ small: 'S', medium: 'M', large: 'L', 'x-large': 'XL', 'x large': 'XL', 'xx-large': 'XXL', 'xx large': 'XXL' }[v.toLowerCase()] || v)],
];
// Süzgeç olmayacak özellikler: kimlik bilgisi ve yalnız çizimle anlaşılan ölçü harfleri (A (mm), L, Ø D…).
const NO_FACET = /^(marka|model|model kodu|ürün kodu|kod|barkod|gtin|mpn|menşei|garanti|yakıt|_|ø d.*|[a-zç]\d?( \(.*\))?|ebat.*|ölçü.*|içten içe|dıştan dışa|finisyon|npt.*|ambalaj|paket.*|uygun hatch.*|jeneratör)$/;
const FACET_BOOST = /^(güç|voltaj|şaft boyu|motor tipi|marş|kumanda|derinlik sınırı|en yüksek hız|batarya|beden|boy|kapasite|kişi|renk|malzeme|çalışma yükü|kırılma yükü|uygun tekne boyu)$/;

// Birimi yazılmamış değer birimli eşine katılır ("8" → "8 mm"); çok sayıda farklı sayı varsa değerler 5 aralığa toplanır.
function tidyOptions(f) {
  const move = (from, id, label) => {
    const o = f.opts.get(id) || f.opts.set(id, { label, set: new Set() }).get(id);
    for (const x of f.opts.get(from).set) o.set.add(x);
    f.opts.delete(from);
  };
  const map = new Map();
  for (const [id, o] of [...f.opts]) {
    const twin = NUM.test(o.label) && [...f.opts].find(([, x]) => x.label.startsWith(`${o.label} `) && /^[a-zµ²³/]+$/i.test(x.label.slice(o.label.length + 1)));
    if (twin) { map.set(id, twin[0]); move(id, twin[0]); }
  }
  if (f.opts.size > 10) {
    const vals = [...f.opts].map(([id, o]) => { const m = ONE_NUM.exec(o.label); return m && /^ (kg|g|cm|mm|m|l|w|a|wh|lb|hp|kw)$/i.test(m[2] || '') ? { id, n: numOf(o.label), unit: m[2].trim(), w: o.set.size } : { id, n: NaN, unit: '', w: o.set.size }; });
    const byUnit = new Map();
    vals.forEach((v) => v.unit && byUnit.set(v.unit, (byUnit.get(v.unit) || 0) + v.w));
    const [unit, w] = [...byUnit].sort((a, b) => b[1] - a[1])[0] || ['', 0];
    const total = vals.reduce((t, v) => t + v.w, 0);
    if (w >= total * 0.75) {
      const list = vals.filter((v) => v.unit === unit).sort((a, b) => a.n - b.n);
      const nice = (n) => { const p = 10 ** Math.floor(Math.log10(n)); const x = n / p; return Number(([1, 1.5, 2, 3, 4, 5, 6, 8, 10].reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)) * p).toPrecision(3)); };
      const cuts = [];
      let sum = 0;
      for (const v of list) { sum += v.w; if (cuts.length < 4 && sum >= (w * (cuts.length + 1)) / 5 && v.n > 0) { const c = nice(v.n); if (!cuts.length || c > cuts[cuts.length - 1]) cuts.push(c); } }
      const t = (n) => new Intl.NumberFormat('tr-TR').format(n);
      const labels = [`${t(cuts[0])} ${unit} ve altı`, ...cuts.slice(1).map((c, i) => `${t(cuts[i])} – ${t(c)} ${unit}`), `${t(cuts[cuts.length - 1])} ${unit} üzeri`];
      if (cuts.length > 1) {
        f.ranged = labels;
        const old = new Map(f.opts);
        f.opts.clear();
        for (const v of vals) {
          if (v.unit !== unit) { map.set(v.id, null); continue; }
          const i = cuts.findIndex((c) => v.n <= c);
          const label = labels[i < 0 ? labels.length - 1 : i];
          const id = specSlug(label);
          map.set(v.id, id);
          const o = f.opts.get(id) || f.opts.set(id, { label, set: new Set() }).get(id);
          for (const x of old.get(v.id).set) o.set.add(x);
        }
      }
    }
  }
  if (!map.size) return;
  const to = (x) => { const y = map.has(x) ? map.get(x) : x; return y !== x && y && map.has(y) ? to(y) : y; };
  for (const [pid, ids] of f.by) {
    const next = [...new Set(ids.map(to).filter(Boolean))];
    if (next.length) f.by.set(pid, next); else f.by.delete(pid);
  }
}

/**
 * Kategorinin özellik süzgeçleri: veride en çok dolu ve ayırt edici en çok `max` özellik. watt: güç süzgeci W / kW aralıklarıyla.
 * rows: [{ id, family, attrs }] → [{ key, name, options: [{ id, label }], by: Map(ürün kimliği → seçenek kimlikleri) }]
 */
export function buildFacets(rows, max = 4, { watt = false } = {}) {
  const found = new Map(); // ad → { by, fams: Map(seçenek → { label, set }), all: Set }
  const families = new Set(rows.map((r) => r.family)).size;
  const defs = new Map(); // özellik adı → [ad, çevirici] | null
  for (const r of rows) {
    for (const [k, raw] of Object.entries(r.attrs && typeof r.attrs === 'object' && !Array.isArray(r.attrs) ? r.attrs : {})) {
      if (!defs.has(k)) {
        const n = norm(k);
        const f = FACETS.find(([, re]) => re.test(n));
        const u = /^(.+) \((kg|g|cm|mm|m|L|W)\)$/.exec(String(k).trim()); // "Kırılma Yükü (kg)": "1.000" → "Kırılma Yükü": "1.000 kg"
        defs.set(k, NO_FACET.test(n) ? null : f ? [f[0], watt && f[0] === 'Güç' ? wattBucket : f[2]] : u ? [u[1], (v) => plain(NUM.test(v.replace(/\./g, '')) ? `${v} ${u[2]}` : v)] : [String(k).trim(), plain]);
      }
      const d = defs.get(k);
      if (!d) continue;
      const [name, conv] = d;
      for (const v of [].concat(raw ?? []).map((x) => String(x ?? '').trim()).filter(Boolean)) {
        for (const label of conv(v)) {
          const id = specSlug(label);
          if (!id) continue;
          const f = found.get(name) || found.set(name, { by: new Map(), opts: new Map(), all: new Set() }).get(name);
          const o = f.opts.get(id) || f.opts.set(id, { label, set: new Set() }).get(id);
          o.set.add(r.family);
          f.all.add(r.family);
          const own = f.by.get(r.id) || f.by.set(r.id, []).get(r.id);
          if (!own.includes(id)) own.push(id);
        }
      }
    }
  }
  const out = [];
  for (const [name, f] of found) {
    tidyOptions(f);
    const n = f.opts.size;
    const cover = f.all.size;
    const biggest = Math.max(...[...f.opts.values()].map((o) => o.set.size));
    // Tek değerli, her üründe aynı ya da neredeyse her üründe başka olan özellik ayırt etmez.
    if (n < 2 || n > 40 || cover < Math.max(4, families * (families > 60 ? 0.07 : 0.05)) || cover / n < 1.3 || biggest > families * 0.97) continue;
    out.push({ name, f, score: (cover / families) * (FACET_BOOST.test(norm(name)) ? 1.6 : 1) * Math.min(1, cover / n / 3) });
  }
  return out.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'tr')).slice(0, max).map(({ name, f }) => {
    const options = [...f.opts].map(([id, o]) => ({ id, label: o.label, n: o.set.size }));
    const hp = (watt ? WATT : HP).map((x) => x[1]);
    const shaft = ['Ekstra kısa', 'Kısa (S)', 'Uzun (L)', 'Ekstra uzun (X)', 'Ultra uzun'];
    const order = name === 'Güç' ? hp : name === 'Şaft boyu' ? shaft : null;
    const numeric = options.every((o) => /^\d/.test(o.label));
    if (f.ranged) options.sort((a, b) => f.ranged.indexOf(a.label) - f.ranged.indexOf(b.label));
    else options.sort((a, b) => (order ? order.indexOf(a.label) - order.indexOf(b.label) : numeric ? weigh(a.label) - weigh(b.label) : b.n - a.n || a.label.localeCompare(b.label, 'tr')));
    return { key: specSlug(name), name, options: options.map(({ id, label }) => ({ id, label })), by: f.by };
  });
}

/** Adresteki seçimler ("guc:5-hp-ve-alti") → Map(süzgeç anahtarı → Set(seçenek)); tanımsız olanlar atılır. */
export function pickedFacets(facets, list = []) {
  const out = new Map();
  for (const s of list) {
    const [key, id] = String(s).split(':');
    if (!facets.find((f) => f.key === key)?.options.some((o) => o.id === id)) continue;
    (out.get(key) || out.set(key, new Set()).get(key)).add(id);
  }
  return out;
}
const passes = (f, id, set) => (f.by.get(id) || []).some((x) => set.has(x));
/** Seçimlere uyan ürün kimlikleri (süzgeçler arasında VE, aynı süzgecin seçenekleri arasında VEYA); seçim yoksa null. */
export function facetIds(facets, picked) {
  if (!picked.size) return null;
  const [first, ...rest] = [...picked].map(([key, set]) => [facets.find((f) => f.key === key), set]);
  return [...first[0].by.keys()].filter((id) => passes(first[0], id, first[1]) && rest.every(([f, set]) => passes(f, id, set)));
}
/** Süzgeç kutuları: seçenek başına ürün (aile) sayısı; rows: diğer süzgeçlere uyan [{ id, family }]. Boş seçenek yalnız seçiliyse kalır. */
export function facetCounts(facets, rows, picked = new Map()) {
  return facets.map((f) => {
    const others = [...picked].filter(([k]) => k !== f.key).map(([k, set]) => [facets.find((x) => x.key === k), set]);
    const n = new Map();
    for (const r of rows) {
      const own = f.by.get(r.id);
      if (!own || !others.every(([o, set]) => passes(o, r.id, set))) continue;
      for (const id of own) (n.get(id) || n.set(id, new Set()).get(id)).add(r.family);
    }
    const on = picked.get(f.key);
    return { key: f.key, name: f.name, options: f.options.map((o) => ({ ...o, n: n.get(o.id)?.size || 0, on: Boolean(on?.has(o.id)) })).filter((o) => o.n > 0 || o.on) };
  }).filter((f) => f.options.length > 1 || f.options.some((o) => o.on));
}
