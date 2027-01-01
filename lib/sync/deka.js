// dekamarine.com (Deka Marin; Ticimax; Emre'nin kararları, 2026-12-30): tüm ürünler, fiyat Dekamarine'deki gibi (indirim yok), stok oradan.
// - Liste (fiyat / stok): /api/product/GetProductList, 100'lük sayfalar (~66 istek), her gün 19:20 İstanbul (DEKA_SCHEDULE; Peşinkaça'nın
//   tarama saatinden farklıdır), istekler arası en az 3 sn. Yarım ya da bozuk liste hiçbir şey yazmaz.
// - Fiyat = gösterilen TL tutar (KDV hariç) + KDV, roundRetail ile yukarı. Yalnız KDV alanı tutarlı ve > 0 olan fiyat yazılır.
// - Ürün bilgisi data/deka-urun.json (ad, marka, yer, aile, değerler, fotoğraf), özgün metin data/urun-metin/deka/*.json (aileye göre).
//   Bu dosyalarda olmayan ürün siteye EKLENMEZ, günlükte sayılır. Marintek'te aynı kodla bulunan ürün eklenmez (Marintek kalır).
import { readFile, readdir } from 'node:fs/promises';
import he from 'he';
import { query, one, many } from '../db.js';
import { roundRetail } from './sualti.js';
import { BULK_MAX, birimLabel, birimOf } from '../unit.js';
import { marintekDue, parseSchedule } from './marintek-schedule.js';

export const DEKA_BASE = 'https://www.dekamarine.com';
const UA = { 'user-agent': 'atalarmarine-sync/1.0 (+https://atalarmarine.com)', accept: 'application/json' };
export const DEKA_SCHEDULE = '1,2,3,4,5,6,7@19:20';
export const PAGE = 100;
export const MAX_AGE_DAYS = 3;
export const dekaDelay = (env = process.env) => Math.max(3000, Math.floor(Number(env.DEKA_DELAY_MS)) || 3000);

const FILTER = {
  CategoryIdList: [], BrandIdList: [], SupplierIdList: [], TagIdList: [], TagId: -1, FilterObject: [], MinStockAmount: -1, IsShowcaseProduct: -1,
  IsOpportunityProduct: -1, FastShipping: -1, IsNewProduct: -1, IsBestSeller: -1, IsDiscountedProduct: -1, IsShippingFree: -1, IsProductCombine: -1,
  MinPrice: 0, MaxPrice: 0, Point: -1, SearchKeyword: '', StrProductIds: '', IsSimilarProduct: false, RelatedProductId: 0, ProductKeyword: '',
  PageContentId: 0, StrProductIDNotEqual: '', IsVariantList: -1, IsVideoProduct: -1, ShowBlokVideo: -1, VideoSetting: { ShowProductVideo: 0, AutoPlayVideo: -1 },
  ShowList: 1, VisibleImageCount: 0, ShowCounterProduct: -1, ImageSliderActive: false, ProductListPageId: 0, ShowGiftHintActive: false, IsInStock: false,
  IsPriceRequest: true, NonStockShowEnd: 1,
};
export const listUrl = (n, size = PAGE) =>
  `${DEKA_BASE}/api/product/GetProductList?${new URLSearchParams({ c: '1', FilterJson: JSON.stringify(FILTER), PagingJson: JSON.stringify({ PageItemCount: size, PageNumber: n, OrderBy: 'KATEGORISIRA', OrderDirection: 'ASC' }) })}`;

const clean = (s) => he.decode(String(s ?? '')).replace(/\s+/g, ' ').trim();
/** "₺1.126,75" → 1126.75 (TL değilse / okunamıyorsa null). */
export function parseTL(s) {
  const m = /^₺\s?(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{1,2}))?$/.exec(clean(s));
  return m ? Number(`${m[1].replace(/\./g, '')}.${m[2] || '0'}`) : null;
}

/** Liste kaydı → { id, code, name, url, price (KDV dahil TL ya da null), stock, inStock }. */
export function toListItem(p) {
  const id = Number(p?.productId);
  if (!Number.isInteger(id) || id <= 0) return null;
  const net = Number(p.productCartPrice);
  const vat = Number(p.productCartPriceKDV);
  const shown = parseTL(p.productCartPriceStr);
  let price = null;
  if (p.showPrice !== false && shown > 0 && net > 0 && vat >= 0) {
    if (p.kdvIncluded === false && vat > 0 && Math.abs(net - shown) <= 1) price = net + vat;
    else if (p.kdvIncluded === true && Math.abs(net + vat - shown) <= 1) price = shown;
  }
  if (price !== null) price = Math.round(price * 100) / 100;
  const stock = Number(p.totalStockAmount) || 0;
  const url = String(p.url || '');
  return { id, code: clean(p.stockCode).slice(0, 70), name: clean(p.name).slice(0, 200), url: /^\/[^/]/.test(url) ? DEKA_BASE + url : null, price, stock, inStock: p.inStock === true && stock > 0 && price !== null };
}

