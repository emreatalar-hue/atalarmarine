// Eşitleme: kaynaklardan gelen ürünleri veritabanına işler. Kaynakta olmayan ürün silinmez, satışa kapatılır.
import { createHash } from 'node:crypto';
import { query, one, many, pool } from '../db.js';
import { applyPanelRates, refreshRates } from '../kur.js';
import { fetchSu, slugify } from './sualti.js';
import { fetchBati, BATI_GROUP } from './bati.js';
import { lastListing, loadDekaCatalog, dekaItems, MAX_AGE_DAYS } from './deka.js';
import { fotoDuzelt } from './foto-duzelt.js';
import { applyMarintek } from './marintek-apply.js';
import { isMarineGroup } from './marintek-cats.js';
import { removedSkus } from '../removed.js';
import { fetchTeklif, TEKLIF_GROUP } from './teklif.js';
import { registerImages, localUrl, storedDims } from '../image-cache.js';
import { goodPhoto } from '../image-size.js';
import { subgroupFor } from './subgroups.js';
import groups from './groups.js';
import { guardPrice } from '../price-guard.js';
import { validGtin } from '../merchant-feed.js';

const LOCK_KEY = 772001; // aynı anda tek eşitleme çalışsın diye PostgreSQL danışma kilidi

export async function seedCategories() {
  for (const [i, g] of groups.entries()) {
    const html = g.text.map((p) => `<p>${p}</p>`).join('');
    // Yönetim panelinden değiştirilmiş bir kategori yazısının üzerine yazılmaz.
    await query(
      `INSERT INTO categories (slug, name, description_html, position) VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO UPDATE SET position = EXCLUDED.position,
         description_html = CASE WHEN categories.description_html = '' THEN EXCLUDED.description_html ELSE categories.description_html END`,
      [g.slug, g.name, html, i]
    );
  }
}

// Yeni ürün hemen yayındadır; yalnız fotoğraf bekleyen teklif ürünleri gizli başlar.
const holdNew = (it) => it.holdPhoto === true;

// Açıklamanın düz metni (etiketler ve tüm boşluklar atılmış): kaynak yalnızca biçim değiştirdiyse (HTML → düz metin) ya da
// yalnızca fotoğraf/kategori gibi alanlar değiştiyse yazılmış özgün açıklama korunur.
const BARE = (x) => `lower(regexp_replace(regexp_replace(replace(coalesce(${x}, ''), chr(160), ' '), '<[^>]*>', '', 'g'), '\\s+', '', 'g'))`;

// Kaynağın verdiği alt kategori (yalnız marintek) özete eklenir; vermeyen kaynakların özeti değişmez. Adresi de girer: yalnız source_url değişen ürün de güncellenir (aile, source_url'den türer).
const hashOf = (it) => createHash('sha256').update(JSON.stringify([it.name, it.shown || '', ...(it.shownShort ? [it.shownShort] : []), it.desc, it.short, it.attrs, it.subcategories, it.images, it.group, it.brand, it.label, ...(it.subgroup ? [it.subgroup, it.url] : [])])).digest('hex');
// Ürünün alt kategorisi: kaynak verdiyse o (marintek), yoksa başlık kuralları.
// autoName: kaynak adı (marintek; gösterilen ad data/cesit-duzelt.json ile düzeltilmişse yer ve adres değişmesin).
const subOf = (it) => it.subgroup || subgroupFor(it.group, it.autoName || it.name);

/**
 * Kaynağın barkod (GTIN, yalnız denetim basamağı doğruysa) ve üretici parça no (mpn) bilgisini products.gtin / products.mpn'e
 * yazar (Merchant feed). İçerik özetine girmez; yalnız değişen satırlar güncellenir. Kaynakta olmayan değer silinir (uydurulmaz).
 */
