// marintek.store tam katalog taraması: veritabanı tarafı (marintek_scans, marintek_pages; db/schema.sql).
// - runMarintekScan: crawlMarintek ile tüm ürün sayfalarını sırayla okur, her sayfayı okunduğu anda marintek_pages'e yazar (bellekte
//   birikmez). Kendi danışma kilidi vardır (eşitlemeyle aynı anda çalışabilir; eşitleme yalnız tamamlanmış taramayı kullanır).
// - Tarama sonucu ürünlere eşitlemede (lib/sync/run.js) uygulanır: loadMarintekScan son geçerli taramanın çeşitlerini sade biçimde,
//   pageData ürün verisini parti parti verir.
// - Takvim: lib/sync/marintek-schedule.js; scripts/sync.mjs dakikada bir marintekDue ile bakar.
import { pool, query, one, many } from '../db.js';
import { crawlMarintek, invalidScan, realBrand, variantName } from './marintek.js';
import { parseMarintekTree } from './marintek-cats.js';
import TREE from './marintek-tree.js';
import { canResume, marintekDue } from './marintek-schedule.js';

const SCAN_LOCK = 772002;

/** Ürün sayfasının saklanan sade hâli (çeşit adları hesaplanmış). */
export function compactProduct(p) {
  return {
    slug: p.slug,
    url: p.url,
    title: p.title,
    brand: p.brand || '',
    description: p.description || '',
    desc: p.desc || [],
    crumbs: p.crumbs || [],
    props: p.props || [],
    images: p.images || [],
    variants: (p.variants || []).map((v) => ({ sku: v.sku, attrs: v.attrs || [], cur: v.cur, fx: v.fx, usd: v.usd, tl: v.tl, stockText: v.stockText, inStock: !!v.inStock, images: v.images || [], name: variantName(p, v) })),
  };
}

/** Kayıtlı ağaçla canlı ağacın farkı: { added: [ad], removed: [ad] } (yalnız bilgi; ağaç elle yenilenir). */
export function treeDiff(html, saved = TREE.tree || []) {
  const live = parseMarintekTree(html);
  if (!live.length) return null;
  const key = (t, s) => `${t.mt}/${s?.mt || ''}`;
  const name = (t, s) => (s ? `${t.name} › ${s.name}` : t.name);
  const flat = (tree) => new Map(tree.flatMap((t) => [[key(t), name(t)], ...t.subs.map((s) => [key(t, s), name(t, s)])]));
  const a = flat(live);
  const b = flat(saved);
  return { added: [...a].filter(([k]) => !b.has(k)).map(([, n]) => n), removed: [...b].filter(([k]) => !a.has(k)).map(([, n]) => n) };
}

/** Geçerli biten taramanın sonuçları son geçerli durum olur (okunamayan / kaldırılan sayfanın son verisi korunur). */
async function promote(scanId) {
  await query(
    `UPDATE marintek_pages SET scan_id = new_scan, status = new_status, data = CASE WHEN new_status = 'ok' THEN new_data ELSE data END,
            fetched_at = CASE WHEN new_status = 'ok' THEN now() ELSE fetched_at END, new_scan = NULL, new_status = NULL, new_data = NULL
      WHERE new_scan = $1`,
    [scanId]
  );
}
/** Bekleyen (geçersiz / yarıda kalmış taramanın) sonuçları silinir; hiç geçerli okunmamış sayfa satırları da. */
async function discard() {
  await query('UPDATE marintek_pages SET new_scan = NULL, new_status = NULL, new_data = NULL WHERE new_scan IS NOT NULL');
  await query("DELETE FROM marintek_pages WHERE status = 'new' AND new_scan IS NULL");
}

