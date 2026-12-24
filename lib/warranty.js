// Ürün sayfası güven listesindeki garanti satırı (Emre'nin kararları, 2026-12-21 ve 2026-12-23): marintek.store kaynaklı ürünler, markası
// X-Cape olan tüm ürünler ve teklif kataloğu (dıştan takma motorlar) "Türkiye distribütörü garantili ürünler"; diğerleri "Resmi dağıtıcı
// garantili ürünler". Saf modül (veritabanına dokunmaz).
export const DISTRIBUTOR_SOURCES = Object.freeze(['marintek', 'teklif']);
/** Türkiye distribütörü garantili mi: kaynak marintek / teklif ya da marka X-Cape. */
export const isDistributorWarranty = (p) => Boolean(p) && (DISTRIBUTOR_SOURCES.includes(p.source) || /^x-?cape$/i.test(String(p.brand || '').trim()));
/** Güven listesindeki satır: { strong, rest }; kitaplarda garanti satırı yoktur (null). */
export const warrantyLine = (p) => p?.group_slug === 'tekne-kitap' ? null : ({ strong: isDistributorWarranty(p) ? 'Türkiye distribütörü' : 'Resmi dağıtıcı', rest: 'garantili ürünler.' });