export function parseListPage(j) {
  if (!j || j.isError || !Array.isArray(j.products) || !Number.isInteger(Number(j.totalProductCount))) throw new Error('liste yanıtı tanınmadı');
  return { total: Number(j.totalProductCount), items: j.products.map(toListItem).filter(Boolean) };
}

/** Liste tam ve makul mü: tekil ürün = toplam ±%2, önceki taramanın en az %70'i, en az yarısı fiyatlı. */
export function validateListing(items, total, prev = 0) {
  const n = new Set(items.map((i) => i.id)).size;
  if (!total || !n) throw new Error('liste boş');
  if (n < total * 0.98 || n > total * 1.02) throw new Error(`liste eksik okundu (${n}/${total})`);
  if (prev >= 50 && n < prev * 0.7) throw new Error(`yalnızca ${n} ürün listelendi (önceki tarama ${prev})`);
  if (items.filter((i) => i.price > 0).length < items.length / 2) throw new Error('ürünlerin çoğunun fiyatı okunamadı');
}

const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJson(url, { fetchImpl, sleep }) {
  let error;
  for (let i = 0; i < 4; i++) {
    if (i) await sleep(20_000 * i);
    try {
      const r = await fetchImpl(url, { headers: UA, redirect: 'error', signal: AbortSignal.timeout(60_000) });
      if (r.ok) return await r.json();
      error = new Error(`dekamarine.com HTTP ${r.status}`);
      if (r.status === 429 || r.status === 503) await sleep(Math.min(600, Math.max(60, Number(r.headers?.get?.('retry-after')) || 60)) * 1000);
      else if (r.status < 500) break;
    } catch (err) {
      error = err;
    }
  }
  throw error;
}

/** Tüm liste. Tarama sırasında toplam değişirse son okunan toplam esas alınır (±%2 denetimi yine geçerlidir). */
export async function crawlListing({ fetchImpl = fetch, sleep = sleepMs, delay = dekaDelay(), prev = 0 } = {}) {
  const by = new Map();
  let total = 0;
  let pages = 1;
  for (let n = 1; n <= pages; n++) {
    if (n > 1) await sleep(delay);
    const r = parseListPage(await getJson(listUrl(n), { fetchImpl, sleep }));
    total = r.total;
    pages = Math.ceil(total / PAGE);
    if (pages > 200) throw new Error(`beklenmeyen sayfa sayısı (${pages})`);
    for (const i of r.items) by.set(i.id, i);
  }
  const items = [...by.values()];
  validateListing(items, total, prev);
  return items;
}

const schedule = () => parseSchedule(/^\s*[1-7](\s*,\s*[1-7])*\s*@\s*\d{1,2}:\d{2}\s*$/.test(process.env.DEKA_SCHEDULE || '') ? process.env.DEKA_SCHEDULE : DEKA_SCHEDULE);
export async function dekaDue(now = new Date()) {
  return marintekDue(now, await many('SELECT started_at, status FROM deka_scans ORDER BY id DESC LIMIT 10'), schedule());
}

/** Açılışta: önceki süreçte yarıda kalmış tarama kapatılır (aynı dilim yeniden denenebilsin). */
export const closeStaleDeka = () => query("UPDATE deka_scans SET status = 'failed', finished_at = now(), note = 'yarıda kaldı' WHERE status = 'running'");

/** Listeyi okuyup deka_scans'a yazar. Dönüş: { status: 'done' | 'failed' | 'skipped' }. */
export async function runDekaScan({ log = () => {}, ...opts } = {}) {
  const lock = await one('SELECT count(*) FILTER (WHERE status = \'running\' AND started_at > now() - interval \'1 hour\')::int AS n FROM deka_scans');
  if (lock.n) return { status: 'skipped' };
  await query("UPDATE deka_scans SET status = 'failed', finished_at = now(), note = 'yarıda kaldı' WHERE status = 'running'");
  const { id } = await one('INSERT INTO deka_scans DEFAULT VALUES RETURNING id');
  try {
    const last = await one("SELECT total FROM deka_scans WHERE status = 'done' ORDER BY id DESC LIMIT 1");
    const items = await crawlListing({ prev: Number(last?.total) || 0, ...opts });
    await query("UPDATE deka_scans SET status = 'done', finished_at = now(), total = $2, items = $3 WHERE id = $1", [id, items.length, JSON.stringify(items)]);
    await query("UPDATE deka_scans SET items = NULL WHERE id < $1 AND items IS NOT NULL", [id]);
    await query('DELETE FROM deka_scans WHERE id < $1', [id - 60]);
    log(`liste okundu: ${items.length} ürün, ${items.filter((i) => i.inStock).length} stokta.`);
    return { status: 'done' };
  } catch (err) {
    await query("UPDATE deka_scans SET status = 'failed', finished_at = now(), note = $2 WHERE id = $1", [id, String(err.message).slice(0, 300)]);
    log(`HATA liste: ${err.message}. Dekamarine ürünleri olduğu gibi bırakıldı.`);
    return { status: 'failed' };
  }
}

