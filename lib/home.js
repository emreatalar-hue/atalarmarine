// Ana sayfa (Koy Günlüğü) verisi: günün bölümleri, mağaza sekmeleri ve marka vitrini. Yalnız stoktaki, fotoğraflı, gerçek ürünler seçilir.
// Her bölüm sırayla denenen kaynak listesiyle (grup / alt gruplar) tanımlıdır (s: alt gruplar, n: en çok, re: addaki koşul): ilk kaynakta yeterli ürün yoksa sıradakiyle tamamlanır, böylece
// katalog büyüdükçe bölümler kendiliğinden asıl ürünlerine geçer.
import { excludedShort } from './marka-bilgi.js';
import { many } from './db.js';
import { COLS, famRow } from './catalog.js';
import { memoize } from './memo.js';
import { PHOTO_READY_SQL } from './photo-ready.js';
import { logoKey } from './rows.js';
import { choose } from './variety.js';
import { cardNote } from './spec-badges.js';

// Ana sayfanın "Kategoriler" bölümünde büyük görselle gösterilen 12 kategori (görsel: lib/kategori-gorsel.js); diğerleri "Tüm kategoriler"de.
export const TOP_CATEGORIES = Object.freeze(['deniz-motoru', 'sisme-bot', 'su-alti-scooter', 'tekne-elektronik', 'tekne-demirleme-rihtim', 'tekne-guvenlik', 'tekne-elektrik', 'tekne-guverte', 'tekne-balikcilik', 'tekne-kabin', 'tekne-sintine', 'tekne-tatli-su']);

const POOL = 40; // kaynak başına aday
const WHERE = `in_stock AND NOT pending AND thumb IS NOT NULL AND ${PHOTO_READY_SQL()}`;

// pins: fotoğrafı ve bölümle ilgisi tek tek bakılarak seçilmiş ürün kodları (2026-12-24). Stokta olmayan atlanır, yeri `from` kaynaklarıyla dolar.
export const SECTIONS = {
  sabah: { size: 3, pins: ['2624212', '60020030'], from: [
    { g: 'deniz-motoru', s: ['benzinli'], re: '(^|\\s)(5|6|8|9,9) Hp', n: 2 },
    { g: 'tekne-balikcilik', s: ['makineler'], n: 1 },
    { g: 'tekne-elektronik', s: ['humminbird-balik-bulucu'], re: 'helix|solix|xplore' },
    { g: 'deniz-motoru', s: ['elektrikli'] },
  ] },
  oglen: { size: 3, pins: ['7485663', '7450113', '7436224'], from: [{ g: 'tekne-su-sporu', s: ['ringo', 'banana'] }, { g: 'su-alti-scooter', s: ['yuzme-destekleyici'] }, { g: 'tekne-su-sporu' }] },
  sualti: { size: 3, pins: ['SASNavbow02', 'S69d6448b29497', 'manta-turuncu'], from: [{ g: 'su-alti-scooter', s: ['scooter'] }] },
  // Yandaki metin bataryası üzerinde olan taşınabilir motoru anlatır: önce Spirit modelleri.
  yankoy: { size: 3, pins: ['SASSpirit2Uzun', 'SACSpiritK08'], from: [{ g: 'sisme-bot', n: 1 }, { g: 'deniz-motoru', s: ['elektrikli'] }] },
  aksam: { size: 3, pins: ['5058241', '0136821', '4836390'], from: [{ g: 'tekne-kabin', s: ['buzdolabi', 'buzluk', 'izgara'], n: 2 }, { g: 'tekne-su-sporu', s: ['kurek-sorfu'] }, { g: 'sisme-bot' }, { g: 'deniz-motoru', s: ['elektrikli'] }] },
};
export const TABS = [
  { key: 'motor', title: 'Motorlar', href: '/kategori/deniz-motoru', all: 'Bütün deniz motorları', from: [{ g: 'deniz-motoru', s: ['elektrikli'], n: 3 }, { g: 'deniz-motoru', s: ['benzinli'] }] },
  { key: 'bot', title: 'Şişme botlar', href: '/kategori/sisme-bot', all: 'Bütün şişme botlar', pins: ['Ultralite290', '2250551B', 'Ultralite240', '2250515B', 'Ultralite310', '2250571B', 'Ultralite340', '2250582B'], from: [{ g: 'sisme-bot', s: ['aluminyum', 'ahsap', 'sisme-taban', 'katlanir'] }, { g: 'sisme-bot' }] },
  { key: 'scooter', title: 'Su altı scooterları', href: '/kategori/su-alti-scooter', all: 'Bütün su altı scooterları', from: [{ g: 'su-alti-scooter', s: ['scooter', 'yuzme-destekleyici'] }] },
  { key: 'elektronik', title: 'Elektronik', href: '/kategori/tekne-elektronik', all: 'Bütün elektronik', pins: ['2624212', '2624202', '2624149B', '2624610', '2950612', '2991144', '2624200', '2991302'], from: [{ g: 'tekne-elektronik', s: ['humminbird-balik-bulucu'], re: 'helix|solix|xplore' }, { g: 'tekne-elektronik' }] },
  { key: 'demirleme', title: 'Demirleme', href: '/kategori/tekne-demirleme-rihtim', all: 'Bütün demirleme malzemeleri', pins: ['0136291', '0239463', '0136821', '0239539', '0136178', '0239443', '0163007', '0136155'], from: [{ g: 'tekne-demirleme-rihtim', s: ['irgat'], n: 4 }, { g: 'tekne-demirleme-rihtim', s: ['cipa'] }] },
  { key: 'guverte', title: 'Güverte', href: '/kategori/tekne-guverte', all: 'Bütün güverte malzemeleri', pins: ['4836535', '4836603', '4036324', '4838603', '4838453', '4236656', '3329115', '4836613'], from: [{ g: 'tekne-guverte', s: ['merdiven', 'masa-ve-sandalye', 'koc-boynuzu-ve-kurtagzi'] }] },
  { key: 'guvenlik', title: 'Güvenlik', href: '/kategori/tekne-guvenlik', all: 'Bütün güvenlik malzemeleri', pins: ['2236402', '2236462', '2236406', '7436224', '2236323', '2236411', '7436210', '2236421'], from: [{ g: 'tekne-guvenlik', s: ['can-yelegi', 'can-simidi'] }] },
  { key: 'buzdolabi', title: 'Buzdolapları', href: '/kategori/tekne-kabin/buzdolabi', all: 'Bütün tekne buzdolapları', pins: ['5058060', '5058241', '5058373', '5058085', '5058161', '5058164', '5058268', '5058851'], from: [{ g: 'tekne-kabin', s: ['buzdolabi'], re: 'buzdolab' }] },
];

