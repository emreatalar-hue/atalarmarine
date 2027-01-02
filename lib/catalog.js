import { birimOf, maxQtyOf } from './unit.js';
import { many, one } from './db.js';
import groups from './sync/groups.js';
import { SUBGROUPS, subgroupName } from './sync/subgroups.js';
import { memoize } from './memo.js';
import { pageInfo, bandRange, DEFAULT_FILTERS, aileAdi, brandKey, MINOR_SUB } from './rows.js';
import { searchTerms, FOLD_FROM, FOLD_TO } from './search.js';
import { CATEGORY_RAILS, RAIL_MIN, bestsellerPool, topRailsFor, pickRails, capShare, limitCapped } from './rails.js';
import { MARINE_GROUPS, isMarineGroup } from './sync/marintek-cats.js';
import { isAutoPart } from './shipping.js';
import { PHOTO_READY_SQL } from './photo-ready.js';
import { resolveSlugs, resolveSlugPairs } from './sku-alias.js';
import { LISTED_SQL, codeShownOf } from './quote-only.js';
import { choose } from './variety.js';
import { compareScore, sharedAttrs } from './compare-rules.js';
import { YAN } from './sync/cesit-duzelt.js';
import { ANA_AD } from './aile-sql.js';
import { listSpecs, mergeFamily, buildFacets, pickedFacets, facetIds, facetCounts } from './spec-badges.js';
import { DEPARTMENTS, SOLO_GROUPS } from './departments.js';
import { clipText, plainText } from './seo.js';
import { recommendOrder } from './rec-order.js';
import { confirmDelivery } from './marka-bilgi.js';
export { subgroupName };

const HOME_MAX = Number(process.env.HOME_MAX_PRICE || 200000);
// auto: otomotiv parçası (lib/shipping.js isAutoPart; kartta "sepete tek kargo" notu için).
export const row = (r) => ({ id: r.id, sku: r.sku, name: r.name, price: Number(r.price), inStock: r.in_stock, group: r.group_slug, slug: r.slug, thumb: r.thumb, label: r.price_label, auto: isAutoPart(r), rc: Number(r.review_count) || 0, ra: r.review_avg === null || r.review_avg === undefined ? null : Number(r.review_avg), ...(r.quote_only ? { quote: true } : {}), ...(['teklif', 'su'].includes(r.source) ? { codeShown: codeShownOf(r) } : {}) });
// rc / ra: yayındaki doğrulanmış alıcı yorumu sayısı ve ortalaması (kartta küçük yıldız; lib/reviews.js).
// quote: fiyatı gösterilmeyen teklif ürünü (lib/quote-only.js; kartta fiyat yerine "Fiyat için teklif alın").
export const COLS = 'id, sku, name, price, in_stock, group_slug, slug, thumb, review_count, review_avg, price_label, source, quote_only';

// Yedek parça grupları (Yedek Parça, Otomotiv Yedek Parça) ve aksesuar: ana sayfada ve ana sayfa vitrinlerinde gösterilmez.
export const PART_GROUPS = Object.freeze(['yedek-parca', 'otomotiv-yedek-parca', 'aksesuar']);
const SPARE_GROUPS = ['yedek-parca', 'otomotiv-yedek-parca'];
const PART_SQL = PART_GROUPS.map((g) => `'${g}'`).join(', ');

// Vitrin düğmelerinin sırası: yedek parça grupları yok, aksesuar en sonda.
export const groupLabels = Object.fromEntries([...groups.filter((g) => !PART_GROUPS.includes(g.slug)), ...groups.filter((g) => g.slug === 'aksesuar')].map((g) => [g.slug, g.name]));

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const HOME_LIMIT = Math.max(1, Math.floor(Number(process.env.HOME_LIMIT)) || 240);
// Ana sayfada öne çıkan gruplar ve markalar (sitenin asıl ürün aileleri ve çok aranan markalar).
const CORE_GROUPS = ['su-alti-scooter', 'deniz-motoru', 'sisme-bot', 'su-alti-kamera', 'bahce', 'budama', 'ot-toprak', 'tarim', 'ilaclama', 'hasat', 'guc-urunleri', 'kurutma', 'meyve-pres', 'gida-isleme', 'enerji-sistemleri', 'ceviz-soyma', 'kirma'];
const POPULAR_BRANDS = ['sublue', 'husqvarna', 'goldmoto', 'gardenpro', 'garden pro', 'epropulsion', 'torqeedo', 'dji', 'dalle', 'fenglin', 'tomking', 'suca', 'asiwo', 'x-cape', 'highfield', 'kadmec', 'nutmec', 'apple', 'samsung', 'hp', 'lenovo', 'asus', 'tp-link', 'hikvision'];

// Popülerlik puanı ($2: öne çıkan gruplar, $3: çok aranan markalar); ana sayfa ve vitrinler aynı puanı kullanır.
const SCORE = `((CASE WHEN group_slug = ANY($2) THEN 4 ELSE 0 END)
      + (CASE WHEN lower(coalesce(brand, '')) = ANY($3) THEN 3 ELSE 0 END)
      + (CASE WHEN source <> 'bati' THEN 2 ELSE 0 END)
      + (CASE WHEN rewritten THEN 2 ELSE 0 END)
      + (CASE WHEN jsonb_array_length(images) >= 3 THEN 1 ELSE 0 END)
      + (CASE WHEN price >= 1500 THEN 1 ELSE 0 END))`;

