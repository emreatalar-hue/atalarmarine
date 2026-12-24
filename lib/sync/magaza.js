// magaza.atalarmakina.com bayi XML'i: Sublue, ePropulsion, Asiwo ve Suex ürünlerinin fiyatı ve stoğu (Emre'nin kararı, 2026-12-24).
// Fiyat: indirimli fiyat varsa o, yoksa fiyat (KDV hariç; TL, EUR ya da USD) × (1 + KDV) × mağazanın kendi kuru. Kur, mağazadaki bir ürün
// sayfasında yazan TL satış fiyatından hesaplanır (mağazada görünen TL fiyatla birebir aynı olsun). Sonuç sitede yuvarlanır (roundRetail).
import he from 'he';
import { MAGAZA_KOD } from '../magaza-kod.js';

const UA = { 'user-agent': 'atalarmarine-sync/1.0 (+https://atalarmarine.com)' };
const BASE = 'https://magaza.atalarmakina.com/';
const FEED = `${BASE}xml-bayi/?xml=xml`;
const tl = (v) => Number(String(v || '').trim().replace(/\./g, '').replace(',', '.')) || 0;

/** XML → Map(stok kodu → { fx, cur, kdv, stock, open, url }). Varsayılan: yalnız eşleşen kodlar; all: bütün ürünler (kur hesabı için). */
export function parseMagaza(xml, all = false) {
  const want = new Set(Object.values(MAGAZA_KOD));
  const out = new Map();
  for (const m of String(xml || '').matchAll(/<urun>([\s\S]*?)<\/urun>/g)) {
    const g = (t) => he.decode((m[1].match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))?.[1] || '').replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '')).trim();
    const code = g('stok_kodu');
    if (!code || !(all || want.has(code))) continue;
    const price = tl(g('fiyat'));
    const sale = tl(g('indirimli_fiyat'));
    const url = g('url');
    out.set(code, {
      fx: sale > 0 && sale < price ? sale : price,
      cur: g('pb').toUpperCase(),
      kdv: g('kdv') === '' ? 20 : Number(g('kdv')),
      stock: Math.max(0, Math.floor(Number(g('stok')) || 0)),
      open: g('durum') === '1',
      url: url.startsWith(BASE) ? url : null,
    });
  }
  return out;
}

/** Ürün sayfasındaki TL satış fiyatı (yapılandırılmış veri: "price": "72642.90"). */
export const pagePrice = (html) => Number(String(html || '').match(/"price"\s*:\s*"?(\d+(?:\.\d+)?)"?/)?.[1]) || 0;

/** Mağazanın kuru: sayfadaki TL fiyat ÷ (döviz × (1 + KDV)). Aynı kuru veren iki sayfa aranır; makul aralık dışındaysa atılır. */
async function rateOf(cur, map, get) {
  const list = [...map.values()].filter((x) => x.cur === cur && x.fx > 50 && x.url).sort((a, b) => b.fx - a.fx).slice(0, 8);
  const seen = [];
  for (const x of list) {
    const p = await get(x.url).then(pagePrice).catch(() => 0);
    const r = p / (x.fx * (1 + x.kdv / 100));
    if (!(r > 10 && r < 1000)) continue;
    if (seen.some((s) => Math.abs(s / r - 1) < 0.002)) return r;
    seen.push(r);
  }
  throw new Error(`magaza.atalarmakina.com ${cur} kuru okunamadı`);
}

/** → Map(mağaza stok kodu → { price (TL, KDV dahil, yuvarlanmamış), inStock }). Beslemede ya da kurda sorun varsa hata atar: ürünlere dokunulmaz. */
export async function fetchMagaza({ fetchImpl = fetch } = {}) {
  const get = async (url) => {
    const res = await fetchImpl(url, { headers: UA, signal: AbortSignal.timeout(60_000), redirect: 'follow' });
    if (!res.ok) throw new Error(`magaza.atalarmakina.com HTTP ${res.status}`);
    return res.text();
  };
  const xml = await get(process.env.MAGAZA_FEED || FEED);
  const map = parseMagaza(xml);
  if (map.size < Object.keys(MAGAZA_KOD).length * 0.85) throw new Error(`magaza.atalarmakina.com listesinde yalnız ${map.size} ürün eşleşti`);
  const rates = { TL: 1, TRY: 1 };
  for (const cur of new Set([...map.values()].map((x) => x.cur))) if (!rates[cur]) rates[cur] = await rateOf(cur, parseMagaza(xml, true), get);
  return new Map([...map].map(([code, x]) => [code, { price: Math.round(x.fx * (1 + x.kdv / 100) * rates[x.cur] * 100) / 100, inStock: x.open && x.stock > 0 && x.fx > 0 }]));
}

/** sualtiscooter.com listesindeki ürünlere mağaza fiyatı ve stoğu yazılır. Mağazadan kalkmış ürün satışa kapanır; fiyatı eski hâliyle kalır. */
export function applyMagaza(items, map, round) {
  for (const it of items) {
    const code = MAGAZA_KOD[it.sku];
    if (!code) continue;
    const m = map.get(code);
    if (m?.price > 0) it.price = round(m.price);
    it.inStock = Boolean(m?.inStock);
  }
  return items;
}
