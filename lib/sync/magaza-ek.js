// sualtiscooter.com listesinde olmayıp magaza.atalarmakina.com'da satılan ürünler (Emre'nin kararı, 2026-12-25): ePropulsion X serisi.
// Fiyat ve stok mağazadan (applyMagaza), teknik değerler data/ozellik/su.json'dan, metin data/urun-metin/su.json'dan gelir.
// Fotoğraflar Emre'nin epropulsionmotor.com sitesinden alınır. Saf modül.
const FOTO = 'https://epropulsionmotor.com/img/p/';
const motor = (model, kw, foto) => ({
  source: 'su',
  sku: `ATALAR${model}`,
  gtin: null,
  name: `ePropulsion ${model} Elektrikli Dıştan Takma Motor ${kw} kW`,
  desc: `<p>ePropulsion ${model}, ${kw} kW elektrikli dıştan takma motor.</p>`,
  short: '',
  price: 0,
  listPrice: null,
  label: '',
  inStock: false,
  images: foto.map((n) => `${FOTO}${model.toLowerCase()}-${n}.webp`),
  brand: 'ePropulsion',
  subcategories: ['Elektrikli Deniz Motoru'],
  group: 'deniz-motoru',
  url: `https://epropulsionmotor.com/urun/${model.toLowerCase()}`,
});

/** Her çağrıda yeni nesneler döner (eşitleme bunları değiştirir). */
export const magazaExtras = () =>
  [motor('X12', 12, [1, 2, 3, 4]), motor('X20', 20, [1, 2, 3, 4]), motor('X40', 40, [1, 2, 4])].map((it) => ({ ...it, thumb: it.images[0], attrs: { Marka: [it.brand] } }));