// "Tekne ve Yat Malzemeleri" (marintek.store) ürünlerinin ana sayfa havuzundaki en büyük payı (HOME_MARINE_SHARE, varsayılan 0,1 =
// diğer ürünlerin %10'u kadar; ilk HOME_LIMIT ürünün de en çok %10'u). Bölümün "Yedek Parça" alt kategorileri ana sayfaya hiç girmez.
const MARINE_SHARE = Number.isFinite(Number(process.env.HOME_MARINE_SHARE)) && process.env.HOME_MARINE_SHARE !== '' ? Number(process.env.HOME_MARINE_SHARE) : 0.1;
const isMarine = (p) => isMarineGroup(p.group);
// Ana sayfaya ve "Yeni eklenenler"e girmeyen marintek yedek parçaları: bölümün "Yedek Parça" alt kategorileri ve adında ya da marintek
// kategori yolunda (products.subcategories) "Yedek Parça" geçen marintek ürünleri. g: bölüm gruplarının parametresi.
export const MARINE_PARTS_SQL = (g) => `NOT ((group_slug = ANY(${g}) AND subgroup = 'yedek-parca') OR (source = 'marintek' AND (lower(name) LIKE '%yedek par%' OR lower(subcategories::text) LIKE '%yedek par%')))`;

// Ürün havuzu 60 sn süreç içinde saklanır (her istekte tam tarama yapılmasın); karıştırma her istekte yeniden yapılır.
const homePool = memoize(async () => capShare((await many(
  `SELECT ${COLS}, ${SCORE} AS score
     FROM products
    WHERE in_stock AND NOT pending AND price > 0 AND price < $1 AND group_slug NOT IN (${PART_SQL})
      AND ${MARINE_PARTS_SQL('$4')} AND ${PHOTO_READY_SQL()}
    ORDER BY (thumb IS NULL), score DESC, random()`,
  [HOME_MAX, CORE_GROUPS, POPULAR_BRANDS, MARINE_GROUPS]
)).map(row), isMarine, MARINE_SHARE, HOME_LIMIT), { ttlMs: 60_000, max: 1 });

/**
 * Ana sayfa: stokta, fiyat sınırının altında, yedek parça ve aksesuar olmayan tüm ürünler. En popüler HOME_LIMIT tanesi
 * en başta (her açılışta karışık sırada), ardından diğer tüm ürünler gelir; hiçbir ürün ana sayfadan çıkarılmaz.
 * Popülerlik puanı: sitenin asıl ürün aileleri, çok aranan markalar, özgün açıklaması yazılmış ve fotoğraflı ürünler öne çıkar.
 */
export async function homeProducts() {
  return arrangeHome(await homePool());
}

/** Havuzu ana sayfa sırasına dizer (saklanan diziyi değiştirmez): ilk `limit` ürün karışık, ardından fotoğraflı, sonra fotoğrafsız kalanlar. */
export function arrangeHome(list, limit = HOME_LIMIT) {
  const rest = list.slice(limit);
  // Kalanlar da karışık gelir, ancak fotoğraflı ürünler fotoğrafsızların önünde kalır.
  return [...shuffle(list.slice(0, limit)), ...shuffle(rest.filter((p) => p.thumb)), ...shuffle(rest.filter((p) => !p.thumb))];
}

// Kategori sıralamaları (son anahtar id: sıra kararlıdır, sayfalar arasında ürün tekrar etmez ya da kaybolmaz).
const CAT_ORDER = {
  // Önerilen: önce stoktakiler fiyata göre (200.000 TL üzeri dahil), ardından stokta olmayanlar (son güncellenen önce).
  // Teklif ürünleri (fiyatsız, quote_only) fiyat sıralamalarında en sonda; önerilen sırada stoktaki fiyatlı ürünlerden sonra.
  rec: 'in_stock DESC, quote_only, CASE WHEN in_stock THEN price END DESC, CASE WHEN NOT in_stock THEN synced_at END DESC, price DESC, id',
  asc: 'quote_only, price ASC, id',
  desc: 'quote_only, price DESC, id',
  az: 'name COLLATE "tr-x-icu", id',
};

// Marka anahtarı (lib/rows.js brandKey ile aynı): Türkçe harfler sadeleşir, küçük harf, boşluklar tekleşir.
const BRAND_KEY_SQL = (from, to) => `left(btrim(regexp_replace(lower(translate(coalesce(brand, ''), ${from}, ${to})), '\\s+', ' ', 'g')), 40)`;

/**
 * Kategori süzgecinin SQL koşulu (parametreli; kullanıcı girdisi SQL metnine eklenmez). $1: grup, $2: alt kategori.
 * Dönen params $3'ten başlar. Testler için dışa açık.
 * ids: özellik süzgecine uyan ürün kimlikleri (lib/spec-badges.js facetIds) ya da null.
 */
