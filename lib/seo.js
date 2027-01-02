// Arama motoru yardımcıları: ürün başlığı, ürün ve kategori yapılandırılmış verisi (JSON-LD), kategori meta açıklaması.
// Saf modül: veritabanına ve dış paketlere dokunmaz (testler doğrudan kullanır).
import { SITE_NAME, SITE_ALT_NAMES, SITE_EMAIL } from './brand.js';
import { confirmDelivery } from './marka-bilgi.js';
import { isPriced } from './price-guard.js';
import { isShippingExtra, isAutoPart, unitShippingFee, SHIPPING_FEE, HANDLING_DAYS, TRANSIT_DAYS } from './shipping.js';

export const META_MAX = 155;
export const PRODUCT_TITLE_MAX = 65;
export const TITLE_SUFFIX = ' | Atalar Marine'; // app/layout.js başlık şablonu ('%s | Atalar Marine') ile aynı

export { isPriced };

/**
 * Ürün sayfası başlığı. Sırayla sığan ilk biçim: "{ad} fiyatı | Atalar Marine", "{ad} | Atalar Marine", yalnız ad ({ absolute } ile şablon
 * uygulanmaz; site adını Google sonucun üstünde ayrıca gösterir). Fiyat rakamı yazılmaz: fiyatlar kurla her gün değişir, arama
 * sonucundaki eski başlık yanlış fiyat gösterirdi; güncel fiyat yapılandırılmış veridedir. code: aynı adı taşıyan başka ürün varsa verilen
 * ürün kodu; başlıklar yinelenmesin diye adın sonuna eklenir.
 */
export function productTitle(name, price, code = '') {
  const bare = String(name || '').replace(/\s+/g, ' ').trim();
  const n = code && !bare.includes(code) ? `${bare} (${code})` : bare;
  const fits = (x) => (x + TITLE_SUFFIX).length <= PRODUCT_TITLE_MAX;
  if (isPriced(price) && fits(`${n} fiyatı`)) return `${n} fiyatı`;
  return fits(n) ? n : { absolute: n };
}

/** Yazı başlığı: site eki sığmıyorsa atılır (ürünlerdeki kural); verilmişse kısa `seoTitle` kullanılır, sayfadaki h1 değişmez. */
export function postTitle(post) {
  const t = String(post.seoTitle || post.baslik);
  return (t + TITLE_SUFFIX).length <= PRODUCT_TITLE_MAX ? t : { absolute: t };
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** HTML'den düz metin: script/style içeriği ve etiketler atılır, yaygın karakter kodları çözülür, boşluklar sadeleşir. */
export function plainText(html) {
  return String(html || '')
    .replace(/<(script|style|noscript|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') {
        const cp = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
        return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ' ';
      }
      return ENT[e.toLowerCase()] ?? m;
    })
    .replace(/[\s ]+/g, ' ')
    .trim();
}

/** Kelime sınırında en çok `max` karaktere kısaltır; kısaltılırsa "…" ile biter (lib/meta.js clip ile aynı kural). */
export function clipText(text, max = META_MAX) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const room = s.slice(0, max - 1);
  const space = s[max - 1] === ' ' ? room.length : room.lastIndexOf(' ');
  const base = (space > 0 ? room.slice(0, space) : room).replace(/[\s,;:.\-–—]+$/, '');
  return `${base}…`;
}

// Alt kategori adı tek başına başlıkta düşük kalanlar (ör. "Ahşap tabanlı fiyatları"): başlığın tamamı.
const SUB_TITLES = {
  'sisme-bot/aluminyum': 'Alüminyum tabanlı şişme bot fiyatları',
  'sisme-bot/ahsap': 'Ahşap tabanlı şişme bot fiyatları',
  'sisme-bot/sisme-taban': 'Şişme tabanlı bot fiyatları',
  'sisme-bot/katlanir': 'Katlanır tabanlı şişme bot fiyatları',
  'deniz-motoru/benzinli': 'Benzinli ve dizel dıştan takma motorlar',
  'tekne-balikcilik/makineler': 'Olta makinesi fiyatları, Balıkçılık',
  'tekne-kitap/ingilizce': 'İngilizce denizcilik kitapları',
  'tekne-kitap/turkce': 'Türkçe denizcilik kitapları',
};
/** Alt kategori sayfasının başlığı (sayfa numarasız). */
export const subgroupTitle = (group, sub, groupName, subName) => SUB_TITLES[`${group}/${sub}`] || `${subName} fiyatları, ${groupName}`;
/** Metni olmayan (ve 2. sayfadan sonraki) kategori sayfalarının açıklaması. Fiyatı teklifle verilen motorlarda "KDV dahil fiyat" denmez. */
export function categoryFallback(slug, names, page = 1, sub = '') {
  const what = slug !== 'deniz-motoru' ? 'KDV dahil güncel fiyatlar, stok durumu ve teknik özellikler'
    : sub === 'benzinli' ? 'fiyat teklifi, model seçenekleri ve teknik özellikler' : 'fiyat ya da fiyat teklifi, stok durumu ve teknik özellikler';
  return `Atalar Marine’de ${names.join(', ')}: ${what}.${page > 1 ? ` Sayfa ${page}.` : ''}`;
}