/** Yarıda kalmış (süreç kapanmış) taramalar geçersiz sayılır. Yalnız tarama kilidi alınabiliyorsa (başka tarama sürmüyorsa). */
export async function cleanupStaleScans() {
  const c = await pool().connect();
  try {
    if (!(await c.query('SELECT pg_try_advisory_lock($1) AS ok', [SCAN_LOCK])).rows[0].ok) return 0;
    try {
      // Sürdürülebilir yarım tarama (canResume: son dilimden sonra, son 12 saatte başlamış) 'paused' olur: okunan sayfalar saklanır,
      // sonraki çalışma kaldığı yerden sürer. Diğerleri geçersizdir.
      const rows = await many("SELECT id, started_at, status FROM marintek_scans WHERE status IN ('running', 'paused')");
      const keep = rows.filter((r) => canResume(r.started_at)).map((r) => r.id);
      await c.query("UPDATE marintek_scans SET status=CASE WHEN id = ANY($1::bigint[]) THEN 'paused' ELSE 'invalid' END, finished_at=NULL, note='yarıda kaldı (süreç kapandı)' WHERE status IN ('running', 'paused')", [keep]);
      if (!keep.length) await discard();
      return rows.filter((r) => r.status === 'running').length;
    } finally {
      await c.query('SELECT pg_advisory_unlock($1)', [SCAN_LOCK]).catch(() => {});
    }
  } finally {
    c.release();
  }
}

/** Takvime göre tarama zamanı geldi mi (lib/sync/marintek-schedule.js). */
export async function scanDue(now = new Date()) {
  const scans = await many('SELECT started_at, status FROM marintek_scans ORDER BY id DESC LIMIT 20');
  return marintekDue(now, scans);
}

/**
 * Tam tarama. Dönüş: { id, status, total, ok, gone, failed, variants, note } ya da başka tarama sürüyorsa { skipped }.
 * Geçersiz tur (lib/sync/marintek.js invalidScan / crawlMarintek hata): status 'invalid'; eşitleme bu taramayı kullanmaz.
 */
