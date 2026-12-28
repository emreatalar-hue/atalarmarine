// Çeşit düzeltmeleri (saf): marintek.store'da çeşidin kendi sayfasında yazan ad ve değer, aile sayfasından okunanla çelişiyorsa
// data/cesit-duzelt.json'daki kayıt geçerlidir. Kayıt: { KOD: { ad?, ozellik?: { ad: değer | null (satır kalkar) }, kisa?, metin?, yan? } }.
// - ad: gösterilen ürün adı. Adres (slug), alt kategori ve aile (products.family) değişmez.
// - ozellik: metin üretilmeden önce uygulanır; giriş cümlesi, özet ve tablo aynı değeri verir.
// - kisa / metin: ana ürünü anlatan metnin yerine çeşidin kendi kısa metni (düz yazı). "Seçerken" öğüdü değişmez.
// - yan: ana ürün değil aksesuar ya da parça; aile kartının ortak adına katılmaz, çeşit listesinde kendi adıyla görünür.
// data/birebir.json'daki ürünlere uygulanmaz.
import DATA from '../../data/cesit-duzelt.json' with { type: 'json' };
import { BIREBIR } from './birebir.js';

const BY = new Map(Object.entries(DATA).filter(([k]) => !BIREBIR.has(k)));
const low = (s) => String(s).toLocaleLowerCase('tr-TR');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Çeşidin düzeltme kaydı ya da null. */
export const cesitDuzelt = (sku) => BY.get(String(sku || '').toUpperCase()) || null;

/** [[ad, değer]] listesine düzeltme: var olan satır yerinde değişir, null kaldırır, yeni satır sona eklenir. */
export function duzeltOzellik(specs, sku) {
  const fix = cesitDuzelt(sku)?.ozellik;
  if (!fix) return specs;
  const left = new Map(Object.entries(fix).map(([k, v]) => [low(k), [k, v]]));
  const out = [];
  for (const [k, v] of specs) {
    const f = left.get(low(k));
    if (!f) out.push([k, v]);
    else {
      left.delete(low(k));
      if (f[1] !== null) out.push([k, f[1]]);
    }
  }
  for (const [k, v] of left.values()) if (v !== null) out.push([k, v]);
  return out;
}

/** Çeşidin kendi metni { html, short } (öğüt hariç) ya da null. */
export function cesitMetni(sku) {
  const f = cesitDuzelt(sku);
  return f?.metin ? { html: `<p>${esc(f.metin)}</p>`, short: f.kisa || '' } : null;
}

/** Aksesuar / parça olarak işaretli kodlar. */
export const YAN = new Set([...BY].filter(([, f]) => f.yan).map(([k]) => k));

/** Kendi metni olan kodlar → lib/rewrite.js elle yazılmış metin girdisi. ogut: üründe duran "Seçerken" öğüdü korunur. */
export const CESIT_METIN = Object.fromEntries([...BY].filter(([, f]) => f.metin).map(([k]) => [k, { ...cesitMetni(k), ogut: true }]));