const CAT_TAILS = [' KDV dahil güncel fiyat ve stok bilgisi Atalar Marine’de.', ' KDV dahil fiyatlar Atalar Marine’de.'];
/** Kategori / alt kategori meta açıklaması: kategori yazısının düz metni (≤155); metin yoksa verilen şablon. Kısa metne (110 karakterden az) sığan kapanış cümlesi eklenir. */
export function categoryDescription(htmlOrText, fallback) {
  const text = plainText(htmlOrText);
  if (text.length < 30) return fallback;
  if (text.length >= 110) return clipText(text);
  const full = /[.!?…]$/.test(text) ? text : `${text}.`;
  return full + (CAT_TAILS.find((t) => full.length + t.length <= META_MAX) || '');
}

/** Kategori sayfası BreadcrumbList: Ana sayfa > Kategori (> Alt kategori). */
export function categoryCrumbLd(base, category, sub = null) {
  const items = [
    { name: 'Ana sayfa', item: `${base}/` },
    { name: category.name, item: `${base}/kategori/${category.slug}` },
    ...(sub ? [{ name: sub.name, item: `${base}/kategori/${category.slug}/${sub.slug}` }] : []),
  ];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, ...x })),
  };
}

/**
 * Bilgi, yasal, kategori ve blog listesi sayfalarının paylaşım bilgisi. Sayfadaki openGraph kök düzendekinin yerine geçtiği için site bilgileri
 * ve paylaşım görseli yeniden verilir; başlık ve açıklamayı Next.js sayfanın kendi başlığından alır. path: canonical ile aynı adres.
 */
export const pageOg = (path) => ({
  type: 'website', siteName: SITE_NAME, locale: 'tr_TR', url: path,
  images: [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: 'Atalar Marine: motor, bot ve tekne malzemeleri' }],
});

/** Bilgi sayfasının BreadcrumbList verisi: Ana sayfa > Sayfa (görünen yol: components/PageCrumbs.js). */
export const pageCrumbLd = (base, name, path, ust = []) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Ana sayfa', '/'], ...ust, [name, path]].map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: `${String(base).replace(/\/+$/, '')}${p}` })),
});

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d) => `https://schema.org/${d}`);
const days = (r) => ({ '@type': 'QuantitativeValue', minValue: r.min, maxValue: r.max, unitCode: 'DAY' });

/**
 * Kargo ayrıntısı: ücret (lib/shipping.js kuralı), Türkiye, hazırlık + taşıma süresi (iş günü, Pzt–Cum).
 * Ücret, ürünün tek başına (bir adet) alınmasındaki kargodur; otomotiv parçasında productJsonLd fee/extra'yı
 * sepete tek kargo kuralından verir (unitShippingFee).
 */
export function shippingDetails(price, { handling = HANDLING_DAYS, transit = TRANSIT_DAYS, fee = SHIPPING_FEE, extra = isShippingExtra(price) } = {}) {
  return {
    '@type': 'OfferShippingDetails',
    shippingRate: { '@type': 'MonetaryAmount', value: extra ? fee : 0, currency: 'TRY' },
    shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'TR' },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: days(handling),
      transitTime: days(transit),
      businessDays: { '@type': 'OpeningHoursSpecification', dayOfWeek: WEEKDAYS },
    },
  };
}

/**
 * İade politikası: mesafeli satış sözleşmesi Madde 5 / ön bilgilendirme formu 5. bölüm ile birebir. Teslimden itibaren 14 gün
 * cayma hakkı, ürün kargo ile geri gönderilir; iade kargo ücreti alıcıdan alınmaz, iade firmasını satıcı bildirir (FreeReturn).
 * Metinlerin tek kaynağı lib/legal-docs.js.
 */