export function categoryWhere(filters = DEFAULT_FILTERS, { skipBrand = false, ids = null } = {}) {
  const params = [];
  const p = (v) => (params.push(v), `$${params.length + 2}`);
  const conds = ['group_slug = $1', '($2::text IS NULL OR subgroup = $2)', LISTED_SQL(), 'NOT pending'];
  const [min, max] = bandRange(filters.fiyat);
  // Fiyat aralığı seçilince fiyatı gösterilmeyen teklif ürünleri listelenmez.
  if (min > 0 || max > 0) conds.push('NOT quote_only');
  if (min > 0) conds.push(`price >= ${p(min)}`);
  if (max > 0) conds.push(`price < ${p(max)}`);
  const terms = searchTerms(filters.q);
  if (terms.length) {
    const from = p(FOLD_FROM);
    const to = p(FOLD_TO);
    for (const t of terms) conds.push(`lower(translate(name || ' ' || sku, ${from}, ${to})) LIKE '%' || ${p(t)} || '%'`);
  }
  // Marka (çoklu seçim) ve "Yalnız stokta olanlar": yalnız seçildiklerinde; varsayılan liste tüm ürünlerdir.
  if (filters.marka?.length && !skipBrand) conds.push(`${BRAND_KEY_SQL(p(FOLD_FROM), p(FOLD_TO))} = ANY(${p(filters.marka)})`);
  if (ids) conds.push(`id = ANY(${p(ids)}::uuid[])`);
  if (filters.stok) conds.push('in_stock');
  return { where: conds.join(' AND '), params, order: CAT_ORDER[filters.sirala] || CAT_ORDER.rec };
}

// Aile kartları: süzgece uyan çeşitlerden aile başına tek satır. Temsilci: stoktaki en ucuz çeşit (karttaki fiyat ve bağlantı onundur), bu
// yüzden "…'den başlayan" fiyat tıklanınca aynı çıkar. opts: süzgece uyan çeşit sayısı; pmax: en pahalı çeşit; n1 / n2: ortak ad (aileAdi;
// aksesuar ve parçalar katılmaz).
// Önerilen sıra lib/rec-order.js'te hesaplanır (recommendOrder).
const FAMILY_ORDER = {
  asc: 'quote_only, price ASC, id',
  desc: 'quote_only, price DESC, id',
  az: 'name COLLATE "tr-x-icu", id',
};
const FAMILY_CTE = (where) => `WITH f AS (
    SELECT family, count(*)::int AS opts, ${ANA_AD('name', 'min')} AS n1, ${ANA_AD('name', 'max')} AS n2, max(price) AS pmax,
           (array_agg(id ORDER BY in_stock DESC, quote_only, price, id))[1] AS rid
      FROM products WHERE ${where} GROUP BY family
  )`;
const familySql = (where, order, limit, only = '') => `${FAMILY_CTE(where)}, t AS (
    SELECT ${COLS.split(', ').map((c) => `p.${c}`).join(', ')}, f.opts, f.n1, f.n2, f.pmax FROM f JOIN products p ON p.id = f.rid ${only}
  ) SELECT * FROM t ORDER BY ${order} ${limit}`;
/** Kategorinin bir sayfalık kartları. Önerilen sırada önce hafif liste sıralanır (lib/rec-order.js), sonra yalnız o sayfanın ürünleri okunur. */
async function familyPage(where, args, sirala, { size, offset }) {
  const n = args.length;
  if (FAMILY_ORDER[sirala]) return many(familySql(where, FAMILY_ORDER[sirala], `LIMIT $${n + 1} OFFSET $${n + 2}`), [...args, size, offset]);
  const all = await many(`${FAMILY_CTE(where)} SELECT p.id, p.name, p.brand, p.subgroup, p.in_stock AS "inStock", p.price::float8 AS price, p.attrs->'Güç'->>0 AS power FROM f JOIN products p ON p.id = f.rid`, args);
  const ids = recommendOrder(all).slice(offset, offset + size).map((r) => r.id);
  return ids.length ? many(familySql(where, `array_position($${n + 1}::uuid[], id)`, '', `WHERE p.id = ANY($${n + 1}::uuid[])`), [...args, ids]) : [];
}
/** Aile satırı → kart: çeşidi varsa ortak ad, seçenek sayısı ve "başlayan" işareti. */
export const famRow = (r) => ({ ...row(r), ...(r.opts > 1 ? { name: aileAdi(r.n1, r.n2, r.name), opts: r.opts, ...(Number(r.pmax) > Number(r.price) && Number(r.price) > 0 ? { from: true } : {}) } : {}) });

/**
 * Kategori sayfası: o kategorinin (ya da alt kategorisinin) tüm ürünleri, sayfa sayfa (sayfa başına CAT_PAGE). Süzgeç
 * (fiyat aralığı, arama, sıralama) sunucuda tüm kategoriye uygulanır; toplam ve sayfa sayısı süzülmüş sonuca göredir.
 * Tek istekte yalnız bir sayfa okunur. subs: alt kategoriler ve stoktaki ürün sayıları (süzgeçsiz). Sayfa yoksa null.
 */
