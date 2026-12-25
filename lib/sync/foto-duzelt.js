// Ürün fotoğrafı düzeltmeleri (data/foto-duzelt.json): yanlış renk ya da açılmayan fotoğraf yerine kendi dosyamız, galeriden çıkan
// fotoğraflar ve öne alınan gerçek fotoğraf. Eşitleme her ürünün fotoğraf listesini buradan geçirir (saf).
import DATA from '../../data/foto-duzelt.json' with { type: 'json' };

const id = (src) => /^\/img\/([a-f0-9]{24})\./.exec(src)?.[1] || '';

/** images: sitedeki adresler (/img/<kimlik>.<uzantı>). Fotoğrafsız ürün kalmaz: hepsi çıkarılacaksa liste olduğu gibi döner. */
export function fotoDuzelt(sku, images, data = DATA) {
  const own = data.yerine?.[sku];
  if (own?.length) return [...own];
  const drop = new Set(data.cikar?.[sku] || []);
  const kept = images.filter((x) => !drop.has(id(x)));
  const list = kept.length ? kept : [...images];
  const first = data.ilk?.[sku];
  const i = first ? list.findIndex((x) => id(x) === first) : -1;
  return i > 0 ? [list[i], ...list.slice(0, i), ...list.slice(i + 1)] : list;
}
