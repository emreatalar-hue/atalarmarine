// Kategori küçük görselleri: public/ana/set-<slug>-{320,640}.webp. Hepsi tek set: gerçek ürün fotoğrafı, aynı açık mavi zemin, aynı ölçek
// ve gölge (üretim: tools/kat-set.py; kaynak ürün kodları: tasarim/fotograf-kaynaklari.md). İstemci bileşenlerinde de kullanılabilir.
export const CAT_THUMBS = Object.freeze([
  'deniz-motoru', 'tekne-motor-aksami', 'tekne-dumen-kumanda', 'tekne-yakit-sistemi', 'tekne-bas-pervanesi', 'tekne-vetus-motor', 'tekne-minn-kota-aksesuar',
  'sisme-bot', 'su-alti-scooter', 'tekne-su-sporu', 'tekne-romork',
  'tekne-elektronik', 'tekne-navigasyon', 'tekne-elektrik', 'aku-gunes-enerjisi', 'tekne-jenerator',
  'tekne-guverte', 'tekne-demirleme-rihtim', 'tekne-yelken', 'tekne-havalandirma', 'tekne-cayro-dengeleyici',
  'tekne-kabin', 'tekne-tatli-su', 'tekne-su-yapici', 'tekne-sintine', 'tekne-pis-su',
  'tekne-boya-bakim', 'tekne-guvenlik', 'tekne-giyim',
  'tekne-balikcilik', 'tekne-hobi', 'tekne-hediyelik', 'tekne-kitap', 'tekne-diger',
]);
const HAS = new Set(CAT_THUMBS);

/** Kategorinin kare küçük görselinin adresi (size: 320 ya da 640); sette yoksa null. */
export const catThumb = (slug, size = 320) => (HAS.has(slug) ? `/ana/set-${slug}-${size === 640 ? 640 : 320}.webp` : null);
