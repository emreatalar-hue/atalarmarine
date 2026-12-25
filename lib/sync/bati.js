// batiteknoloji.com (sahibin mağazası) Google Merchant listesi: yalnız Soleron, Lexron, Pantec, EVE, Chisage ve Deye (Emre'nin kararı,
// 2026-12-25). Fiyat listedeki KDV dahil TL satış fiyatıdır, roundRetail ile yukarı yuvarlanır (≥10.000 → …995, altı → …95, 500 TL ve altı → tam lira); stok listeden.
// Ad, marka ve alt kategori data/bati-urun.json'dan, teknik değerler data/ozellik/bati.json'dan, özgün metin data/urun-metin/bati.json'dan
// gelir; temiz fotoğraf public/bati-foto'dadır (kaynaktaki tanıtım kartlarında yazı ve başka firma logosu var). "bekle" yazılı ürün sebebi
// çözülene kadar eklenmez. Bu dosyalarda olmayan yeni ürün siteye EKLENMEZ, günlükte bildirilir (günlük görev metnini yazar): tedarikçi metni yayınlanmaz.
import { readFile } from 'node:fs/promises';
import he from 'he';
import { roundRetail } from './sualti.js';

const UA = { 'user-agent': 'atalarmarine-sync/1.0 (+https://atalarmarine.com)' };
const FEED = 'https://batiteknoloji.com/xml-cikti/google-merchant';
export const BATI_GROUP = 'aku-gunes-enerjisi';
const WANTED = /(?<![\p{L}\d])(soleron|lexron|pantec|eve|chisage|deye)(?![\p{L}\d])/iu;
const MAX_PAGES = 12;

const tag = (xml, name) => {
  const m = new RegExp(`<g:${name}>([\\s\\S]*?)</g:${name}>`).exec(xml);
  return m ? he.decode(m[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '')).replace(/\s+/g, ' ').trim() : '';
};
const photo = (u) => {
  try {
    const x = new URL(he.decode(String(u)).trim());
    return x.protocol === 'https:' && /(^|\.)(platincdn|batiteknoloji)\.com$/.test(x.hostname) ? x.href : null;
  } catch {
    return null;
  }
};
const amount = (s) => (/^\d+(\.\d+)?\s*TRY$/.test(s) ? Number.parseFloat(s) : 0);

/** Bir liste sayfası → { total, items: [{ id, sku, title, price, inStock, images, url }] }; yalnız altı marka. */
export function parseBatiPage(xml) {
  const items = [];
  let total = 0;
  for (const m of String(xml || '').matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    total++;
    const e = m[1];
    const title = tag(e, 'title');
    if (!WANTED.test(`${tag(e, 'brand')} ${title}`)) continue;
    const price = amount(tag(e, 'price'));
    const sale = amount(tag(e, 'sale_price'));
    const sku = tag(e, 'mpn');
    if (!sku) continue;
    items.push({
      id: tag(e, 'id'),
      sku,
      title,
      price: sale > 0 && sale < price ? sale : price,
      inStock: /^in[ _]stock$/i.test(tag(e, 'availability')),
      images: [...new Set([tag(e, 'image_link'), ...[...e.matchAll(/<g:additional_image_link>([\s\S]*?)<\/g:additional_image_link>/g)].map((x) => x[1])].map(photo).filter(Boolean))].slice(0, 8),
      url: photo(tag(e, 'link')),
    });
  }
  return { total, items };
}

const json = async (path) => JSON.parse(await readFile(new URL(`../../data/${path}`, import.meta.url), 'utf8'));

async function page(url, fetchImpl) {
  let error;
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => setTimeout(r, Number(process.env.BATI_RETRY_MS) || 8000 * i));
    try {
      const res = await fetchImpl(url, { headers: UA, signal: AbortSignal.timeout(240_000), redirect: 'follow' });
      if (res.ok) return await res.text();
      error = new Error(`batiteknoloji.com HTTP ${res.status}`);
      if (res.status < 500 && res.status !== 429) break;
    } catch (err) {
      error = err;
    }
  }
  throw error;
}

/** Bütün sayfalar okunur; bir sayfa bile okunamazsa hata verilir (ürünlere dokunulmaz). → { items, waiting: [{ sku, title }], held: [sku] } */
export async function fetchBati({ fetchImpl = fetch, catalog, specs } = {}) {
  const names = catalog || (await json('bati-urun.json'));
  const values = specs || (await json('ozellik/bati.json'));
  const by = new Map(Object.keys(names).map((k) => [k.toUpperCase(), k]));
  const rows = [];
  let next = process.env.BATI_FEED || FEED;
  for (let n = 1; next; n++) {
    if (n > MAX_PAGES) throw new Error('batiteknoloji.com listesi beklenenden uzun');
    const xml = await page(next, fetchImpl);
    if (!/<\/feed>\s*$/.test(xml)) throw new Error('batiteknoloji.com listesi yarım geldi');
    const r = parseBatiPage(xml);
    if (!r.total) throw new Error('batiteknoloji.com listesi boş döndü');
    rows.push(...r.items);
    const link = /<link rel="next" href="([^"]+)"/.exec(xml.slice(0, 6000));
    const to = link ? he.decode(link[1]) : '';
    next = /^https:\/\/(www\.)?batiteknoloji\.com\//.test(to) ? to : '';
    // Son sayfaya ulaşılmadan bağlantı koparsa liste eksiktir: hata verilir, ürünlere dokunulmaz.
    const last = Number(/<link rel="last" href="[^"]*[?&;]p=(\d+)"/.exec(xml.slice(0, 6000))?.[1]) || 1;
    if (!next && (to || n < last)) throw new Error('batiteknoloji.com listesinin sonraki sayfası okunamadı');
  }
  const items = [];
  const waiting = [];
  const held = [];
  const seen = new Set();
  for (const r of rows) {
    const key = by.get(r.sku.toUpperCase());
    if (seen.has(r.sku.toUpperCase())) continue;
    seen.add(r.sku.toUpperCase());
    if (!key) {
      waiting.push({ sku: r.sku, title: r.title });
      continue;
    }
    const c = names[key];
    if (c.bekle) {
      held.push(key);
      continue;
    }
    const price = roundRetail(r.price);
    const attrs = { Marka: [c.marka] };
    for (const [k, v] of Object.entries(values[key] || {})) attrs[k] = [String(v)];
    items.push({
      source: 'bati',
      sku: key,
      mpn: key,
      gtin: null,
      name: c.ad,
      desc: `<p>${he.escape(c.ad)}.</p>`,
      short: '',
      price,
      listPrice: null,
      label: '',
      inStock: r.inStock && price > 0,
      images: c.foto?.length ? c.foto : r.images,
      brand: c.marka,
      group: BATI_GROUP,
      subgroup: c.alt,
      subcategories: [],
      attrs,
      url: r.url,
      meta: c.temsili ? { representativeImage: true } : {},
    });
  }
  // Fiyat biçimi değişmişse (çoğu fiyat okunamıyorsa) kaynak tümden reddedilir.
  if (items.length && items.filter((x) => !(x.price > 0)).length > items.length / 4) throw new Error('batiteknoloji.com fiyatları okunamadı');
  return { items, waiting, held };
}