async function writeIdentifiers(source, items) {
  const skus = [];
  const gtins = [];
  const mpns = [];
  for (const it of items) {
    if (!it || (it.gtin === undefined && it.mpn === undefined)) continue;
    skus.push(it.sku);
    const g = validGtin(it.gtin);
    // batiteknoloji'de gtin alanı çoğunlukla stok kodudur: stok kodu / mpn ile aynı değer barkod sayılmaz.
    gtins.push(g && ![it.sku, it.mpn].some((c) => String(c ?? '').replace(/[\s-]/g, '') === g) ? g : null);
    mpns.push(it.mpn ? String(it.mpn).trim().slice(0, 70) || null : null);
  }
  for (let i = 0; i < skus.length; i += 1000) {
    await query(
      `UPDATE products p SET gtin = u.g, mpn = u.m FROM unnest($1::text[], $2::text[], $3::text[]) AS u(s, g, m)
        WHERE p.sku = u.s AND p.source = $4 AND (p.gtin IS DISTINCT FROM u.g OR p.mpn IS DISTINCT FROM u.m)`,
      [skus.slice(i, i + 1000), gtins.slice(i, i + 1000), mpns.slice(i, i + 1000), source]
    );
  }
}

async function upsert(it, existing, stats) {
  const current = existing.get(it.sku.toUpperCase());
  if (current && current.source !== it.source) {
    stats.skipped++; // aynı kod başka bir kaynaktan gelmiş; dokunulmaz
    return;
  }
  // Teklif ürünü (lib/quote-only.js): fiyat 0 ama satışta; fiyat koruması stok dışı yapmaz.
  const quote = Boolean(it.quote);
  if (quote) it.price = 0;
  else if (guardPrice(it)) stats.unpriced = (stats.unpriced || 0) + 1;
  const hash = hashOf(it);
  if (!current) {
    // slugName: ad ürün kodunu zaten içeriyor (teklif kataloğu) → adres yalnız addan; kod iki kez yazılmaz.
    const base = (it.slugName ? slugify(it.name) : `${slugify(it.autoName || it.name)}-${slugify(it.sku)}`.replace(/^-|-$/g, '')) || slugify(it.sku);
    const insert = (slug) => query(
      `INSERT INTO products (sku, slug, source, name, brand, group_slug, subcategories, description_html, short_html, source_desc_html,
                             attrs, images, thumb, price, list_price, price_label, in_stock, content_hash, source_url, pending, subgroup, quote_only)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$22,$9,$8,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       ON CONFLICT DO NOTHING RETURNING id`,
      [it.sku, slug, it.source, it.name, it.brand, it.group, JSON.stringify(it.subcategories), it.desc, it.shownShort ?? it.short, JSON.stringify(it.attrs), JSON.stringify(it.images), it.thumb, it.price, it.listPrice, it.label, it.inStock, hash, it.url, holdNew(it), subOf(it), quote, it.shown ?? it.desc]
    );
    // Alt kategori eklenirken yazılır (eskiden turun sonundaki regroupByTitle'a kadar 'diger' kalıyordu); grubu değişen üründe
    // de yeni grubun alt kategorisi yazılır. Başlığa göre grup düzeltmesi yine turun sonunda regroupByTitle'dadır.
    // Adres (slug) başka bir ürünle çakışırsa kısa bir ek ile yeniden denenir.
    let r = await insert(base);
    if (!r.rowCount) r = await insert(`${base.slice(0, 150)}-${hash.slice(0, 6)}`);
    if (r.rowCount) stats.created++;
    else stats.skipped++;
    return;
  }
  if (current.content_hash !== hash) {
    // Fotoğrafı magaza.atalarmakina.com'dan (at), irhaltarim.com.tr'den (irhal), eski sucagarden.com.tr döneminden (suca) gelen ya da
    // elle girilen ürünlerde kaynak fotoğrafları kullanılmaz.
    const keepPhotos = ['at', 'manual', 'suca', 'irhal'].includes(current.photo_source);
    await query(
      `UPDATE products SET name=$2, brand=$3, group_slug=$4, subcategories=$5, subgroup=CASE WHEN group_slug = $4 AND NOT $17::boolean THEN subgroup ELSE $16 END,
                           description_html=CASE WHEN rewritten AND ${BARE('source_desc_html')} = ${BARE('$6::text')} THEN description_html ELSE $19 END,
                           short_html=CASE WHEN rewritten AND ${BARE('source_desc_html')} = ${BARE('$6::text')} THEN short_html ELSE $7 END,
                           rewritten=(rewritten AND ${BARE('source_desc_html')} = ${BARE('$6::text')}), rewrite_fail=0, source_desc_html=$6,
                           pending=CASE WHEN $18::boolean THEN pending ELSE (coalesce(hold_pending, pending) AND $15::boolean) END,
                           attrs=$8, images=CASE WHEN $11 THEN images ELSE $9::jsonb END, thumb=CASE WHEN $11 THEN thumb ELSE $10 END,
                           price_label=$12, content_hash=$13, source_url=$14, synced_at=now(), updated_at=now()
        WHERE id=$1`,
      [current.id, it.name, it.brand, it.group, JSON.stringify(it.subcategories), it.desc, it.shownShort ?? it.short, JSON.stringify(it.attrs), JSON.stringify(it.images), it.thumb, keepPhotos, it.label, hash, it.url, holdNew(it), subOf(it), Boolean(it.subgroup), it.source === 'teklif', it.shown ?? it.desc]
    );
    stats.content++;
  }
  if (Number(current.price) !== it.price || current.in_stock !== it.inStock || Number(current.list_price ?? 0) !== Number(it.listPrice ?? 0) || Boolean(current.quote_only) !== quote) {
    await query('UPDATE products SET price=$2, list_price=$3, in_stock=$4, quote_only=$5, synced_at=now(), updated_at=now() WHERE id=$1', [current.id, it.price, it.listPrice, it.inStock, quote]);
    if (Number(current.price) !== it.price) stats.price++;
    if (current.in_stock !== it.inStock) stats.stock++;
  }
}

