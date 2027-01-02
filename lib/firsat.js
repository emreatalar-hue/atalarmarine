// "Yeni gelenler ve fırsatlar" sayfası (/yeni-ve-firsatlar; Emre'nin kararı, 2027-01-02). Üç liste:
// - Yeni gelenler: son YENI_GUN günde eklenen, stoktaki ürünler; ilk katalog yüklemesi (ACILIS ve öncesi) yeni sayılmaz.
// - Fiyatı düşenler: bugünkü fiyat, düşüşten önceki 30 günde uygulanan EN DÜŞÜK fiyattan en az %5 ucuzsa. Geçmiş (price_log) düşüşten önceki
//   30 günü kapsamıyorsa ürün gösterilmez; "önceki fiyat" uydurulmaz. %50'den büyük düşüş veri hatası sayılır, gösterilmez.
// - Kargosu ücretsiz uygun fiyatlılar: kargo sınırı ile UYGUN_TAVAN arasındaki ürünler (kategori başına en çok 2, günlük değişir).
import { many, query } from './db.js';
import { COLS, famRow, row, groupLabels } from './catalog.js';
import { memoize } from './memo.js';
import { ANA_AD } from './aile-sql.js';
import { PHOTO_READY_SQL } from './photo-ready.js';
import { SHIPPING_THRESHOLD } from './shipping.js';

export const YENI_GUN = 45;
export const ACILIS = '2026-12-27';
export const UYGUN_TAVAN = 2500;
const ADET = 24;
const TTL = { ttlMs: 600_000 };
const SAT = (t = '') => `${t}in_stock AND NOT ${t}pending AND NOT ${t}quote_only AND ${t}price > 0 AND ${t}thumb IS NOT NULL AND ${PHOTO_READY_SQL(t)}`;
const YENI = (t = '') => `${SAT(t)} AND ${t}created_at > now() - interval '${YENI_GUN} days' AND (${t}created_at AT TIME ZONE 'Europe/Istanbul')::date > '${ACILIS}'`;
const PCOLS = COLS.split(', ').map((c) => `p.${c}`).join(', ');
const GUN = "(now() AT TIME ZONE 'Europe/Istanbul')::date::text";

/** Yeni ürünü olan kategoriler: [{ slug, name, n }], en çok yenisi olan önce. */
export const yeniKategoriler = memoize(async () => (await many(`SELECT group_slug AS slug, count(DISTINCT family)::int AS n FROM products WHERE ${YENI()} GROUP BY 1 ORDER BY 2 DESC, 1`))
  .filter((r) => groupLabels[r.slug]).map((r) => ({ ...r, name: groupLabels[r.slug] })), TTL);

/** Yeni ürün kartları. kategori yoksa kategori başına en çok 2 kart (kargosu ücretsiz olanlardan), günlük değişen karışım. Çeşitler tek kartta. */
export const yeniGelenler = memoize(async (kategori = '') => (await many(
  `WITH f AS (
     SELECT family, count(*)::int AS opts, ${ANA_AD('name', 'min')} AS n1, ${ANA_AD('name', 'max')} AS n2, max(price) AS pmax, max(created_at)::date AS gun,
            (array_agg(id ORDER BY price, id))[1] AS rid
       FROM products WHERE ${YENI()} AND (($1 = '' AND price >= $3) OR group_slug = $1) GROUP BY family
   ), t AS (
     SELECT ${PCOLS}, f.opts, f.n1, f.n2, f.pmax, f.gun, row_number() OVER (PARTITION BY p.group_slug ORDER BY f.gun DESC, md5(p.id::text || ${GUN})) AS rn
       FROM f JOIN products p ON p.id = f.rid
   ) SELECT * FROM t WHERE $1 <> '' OR rn <= 2 ORDER BY CASE WHEN $1 = '' THEN rn END, gun DESC, md5(id::text || ${GUN}) LIMIT $2`, [kategori, kategori ? ADET * 2 : ADET, SHIPPING_THRESHOLD])).map(famRow), TTL);

export const DUSEN_SQL = `WITH son AS (
    SELECT DISTINCT ON (l.product_id) l.product_id, l.at, l.price FROM price_log l ORDER BY l.product_id, l.at DESC
  ), d AS (
    SELECT s.product_id, s.at, (SELECT min(x.price) FROM (
        SELECT l.price, l.at, lead(l.at) OVER (ORDER BY l.at) AS bitis FROM price_log l WHERE l.product_id = s.product_id
      ) x WHERE x.at < s.at AND x.bitis > s.at - interval '30 days') AS onceki,
      (SELECT min(l.at) FROM price_log l WHERE l.product_id = s.product_id) AS ilk
      FROM son s WHERE s.at > now() - interval '30 days'
  ) SELECT ${PCOLS}, d.onceki::float8 AS onceki FROM d JOIN products p ON p.id = d.product_id
   WHERE ${SAT('p.')} AND d.ilk <= d.at - interval '30 days' AND p.price <= d.onceki * 0.95 AND p.price >= d.onceki * 0.5
   ORDER BY p.price / d.onceki, p.id LIMIT ${ADET}`;
/** Fiyatı düşenler: kart + onceki (düşüşten önceki 30 günün en düşük fiyatı). */
export const dusenler = memoize(async () => (await many(DUSEN_SQL)).map((r) => ({ ...row(r), onceki: r.onceki })), TTL);

export const uygunFiyatli = memoize(async () => (await many(
  `SELECT * FROM (
     SELECT ${PCOLS}, row_number() OVER (PARTITION BY p.group_slug ORDER BY md5(p.id::text || ${GUN})) AS rn
       FROM products p WHERE ${SAT('p.')} AND p.price >= $1 AND p.price <= $2 AND p.subgroup !~ '(yedek-parca|diger)$' AND p.attrs->'Satış birimi' IS NULL
   ) t WHERE rn <= 2 ORDER BY rn, md5(id::text || ${GUN}) LIMIT $3`, [SHIPPING_THRESHOLD, UYGUN_TAVAN, 16])).map(row), TTL);

/** Eski geçmiş satırlarını siler (ürünün son satırı ve son 120 gün kalır). */
export const priceLogCleanup = async () => (await query(`DELETE FROM price_log l WHERE l.at < now() - interval '120 days' AND EXISTS (SELECT 1 FROM price_log y WHERE y.product_id = l.product_id AND y.at > l.at AND y.at < now() - interval '90 days')`)).rowCount;