const keyOf = (d) => `${d.g}|${(d.s || []).join(',')}|${d.re || ''}`;

// Aday satırları: aynı ürünün çeşitleri tek satır (products.family; stoktaki en ucuz çeşit, "…'den başlayan" fiyatla).
const familyPool = (cond) => `SELECT DISTINCT ON (family) ${COLS}, brand, attrs, family, rewritten, jsonb_array_length(images) AS shots,
    count(*) OVER w AS opts, max(price) OVER w AS pmax, min(name COLLATE "C") OVER w AS n1, max(name COLLATE "C") OVER w AS n2
  FROM products WHERE ${WHERE} AND (price > 0 OR quote_only) AND ${cond}
  WINDOW w AS (PARTITION BY family) ORDER BY family, quote_only, price, id`;
const tile = (r) => ({ ...famRow({ ...r, opts: Number(r.opts) }), brand: r.brand || '', note: Number(r.opts) > 1 ? `${r.opts} seçenek` : excludedShort(r) || cardNote(r.attrs) });

async function pools(defs) {
  const keys = [...new Map(defs.map((d) => [keyOf(d), d])).entries()];
  const lists = await Promise.all(keys.map(([, d]) => many(
    `SELECT * FROM (
       SELECT *, row_number() OVER (PARTITION BY lower(coalesce(brand, '')) ORDER BY rewritten DESC, shots DESC, price DESC, id) AS rn FROM (
         ${familyPool("group_slug = $1 AND ($2::text[] IS NULL OR subgroup = ANY($2)) AND lower(name) NOT LIKE '%yedek%' AND ($4::text IS NULL OR name ~* $4)")}
       ) f
     ) t ORDER BY (price > 0) DESC, rn, price DESC, id LIMIT $3`,
    [d.g, d.s || null, POOL, d.re || null]
  )));
  return new Map(keys.map(([k], i) => [k, lists[i].map(tile)]));
}

/** Elle seçilen ürünler (pins): kod → satır. Kodun ailesinden stokta ürün yoksa atlanır, yeri kaynaklardan tamamlanır. */
async function pinned(skus) {
  const fam = new Map((await many('SELECT sku, family FROM products WHERE sku = ANY($1)', [skus])).map((r) => [r.sku, r.family]));
  const rows = new Map((await many(familyPool('family = ANY($1)'), [[...new Set(fam.values())]])).map((r) => [r.family, tile(r)]));
  return new Map(skus.map((k) => [k, rows.get(fam.get(k))]).filter(([, v]) => v));
}

