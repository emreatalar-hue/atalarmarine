// sualtiscooter.com ürün listesi (Google Merchant, Atom): yalnız Sublue, Suex, Asiwo, ePropulsion ve Highfield (Emre'nin kararı, 2026-12-24).
// Fiyat: listedeki KDV dahil TL satış fiyatı (indirimli fiyat varsa o), roundRetail ile yukarı yuvarlanır.
import { readFile } from 'node:fs/promises';
import { XMLParser } from 'fast-xml-parser';
import sanitizeHtml from 'sanitize-html';
import he from 'he';
import { bicimMetin } from './bicim.js';
import { applyMagaza, fetchMagaza } from './magaza.js';
import { magazaExtras } from './magaza-ek.js';

const UA = { 'user-agent': 'atalarmarine-sync/1.0 (+https://atalarmarine.com)' };
const FEED = 'https://sualtiscooter.com/xml-cikti/google_merchant';
export const SU_BRANDS = Object.freeze({ sublue: 'Sublue', suex: 'Suex', asiwo: 'Asiwo', epropulsion: 'ePropulsion', highfield: 'Highfield' });

const ascii = (s) => String(s || '').replace(/ı/g, 'i').replace(/İ/g, 'I').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const slugify = (s) => ascii(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 110).replace(/-+$/, '');
export const suBrand = (b) => SU_BRANDS[ascii(b).toLowerCase().replace(/[^a-z]/g, '')] || null;
/** Bu marka sualtiscooterdan mı gelir (Marintek'te de varsa oradan alınmaz)? */
export const isSuBrand = (b) => Boolean(suBrand(b));

/**
 * Satış fiyatı yuvarlama (Emre'nin kararı; 2026-12-25'ten beri bütün ürünlerde): 10.000 TL ve üzeri …995'e, altı …95'e, her zaman yukarı.
 * 500 TL ve altı yalnız yukarı tam liraya çıkar: …95 kuralı 5 TL'lik vidayı 95 TL yapardı.
 * 83.421 → 83.995; 83.996 → 84.995; 1.240 → 1.295; 5,29 → 6. Geçersiz fiyat → 0.
 */
export function roundRetail(v) {
  const n = Number(v);
  if (!(n > 0) || !Number.isFinite(n)) return 0;
  if (n <= 500) return Math.ceil(n - 1e-9);
  const up = (step) => Math.ceil((n + 5) / step - 1e-9) * step - 5;
  return n >= 10000 ? up(1000) : up(100);
}