/** Tüm ürünlere başlık kurallarını uygular; değişen ürün sayısını döner. */
export async function regroupByTitle() {
  // Önce başlığa göre ana grup, ardından o grubun içinde başlığa göre alt kategori.
  const rows = await many('SELECT id, name, group_slug, subgroup, source FROM products');
  // marintek ürünleri (source='marintek') marintek'teki yerinde kalır (başlık kuralı grubunu değiştirmez); "Tekne ve Yat Malzemeleri"
  // gruplarında alt kategori de marintek'tendir.
  const known = new Set((await many('SELECT slug FROM categories')).map((c) => c.slug));
  const ids = [];
  const groupsTo = [];
  const subsTo = [];
  let moved = 0;
  for (const r of rows) {
    // Marintek ürünü marintek'teki yerinde, sualtiscooter ürünü kaynağın verdiği grupta, teklif motorları deniz-motoru'nda kalır.
    const t = r.source === 'teklif' ? TEKLIF_GROUP : r.group_slug;
    const g = t && known.has(t) ? t : r.group_slug;
    const sub = isMarineGroup(g) || g === BATI_GROUP || r.source === 'deka' || r.source === 'teklif' ? r.subgroup || 'diger' : subgroupFor(g, r.name);
    if (g !== r.group_slug || sub !== r.subgroup) {
      ids.push(r.id);
      groupsTo.push(g);
      subsTo.push(sub);
      if (g !== r.group_slug) moved++;
    }
  }
  for (let i = 0; i < ids.length; i += 500) {
    await query(
      `UPDATE products p SET group_slug = u.g, subgroup = u.s FROM unnest($1::uuid[], $2::text[], $3::text[]) AS u(id, g, s)
        WHERE p.id = u.id`,
      [ids.slice(i, i + 500), groupsTo.slice(i, i + 500), subsTo.slice(i, i + 500)]
    );
  }
  return moved;
}

