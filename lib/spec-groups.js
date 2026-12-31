// Ürün sayfasındaki teknik tabloların grupları: özellik adı (products.attrs anahtarı) → grup. Saf modül; değer üretmez, yalnız sınıflar.
// Kurallar sırayla denenir, ilk eşleşen geçerlidir ("Uygun Motor Modeli" motor değil uyum bilgisidir; "Güç Tüketimi" motor değil elektriktir).
const RULES = [
  ['performans', /basma yüksekliği/],
  ['uyum', /^(uygun|uyumlu|muadili|_$)/],
  ['genel', /^(marka|model|model kodu|ürün kodu|ürün numarası|seri|paket|ambalaj|açıklama|menşei|garanti|beden|sembol|yazar|yayınevi|basım yılı|bakım|bakım aralığı|sayfa sayısı|sayfa|dil|fonksiyon|kullanım alanı|kategori)( |$|\()/],
  ['boyut', /ağırlı|^kg/],
  ['performans', /^(gaz|hava|su|yakıt) tüketimi/],
  ['uyum', /^((çıkış|giriş|egzoz çıkış) (ağzı|çapı|hortumu)|giriş \/ çıkış|havalandırma girişi|egzoz çıkışı)$/],
  ['performans', /hız|derinlik sınırı|maksimum derinlik|süre(si)?$|debi|akış|menzil|sonar|frekans|basın|çekme|çeker|itme|itiş|kapasite|taşıma|basamak|yük(ü|$| )|yaş|kişi/],
  ['elektrik', /volt|gerilim|amper|^amp|akım|watt|batarya|akü|led(?![a-zçğıöşü])|sigorta|kablo|polarite|şarj|giriş|çıkış|^faz|enerji|tüketim|lümen|ışık|bobin|kesintileme|koruma sınıfı|ekran|piksel|gps|gönderici|navionics|hedef ayırma|mm²|^ah$/],
  ['motor', /motor|silindir|yakıt|marş|şaft|dişli|trim|alternatör|devir|rpm|pervane|kumanda|jeneratör|güç|gücü|dönüş|kanat|tünel|pitch|bg$|hp$/],
  ['uyum', /^bağlantı|montaj|terminal|soket|panel kalınlığı|^vida|^diş|^switch|^kilit|çerçevesi|hortum bağlantı/],
  ['malzeme', /materyal|malzeme|reng|renk|gövde|finisyon|kumaş|kasa|lens|kaplama|kapak|çanak|taban|kadran/],
  ['boyut', /ebat|ebad|boy|(^| )en( |$|\()|uzunlu|genişli|yüksekli|çap|ø|boyut|ölçü|kalınlı|hacim|litre|strok|radyus|derinlik|kavaleta|\((mm|cm|m|inç|l)\)|^[a-z]( ?\d)?( |\(|$)/],
];
const TITLES = [
  ['genel', 'Genel'], ['motor', 'Motor ve güç'], ['performans', 'Performans'], ['elektrik', 'Elektrik ve elektronik'], ['boyut', 'Boyut ve ağırlık'],
  ['malzeme', 'Malzeme ve görünüm'], ['uyum', 'Bağlantı ve uyum'], ['diger', 'Diğer özellikler'],
];
const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
const valueOf = (v) => [].concat(v ?? []).map((x) => String(x ?? '').trim()).filter(Boolean).join(', ');

/** Özellik adının grubu ('genel', 'motor', …; eşleşmezse 'diger'). */
export const specGroupOf = (key) => RULES.find(([, re]) => re.test(norm(key)))?.[0] || 'diger';

/**
 * → [{ key, title, rows: [[özellik adı, değer]] }]; boş değer ve boş grup yazılmaz, grup içinde kaynaktaki sıra korunur.
 * extra: 'Genel' grubunun sonuna eklenecek [ad, değer] satırları (ör. ürün kodu, kategori); değeri boş olan atlanır.
 */
export function specGroups(attrs, extra = []) {
  const by = Object.fromEntries(TITLES.map(([k]) => [k, []]));
  for (const [k, v] of Object.entries(attrs && typeof attrs === 'object' && !Array.isArray(attrs) ? attrs : {})) {
    const text = valueOf(v);
    if (String(k).trim() && text) by[specGroupOf(k)].push([k, text]);
  }
  by.genel.push(...extra.filter(([k, v]) => v && !by.genel.some(([x]) => norm(x) === norm(k))));
  return TITLES.map(([key, title]) => ({ key, title, rows: by[key] })).filter((g) => g.rows.length);
}

/** Grupları iki dengeli sütuna dağıtır: [sol, sağ]. Her sütunda sıra korunur; "Genel" hep solun başındadır. Tek grup varsa sağ sütun boştur. */
export function specColumns(groups) {
  if (groups.length < 2) return [groups, []];
  const size = (list) => list.reduce((n, g) => n + g.rows.length + 1.5, 0);
  const tall = ([a, b]) => Math.max(size(a), size(b));
  const options = groups.slice(1).map((_, i) => [groups.slice(0, i + 1), groups.slice(i + 1)]);
  const greedy = [[], []];
  for (const g of groups) greedy[size(greedy[0]) <= size(greedy[1]) ? 0 : 1].push(g);
  options.push(greedy); // tek büyük grup varsa (motor) küçükler öbür sütunda toplanır
  return options.reduce((best, x) => (tall(x) < tall(best) ? x : best));
}
