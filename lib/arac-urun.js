// Hesaplama araçlarının önerdiği ürünler: ölçü (çap cm, mm², Ah, W, litre, zincir çapı mm) ürün adından okunur. Yalnız stoktaki, fiyatlı ürünler.
import { many } from './db.js';
import { memoize } from './memo.js';
import { PHOTO_READY_SQL } from './photo-ready.js';
import { BIRIM_SQL } from './unit.js';

const num = (s) => Number(String(s).replace(',', '.'));
// [kaynak koşulu, addan değer, adından tür]
const TANIM = {
  usturmaca: ["p.subgroup = 'usturmaca-ve-ekipmani' AND p.name ILIKE '%usturma_a%' AND p.name !~* 'kılıf|pompa|askı|balon|kıç|pruva|baş |hull guard|sepet|taşıyıcı|halat|tuff end'", (n) => num(/(\d+(?:,\d+)?) ?x ?\d+(?:,\d+)? ?cm/i.exec(n)?.[1])],
  boya: ["p.subgroup = 'zehirli-boya' AND p.name ~* 'zehirli boya'", (n) => num(/(\d+(?:,\d+)?) ?(?:l|lt|litre)(?![a-zçğıöşü])/i.exec(n)?.[1])],
  aku: ["p.group_slug = 'aku-gunes-enerjisi' AND p.subgroup IN ('jel-agm-aku', 'lityum-aku') AND p.name ~ '12(,8)? V' AND p.name !~* 'marş|start'", (n) => num(/(\d+(?:,\d+)?) Ah/.exec(n)?.[1]), (n) => (/lityum/i.test(n) ? 'lityum' : 'agm')],
  panel: ["p.subgroup = 'gunes-paneli' AND p.name ~* 'güneş paneli$'", (n) => num(/(\d+) W /.exec(n)?.[1])],
  kablo: ["p.group_slug = 'tekne-elektrik' AND p.name ~* '(akü kablosu|tekli (marin elektrik )?kablo)' AND p.name ~* 'mm²' AND p.name !~* 'terminal|pabu'", (n) => num(/mm² (\d+(?:,\d+)?)/.exec(n)?.[1] ?? /(\d+(?:,\d+)?) mm²/.exec(n)?.[1])],
  zincir: ["p.subgroup = 'zincir-ve-ekipmani' AND p.attrs ? 'Satış birimi' AND p.name ~* 'zincir'", (n, a) => num(String([].concat(a?.['Çap'] ?? a?.['Ø (mm)'] ?? '')[0] ?? '').match(/\d+(?:,\d+)?/)?.[0])],
};

/** Aracın aday ürünleri: [{ sku, slug, name, brand, thumb, price, birim, deger, tur }]. Okunamazsa boş liste. */
export const aracUrunleri = memoize(async (key) => {
  const t = TANIM[key];
  if (!t) return [];
  const rows = await many(
    `SELECT p.sku, p.slug, p.name, coalesce(p.brand, '') AS brand, p.thumb, p.price::float8 AS price, p.attrs, ${BIRIM_SQL}
       FROM products p WHERE p.in_stock AND NOT p.pending AND p.price > 0 AND p.thumb IS NOT NULL AND ${PHOTO_READY_SQL('p.')} AND ${t[0]} ORDER BY p.price, p.sku LIMIT 400`
  );
  // Aynı ölçü + marka + tür için tek ürün (renk çeşitleri tekrar etmesin): en uygun fiyatlısı.
  const gor = new Set();
  return rows.map(({ attrs, ...r }) => ({ ...r, deger: t[1](r.name, attrs), tur: t[2] ? t[2](r.name) : '' }))
    .filter((r) => r.deger > 0 && !gor.has(`${r.brand}|${r.deger}|${r.tur}`) && gor.add(`${r.brand}|${r.deger}|${r.tur}`));
}, { ttlMs: 300_000 });