export async function categoryPage(slug, sub = null, page = 1, filters = DEFAULT_FILTERS) {
  const category = await one('SELECT slug, name, description_html FROM categories WHERE slug = $1', [slug]);
  if (!category) return null;
  // Sayılar ürün ailesi sayısıdır (products.family): aynı ürünün ölçü / renk çeşitleri tek kart ve tek ürün sayılır. v: çeşitlerle toplam.
  const counts = await many(
    `SELECT subgroup, count(*) FILTER (WHERE s)::int AS n, count(*)::int AS total, count(*) FILTER (WHERE q)::int AS q FROM (
       SELECT subgroup, family, bool_or(in_stock) AS s, bool_or(quote_only) AS q FROM products WHERE group_slug = $1 AND ${LISTED_SQL()} AND NOT pending GROUP BY subgroup, family
     ) f GROUP BY subgroup`,
    [slug]
  );
  const n = new Map(counts.map((c) => [c.subgroup, c.n]));
  const defs = [...(SUBGROUPS[slug] || []).map((s) => ({ slug: s.slug, name: s.name })), { slug: 'diger', name: 'Diğer' }];
  const seenSub = new Set();
  const subs = defs.filter((d) => n.get(d.slug) > 0 && !seenSub.has(d.slug) && seenSub.add(d.slug)).map((d) => ({ ...d, n: n.get(d.slug) }));
  if (sub && !defs.some((d) => d.slug === sub)) return null;
  // stock: kategorinin stoktaki tüm ürünleri (alt kategorisi tanımsız olanlar dahil); "Tümü" düğmesi bunu gösterir.
  const stock = counts.reduce((t, c) => t + c.n, 0);
  // Özellik süzgeci: tanımsız seçimler yok sayılır; uyan ürünler kimlikle süzülür.
  const facetDefs = await categoryFacets(`${slug}|${sub || ''}`).catch(() => []);
  const picked = pickedFacets(facetDefs, filters.ozellik);
  const ids = facetIds(facetDefs, picked);
  const { where, params } = categoryWhere(filters, { ids });
  const { total, n: stockCount, v: variants } = await one(
    `SELECT count(DISTINCT family)::int AS total, count(DISTINCT family) FILTER (WHERE in_stock)::int AS n, count(*)::int AS v FROM products WHERE ${where}`,
    [slug, sub, ...params]
  );
  const info = pageInfo(total, page);
  if (!info.exists) return null;
  const rows = await familyPage(where, [slug, sub, ...params], filters.sirala, info);
  const brands = await categoryBrands(slug, sub, filters, ids).catch(() => []);
  const wide = categoryWhere(filters);
  const facets = facetDefs.length ? facetCounts(facetDefs, await many(`SELECT id, family FROM products WHERE ${wide.where}`, [slug, sub, ...wide.params]).catch(() => []), picked) : [];
  const shown = await attachSpecs(rows.map(famRow)).catch(() => rows.map(famRow));
  // hasQuote: kategoride fiyat teklifiyle satılan ürün var (sayılarda "stokta" yerine "satışta" yazılır; teklif ürünleri satıştadır).
  const hasQuote = counts.some((c) => c.q > 0 && (!sub || c.subgroup === sub));
  return { category, subs, stock, stockCount, total, variants, hasQuote, page: info.page, pages: info.pages, filters, brands, facets, sub: sub ? defs.find((d) => d.slug === sub) : null, rows: shown };
}

// Kategorinin özellik süzgeçleri (hangi özellikler, hangi ürün hangi seçenekte): 5 dk saklanır. Anahtar: "<grup>|<alt kategori>".
const categoryFacets = memoize(async (key) => {
  const [slug, sub] = key.split('|');
  return buildFacets(await many(`SELECT id, family, attrs FROM products WHERE group_slug = $1 AND ($2::text IS NULL OR subgroup = $2) AND ${LISTED_SQL()} AND NOT pending AND attrs <> '{}'::jsonb`, [slug, sub || null]), 4, { watt: slug === 'aku-gunes-enerjisi' });
}, { ttlMs: 5 * 60_000, max: 40 });

/**
 * Liste satırı için marka, alt kategori adı ve teknik özellikler ekler: specs [[ad, değer]] (en çok 12). Çeşitli üründe değerler bütün
 * çeşitlerden derlenir (lib/spec-badges.js mergeFamily). Kategori ve arama sayfaları kullanır.
 */
export async function attachSpecs(rows) {
  if (!rows.length) return rows;
  const info = new Map((await many('SELECT id, family, brand, group_slug, subgroup, attrs, short_html FROM products WHERE id = ANY($1::uuid[])', [rows.map((r) => r.id)])).map((r) => [r.id, r]));
  const fams = [...new Set(rows.filter((r) => r.opts > 1).map((r) => info.get(r.id)?.family).filter(Boolean))];
  const kin = new Map();
  if (fams.length) for (const r of await many(`SELECT family, attrs FROM products WHERE family = ANY($1) AND NOT pending AND ${LISTED_SQL()}`, [fams])) (kin.get(r.family) || kin.set(r.family, []).get(r.family)).push(r.attrs);
  return rows.map((r) => {
    const x = info.get(r.id);
    if (!x) return r;
    const sub = x.subgroup && x.subgroup !== 'diger' ? subgroupName(x.group_slug, x.subgroup) || '' : '';
    const specs = listSpecs(r.opts > 1 && kin.has(x.family) ? mergeFamily(kin.get(x.family)) : x.attrs);
    // Özelliği az olan tek çeşitli üründe kısa açıklama; yalnız adı ve kodu tekrar eden metin yazılmaz.
    const text = specs.length < 3 && !(r.opts > 1) ? plainText(x.short_html) : '';
    const note = text.length > r.name.length + 12 && !/ürün kodu/i.test(text) && !text.includes(`(${r.sku})`) ? clipText(text, 170) : '';
    return { ...r, brand: x.brand || '', sub, specs, ...(note ? { note } : {}), ...(confirmDelivery({ brand: x.brand, name: r.name }) ? { confirm: true } : {}) };
  });
}