export async function runMarintekScan({ log = () => {}, ...crawlOpts } = {}) {
  const c = await pool().connect();
  c.on('error', () => {});
  if (!(await c.query('SELECT pg_try_advisory_lock($1) AS ok', [SCAN_LOCK])).rows[0].ok) {
    c.release();
    return { skipped: 'Başka bir marintek taraması sürüyor.' };
  }
  let scan = null;
  try {
    // Kilit bizde: 'running' görünen tarama yarıda kalmıştır. Son dilimden sonra başlamış yarım
    // tarama kaldığı yerden sürdürülür; dilimden önce başlamışsa bırakılır, yeni tarama başlar (canResume).
    const half = (await many("SELECT id, started_at FROM marintek_scans WHERE status IN ('running', 'paused') ORDER BY id DESC")).find((r) => canResume(r.started_at)) || null;
    await query("UPDATE marintek_scans SET status='invalid', finished_at=coalesce(finished_at, now()), note='yarıda kaldı (süreç kapandı)' WHERE status IN ('running', 'paused') AND id IS DISTINCT FROM $1", [half?.id ?? null]);
    const prev = await one("SELECT total FROM marintek_scans WHERE status='done' ORDER BY id DESC LIMIT 1");
    let skip = new Map();
    if (half) {
      scan = await one("UPDATE marintek_scans SET status='running', note='' WHERE id=$1 RETURNING id", [half.id]);
      const rows = await many("SELECT slug, jsonb_array_length(coalesce(new_data->'variants', '[]'::jsonb)) AS n FROM marintek_pages WHERE new_scan = $1 AND new_status = 'ok'", [scan.id]);
      skip = new Map(rows.map((r) => [r.slug, Number(r.n)]));
      log(`marintek tarama #${scan.id} kaldığı yerden sürüyor (okunmuş ${skip.size} sayfa).`);
    } else {
      await discard();
      scan = await one('INSERT INTO marintek_scans DEFAULT VALUES RETURNING id');
      log(`marintek tarama #${scan.id} başladı.`);
    }
    // Sonuçlar new_* sütunlarına yazılır; tarama geçerli bitince aktarılır (promote), geçersizse silinir.
    const write = async ({ slug, status, product }) => {
      await query(
        `INSERT INTO marintek_pages (slug, scan_id, status, new_scan, new_status, new_data) VALUES ($1, 0, 'new', $2, $3, $4)
         ON CONFLICT (slug) DO UPDATE SET new_scan = EXCLUDED.new_scan, new_status = EXCLUDED.new_status, new_data = EXCLUDED.new_data`,
        [slug, scan.id, status, status === 'ok' ? JSON.stringify(compactProduct(product)) : null]
      );
    };
    const r = await crawlMarintek({ prevTotal: Number(prev?.total) || 0, skip, onPage: write, log, ...crawlOpts });
    const bad = invalidScan(r);
    const diff = r.tree ? treeDiff(r.tree) : null;
    const notes = [];
    if (bad) notes.push(`okunamayan sayfa çok (${r.failed}/${r.total}): ${r.failedSlugs.slice(0, 5).join(', ')}`);
    else if (r.failed) notes.push(`okunamayan ${r.failed}: ${r.failedSlugs.slice(0, 5).join(', ')}`);
    if (diff && (diff.added.length || diff.removed.length)) notes.push(`kategori ağacı değişti (yeni: ${diff.added.slice(0, 8).join(', ') || '-'}; kalkan: ${diff.removed.slice(0, 8).join(', ') || '-'}); scripts/marintek-categories.mjs ile yenileyin`);
    const status = bad ? 'invalid' : 'done';
    if (status === 'done') await promote(scan.id);
    else await discard();
    await query('UPDATE marintek_scans SET finished_at=now(), status=$2, total=$3, ok=$4, gone=$5, failed=$6, variants=$7, note=$8 WHERE id=$1', [scan.id, status, r.total, r.ok, r.gone, r.failed, r.variants, notes.join('; ')]);
    log(`marintek tarama #${scan.id} ${status === 'done' ? 'tamamlandı' : 'GEÇERSİZ'}: ${r.ok}/${r.total} ürün sayfası, ${r.variants} çeşit okundu; kaldırılmış ${r.gone}, okunamayan ${r.failed}${notes.length ? `; ${notes.join('; ')}` : ''}.`);
    return { id: scan.id, status, ...r, tree: undefined, note: notes.join('; ') };
  } catch (err) {
    if (scan) await query("UPDATE marintek_scans SET finished_at=now(), status='invalid', note=$2 WHERE id=$1", [scan.id, String(err.message).slice(0, 500)]).catch(() => {});
    await discard().catch(() => {});
    log(`HATA marintek tarama${scan ? ` #${scan.id}` : ''}: ${err.message}. Ürünlere dokunulmadı.`);
    return { id: scan?.id ?? null, status: 'invalid', note: err.message };
  } finally {
    await c.query('SELECT pg_advisory_unlock($1)', [SCAN_LOCK]).catch(() => {});
    c.release();
  }
}

/** Son geçerli tarama: { id, finished_at, applied_at, total, ok, failed, variants } ya da null. */
export const lastDoneScan = () => one("SELECT id, finished_at, applied_at, total, ok, failed, variants FROM marintek_scans WHERE status='done' ORDER BY id DESC LIMIT 1");

/**
 * Taramanın plan verisi (sade): { variants: [{ sku, slug, cur, fx, usd, tl, inStock, brand, name }], failedSlugs, prevMap: { KOD: slug } }.
 * variants: bu taramada okunan sayfalar; failedSlugs: bu taramada okunamayan sayfalar (verileri son başarılı okumadan; ürünleri
 * korunur); prevMap: verisi olan tüm sayfaların kodları. Bu taramada görülmeyen ya da kaldırılmış sayfaların ürünleri variants'ta
 * yoktur (kapanır).
 */
export async function loadMarintekScan(scanId) {
  const rows = await many(
    `SELECT p.slug, p.status, p.scan_id, coalesce(p.data->>'brand', '') AS brand, v->>'sku' AS sku, v->>'cur' AS cur, (v->>'fx')::float8 AS fx,
            (v->>'usd')::float8 AS usd, (v->>'tl')::float8 AS tl, coalesce((v->>'inStock')::boolean, false) AS "inStock", v->>'name' AS name
       FROM marintek_pages p CROSS JOIN LATERAL jsonb_array_elements(coalesce(p.data->'variants', '[]'::jsonb)) v
      WHERE p.data IS NOT NULL AND p.status IN ('ok', 'failed')`
  );
  const variants = [];
  const prevMap = {};
  for (const r of rows) {
    const sku = String(r.sku || '').toUpperCase();
    if (!sku) continue;
    prevMap[sku] = r.slug;
    if (r.status === 'ok' && Number(r.scan_id) === Number(scanId)) variants.push({ sku, slug: r.slug, cur: r.cur, fx: r.fx, usd: r.usd, tl: r.tl, inStock: r.inStock, brand: BRAND_FIX[r.slug] || realBrand(r.brand), name: r.brand && !realBrand(r.brand) && String(r.name || '').startsWith(`${r.brand} `) ? r.name.slice(r.brand.length + 1) : r.name });
  }
  const failedSlugs = (await many("SELECT slug FROM marintek_pages WHERE scan_id = $1 AND status = 'failed'", [scanId])).map((r) => r.slug);
  return { variants, failedSlugs, prevMap };
}

// Kaynaktaki bariz yazım hataları (ürün adı ve özellik adı sitede düzgün görünsün).
const TYPOS = [
  [/\b(?:Kavelata|Kaveleta)\b/g, 'Kavaleta'], [/\bkavelata\b/g, 'kavaleta'], [/\bPlasitk\b/g, 'Plastik'], [/\bNu[vo]a Rade\b|\bNouva Rade\b|\bNuova rade\b/g, 'Nuova Rade'], [/\bTrunucu\b/g, 'Turuncu'], [/\bAlumin(?:y)?um\b/g, 'Alüminyum'],
  [/\b([Rr])üzgar/g, '$1üzgâr'], [/(?<!\p{L})([İi])mkan/gu, '$1mkân'], [/\b([Aa])mpreraj/g, '$1mperaj'], [/([Aa])ğızı(?!\p{L})/gu, '$1ğzı'], [/\bKamiş(?!\p{L})/gu, 'Kamış'], [/\bYuvasi\b/g, 'Yuvası'], [/\bRaylari\b/g, 'Rayları'], [/usturmacası/g, 'usturmaçası'],
  [/\bBOoy\b/g, 'Boy'], [/\b([Ff])ltresi/g, '$1iltresi'], [/\bNgk\b/g, 'NGK'], [/\bSine ?(12|24) ?V\b/g, 'Sine $1 V'], [/(Sine (?:12|24) V \/ )([123])000 ?W\b/g, '$1$2.000 W'],
  [/performaslı/g, 'performanslı'], [/\bFrın\b/g, 'Fırın'], [/bağlatılı/g, 'bağlantılı'], [/antifiriz/g, 'antifriz'], [/\bSytems\b/g, 'Systems'], [/\bVirtifrigo\b/g, 'Vitrifrigo'], [/isolasyon/g, 'izolasyon'], [/\bmakina\b/g, 'makine'], [/\bAntreman\b/g, 'Antrenman'],
  // Tüpgaz dedantör basıncı 28-30 mbar'dır; kaynakta birim yanlış ("bar").
  [/(Butan\s*\/\s*Propan\s+28\s*-\s*30)\s*bar\b/gi, '$1 mbar'],
];
// Kaynakta markası yanlış girilmiş sayfalar: MC²X, Quick'in cayro dengeleyici serisidir (aynı serideki ürünler Quick markalıdır).
const BRAND_FIX = { 'mc2x-dokunmatik-ekranli-kontrol-paneli': 'Quick' };
// Adres, slug ve görsel alanları (boşluksuz, "/" ya da "-" içeren küçük harfli dizgiler) olduğu gibi kalır; yoksa kaynak bağlantısı bozulur.
const isAddress = (s) => /^https?:|^\/\S*$|^[a-z0-9]+(?:[-_/.][a-z0-9]+)+$/.test(s);
const typo = (s) => (isAddress(s) ? s : TYPOS.reduce((x, [re, to]) => x.replace(re, to), s));
export const fixTypos = (d) => (typeof d === 'string' ? typo(d) : Array.isArray(d) ? d.map(fixTypos) : d && typeof d === 'object' ? Object.fromEntries(Object.entries(d).map(([k, x]) => [k, fixTypos(x)])) : d);

/** Sayfaların saklanan verisi (parti parti): Map(slug → ürün). */
export async function pageData(slugs) {
  const rows = await many("SELECT slug, data FROM marintek_pages WHERE slug = ANY($1::text[]) AND data IS NOT NULL", [slugs]);
  return new Map(rows.map((r) => [r.slug, { ...fixTypos(r.data), brand: BRAND_FIX[r.slug] || realBrand(r.data.brand) }]));
}