export const RETURN_POLICY = Object.freeze({
  '@type': 'MerchantReturnPolicy',
  applicableCountry: 'TR',
  returnPolicyCountry: 'TR',
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 14,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: 'https://schema.org/FreeReturn',
});

/**
 * Mağaza JSON-LD'si (her sayfada): ad, unvan, adres, iletişim ve iade politikası. seller: lib/shop.js sellerInfo().
 * Adres "…, İlçe / İl" biçimindeyse ilçe ve il ayrı alanlara yazılır.
 */
export function storeJsonLd(base, seller = {}) {
  const root = String(base || '').replace(/\/+$/, '');
  const m = /^(.*),\s*([^,/]+?)\s*\/\s*([^,/]+)$/.exec(String(seller.address || '').trim());
  const phone = seller.phone || seller.mobile || undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'OnlineStore',
    '@id': `${root}/#magaza`,
    name: SITE_NAME,
    alternateName: [...SITE_ALT_NAMES],
    ...(seller.title ? { legalName: seller.title } : {}),
    url: `${root}/`,
    logo: `${root}/icon-512.png`,
    image: `${root}/opengraph-image.png`,
    telephone: phone,
    email: SITE_EMAIL,
    address: seller.address
      ? { '@type': 'PostalAddress', streetAddress: m ? m[1] : seller.address, ...(m ? { addressLocality: m[2], addressRegion: m[3] } : {}), addressCountry: 'TR' }
      : undefined,
    ...(phone ? { contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: phone, email: SITE_EMAIL, areaServed: 'TR', availableLanguage: 'tr' } } : {}),
    hasMerchantReturnPolicy: { ...RETURN_POLICY },
  };
}

/** Çeşit grubu kodu: yalnız gerçek çeşitlerde. Ailedeki aksesuar ve yedek parçalar (yan: true) grup dışıdır; tek ana ürünü olan ailede kod yazılmaz. */
export function variantGroup(p, family = []) {
  const main = (family || []).filter((x) => !x.yan);
  return p.family && main.length > 1 && main.some((x) => String(x.id) === String(p.id)) ? p.family : '';
}

/**
 * Ürün JSON-LD'si. Fiyatı 0 / geçersiz olan üründe fiyat yazılmaz: teklif "stokta yok" olarak, fiyatsız verilir.
 * p: ürün satırı (veritabanı), base: site adresi, description: düz metin açıklama.
 */
export function productJsonLd(p, base, description, ratings = {}, { category = '', group = '' } = {}) {
  const priced = isPriced(p.price);
  const price = Number(p.price);
  const url = `${base}/urun/${p.slug}`;
  // Fiyatsız üründe Product verisi hiç yazılmaz: Google'a göre Offer.price zorunludur.
  if (!priced) return null;
  const offer = {
        '@type': 'Offer',
        price: price.toFixed(2),
        priceCurrency: 'TRY',
        availability: p.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
        url,
        seller: { '@id': `${base}/#magaza` },
        ...(confirmDelivery(p) ? {} : { shippingDetails: isAutoPart(p) ? shippingDetails(price, { fee: unitShippingFee(price, true), extra: unitShippingFee(price, true) > 0 }) : shippingDetails(price) }),
        hasMerchantReturnPolicy: { ...RETURN_POLICY },
      };
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#urun`,
    url,
    name: p.name,
    sku: p.sku,
    // Stok koduyla aynı değer üretici kodu sayılmaz.
    ...(p.mpn && p.mpn !== p.sku ? { mpn: p.mpn } : {}),
    ...(p.gtin ? { gtin: p.gtin } : {}),
    ...(category ? { category } : {}),
    // Aynı ürünün ölçü / renk çeşitleri ayrı sayfadadır: ortak grup kodu Google'a bunların çeşit olduğunu söyler.
    ...(group ? { inProductGroupWithID: group } : {}),
    // Yerel fotoğraflar (/img/...) göreli adrestir; yapılandırılmış veride tam adres gerekir.
    image: (p.images || []).map((u) => (String(u).startsWith('/') ? `${base}${u}` : u)),
    description,
    ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
    offers: offer,
    // Doğrulanmış alıcı yorumları (lib/review-rules.js reviewJsonLd): yalnız yayında yorum varsa aggregateRating + en çok 5 review.
    ...(ratings?.aggregateRating ? { aggregateRating: ratings.aggregateRating, review: ratings.review || [] } : {}),
  };
}

/** Site haritası için tarih: geçerli bir tarih değilse undefined (alan yazılmaz). */
export const lastMod = (v) => {
  if (!v) return undefined;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};