/** Kategorinin bölümü ve o bölümün kategorileri (sol sütun): { name, items: [{ slug, name, n, thumb }] }. */
const groupPhotos = memoize(async () => new Map((await many(
  // Kategoriyi en kalabalık alt kategorisi temsil eder.
  `SELECT DISTINCT ON (group_slug) group_slug, thumb FROM (
     SELECT *, count(*) OVER (PARTITION BY group_slug, subgroup) AS sn FROM products WHERE in_stock AND NOT pending AND thumb IS NOT NULL AND ${LISTED_SQL()}
   ) t ORDER BY group_slug, (subgroup ~ '${MINOR_SUB}'), sn DESC, (sku = ANY($1)) DESC, (price > 0) DESC, jsonb_array_length(images) DESC, price DESC, id`, [THUMB_PINS]
)).map((r) => [r.group_slug, r.thumb])), { ttlMs: 10 * 60_000, max: 1 });
export async function departmentOf(slug) {
  const d = DEPARTMENTS.find((x) => x.groups.includes(slug));
  if (!d) return null;
  const [menu, photos] = await Promise.all([menuGroups(), groupPhotos().catch(() => new Map())]);
  return { name: d.name, items: d.groups.map((g) => menu.find((m) => m.slug === g)).filter(Boolean).map((m) => ({ ...m, thumb: photos.get(m.slug) || '' })) };
}

/** Rehberdeki ürün bağlantıları: en kalabalık alt kategorilerin her birinden bir ürün (önce yorumu, sonra fotoğrafı çok olan). */
export const guidePicks = async (slug, limit = 6) => (await many(
  `SELECT * FROM (
     SELECT DISTINCT ON (subgroup) ${COLS}, subgroup, count(*) OVER (PARTITION BY subgroup) AS sn FROM products
      WHERE group_slug = $1 AND in_stock AND NOT pending AND thumb IS NOT NULL AND ${LISTED_SQL()} AND subgroup !~ '${MINOR_SUB}'
      ORDER BY subgroup, review_count DESC, jsonb_array_length(images) DESC, price DESC, id
   ) t ORDER BY sn DESC, id LIMIT $2`, [slug, limit]
)).map((r) => ({ ...row(r), sub: subgroupName(slug, r.subgroup) || '' }));

const BRAND_LIMIT = 30; // marka süzgecinde en çok gösterilen marka (seçili olanlar her zaman gösterilir)
/**
 * Kategorideki markalar ve ürün sayıları (marka süzgeci): diğer süzgeçler (fiyat, arama, stok) uygulanır, marka seçimi
 * uygulanmaz. Sonuç: [{ key, name, n, on }], en çok ürünü olan önce.
 */
export async function categoryBrands(slug, sub, filters = DEFAULT_FILTERS, ids = null) {
  const { where, params } = categoryWhere(filters, { skipBrand: true, ids });
  const k = params.length + 2;
  const rows = await many(
    `SELECT key, min(btrim(brand)) AS name, count(DISTINCT family)::int AS n FROM (
       SELECT brand, family, ${BRAND_KEY_SQL(`$${k + 1}`, `$${k + 2}`)} AS key FROM products WHERE ${where}
     ) b WHERE key <> '' GROUP BY key ORDER BY n DESC, key`,
    [slug, sub, ...params, FOLD_FROM, FOLD_TO]
  );
  const on = new Set(filters.marka || []);
  return rows.filter((r, i) => i < BRAND_LIMIT || on.has(r.key)).map((r) => ({ key: r.key, name: r.name, n: r.n, on: on.has(r.key) }));
}

/** Kategoride (ya da alt kategoride) stokta listelenen ürün var mı; yoksa sayfa açık kalır ama dizine alınmaz. */
export const hasStock = async (slug, sub = null) => Boolean(await one(`SELECT 1 AS ok FROM products WHERE group_slug = $1 AND ($2::text IS NULL OR subgroup = $2) AND in_stock AND NOT pending AND ${LISTED_SQL()} LIMIT 1`, [slug, sub]));
/** Kategori meta açıklaması için kategori yazısı (yönetim panelinden değiştirilebilir). */
export const categoryMeta = (slug) => one('SELECT slug, name, description_html FROM categories WHERE slug = $1', [slug]);
export const productBySlug = (slug) => one('SELECT * FROM products WHERE slug = $1 AND NOT pending', [slug]);
/** Eski ürün adresinin yönlendiği (görünür) ürün adresi ya da null (slug_redirects; en çok 3 adım zincir). */
export async function slugRedirect(slug) {
  let s = slug;
  for (let i = 0; i < 3; i++) {
    const r = await one('SELECT new_slug FROM slug_redirects WHERE old_slug = $1', [s]);
    if (!r) break;
    s = r.new_slug;
    if (await one('SELECT 1 FROM products WHERE slug = $1 AND NOT pending', [s])) return s;
  }
  return null;
}
export const lastSyncTime = async () => (await one('SELECT finished_at FROM sync_runs WHERE finished_at IS NOT NULL AND ok ORDER BY id DESC LIMIT 1'))?.finished_at ?? null;