/**
 * Teklif ürünlerinin fotoğraf kapısı (Emre'nin kararları, 2026-12-23): kullanılabilir en az bir fotoğrafı olmayan teklif ürünü gizli bekler
 * (pending); fotoğraf inince kendiliğinden açılır. Kullanılabilir fotoğraf: sahibin fotoğrafı (public/teklif-foto, kuraldan muaf) ya da
 * sunucuya inmiş ve kaliteli distribütör fotoğrafı ("kaliteli ise al": en az 600 × 400 px ve 15 KB; lib/image-size.js). Düşük kaliteli
 * fotoğraflar gösterilmez; yalnız onları olan ürün meta.lowQuality ile işaretlenir. images = kullanılabilir fotoğraflar (sıra korunur; tam
 * liste meta.images'ta), thumb = ilki. Elle fotoğraf girilen ürün (data/images.json, photo_source 'manual') hazır sayılır, fotoğraflarına
 * dokunulmaz. Kaldırılan ürünler (data/removed.json, eski kod takma adlarıyla da) asla açılmaz. Eşitlemede ve fotoğraf turundan sonra
 * çalışır (scripts/sync.mjs). Dönüş: { shown, hidden, waiting, lowQuality: [SKU] } (bekleyen = fotoğrafı olmadığı için gizli, elle
 * gizlenenler ve kaldırılanlar hariç).
 */
export async function releaseTeklifPhotos() {
  const removed = await removedSkus();
  const rows = await many(
    `SELECT p.id, p.sku, p.images, p.thumb, p.meta, p.photo_source, coalesce(p.hold_pending, p.pending) AS held, p.admin_hidden FROM products p
      WHERE p.source = 'teklif' AND NOT (upper(p.sku) = ANY($1::text[]) OR p.id IN (SELECT product_id FROM sku_aliases WHERE old_key = ANY($1::text[])))`,
    [removed]
  );
  const listOf = (r) => (Array.isArray(r.meta?.images) ? r.meta.images : Array.isArray(r.images) ? r.images : []).map(String);
  const ids = rows.flatMap((r) => listOf(r).filter((u) => u.startsWith('/img/')).map((u) => u.slice(5)));
  const dims = await storedDims(ids);
  const upd = { id: [], pending: [], images: [], thumb: [], low: [] };
  const lowQuality = [];
  let shown = 0;
  let hidden = 0;
  let waiting = 0;
  for (const r of rows) {
    const manual = r.photo_source === 'manual' && Array.isArray(r.images) && r.images.length > 0;
    const list = listOf(r);
    const fetched = list.filter((u) => u.startsWith('/img/') && dims.has(u.slice(5)));
    const ok = manual ? r.images : list.filter((u) => u.startsWith('/teklif-foto/') || (u.startsWith('/img/') && dims.has(u.slice(5)) && goodPhoto(dims.get(u.slice(5)))));
    const low = !manual && ok.length === 0 && fetched.length > 0;
    if (low) lowQuality.push(r.sku);
    const pending = ok.length === 0;
    if (pending && !r.admin_hidden) waiting++;
    const images = ok.length ? ok : r.images;
    const thumb = ok.length ? ok[0] : r.thumb;
    if (Boolean(r.held) === pending && JSON.stringify(images) === JSON.stringify(r.images) && thumb === r.thumb && Boolean(r.meta?.lowQuality) === low) continue;
    upd.id.push(r.id);
    upd.pending.push(pending);
    upd.images.push(JSON.stringify(images));
    upd.thumb.push(thumb ?? null);
    upd.low.push(low);
    if (Boolean(r.held) !== pending) pending ? hidden++ : shown++;
  }
  for (let i = 0; i < upd.id.length; i += 500) {
    const sl = (a) => a.slice(i, i + 500);
    await query(
      `UPDATE products p SET pending = u.pe, images = u.im::jsonb, thumb = u.th, updated_at = now(),
              meta = CASE WHEN u.lo THEN p.meta || '{"lowQuality": true}'::jsonb ELSE p.meta - 'lowQuality' END
         FROM unnest($1::uuid[], $2::boolean[], $3::text[], $4::text[], $5::boolean[]) AS u(id, pe, im, th, lo)
        WHERE p.id = u.id`,
      [sl(upd.id), sl(upd.pending), sl(upd.images), sl(upd.thumb), sl(upd.low)]
    );
  }
  return { shown, hidden, waiting, lowQuality };
}