function fill(def, by, size, used, pins) {
  const out = [];
  for (const k of def.pins || []) {
    const p = pins.get(k);
    if (p && out.length < size && !used.has(p.id) && !out.some((x) => x.id === p.id)) out.push(p);
  }
  for (const d of def.from) {
    if (out.length >= size) break;
    const got = choose(by.get(keyOf(d)) || [], Math.min(d.n || size, size - out.length), new Set([...used, ...out.map((p) => p.id)]));
    out.push(...got);
  }
  // Sınırlı kaynaklar (n) yetmediyse kalan yer aynı kaynaklardan tamamlanır.
  for (const d of def.from) {
    if (out.length >= size) break;
    out.push(...choose(by.get(keyOf(d)) || [], size - out.length, new Set([...used, ...out.map((p) => p.id)])));
  }
  return out;
}

async function loadHome() {
  const defs = [...Object.values(SECTIONS), ...TABS];
  const [by, pins] = await Promise.all([pools(defs.flatMap((d) => d.from)), pinned(defs.flatMap((d) => d.pins || []))]);
  const used = new Set();
  const sections = {};
  for (const [k, d] of Object.entries(SECTIONS)) {
    sections[k] = fill(d, by, d.size, used, pins);
    sections[k].forEach((p) => used.add(p.id));
  }
  const tabs = TABS.map((t) => ({ key: t.key, title: t.title, href: t.href, all: t.all, items: fill(t, by, 8, new Set(), pins) })).filter((t) => t.items.length >= 4);
  const brands = (await many(
    `SELECT min(btrim(brand)) AS name, count(DISTINCT family)::int AS n FROM products
      WHERE in_stock AND NOT pending AND (price > 0 OR quote_only) AND coalesce(btrim(brand), '') <> '' GROUP BY lower(btrim(brand)) ORDER BY n DESC, name LIMIT 200`
  )).map((b) => ({ ...b, key: logoKey(b.name) }));
  return { sections, tabs, brands };
}

const cached = memoize(loadHome, { ttlMs: 5 * 60_000, max: 1 });
// Süre dolunca ziyaretçi beklemez: eldeki veri verilir, yenisi arka planda hazırlanır (en çok bir istek kadar gecikir).
let last = null;
export function homeData() {
  const next = cached().then((v) => (last = v));
  if (!last) return next;
  next.catch(() => {});
  return Promise.resolve(last);
}

const HERO_SKUS = {
  navbow: ['SASNavbow02', 'S6a621355c0953'],
  vapor: ['Vapor', 'S6a610059ccd3f', 'S6a6100931b4c2', 'S6a61001e7b0d1'],
  ultralite: ['Ultralite290'],
  sup: ['7485211', '7485212', '7485201'],
  buzdolabi: ['5058373'],
  balik: ['2624212'],
  spirit2: ['SASSpirit2Uzun', 'SASSpirit2Kısa', 'SASSpirit2EKısa'],
  suex: ['Goldfinder-XK'],
  ringo: ['7485794'],
  mako: ['SAC-Mako'],
  mangal: ['4830005'],
  irgat: ['0239577B', '0239576B'],
  pusula: ['2540600C'],
};
/** Kapak afişlerindeki ürünler: listede ilk stokta olan; hiçbiri stokta değilse ilki, fiyatsız. */
export async function heroProducts() {
  const rows = await many('SELECT sku, slug, price, in_stock FROM products WHERE sku = ANY($1::text[]) AND NOT pending', [Object.values(HERO_SKUS).flat()]);
  const by = new Map(rows.map((r) => [r.sku, r]));
  return Object.fromEntries(Object.entries(HERO_SKUS).map(([k, list]) => {
    const all = list.map((s) => by.get(s)).filter(Boolean);
    const p = all.find((r) => r.in_stock) || all[0];
    return [k, p ? { slug: p.slug, price: p.in_stock ? Number(p.price) : 0 } : null];
  }));
}
/** Gösterilecek afişler: ürünü satışta olmayan afiş hemen kalkar (Emre'nin kararı, 2026-12-29), ürün stoğa girince geri gelir. Ürün bilgisi okunamadıysa hepsi gösterilir. */
export const visibleHero = (list, hero) => (Object.keys(hero || {}).length ? list.filter((h) => !(h.key in hero) || hero[h.key]?.price > 0) : list);