const text = (v) => he.decode(String(v && typeof v === 'object' ? v['#text'] ?? '' : v ?? '')).replace(/\s+/g, ' ').trim();
const amount = (v) => {
  const m = String(v ?? '').replace(/\s/g, '').match(/[\d.,]+/);
  if (!m) return 0;
  const s = m[0];
  return Number(s.includes(',') && s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')) || 0;
};
const https = (u) => {
  try {
    const x = new URL(text(u));
    // Listede bazen iç içe adres gelir: platincdn.com/…/https%3A/cdn.platin360.app/… → asıl adres içtekidir.
    const inner = /\/https(?:%3A|:)\/+(cdn\.platin360\.app\/[^?#]+)$/i.exec(x.pathname)?.[1];
    if (inner) return `https://${inner}`;
    if (!/(^|\.)(sualtiscooter|platincdn)\.com$/.test(x.hostname)) return null;
    x.protocol = 'https:';
    return x.href;
  } catch {
    return null;
  }
};

const GROUPS = [
  ['şişme bot', 'sisme-bot'],
  ['elektrikli deniz motoru', 'deniz-motoru'],
  ['su altı scooter', 'su-alti-scooter'],
];

const COLORS = 'sarı|gri|yeşil|mavi|turuncu|beyaz|siyah|pembe|kırmızı|turkuaz|lacivert|mor';
const COLOR_WORD = new RegExp(`(?<!\\p{L})(${COLORS.toLocaleUpperCase('tr-TR')})(?!\\p{L})`, 'gu');
const COLOR_END = new RegExp(`\\s*-\\s*(${COLORS})$`, 'iu');
/** Ürün adı: "Scooter- Tek Batarya 126WH -Turuncu" → "Scooter, Tek Batarya 126 Wh, Turuncu"; "SARI" → "Sarı"; "Sea Scooter" → "Scooter". */
export function suName(title) {
  const s = text(title)
    .replace(/^epropulsion/i, 'ePropulsion')
    .replace(/Su Altı Sea Scooter/gi, 'Su Altı Scooter')
    .replace(COLOR_WORD, (w) => w[0] + w.slice(1).toLocaleLowerCase('tr-TR'))
    .replace(COLOR_END, ', $1')
    .replace(/\s*-\s+|\s+-\s*/g, ', ');
  return bicimMetin(s);
}

export function parseSuFeed(xml) {
  const p = new XMLParser({ ignoreAttributes: false, removeNSPrefix: true, parseTagValue: false, isArray: (n) => n === 'entry' || n === 'additional_image_link', processEntities: true, htmlEntities: false });
  const entries = p.parse(String(xml || ''))?.feed?.entry || [];
  if (!entries.length) throw new Error('sualtiscooter.com listesi boş döndü');
  const out = [];
  for (const e of entries) {
    const brand = suBrand(text(e.brand));
    if (!brand) continue;
    const price = amount(e.price);
    const sale = amount(e.sale_price);
    const base = sale > 0 && sale < price ? sale : price;
    const type = text(e.product_type);
    const lower = type.toLocaleLowerCase('tr-TR');
    const images = [...new Set([e.image_link, ...(e.additional_image_link || [])].map(https).filter(Boolean))].slice(0, 10);
    const plain = text(text(e.description)); // metin çift kodlanmış gelir
    out.push({
      source: 'su',
      sku: String(text(e.mpn) || `SAS-${text(e.id)}`).trim(),
      gtin: text(e.gtin) || null,
      name: suName(e.title),
      desc: plain ? `<p>${sanitizeHtml(plain, { allowedTags: [], allowedAttributes: {} })}</p>` : '',
      short: '',
      price: roundRetail(base),
      listPrice: null,
      label: '',
      inStock: /^in[ _]stock$/i.test(text(e.availability)),
      images,
      thumb: images[0] || null,
      attrs: { Marka: [brand] },
      brand,
      subcategories: type.split('>').map((s) => s.trim()).filter(Boolean),
      group: (GROUPS.find(([n]) => lower.startsWith(n)) || [null, 'su-alti-scooter'])[1],
      url: https(e.link),
    });
  }
  return out.filter((i) => i.price > 0);
}

/** data/ozellik/su.json: { SKU: { "Ad": "değer" } } — üretici belgelerinden doğrulanmış teknik değerler (karşılaştırma tablosu için). */
async function specsFile() {
  try {
    return JSON.parse(await readFile(new URL('../../data/ozellik/su.json', import.meta.url), 'utf8'));
  } catch {
    return {};
  }
}

export async function fetchSu({ fetchImpl = fetch } = {}) {
  // Geçici 5xx yanıtında kısa aralarla iki kez daha denenir.
  let res;
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => setTimeout(r, 5000 * i));
    res = await fetchImpl(process.env.SU_FEED || FEED, { headers: UA, signal: AbortSignal.timeout(60_000), redirect: 'follow' });
    if (res.ok || res.status < 500) break;
  }
  if (!res.ok) throw new Error(`sualtiscooter.com HTTP ${res.status}`);
  const specs = await specsFile();
  // Fiyat, stok: Sublue, ePropulsion, Asiwo, Suex için magaza.atalarmakina.com (lib/sync/magaza.js); karşılığı olmayanlar bu listeden.
  // Yalnız mağazada satılanlar (lib/sync/magaza-ek.js) listeye eklenir; aynı kod sualtiscooter.com'da da varsa oradaki kayıt geçerlidir.
  const feed = parseSuFeed(await res.text());
  const have = new Set(feed.map((it) => it.sku));
  const items = applyMagaza([...feed, ...magazaExtras().filter((it) => !have.has(it.sku))], await fetchMagaza({ fetchImpl }), roundRetail)
    .filter((it) => it.price > 0);
  for (const it of items) for (const [k, v] of Object.entries(specs[it.sku] || {})) it.attrs[k] = [String(v)];
  return items;
}