/** Üst menü: stokta ürünü olan kategoriler, vitrin sırasıyla (yedek parça ve aksesuar en sonda). */
// Kök şablonda her istekte çağrıldığı için sonuç 60 sn süreç içinde saklanır (hata olursa saklanmaz).
let menuCache = { at: 0, value: null };
export async function menuGroups() {
  if (menuCache.value && Date.now() - menuCache.at < 60_000) return menuCache.value;
  const value = await loadMenuGroups();
  menuCache = { at: Date.now(), value };
  return value;
}
async function loadMenuGroups() {
  const rows = await many(`SELECT group_slug, count(DISTINCT family)::int AS n FROM products WHERE in_stock AND NOT pending AND ${LISTED_SQL()} GROUP BY group_slug`);
  const n = new Map(rows.map((r) => [r.group_slug, r.n]));
  const order = [...Object.keys(groupLabels), ...SPARE_GROUPS];
  const names = Object.fromEntries(groups.map((g) => [g.slug, g.name]));
  // Tek kategorili üst başlıklarda (Bakım) menü alt kategorileri gösterir: stokta ürünü olanlar, çok ürünlüden aza, "Diğer" en sonda.
  const subs = new Map();
  for (const r of await many(`SELECT group_slug, subgroup, count(DISTINCT family)::int AS n FROM products WHERE group_slug = ANY($1) AND in_stock AND NOT pending AND ${LISTED_SQL()} GROUP BY 1, 2 ORDER BY (subgroup = 'diger'), 3 DESC, 2`, [SOLO_GROUPS]).catch(() => [])) {
    const name = subgroupName(r.group_slug, r.subgroup);
    if (name) (subs.get(r.group_slug) || subs.set(r.group_slug, []).get(r.group_slug)).push({ slug: r.subgroup, name, n: r.n });
  }
  return order.filter((slug) => n.get(slug) > 0 && names[slug]).map((slug) => ({ slug, name: names[slug], n: n.get(slug), ...(subs.has(slug) ? { subs: subs.get(slug) } : {}) }));
}

/**
 * Ana sayfa vitrinleri: çok satanlar (son 90 gün, iptal edilmeyen siparişler), yeni eklenenler ve kategori vitrinleri.
 * Yalnızca stokta, fotoğraflı, fiyatlı ve onay beklemeyen (pending = false) ürünler. Sonuç 5 dk süreç içinde saklanır.
 */
const RAILS_TTL = 5 * 60_000;
const RAIL_POOL = 24; // vitrin başına aday sayısı (tekrar eden ürünler atılınca yine yeterli ürün kalsın)
let railsCache = { at: 0, value: null, loading: null };
export async function homeRails() {
  if (railsCache.value && Date.now() - railsCache.at < RAILS_TTL) return railsCache.value;
  // Aynı anda gelen istekler tek hesaplamayı bekler; hata olursa sonuç saklanmaz.
  if (!railsCache.loading) {
    railsCache.loading = loadHomeRails()
      .then((value) => {
        railsCache = { at: Date.now(), value, loading: null };
        return value;
      })
      .catch((err) => {
        railsCache.loading = null;
        throw err;
      });
  }
  return railsCache.loading;
}

// Ana sayfa vaadiyle tutarlı: vitrinlerde de yalnızca HOME_MAX altındaki ürünler. max: fiyat sınırının parametre numarası.
const RAIL_WHERE = (max, t = '') => `${t}in_stock AND NOT ${t}pending AND ${t}price > 0 AND ${t}price < ${max} AND ${t}thumb IS NOT NULL AND ${PHOTO_READY_SQL(t)}`;
// Vitrin havuzlarında yedek parça ve aksesuar yer almaz (ana sayfa kuralı).
const RAIL_NO_PARTS = (t = '') => `${t}group_slug NOT IN (${PART_SQL})`;
/** Vitrin havuzu sorguları (veritabanı olmadan test edilebilsin diye dışa açık). */
export const RAIL_SQL = {
  // Çok satanlar: son 90 gün, iptal edilmeyen siparişler. $1: aday sayısı, $2: fiyat sınırı.
  sold: `SELECT ${COLS.split(', ').map((c) => `p.${c}`).join(', ')}
         FROM (SELECT oi.product_id, sum(oi.quantity) AS qty
                 FROM order_items oi JOIN orders o ON o.id = oi.order_id
                WHERE o.status <> 'iptal' AND o.created_at > now() - interval '90 days' AND oi.product_id IS NOT NULL
                GROUP BY oi.product_id) s
         JOIN products p ON p.id = s.product_id
        WHERE ${RAIL_WHERE('$2', 'p.')} AND ${RAIL_NO_PARTS('p.')}
        ORDER BY s.qty DESC, p.name
        LIMIT $1`,
  // Yeni eklenenler: "Tekne ve Yat Malzemeleri" ($3) ürünlerinden en çok 2 tanesi (marintek kataloğu bir anda binlerce ürün ekler);
  // bölümün "Yedek Parça" alt kategorileri vitrine girmez.
  fresh: `SELECT ${COLS} FROM (
           SELECT ${COLS}, created_at, synced_at,
                  row_number() OVER (PARTITION BY group_slug = ANY($3) ORDER BY created_at DESC, synced_at DESC) AS rn, group_slug = ANY($3) AS marine
             FROM products WHERE ${RAIL_WHERE('$2')} AND ${RAIL_NO_PARTS()} AND ${MARINE_PARTS_SQL('$3')}
         ) t WHERE NOT marine OR rn <= 2 ORDER BY created_at DESC, synced_at DESC LIMIT $1`,
  // Satışı olan ürün azsa ana sayfanın popülerlik puanıyla tamamlanır.
  popular: `SELECT ${COLS} FROM products
      WHERE ${RAIL_WHERE('$1')} AND ${RAIL_NO_PARTS()}
      ORDER BY ${SCORE} DESC, random() LIMIT $4`,
};
async function loadHomeRails() {
  const map = CATEGORY_RAILS.flatMap((r) => r.groups.map((g) => [g, r.key]));
  const prefer = CATEGORY_RAILS.flatMap((r) => r.prefer || []);
  const [sold, fresh, cats] = await Promise.all([
    many(RAIL_SQL.sold, [RAIL_POOL, HOME_MAX]),
    many(RAIL_SQL.fresh, [RAIL_POOL, HOME_MAX, MARINE_GROUPS]),
    // Tüm kategori vitrinleri tek sorguda: her vitrin için öncelikli alt kategoriler, sonra popülerlik puanı.
    many(
      `SELECT ${COLS}, rail FROM (
         SELECT ${COLS}, m.rail, row_number() OVER (PARTITION BY m.rail ORDER BY coalesce(subgroup = ANY($6), false) DESC, ${SCORE} DESC, random()) AS rn
           FROM products JOIN unnest($4::text[], $5::text[]) AS m(g, rail) ON m.g = group_slug
          WHERE ${RAIL_WHERE('$7')}
       ) t WHERE rn <= $1 ORDER BY rail, rn`,
      [RAIL_POOL, CORE_GROUPS, POPULAR_BRANDS, map.map((x) => x[0]), map.map((x) => x[1]), prefer, HOME_MAX]
    ),
  ]);
  // Satışı olan ürün azsa ana sayfanın popülerlik puanıyla tamamlanır (yalnızca gerektiğinde sorgulanır).
  const popular = sold.length >= RAIL_MIN ? [] : limitCapped(await many(RAIL_SQL.popular, [HOME_MAX, CORE_GROUPS, POPULAR_BRANDS, RAIL_POOL * 2]), (r) => isMarineGroup(r.group_slug)).slice(0, RAIL_POOL);
  const pools = { 'cok-satan': bestsellerPool(sold.map(row), popular.map(row)), yeni: fresh.map(row) };
  for (const r of cats) (pools[r.rail] ||= []).push(row(r));
  // Başlık: yalnız gerçek satışlar varsa "Çok satanlar", popüler ürünlerle tamamlandıysa "Öne çıkanlar" (lib/rails.js).
  return pickRails([...topRailsFor(sold.length), ...CATEGORY_RAILS], pools);
}