export async function syncAll(log = console.log) {
  // Danışma kilidi bağlantıya bağlıdır; bu yüzden eşitleme boyunca aynı bağlantı elde tutulur.
  const locker = await pool().connect();
  const lock = (await locker.query('SELECT pg_try_advisory_lock($1) AS ok', [LOCK_KEY])).rows[0];
  if (!lock.ok) {
    locker.release();
    return { skipped: 'Başka bir eşitleme sürüyor.' };
  }
  locker.on('error', () => {});
  let run = null;
  const stats = { created: 0, content: 0, price: 0, stock: 0, skipped: 0, gone: 0, photos: 0, failed: [] };
  const lines = [];
  const say = (m) => {
    lines.push(m);
    log(m);
  };
  try {
    run = await one('INSERT INTO sync_runs DEFAULT VALUES RETURNING id');
    await seedCategories();
    // Panelden dolar / Euro ile girilen fiyatlar günün kuruyla yenilenir (lib/kur.js).
    try {
      const { rates, warn } = await refreshRates();
      for (const w of warn) say(`UYARI kur: ${w}.`);
      const n = await applyPanelRates(rates);
      if (n) say(`panel: dövizle girilmiş ${n} fiyat günün kuruyla yenilendi (USD ${rates.USD}, EUR ${rates.EUR}).`);
    } catch (err) {
      say(`UYARI kur: ${err.message}; panelden dövizle girilen fiyatlar bu turda yenilenmedi.`);
    }
    const existing = new Map((await many('SELECT id, sku, source, content_hash, coalesce(source_price, price) AS price, list_price, coalesce(source_in_stock, in_stock) AS in_stock, photo_source, coalesce(source_quote, quote_only) AS quote_only FROM products')).map((r) => [r.sku.toUpperCase(), r]));
    const seen = new Set();
    const okSources = new Set();
    const removed = new Set(await removedSkus());

    const take = async (name, load, { minOverlap = 0 } = {}) => {
      try {
        const items = await load();
        // Kaynağın kod biçimi değişirse ürünlerin hepsi kapanıp kopyaları eklenirdi; kodların çoğu eşleşmiyorsa kaynak bu turda işlenmez.
        if (minOverlap) {
          const prev = [...existing.values()].filter((r) => r.source === name);
          const got = new Set(items.map((it) => it.sku.toUpperCase()));
          const hit = prev.filter((r) => got.has(r.sku.toUpperCase())).length;
          if (prev.length >= 20 && hit < prev.length * minOverlap) throw new Error(`ürün kodlarının yalnızca ${hit}/${prev.length} tanesi listede bulundu; ürünlere dokunulmadı`);
        }
        for (const it of items) {
          await upsert(it, existing, stats);
          seen.add(it.sku.toUpperCase());
        }
        await writeIdentifiers(name, items).catch((err) => say(`UYARI ${name}: barkod/parça no yazılamadı (${err.message}).`));
        okSources.add(name);
        say(`${name}: ${items.length} ürün işlendi.`);
      } catch (err) {
        stats.failed.push(name);
        say(`HATA ${name}: ${err.message}. Bu kaynağın ürünleri olduğu gibi bırakıldı.`);
      }
    };

    // sualtiscooter.com: Sublue, Suex, Asiwo, ePropulsion, Highfield (Emre'nin kararı, 2026-12-24). TL satış fiyatı ...995 / ...95'e
    // yukarı yuvarlanır (lib/sync/sualti.js roundRetail).
    if (process.env.SUALTI !== '0') {
      await take('su', async () => {
        const items = (await fetchSu()).filter((it) => !removed.has(it.sku.toUpperCase()));
        for (const it of items) {
          const own = fotoDuzelt(it.sku, it.images.map(localUrl));
          it.imageSources = it.images;
          it.images = own;
          it.thumb = own[0] || null;
        }
        await registerImages(items.flatMap((it) => it.imageSources));
        return items;
      }, { minOverlap: 0.5 });
    }

    // batiteknoloji.com: Soleron, Lexron, Pantec, EVE, Chisage, Deye (Emre'nin kararı, 2026-12-25; lib/sync/bati.js).
    if (process.env.BATI !== '0') {
      let batiItems = [];
      await take('bati', async () => {
        const r = await fetchBati();
        stats.batiWaiting = r.waiting.map((w) => w.sku);
        if (r.waiting.length) say(`bati: metni yazılmamış ${r.waiting.length} yeni ürün eklenmedi: ${r.waiting.slice(0, 20).map((w) => `${w.sku} (${w.title})`).join(', ')}.`);
        const items = r.items.filter((it) => !removed.has(it.sku.toUpperCase()));
        for (const it of items) {
          it.imageSources = it.images;
          it.images = it.images.map(localUrl);
          it.thumb = it.images[0] || null;
        }
        await registerImages(items.flatMap((it) => it.imageSources));
        batiItems = items;
        return items;
      }, { minOverlap: 0.5 });
      // "Görsel temsilidir" notu (data/bati-urun.json: temsili).
      if (okSources.has('bati')) {
        await query(
          `UPDATE products p SET meta = u.m::jsonb FROM unnest($1::text[], $2::text[]) AS u(s, m)
            WHERE p.sku = u.s AND p.source = 'bati' AND p.meta IS DISTINCT FROM u.m::jsonb`,
          [batiItems.map((it) => it.sku), batiItems.map((it) => JSON.stringify(it.meta))]
        );
      }
    }

    // marintek.store (tüm katalog): sayfalar burada okunmaz; tarama her gün 15:30'da ayrı çalışır (scripts/sync.mjs). Son geçerli tarama
    // uygulanmadıysa fiyat/stok/içerik yazılır, yeni ürünler eklenir; aksi hâlde döviz fiyatları günün kuruyla yeniden hesaplanır.
    if (process.env.MARINTEK !== '0') {
      try {
        stats.marintek = await applyMarintek({ existing, sd: new Map(), mtStock: new Map(), upsert, stats, say, removed });
      } catch (err) {
        stats.marintekErrors = 1;
        stats.failed.push('marintek');
        say(`HATA marintek: ${err.message}. marintek ürünlerine bu turda dokunulmadı.`);
      }
    }

    // dekamarine.com (Emre'nin kararı, 2026-12-30; lib/sync/deka.js): liste her gün ayrı saatte okunur (scripts/sync.mjs), burada son geçerli
    // liste uygulanır. Metni yazılmamış ürün eklenmez; başka kaynakta aynı kodla bulunan ürüne dokunulmaz.
    if (process.env.DEKA !== '0') {
      const list = await lastListing().catch(() => null);
      let dekaItemsNow = [];
      if (list) {
        await take('deka', async () => {
          const age = (Date.now() - list.at.getTime()) / 86400_000;
          const stale = age > MAX_AGE_DAYS;
          if (stale) say(`UYARI deka: ${Math.floor(age)} gündür geçerli liste yok; Dekamarine ürünleri satışa kapatıldı.`);
          const r = dekaItems({ listing: list.items, catalog: await loadDekaCatalog(), existing, stale });
          const items = r.items.filter((it) => !removed.has(it.sku.toUpperCase()));
          // Toplu kapatma koruması: stoktakilerin en az 50'si ve %30'undan fazlası bir turda kapanacaksa hiçbirine dokunulmaz.
          const live = [...existing.values()].filter((x) => x.source === 'deka' && x.in_stock).length;
          const closing = items.filter((it) => !it.inStock && existing.get(it.sku.toUpperCase())?.in_stock).length;
          if (!stale && closing > Math.max(50, live * 0.3)) throw new Error(`stoktaki ${live} ürünün ${closing} tanesi kapanacaktı; ürünlere dokunulmadı`);
          for (const it of items) {
            it.imageSources = it.images;
            it.images = it.images.map(localUrl);
            it.thumb = it.images[0] || null;
          }
          await registerImages(items.flatMap((it) => it.imageSources));
          dekaItemsNow = items;
          stats.deka = { listed: list.items.length, waiting: r.waiting, odd: r.odd.slice(0, 50), noText: r.noText.length };
          if (r.waiting) say(`deka: bilgisi ve metni henüz hazırlanmamış, stoktaki ${r.waiting} ürün eklenmedi.`);
          if (r.odd.length) say(`UYARI deka: fiyatı yarıdan az / iki kattan çok değişen ${r.odd.length} ürünün eski fiyatı korundu: ${r.odd.slice(0, 8).join('; ')}.`);
          return items;
        });
        // Sepet sınırı (lib/unit.js): metreyle satılanlarda 200 ile tedarikçi stokunun küçüğü.
        if (okSources.has('deka') && dekaItemsNow.length) {
          await query(
            `UPDATE products p SET meta = u.m::jsonb FROM unnest($1::text[], $2::text[]) AS u(s, m)
              WHERE p.sku = u.s AND p.source = 'deka' AND p.meta IS DISTINCT FROM u.m::jsonb`,
            [dekaItemsNow.map((it) => it.sku), dekaItemsNow.map((it) => JSON.stringify(it.meta))]
          );
        }
      }
    }

    // Teklif kataloğu (lib/sync/teklif.js; Emre'nin kararı, 2026-12-23): Honda / Yamaha / Tohatsu / Parsun / Suzuki dıştan takma motorları,
    // data/marine-outboards.json'dan. Fiyat gösterilmez (fiyat teklifi al); data/marine-outboard-prices.json'da fiyatı olan model fiyatlı
    // ürüne döner. Başka kaynakta aynı model varsa eklenmez (stats.teklif.conflicts). Katalog dosyası yoksa kaynak atlanır.
    if (process.env.TEKLIF !== '0') {
      let r = null;
      try {
        const others = await many("SELECT sku, name, brand, mpn, source, group_slug FROM products WHERE source NOT IN ('teklif', 'replaced')");
        const known = new Set([...existing.values()].filter((x) => x.source === 'teklif').map((x) => x.sku.toUpperCase()));
        r = await fetchTeklif({ others, known, removed: new Set(await removedSkus()), local: localUrl });
      } catch (err) {
        stats.failed.push('teklif');
        say(`HATA teklif: ${err.message}. Bu kaynağın ürünleri olduğu gibi bırakıldı.`);
      }
      if (r?.missing) say('teklif: katalog dosyası (data/marine-outboards.json) yok; kaynak atlandı.');
      else if (r) {
        stats.teklif = r.report;
        await take('teklif', async () => {
          // Fotoğraflar kaydedilir; eşitlemeden sonra toplu iner (warmImages), ürün ilk fotoğrafı inene kadar gizli (releaseTeklifPhotos).
          await registerImages(r.items.flatMap((it) => it.imageSources));
          const c = r.report;
          say(
            `teklif: katalogda ${c.catalog} model; ${c.items} ürün işleniyor (${c.quote} fiyat teklifiyle, ${c.priced} fiyat listesinden fiyatlı)` +
              `${c.conflicts.length ? `; başka kaynakta aynı model olduğu için eklenmeyen ${c.conflicts.length}: ${c.conflicts.slice(0, 8).map((x) => `${x.teklif} = ${x.source} ${x.sku} (${x.reason})`).join(', ')}` : ''}` +
              `${c.unknownPrices.length ? `; fiyat listesinde olup katalogda olmayan ${c.unknownPrices.length} kod: ${c.unknownPrices.slice(0, 15).join(', ')}` : ''}` +
              `${c.invalidPrices.length ? `; fiyatı okunamayan ${c.invalidPrices.length}: ${c.invalidPrices.slice(0, 8).join(', ')}` : ''}` +
              `${c.removed.length ? `; kaldırıldığı için eklenmeyen ${c.removed.length}` : ''}` +
              `${c.rejected.length ? `; geçersiz satır ${c.rejected.length}: ${c.rejected.slice(0, 5).join('; ')}` : ''}${c.duplicates.length ? `; katalogda tekrar eden ${c.duplicates.length}` : ''}` +
              `${c.badImages ? `; izinli olmayan adresten ${c.badImages} fotoğraf atlandı` : ''}.`
          );
          return r.items;
        });
        if (okSources.has('teklif')) {
          // Katalog bilgisi (temsili görsel, SEO başlığı, tüm fotoğraf listesi) products.meta'ya; ardından fotoğraf kapısı.
          const skus = r.items.map((it) => it.sku);
          const metas = r.items.map((it) => JSON.stringify({ ...it.meta, images: it.images }));
          for (let i = 0; i < skus.length; i += 500) {
            await query(
              `UPDATE products p SET meta = u.m::jsonb FROM unnest($1::text[], $2::text[]) AS u(s, m)
                WHERE p.sku = u.s AND p.source = 'teklif' AND p.meta IS DISTINCT FROM u.m::jsonb`,
              [skus.slice(i, i + 500), metas.slice(i, i + 500)]
            );
          }
          const g = await releaseTeklifPhotos();
          r.report.photoWaiting = g.waiting;
          r.report.lowQuality = g.lowQuality.slice(0, 300);
          say(`teklif: kullanılabilir fotoğrafı olmadığı için gizli bekleyen ${g.waiting} ürün${g.lowQuality.length ? ` (${g.lowQuality.length} tanesi düşük kaliteli fotoğraf nedeniyle: ${g.lowQuality.slice(0, 10).join(', ')})` : ''}${g.shown ? `; fotoğrafı inen ${g.shown} ürün açıldı` : ''}${r.report.ownPhotos ? `; sahibin fotoğrafı olan ${r.report.ownPhotos} ürün` : ''}${r.report.alsoElsewhere.length ? `; sitede teklif ürünü olup başka kaynakta da listelenen ${r.report.alsoElsewhere.length}: ${r.report.alsoElsewhere.slice(0, 8).map((x) => `${x.teklif} = ${x.source} ${x.sku}`).join(', ')}` : ''}.`);
        }
      }
    }

    stats.regrouped = await regroupByTitle();

    // Başarıyla okunan kaynaklarda artık bulunmayan ürünler satışa kapatılır (silinmez).
    for (const [key, row] of existing) {
      if (row.source !== 'marintek' && okSources.has(row.source) && !seen.has(key) && row.in_stock) {
        await query('UPDATE products SET in_stock=false, synced_at=now(), updated_at=now() WHERE id=$1', [row.id]);
        stats.gone++;
      }
    }
    // Son koruma: fiyatı 0 ya da negatif olup (kaynak, eski kayıt ya da elle düzenleme nedeniyle) stokta görünen ürün kalmaz.
    const zero = await query('UPDATE products SET in_stock=false, updated_at=now() WHERE in_stock AND price <= 0 AND NOT quote_only');
    stats.unpricedOff = zero.rowCount;
    if (stats.unpriced || zero.rowCount) say(`Fiyat koruması: kaynakta fiyatı 0 / geçersiz ${stats.unpriced || 0} ürün stok dışı işlendi${zero.rowCount ? `; ayrıca ${zero.rowCount} ürün stoktan kaldırıldı` : ''}.`);
    say(`Bitti: ${stats.created} yeni, ${stats.content} içerik, ${stats.price} fiyat, ${stats.stock} stok değişti; ${stats.gone} satıştan kalktı; ${stats.regrouped} ürünün kategorisi başlığına göre düzeltildi.`);
    await query('UPDATE sync_runs SET finished_at=now(), ok=$2, stats=$3, log=$4 WHERE id=$1', [run.id, stats.failed.length === 0, JSON.stringify(stats), lines.join('\n')]);
    return stats;
  } catch (err) {
    say(`HATA: ${err.message}`);
    if (run) await query('UPDATE sync_runs SET finished_at=now(), ok=false, stats=$2, log=$3 WHERE id=$1', [run.id, JSON.stringify(stats), lines.join('\n')]).catch(() => {});
    throw err;
  } finally {
    await locker.query('SELECT pg_advisory_unlock($1)', [LOCK_KEY]).catch(() => {});
    locker.release();
  }
}