// --- Ürün dosyaları --------------------------------------------------------------------------------------------------------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const DATA = new URL('../../data/', import.meta.url);
const json = async (u) => JSON.parse(await readFile(u, 'utf8'));

/** Aile metni + ürünün kendi değerleri → { short, html }. {ad} ürün adıdır. Yapı: tek cümle özet (kısa metin), yeri ve uyumu, soru-cevap. */
export function dekaText(t, p) {
  const fill = (s) => esc(String(s).replaceAll('{ad}', p.ad));
  const qa = (t.soru || []).map(([q, a]) => `<h3>${fill(q)}</h3><p>${fill(a)}</p>`).join('');
  return { short: `<p>${fill(t.ozet)}</p>`, html: `<h2>${fill(t.baslik)}</h2><p>${fill(t.yer)}</p>${qa}` };
}

export async function loadDekaCatalog(base = DATA) {
  const urun = await json(new URL('deka-urun.json', base));
  const dir = new URL('urun-metin/deka/', base);
  const metin = {};
  for (const f of (await readdir(dir)).filter((x) => x.endsWith('.json')).sort()) Object.assign(metin, await json(new URL(f, dir)));
  return { urun, metin };
}

/**
 * Son geçerli liste + ürün dosyaları → eşitleme kayıtları (saf). existing: Map(KOD → { source, price, in_stock }).
 * Listede olmayan ürün yalnız sitede varsa ve stok dışı olarak döner. Eski fiyatın yarısının altı / iki katının üstü yazılmaz.
 */
export function dekaItems({ listing, catalog, existing = new Map(), stale = false }) {
  const { urun, metin } = catalog;
  const dup = new Set();
  const by = new Map();
  for (const i of listing) by.has(i.code) ? dup.add(i.code) : by.set(i.code, i);
  const items = [];
  const odd = [];
  const noText = [];
  for (const [sku, p] of Object.entries(urun)) {
    const t = p.birebir ? {} : metin[p.aile];
    if (!t) {
      noText.push(sku);
      continue;
    }
    const cur = existing.get(sku.toUpperCase());
    const mine = cur?.source === 'deka';
    // Aynı kod listede iki kez geçiyorsa ürün kimliğiyle ayrılır.
    const l = dup.has(sku) ? listing.find((i) => i.id === p.id) : by.get(sku);
    if (!l && !mine) continue;
    let price = l?.price > 0 ? roundRetail(l.price) : 0;
    const old = mine ? Number(cur.price) : 0;
    if (price > 0 && old > 0 && (price < old * 0.5 || price > old * 2)) {
      odd.push(`${sku} ${old} → ${price}`);
      price = old;
    }
    const inStock = !stale && Boolean(l?.inStock) && price > 0;
    if (!mine && !inStock) continue; // yeni ürün stoktayken eklenir
    if (!price) price = old;
    // Metreyle satılan ve "cokAdet" işaretli ürünler: sepette en çok 200, tedarikçi stoku daha azsa stok kadar (lib/unit.js).
    const maxQty = p.cokAdet || p.ozellik?.['Satış birimi'] === '1 metre' ? Math.min(BULK_MAX, Math.max(1, Math.floor(l?.stock || 1))) : 0;
    const attrs = { Marka: [p.marka] };
    if (!p.marka) delete attrs.Marka;
    for (const [k, v] of Object.entries(p.ozellik || {})) attrs[k] = [String(v)];
    // birebir: Emre'nin isteğiyle tedarikçinin kendi açıklaması (data/deka-urun.json); metin dosyası aranmaz.
    const { short, html } = p.birebir || dekaText(t, p);
    items.push({ source: 'deka', sku, mpn: null, gtin: p.barkod || null, name: p.ad, slugName: p.ad.includes(sku), desc: html, short, price, listPrice: null, label: birimLabel(birimOf(attrs)), inStock, images: p.foto || [], brand: p.marka || null, group: p.grup, subgroup: p.alt, subcategories: [], attrs, url: l?.url || null, meta: maxQty ? { maxQty } : {} });
  }
  const known = new Set(Object.keys(urun));
  return { items, odd, noText, waiting: listing.filter((i) => i.inStock && !known.has(i.code)).length };
}

/** Son geçerli liste: { at, items } ya da null. */
export async function lastListing() {
  const r = await one("SELECT finished_at, items FROM deka_scans WHERE status = 'done' AND items IS NOT NULL ORDER BY id DESC LIMIT 1");
  return r ? { at: new Date(r.finished_at), items: r.items } : null;
}