/**
 * Karşılaştırma ucu yanıtı: { products, renamed: [{ from, to }] (eski adres → yeni ürün adresi), missing: bulunamayan adresler }.
 * Yeni adrese çözülen eski adres eksik sayılmaz.
 */
export async function comparePayload(slugs) {
  const { list, renamed } = await resolveSlugPairs(slugs);
  const products = await compareProducts(list);
  const found = new Set(products.map((p) => p.slug));
  const to = new Map(renamed.map((r) => [r.from, r.to]));
  return { products, renamed, missing: slugs.filter((s) => !found.has(to.get(s) || s)) };
}

/** Karşılaştırma: verilen adreslerdeki ürünler (onay bekleyenler hariç), istenen sırayla. */
export async function compareProducts(input) {
  // Eski adres (yerine yeni ürün eklenmiş ürün, slug_redirects) yeni ürüne çözülür.
  const slugs = await resolveSlugs(input).catch(() => input);
  const rows = await many(
    `SELECT sku, name, slug, price, price_label, in_stock, thumb, brand, group_slug, subgroup, attrs, source, admin_qty, meta
       FROM products WHERE slug = ANY($1) AND NOT pending AND price > 0`, // fiyatı 0 olan ürün karşılaştırmada "0 TL" görünmez
    [slugs]
  );
  const names = Object.fromEntries(groups.map((g) => [g.slug, g.name]));
  const by = new Map(rows.map((r) => [r.slug, r]));
  return slugs.filter((s) => by.has(s)).map((s) => {
    const r = by.get(s);
    return {
      slug: r.slug,
      sku: r.sku,
      name: r.name,
      price: Number(r.price),
      priceLabel: r.price_label || '',
      inStock: r.in_stock,
      auto: isAutoPart(r),
      max: maxQtyOf(r.meta, r.admin_qty),
      birim: birimOf(r.attrs),
      thumb: r.thumb,
      brand: r.brand || '',
      group: r.group_slug,
      groupName: names[r.group_slug] || '',
      subgroupName: r.subgroup && r.subgroup !== 'diger' ? subgroupName(r.group_slug, r.subgroup) || '' : '',
      ...(['teklif', 'su'].includes(r.source) ? { codeShown: codeShownOf(r) } : {}),
      attrs: r.attrs && typeof r.attrs === 'object' && !Array.isArray(r.attrs) ? r.attrs : {},
    };
  });
}

const NOISE = /^(marka|model|model kodu|ürün kodu|renk|garanti)$/i;
// Ürün türünü anlatan sözcükler: marka ve " - Boy …" çeşit eki atılır.
const words = (r) => new Set(brandKey(String(r.name || '').split(' - ')[0]).replace(brandKey(r.brand), ' ').split(/[^a-z0-9]+/).filter((w) => w.length > 3));
/**
 * Ürün sayfası karşılaştırma tablosu ve benzer ürünler: stoktaki en yakın `limit` ürün, özellikleriyle; önce aynı alt kategori, yetmezse kategori.
 * Aynı ürünün çeşitleri (products.family) gelmez; her aileden fiyatça en yakın tek çeşit gelir. near: karşılaştırma tablosuna girebilir (aynı alt
 * kategori, aynı tür, yakın fiyat; lib/compare-rules.js compareScore), bu ürünler başta gelir. Fiyatsız teklif ürünleri dıştan takma motor
 * alt kategorilerinde ve teklif ürününün sayfasında gelir.
 */
