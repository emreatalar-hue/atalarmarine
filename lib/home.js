// Ana sayfa (Koy Günlüğü) verisi: günün bölümleri, mağaza sekmeleri ve marka vitrini. Yalnız stoktaki, fotoğraflı, gerçek ürünler seçilir.
// Her bölüm sırayla denenen kaynak listesiyle (grup / alt gruplar) tanımlıdır (s: alt gruplar, n: en çok, re: addaki koşul): ilk kaynakta yeterli ürün yoksa sıradakiyle tamamlanır, böylece
// katalog büyüdükçe bölümler kendiliğinden asıl ürünlerine geçer.
import { many } from './db.js';
import { COLS, row } from './catalog.js';
import { memoize } from './memo.js';
import { PHOTO_READY_SQL } from './photo-ready.js';
import { brandKey } from './rows.js';
import { choose } from './variety.js';
import { specLine } from './spec-badges.js';

const POOL = 40; // kaynak başına aday
const WHERE = `in_stock AND NOT pending AND thumb IS NOT NULL AND ${PHOTO_READY_SQL()}`;

export const SECTIONS = {
  sabah: { size: 3, from: [
    { g: 'tekne-elektronik', s: ['humminbird-balik-bulucu', 'derinlik-gostergesi', 'gps'], n: 2 },
    { g: 'tekne-balikcilik', s: ['balik-bulucu', 'makineler', 'kamis'], n: 1 },
    { g: 'deniz-motoru', s: ['benzinli'], re: '(^|\\s)(5|6|8|9,9) Hp', n: 2 },
    { g: 'deniz-motoru', s: ['elektrikli'] },
  ] },
  oglen: { size: 3, from: [{ g: 'tekne-su-sporu', s: ['ringo', 'banana'] }, { g: 'su-alti-scooter', s: ['yuzme-destekleyici'] }, { g: 'tekne-su-sporu' }] },
  sualti: { size: 3, from: [{ g: 'su-alti-scooter', s: ['scooter'] }] },
  yankoy: { size: 3, from: [{ g: 'deniz-motoru', s: ['elektrikli'], n: 2 }, { g: 'sisme-bot' }] },
  aksam: { size: 3, from: [{ g: 'tekne-kabin', s: ['buzdolabi', 'buzluk', 'izgara'], n: 2 }, { g: 'tekne-su-sporu', s: ['kurek-sorfu'] }, { g: 'sisme-bot' }, { g: 'deniz-motoru', s: ['elektrikli'] }] },
};
export const TABS = [
  { key: 'motor', title: 'Motorlar', href: '/kategori/deniz-motoru', all: 'Bütün deniz motorları', from: [{ g: 'deniz-motoru', s: ['elektrikli'], n: 3 }, { g: 'deniz-motoru', s: ['benzinli'] }] },
  { key: 'bot', title: 'Şişme botlar', href: '/kategori/sisme-bot', all: 'Bütün şişme botlar', from: [{ g: 'sisme-bot' }] },
  { key: 'scooter', title: 'Su altı scooterları', href: '/kategori/su-alti-scooter', all: 'Bütün su altı scooterları', from: [{ g: 'su-alti-scooter', s: ['scooter', 'yuzme-destekleyici'] }] },
  { key: 'elektronik', title: 'Elektronik', href: '/kategori/tekne-elektronik', all: 'Bütün elektronik', from: [{ g: 'tekne-elektronik' }] },
  { key: 'guverte', title: 'Güverte', href: '/kategori/tekne-guverte', all: 'Bütün güverte malzemeleri', from: [{ g: 'tekne-guverte' }] },
];

const keyOf = (d) => `${d.g}|${(d.s || []).join(',')}|${d.re || ''}`;

async function pools(defs) {
  const keys = [...new Map(defs.map((d) => [keyOf(d), d])).entries()];
  const lists = await Promise.all(keys.map(([, d]) => many(
    `SELECT * FROM (
       SELECT ${COLS}, brand, attrs, rewritten, row_number() OVER (PARTITION BY lower(coalesce(brand, '')) ORDER BY rewritten DESC, jsonb_array_length(images) DESC, price DESC, id) AS rn
         FROM products WHERE ${WHERE} AND (price > 0 OR quote_only) AND group_slug = $1 AND ($2::text[] IS NULL OR subgroup = ANY($2))
           AND lower(name) NOT LIKE '%yedek%' AND ($4::text IS NULL OR name ~* $4)
     ) t ORDER BY (price > 0) DESC, rn, price DESC, id LIMIT $3`,
    [d.g, d.s || null, POOL, d.re || null]
  )));
  return new Map(keys.map(([k], i) => [k, lists[i].map((r) => ({ ...row(r), brand: r.brand || '', note: specLine(r.attrs) }))]));
}

function fill(def, by, size, used) {
  const out = [];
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
  const by = await pools(defs.flatMap((d) => d.from));
  const used = new Set();
  const sections = {};
  for (const [k, d] of Object.entries(SECTIONS)) {
    sections[k] = fill(d, by, d.size, used);
    sections[k].forEach((p) => used.add(p.id));
  }
  const tabs = TABS.map((t) => ({ key: t.key, title: t.title, href: t.href, all: t.all, items: fill(t, by, 8, new Set()) })).filter((t) => t.items.length >= 4);
  const brands = (await many(
    `SELECT min(btrim(brand)) AS name, count(*)::int AS n FROM products
      WHERE in_stock AND NOT pending AND (price > 0 OR quote_only) AND coalesce(btrim(brand), '') <> '' GROUP BY lower(btrim(brand)) ORDER BY n DESC, name LIMIT 60`
  )).map((b) => ({ ...b, key: brandKey(b.name).replace(/\s+/g, '-') }));
  return { sections, tabs, brands };
}

export const homeData = memoize(loadHome, { ttlMs: 5 * 60_000, max: 1 });
