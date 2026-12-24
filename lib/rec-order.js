// Kategori sayfasının "Önerilen" sırası. Saf modül: veritabanına dokunmaz, aynı girdiye hep aynı sırayı verir (sayfalama kararlı kalır).
// 1. Stoktakiler önce. 2. Aksesuar, yedek, batarya ve ekipman alt grupları ana ürünlerden sonra. 3. Alt gruplar dönüşümlü (kalabalık olan önce).
// 4. Alt grup içinde fiyatı ortancaya yakın olan önce; fiyatsız motorlarda 2,5–20 hp önce. Öne çıkan markalar hafif önceliklidir, aynı marka ve
//    aynı modelin renk çeşitleri arka arkaya yığılmaz.
import { brandKey, isMinorSub } from './rows.js';

export const REC_BRANDS = new Set(['sublue', 'epropulsion', 'tohatsu', 'highfield', 'honda', 'yamaha']);
const BRAND_BONUS = 0.35; // fiyatta ortancadan yaklaşık %40 uzaklığa denk
const SAME_BRAND = 0.15;
const SAME_MODEL = 0.6;
const PART = 3;
const NAMED = 0.8; // adı alt grubun adını taşıyan ürün ("Can Yeleği" grubunda can yeleği) öne gelir
// Ana ürün alt grubunda duran yan parçalar ("Can yeleği için tekrar kullanım kiti", "Can salı montaj braketi") asıl ürünlerin arkasına iner.
const PART_NAME = /(?:^|[ ,])(için|kiti|braketi|montaj|yedek parça|kılıfı|aparatı|tüpü|yuvası)(?![a-zçğıöşü])/i;
// "Acil Durum Ekipmanları" gibi karma gruplar aynı turda asıl ürün gruplarından sonra gelir.
const MIXED_SUB = /^(?!.*-ve-).*(ekipmanlari|aksesuarlari)$/;

/** "9,9 Hp", "1 kW", "52 HP (38,3 kW)" → beygir ya da 0. */
export function hpOf(v) {
  const m = /(\d+(?:\.\d{3})*(?:,\d+)?) ?(hp|bg|kw)\b/i.exec(String(v ?? ''));
  return m ? Number(m[1].replace(/\./g, '').replace(',', '.')) * (/kw/i.test(m[2]) ? 1.341 : 1) : 0;
}
const median = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : 0; };
const modelOf = (name) => brandKey(name).split(/[ ,]+/).slice(0, 3).join(' ');
const named = (r) => { const n = brandKey(r.name); return String(r.subgroup).split('-').some((w) => w.length > 3 && n.includes(w.slice(0, 4))); };
const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

function distance(r, mid) {
  if (!(r.price > 0)) {
    const hp = hpOf(r.power);
    if (!hp) return 6;
    return hp >= 2.5 && hp <= 20 ? 0.1 * Math.abs(Math.log(hp / 8)) : 1 + Math.abs(Math.log(hp / (hp < 2.5 ? 2.5 : 20)));
  }
  return mid > 0 ? Math.abs(Math.log(r.price / mid)) : 0;
}

/** rows: [{ id, name, brand, subgroup, inStock, price, power }] → aynı satırlar önerilen sırada (girdi değişmez). */
export function recommendOrder(rows) {
  const groups = new Map();
  for (const r of rows) {
    const k = `${r.inStock ? 0 : 1}|${r.subgroup}`;
    (groups.get(k) || groups.set(k, []).get(k)).push(r);
  }
  const out = [];
  for (const list of groups.values()) {
    const mid = median(list.map((r) => r.price).filter((p) => p > 0));
    const seen = new Map();
    const nth = (k) => { const n = seen.get(k) || 0; seen.set(k, n + 1); return n; };
    list.map((r) => ({ r, id: r.id, s: distance(r, mid) - (REC_BRANDS.has(brandKey(r.brand)) ? BRAND_BONUS : 0) + (PART_NAME.test(r.name) ? PART : 0) - (named(r) ? NAMED : 0) }))
      .sort((a, b) => a.s - b.s || byId(a, b))
      .map((x) => { const again = nth(`m|${modelOf(x.r.name)}`); return { ...x, again, s: x.s + SAME_BRAND * nth(`b|${brandKey(x.r.brand)}`) + SAME_MODEL * again }; })
      .sort((a, b) => a.s - b.s || byId(a, b))
      .forEach((x, i) => out.push({ r: x.r, id: x.id, turn: i + 2 * x.again, mixed: MIXED_SUB.test(x.r.subgroup) ? 1 : 0, size: list.length, minor: isMinorSub(x.r.subgroup) ? 1 : 0 }));
  }
  return out.sort((a, b) => Number(b.r.inStock) - Number(a.r.inStock) || a.minor - b.minor || a.turn - b.turn || a.mixed - b.mixed || b.size - a.size || (a.r.subgroup < b.r.subgroup ? -1 : a.r.subgroup > b.r.subgroup ? 1 : byId(a, b))).map((x) => x.r);
}