export async function similarProducts(p, limit = 7) {
  const quotes = Boolean(p.quote_only) || p.group_slug === 'deniz-motoru';
  const sql = (cond, n) => `SELECT * FROM (
       SELECT DISTINCT ON (family) ${COLS}, subgroup, brand, attrs, family FROM products
        WHERE group_slug = $1 AND family <> $4 AND in_stock AND NOT pending AND (price > 0 OR ($3::boolean AND quote_only)) AND thumb IS NOT NULL ${cond}
        ORDER BY family, abs(price - $2), id
     ) t ORDER BY abs(price - $2), id LIMIT ${n}`;
  const base = [p.group_slug, p.price, quotes, p.family];
  const rows = await many(sql('AND subgroup = $5', 250), [...base, p.subgroup || 'diger']);
  if (rows.length < 4) {
    const have = new Set(rows.map((r) => r.family));
    rows.push(...(await many(sql('', 60), base)).filter((r) => !have.has(r.family)));
  }
  const keys = Object.keys(p.attrs || {}).filter((k) => !NOISE.test(k));
  const names = words(p);
  const price = Number(p.price);
  const score = (r) => {
    const shared = keys.filter((k) => r.attrs?.[k]).length;
    const own = words(r);
    const common = [...own].filter((w) => names.has(w)).length;
    const alike = common / Math.max(1, new Set([...own, ...names]).size);
    const gap = price > 0 && Number(r.price) > 0 ? Math.abs(Math.log(Number(r.price) / price)) : 2;
    return Math.min(shared, 4) * 0.5 + Math.min(common, 2) * 0.4 + alike * 1.2 - gap;
  };
  const cand = rows.map((r, i) => ({ r, i, same: r.subgroup === p.subgroup ? 0 : 1, c: compareScore(p, r), s: score(r) }));
  // Ortak özelliği olan en az 2 aday varsa tabloda karşılaştıracak değeri olmayanlar yer almaz.
  const rich = cand.filter((x) => x.c !== null && sharedAttrs(p, x.r) > 0);
  if (rich.length >= 2) cand.forEach((x) => { if (x.c !== null && !rich.includes(x)) x.c = null; });
  const list = cand
    .sort((a, b) => Number(a.c === null) - Number(b.c === null) || (a.c !== null ? b.c - a.c : 0) || a.same - b.same || b.s - a.s || a.i - b.i)
    .map((x) => ({ ...row(x.r), brand: x.r.brand || '', attrs: x.r.attrs || {}, near: x.c !== null, c: x.c }));
  // Model adlı ürünlerde (motor, scooter, bot) önce başka modeller, sonra aynı modelin renk / boy çeşitleri.
  if (p.source === 'marintek') return list.slice(0, limit);
  const near = choose(list.filter((x) => x.near), limit, new Set(), p.name);
  near.splice(0, 3, ...near.slice(0, 3).sort((a, b) => b.c - a.c));
  return [...near, ...choose(list.filter((x) => !x.near).slice(0, 40), limit - near.length, new Set(), p.name)];
}

/** Aynı ürünün çeşitleri (kendisi dahil; farklı ölçü / renk): fiyat sırasıyla. Tek çeşitli ürünlerde boş dizi. */
export async function familyOf(p) {
  if (p.source !== 'marintek' || !p.family) return [];
  const rows = await many(
    `SELECT ${COLS}, attrs FROM products WHERE family = $1 AND NOT pending AND ${LISTED_SQL()} ORDER BY price, name, id LIMIT 80`,
    [p.family]
  );
  return rows.length > 1 ? rows.map((r) => ({ ...row(r), attrs: r.attrs || {}, ...(YAN.has(r.sku) ? { yan: true } : {}) })) : [];
}

// Alt kategori kartında kapağı tercih edilen ürünler (kendiliğinden seçilen fotoğraf teknik çizim, tablo ya da yan parça olan gruplar; 2026-12-24
// tek tek bakıldı). Stokta yoksa otomatik seçim sürer.
const THUMB_PINS = ['TOHATSU-M9.9D2', '0136821', '1465002', '0862565', '2666111', '3329115', '2624212', '1620572', '1620110', '4836535', '4036324', '5158701B', '5058060', '2252608B'];
/** Kategorideki alt kategorilerin temsil fotoğrafı: { altSlug: thumb } ve '' anahtarında kategorinin kendisi. */
export async function groupThumbs(slug) {
  const rows = await many(
    `SELECT DISTINCT ON (subgroup) subgroup, thumb, price FROM products
      WHERE group_slug = $1 AND in_stock AND NOT pending AND thumb IS NOT NULL AND ${LISTED_SQL()}
      ORDER BY subgroup, (sku = ANY($2)) DESC, (price > 0) DESC, jsonb_array_length(images) DESC, price DESC, id`,
    [slug, THUMB_PINS]
  );
  const out = Object.fromEntries(rows.map((r) => [r.subgroup, r.thumb]));
  out[''] = [...rows].sort((a, b) => Number(b.price) - Number(a.price))[0]?.thumb || '';
  return out;
}
