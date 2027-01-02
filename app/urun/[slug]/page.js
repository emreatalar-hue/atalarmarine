import { Fragment } from 'react';
import { cardProvider } from '@/lib/payments/index.js';
import { attrLabel } from '@/lib/attr-label.js';
import { notFound, permanentRedirect } from 'next/navigation';
import { feeText, priceNote, priceText, thresholdText } from '@/lib/ui-money.js';
import { WITHDRAWAL_DAYS } from '@/lib/policy.js';
import { headers } from 'next/headers';
import { productBySlug, similarProducts, familyOf, subgroupName, slugRedirect, row, COLS } from '@/lib/catalog.js';
import { sellerInfo } from '@/lib/shop.js';
import StickyBuy from '@/components/StickyBuy.js';
import ViewCount from '@/components/ViewCount.js';
import { telHref, waAsk, waHref } from '@/lib/contact.js';
import { AddToCart } from '@/components/Cart.js';
import { birimLabel, birimOf, maxQtyOf } from '@/lib/unit.js';
import { AGIR_ZINCIR_NOTU, farkYazilir, zincirKg } from '@/lib/zincir.js';
import { GaEvent } from '@/components/Analytics.js';
import { gaItem } from '@/lib/analytics.js';
import Gallery from '@/components/Gallery.js';
import groups from '@/lib/sync/groups.js';
import { AlertForm, QuestionForm, QuoteActions } from '@/components/ProductForms.js';
import { isQuoteOnly, quoteWhatsapp, quoteWhatsappText, shownCode, QUOTE_LABEL, QUOTE_BADGE } from '@/lib/quote-only.js';
import { FavToggle } from '@/components/Favorites.js';
import { publicQuestions } from '@/lib/engage.js';
import { productPageDescription } from '@/lib/meta.js';
import { many, one } from '@/lib/db.js';
import { isShippingExtra, handlingText } from '@/lib/shipping.js';
import Carriers from '@/components/Carriers.js';
import { carrierLogos } from '@/lib/carrier-logos.js';
import { productTitle, productJsonLd, variantGroup, isPriced } from '@/lib/seo.js';
import { warrantyLine } from '@/lib/warranty.js';
import { shipBySentence } from '@/lib/ship-date.js';
import { isThinOutOfStock } from '@/lib/thin-page.js';
import { publicReviews } from '@/lib/reviews.js';
import { reviewJsonLd, ratingText, REVIEW_PAGE } from '@/lib/review-rules.js';
import Stars from '@/components/Stars.js';
import { ReviewList } from '@/components/Reviews.js';
import SafeImg from '@/components/SafeImg.js';
import { SITE_NAME } from '@/lib/brand.js';
import { descBlocks, photoParts } from '@/lib/desc-blocks.js';
import { specBadges } from '@/lib/spec-badges.js';
import { attrRows, NO_VALUE } from '@/lib/compare-rules.js';
import { nbspTL } from '@/lib/ui-money.js';
import { subgroupGuide } from '@/lib/category-content.js';
import { variantOptions } from '@/lib/variants.js';
import { VariantPick, VariantTable } from '@/components/Variants.js';
import { SpecIcon, specIconFor } from '@/components/SpecIcon.js';
import { ProductTools, AddOne, SpecFold } from '@/components/ProductTools.js';
import { specGroups, specColumns } from '@/lib/spec-groups.js';
import { togetherSkus } from '@/lib/together.js';
import { brandLogos } from '@/lib/brand-logos.js';
import { logoKey } from '@/lib/rows.js';
import { confirmDelivery, excludedNote, infoLink } from '@/lib/marka-bilgi.js';
import '../../urun.css';

export const dynamic = 'force-dynamic';
const labels = Object.fromEntries(groups.map((g) => [g.slug, g.name]));
const plain = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const load = (slug) => (/^[a-z0-9-]{1,160}$/.test(slug) ? productBySlug(slug) : null);

// Marka logosunun adresi; logosu yoksa '' (ad yazıyla gösterilir).
const brandLogo = (b) => (brandLogos().includes(logoKey(b)) ? `/ana/marka/${logoKey(b)}.webp` : '');
const brandOf = (x, p) => (x.slug ? x.brand : p.brand) || '';

// Aynı başlığı taşıyan başka görünür ürün var mı (Marintek'te onlarca "Menteşe" vardır)? Varsa <title>'a ürün kodu eklenir.
const titleOf = (p) => (typeof p.meta?.seoTitle === 'string' && p.meta.seoTitle ? p.meta.seoTitle : p.name);
const sameTitle = (p) => one("SELECT 1 AS x FROM products WHERE id <> $1 AND NOT pending AND lower(coalesce(nullif(meta->>'seoTitle', ''), name)) = lower($2) LIMIT 1", [p.id, titleOf(p)]).then(Boolean, () => true);

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) return {};
  // Sayfadaki openGraph kök düzendekinin yerine geçer (birleştirilmez): site bilgileri burada yeniden verilir.
  // Ürün fotoğrafı yoksa sitenin paylaşım görseline düşülür; boş liste görseli tamamen siler.
  const image = p.images?.[0] || { url: '/opengraph-image.png', width: 1200, height: 630, alt: 'Atalar Marine: motor, bot ve tekne malzemeleri' };
  const quote = isQuoteOnly(p);
  const description = productPageDescription({ ...p, name: quote ? titleOf(p) : p.name, quote, code: shownCode(p) });
  const code = (await sameTitle(p)) ? shownCode(p) : '';
  return {
    // Teklif kataloğunda SEO başlığı verilmişse o kullanılır (products.meta.seoTitle).
    title: productTitle(titleOf(p), p.price, code), // uzunsa site eki atılır (lib/seo.js)
    description,
    alternates: { canonical: `/urun/${p.slug}` },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'tr_TR', url: `/urun/${p.slug}`, title: p.name, description, images: [image] },
    twitter: { card: 'summary_large_image', title: p.name, description, images: [image] },
    // Stokta olmayan ve açıklaması boş / başlıkla aynı ürün: sayfa açık kalır ama dizine alınmaz (lib/thin-page.js).
    ...(isThinOutOfStock(p) ? { robots: { index: false, follow: true } } : {}),
  };
}

// Fiyat kutusundaki çizgi simgeler (süs; ekran okuyucudan gizli).
const ICONS = {
  truck: 'M3 6h11v9H3zM14 9h4l3 3v3h-7M7.5 18.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM18.5 18.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  card: 'M3 6h18v12H3zM3 10h18M6.5 14.5h4',
  back: 'M4 9h11a5 5 0 0 1 0 10H8M4 9l4-4M4 9l4 4',
  shield: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM9 12l2 2 4-4',
  chat: 'M4 19l1.4-4A8 8 0 1 1 9 18.6zM9 10h6M9 13h4',
  list: 'M4 5h16M4 12h16M4 19h16M9 5v14',
  bank: 'M3 9l9-5 9 5zM5 9v8M10 9v8M14 9v8M19 9v8M3 20h18',
  out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
};
function Icon({ d }) {
  return (
    <svg className="pk-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}

// Satın alma kutusunun onay satırı: yeşil tik (ya da stokta yoksa çarpı), kalın başlık, altında küçük açıklama.
function Check({ ok, title, children }) {
  return (
    <li className={ok ? '' : 'is-yok'}>
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ok ? 'M4 12.5l5.5 5.5L20 6.5' : 'M6 6l12 12M18 6L6 18'} /></svg>
      <strong>{title}</strong>
      <span>{children}</span>
    </li>
  );
}

// "Şu an baktığınız" ve benzer ürün kartı (referans düzen: marka üstte, fotoğraf, ad, sağa dayalı onay satırları, fiyat).
function Mini({ p, on = false }) {
  const logo = brandLogo(p.brand);
  return (
    <div className={`ur-mini ${on ? 'is-bu' : ''}`}>
      <p className="ur-mini-m">{logo ? <img src={logo} width="110" height="50" alt={p.brand} loading="lazy" decoding="async" /> : p.brand}</p>
      <SafeImg src={p.thumb} alt="" width="300" height="300" widths={[240, 400]} sizes="(max-width: 760px) 60vw, 280px" loading="lazy" decoding="async" />
      <h3>{on ? p.name : <a href={`/urun/${p.slug}`}>{p.name}</a>}</h3>
      {p.rc > 0 && <p className="ur-mini-y"><Stars value={p.ra} size="sm" /> ({p.rc})</p>}
      <ul className={p.inStock ? '' : 'is-yok'}>
        <li>{p.quote ? QUOTE_BADGE : p.inStock ? 'Stokta' : 'Stokta yok'}</li>
        {!p.quote && p.inStock && isPriced(p.price) && (isShippingExtra(p.price) ? <li className="is-ucret">Kargo {feeText()}</li> : <li>Kargo ücretsiz</li>)}
      </ul>
      <p className="ur-mini-f">{p.quote ? QUOTE_LABEL : isPriced(p.price) ? <><strong>{priceText(p.price)}</strong> {p.label ? `${p.label}, ` : ''}KDV dahil</> : 'Bize sorun'}</p>
    </div>
  );
}

// Fotoğrafsız bölümler ikişer ikişer yan yana durur; art arda gelen fotoğrafsızların tek kalan sonuncusu tam genişlik olur.
function soloAt(list, i) {
  let start = i;
  while (start > 0 && !list[start - 1].img) start--;
  const last = i === list.length - 1 || Boolean(list[i + 1].img);
  return last && (i - start) % 2 === 0;
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) {
    // Kaldırılıp yerine yeni ürün eklenen ürünün eski adresi yeni ürüne kalıcı yönlenir (slug_redirects; Saçar SACAR_REPLACE).
    const to = await slugRedirect(String(slug || '')).catch(() => null);
    if (to) permanentRedirect(`/urun/${to}`);
  }
  if (!p) notFound();
  // Birlikte alınabilecekler: yalnız kuralı yazılmış uyumlu aksesuarlar (lib/together.js), stokta ve fiyatlı olanlar.
  const withSkus = togetherSkus(p);
  const [similar, family, extras] = await Promise.all([
    similarProducts(p).catch(() => []),
    familyOf(p).catch(() => []),
    withSkus.length
      ? many(`SELECT ${COLS} FROM products WHERE sku = ANY($1) AND in_stock AND NOT pending AND price > 0`, [withSkus]).then((r) => r.map(row).sort((a, b) => withSkus.indexOf(a.sku) - withSkus.indexOf(b.sku)), () => [])
      : [],
  ]);
  const related = similar;
  // Soru-cevap tablosu okunamazsa (ör. şema henüz uygulanmadıysa) ürün sayfası yine açılır.
  const questions = await publicQuestions(p.id).catch(() => []);
  // Doğrulanmış alıcı yorumları (yalnız onaylı). Özet products.review_count / review_avg; okunamazsa bölüm boş görünür.
  const reviewCount = Number(p.review_count) || 0;
  const reviews = reviewCount > 0 ? await publicReviews(p.id, 0, REVIEW_PAGE).catch(() => []) : [];
  const reviewStats = { count: reviews.length ? reviewCount : 0, avg: p.review_avg };
  const subName = p.subgroup && p.subgroup !== 'diger' ? subgroupName(p.group_slug, p.subgroup) : null;
  const nonce = (await headers()).get('x-nonce') || undefined;
  const seller = sellerInfo();
  const base = process.env.APP_URL || 'https://atalarmarine.com';
  const crumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { name: 'Ana sayfa', item: `${base}/` },
      { name: labels[p.group_slug] || p.group_slug, item: `${base}/kategori/${p.group_slug}` },
      ...(subName ? [{ name: subName, item: `${base}/kategori/${p.group_slug}/${p.subgroup}` }] : []),
      { name: p.name },
    ].map((x, i) => ({ '@type': 'ListItem', position: i + 1, ...x })),
  };
  const price = Number(p.price);
  // Sepete ekleme penceresi: ürünün kısa bilgisi ve aynı kategoriden stokta, fiyatlı en çok 4 öneri.
  const birim = birimOf(p.attrs);
  const addedInfo = {
    name: p.name,
    thumb: p.thumb || p.images?.[0]?.url || '',
    price,
    label: birimLabel(birim),
    note: priceNote(price),
    related: related.filter((r) => r.inStock && Number(r.price) > 0).slice(0, 4).map((r) => ({ slug: r.slug, name: r.name, thumb: r.thumb || '', price: Number(r.price), ...(r.label ? { label: r.label } : {}) })),
  };
  // Birim fiyatı eşiğin altındaysa kargo ayrıca alınır (her ürün için bir kez); üzerindeyse ücretsizdir (lib/shipping.js).
  const shipExtra = isShippingExtra(price);
  const zincir = zincirKg({ sku: p.sku, name: p.name, attrs: p.attrs }) > 0;
  const fiyatNotu = birimLabel(birimOf(p.attrs)) || p.price_label || '';
  // Fiyatı 0 / geçersiz ürün satılmaz: JSON-LD'de fiyat yazılmaz, sayfada fiyat yerine iletişim notu gösterilir.
  const priced = isPriced(p.price);
  // Garanti satırı: marintek ve teklif ürünlerinde "Türkiye distribütörü", diğerlerinde "Resmi dağıtıcı" (lib/warranty.js).
  const warranty = warrantyLine(p);
  // Stoktaki ürünlerde tahmini kargoya veriliş tarihi (iş günü; hafta sonu ve resmi tatiller atlanır). Teslim tarihi değildir.
  // Teslim tarihi siparişte teyit edilen ürünlerde (Highfield) sabit tarih ya da süre yazılmaz.
  const confirm = confirmDelivery(p);
  const shipBy = p.in_stock && priced && !confirm ? shipBySentence() : null;
  const shipText = confirm ? 'Teslim tarihini siparişte teyit ediyoruz.' : shipBy ? `${shipBy.lead} ${shipBy.date} ${shipBy.tail}` : `${handlingText()} içinde kargoda.`;
  // Ölçüm (GA4/Google Ads, yalnız çerez onayıyla; components/Analytics.js): view_item ve add_to_cart için ürün bilgisi.
  const ga = priced ? { sku: p.sku, name: p.name, price, brand: p.brand || '', category: labels[p.group_slug] || '' } : null;
  // Teklif ürünü (lib/quote-only.js): fiyat, kargo, kargoya veriliş, havale kutusu ve sepet yok; "Fiyat teklifi al" formu + WhatsApp + telefon.
  const quote = isQuoteOnly(p);
  const quoteWa = quote ? waHref(quoteWhatsapp(seller), quoteWhatsappText(p, `${base}/urun/${p.slug}`)) : '';
  const jsonLd = productJsonLd(p, base, plain(p.short_html) || plain(p.description_html).slice(0, 500), reviewJsonLd(reviewStats, reviews), {
    category: [labels[p.group_slug], subName].filter(Boolean).join(' > '),
    group: variantGroup(p, family),
  });
  const images = [...new Set((p.images?.length ? p.images : [p.thumb]).filter(Boolean))];
  const badges = specBadges(p.attrs, 12, 48);
  // Açıklama bölümleri: ilk fotoğraf galeride büyük durduğu için sıra ikinciden başlar; fotoğraf tekrar etmez, biterse bölüm fotoğrafsız kalır.
  const blocks = descBlocks(p.description_html);
  const blockPhotos = images.slice(1);
  // Aynı ürünün çeşitleri: değeri değişen özellikler sütun olur; kısa olanlar üstte seçim düğmesi olarak da gösterilir.
  const opts = variantOptions(family, p.id);
  // "Bu grupta nasıl seçilir?": alt kategori rehberi (data/kategori) ve ilgili karşılaştırma tablosu.
  const how = subName ? subgroupGuide(p.group_slug, p.subgroup, subName) : null;
  // "Karşılaştırmayı göster" tablosu: bu ürün + en yakın 3 ürün yan yana. Satırlar: fiyat, stok, marka ve en az iki üründe aynı adla (aynı birimle)
  // bulunan, bu üründe de yazılı ilk 8 özellik. Bu üründen farklı değerler belirgin yazılır. Yalnız aynı alt kategoriden aynı tür ürünler (near).
  const near = similar.filter((r) => r.near).slice(0, 3);
  const cmp = near.length ? [{ slug: '', name: p.name, price, quote, inStock: p.in_stock, attrs: p.attrs || {} }, ...near] : [];
  const cmpAttrs = attrRows(cmp).map((r) => ({ ...r, n: r.values.filter((v) => v !== NO_VALUE).length })).filter((r) => r.n >= 2 && r.values[0] !== NO_VALUE && r.values.every((v) => v.length <= 60) && !/^model$|kod/i.test(r.key))
    .sort((x, y) => y.n - x.n || Number(y.differs) - Number(x.differs)).slice(0, 8);
  const cmpBrand = new Set(cmp.map((x) => brandOf(x, p)).filter(Boolean)).size > 1;
  // Ortak özellik yoksa her ürünün kendi öne çıkan özellikleri tek sütunda yazılır.
  const cmpNote = cmpAttrs.length ? [] : cmp.map((x) => specBadges(x.attrs, 3, 30).map((b) => `${attrLabel(b.k)}: ${b.v}`).join(', '));
  const cmpPrice = !cmp.every((x) => x.quote); // hepsi teklif ürünüyse fiyat sütunu yazılmaz
  // Yazım farkı fark sayılmaz: "1000W" = "1000 Watt" = "1000" (biri yalın sayıysa sayılar karşılaştırılır; sütun aynı özelliktir).
  const flat = (v) => v.toLocaleLowerCase('tr-TR').replace(/\s+|\.$/g, '').replace(/(\d)(watt|volt|mt|litre|lt)$/, (m, d, u) => d + { watt: 'w', volt: 'v', mt: 'm', litre: 'l', lt: 'l' }[u]);
  const same = (x, y) => {
    const [a, b] = [flat(x), flat(y)];
    const bare = /^[\d.,]+$/;
    return a === b || ((bare.test(a) || bare.test(b)) && a.replace(/[a-z]+$/, '') === b.replace(/[a-z]+$/, ''));
  };
  const cmpRows = [
    ...(cmpPrice ? [{ key: 'Fiyat', cells: cmp.map((x, i) => (x.quote ? QUOTE_LABEL : isPriced(x.price) ? <><strong>{priceText(x.price)}</strong>{birimOf(x.attrs) && <small className="am-nowrap"> {birimLabel(birimOf(x.attrs))}</small>}{i > 0 && priced && !quote && farkYazilir(x, p) && Math.abs(x.price - price) >= 1 && <small className="am-gap">{priceText(Math.abs(x.price - price))} {x.price < price ? 'daha uygun' : 'daha yüksek'}</small>}</> : 'Bize sorun')) }] : []),
    { key: 'Stok', cells: cmp.map((x) => (x.inStock ? (x.quote ? QUOTE_BADGE : 'Stokta') : 'Stokta yok')) },
    ...(cmpBrand ? [{ key: 'Marka', cells: cmp.map((x) => brandOf(x, p) || NO_VALUE) }] : []),
    ...cmpAttrs.map((r) => ({
      key: r.key,
      cells: r.values.map((raw, i) => {
        // Kısa değerde sayı ile birim ayrı satıra düşmez ("2 kW").
        const v = raw.length <= 12 ? raw.replace(/(\d) (?=\S+$)/, '$1\u00a0') : raw;
        return i > 0 && raw !== NO_VALUE && !same(raw, r.values[0]) ? <b className="am-diff">{v}</b> : v;
      }),
    })),
    ...(cmpNote.some(Boolean) ? [{ key: 'Öne çıkan özellik', cells: cmpNote.map((t) => t || NO_VALUE) }] : []),
  ];
  const wa = seller.mobile ? waHref(seller.mobile, waAsk(`${p.name} (Kod: ${shownCode(p)})`)) : '';
  // Çizelgeler: hızlı özellikler (simgeli), gruplanmış teknik tablolar.
  const catName = subName || labels[p.group_slug] || '';
  const code = shownCode(p);
  // Üretici parça numarası yalnız ürün ya da model kodundan farklıysa ayrıca yazılır.
  const mpn = p.mpn && !code.includes(p.mpn) && ![].concat(p.attrs?.['Model kodu'] ?? []).includes(p.mpn) ? p.mpn : '';
  const quick = badges.length ? [...(p.brand ? [{ k: 'Marka', v: p.brand }] : []), ...badges].slice(0, 12) : [];
  const groupsOf = specGroups(p.attrs, [['Marka', p.brand], ['Kategori', catName], ['Ürün kodu', code], ['EAN', p.gtin], ['MPN', mpn]]);
  const [left, right] = specColumns(groupsOf);
  const logo = brandLogo(p.brand);
  const brandUrl = `/ara?q=${encodeURIComponent(p.brand || '')}`;
  const info = infoLink(p);
  const buyable = p.in_stock && priced;
  const hero = p.thumb || images[0];
  // "Şu an baktığınız" + benzerler: karşılaştırma tablosundaki ürünler önde.
  const cards = [...near, ...similar.filter((r) => !near.includes(r))];
  // Açıklama: fotoğrafı olan parçalar tam genişlik (solda metin, sağda fotoğraf), olmayanlar yan yana. İlk 4 parçadan uzunu katlanır.
  // Kısa tanıtım ilk parçanın başındadır. Metinler eşitleme sırasında sanitize-html ile temizlenerek kaydedilir.
  const parts = photoParts(blocks.length ? blocks : p.short_html ? [{ title: '', html: '' }] : [], blockPhotos);
  const shownParts = parts.length > 4 ? parts.slice(0, 3) : parts;
  const moreParts = parts.slice(shownParts.length);
  const part = (b, i, list) => {
    const n = parts.indexOf(b);
    return (
      <article key={n} className={`ur-kutu ur-bolum ${b.img ? 'has-img' : soloAt(list, i) ? 'is-tek' : ''}`}>
        <div>
          {b.blocks.map((x, j) => {
            const title = x.title || (n === 0 && j === 0 ? p.name : '');
            return (
              <Fragment key={j}>
                {title && <h3>{title}</h3>}
                {n === 0 && j === 0 && p.short_html && <div className="ur-ozet" dangerouslySetInnerHTML={{ __html: p.short_html }} />}
                {x.html && <div className="pk-prose" dangerouslySetInnerHTML={{ __html: x.html }} />}
              </Fragment>
            );
          })}
        </div>
        {b.img && <figure><SafeImg src={b.img} alt={`${p.name}, fotoğraf ${n + 2}`} width="800" height="600" widths={[400, 800]} sizes="(max-width: 900px) 100vw, 560px" loading="lazy" decoding="async" /></figure>}
      </article>
    );
  };
  return (
    <div className="pk-product ur">
      {/* JSON içindeki "<" kaçırılır; ürün metni betik etiketini kapatamaz. */}
      {jsonLd && <script type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />}
      <script type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd).replace(/</g, '\\u003c') }} />
      <div className="pk-wrap">
        <nav className="pk-crumbs" aria-label="Konum">
          <a href="/">Ana sayfa</a> &gt; <a href={`/kategori/${p.group_slug}`}>{labels[p.group_slug]}</a>{subName && <> &gt; <a href={`/kategori/${p.group_slug}/${p.subgroup}`}>{subName}</a></>}<span className="pk-crumb-current" aria-current="page"> &gt; {p.name}</span>
        </nav>

        {/* 1. Üstte iki kutu: ad ve yorum özeti; kod, marka, garanti */}
        {/* Dar ekranda sıra (urun.css): ad, galeri, satın alma, ürün kodu ve marka, teknik bilgiler, hizmetler. */}
        <div className="ur-ust">
        <div className="ur-iki">
          <header className="ur-kutu ur-ad">
            <h1>{p.name}</h1>
            <ul>
              {reviewStats.count > 0 && <li><a href="#yorumlar"><Stars value={p.review_avg} /> <strong>{ratingText(p.review_avg)}</strong> <span>{reviewStats.count} değerlendirme</span></a></li>}
              <li><a href="#sorular"><Icon d={ICONS.chat} /><span>Soru ve cevap{questions.length > 0 ? ` (${questions.length})` : ''}</span></a></li>
              <li><a href="#ozellikler"><Icon d={ICONS.list} /><span>Teknik özellikler</span></a></li>
            </ul>
          </header>
          <div className="ur-kutu ur-kod">
            <p className="ur-kodlar"><span>Ürün kodu: <strong>{code}</strong></span>{p.gtin && <span>EAN: <strong>{p.gtin}</strong></span>}{mpn && <span>MPN: <strong>{mpn}</strong></span>}</p>
            <div className="ur-marka">
              {!p.brand && catName && <a href={`/kategori/${p.group_slug}${subName ? `/${p.subgroup}` : ''}`}><strong>{catName}</strong><span>Bu gruptaki ürünler</span></a>}
              {p.brand && (
                <a href={brandUrl} aria-label={`${p.brand} ürünlerinin tümü`}>
                  {logo ? <img src={logo} width="220" height="100" alt="" decoding="async" /> : <strong>{p.brand}</strong>}
                  <span>{p.brand} ürünleri</span>
                </a>
              )}
              {warranty && <p className="ur-garanti"><Icon d={ICONS.shield} /><span><strong>{warranty.strong}</strong> garantili</span></p>}
            </div>
            {info && <a className="ur-bilgi" href={info.href} target="_blank" rel="noopener">{info.label}<Icon d={ICONS.out} /><span className="pk-sr"> (yeni sekmede açılır)</span></a>}
          </div>
        </div>

        <div className="ur-ana">
          {/* 2. Galeri ve satın alma kutusu */}
          <div className="ur-kutu ur-foto">
            <Gallery images={images} name={p.name} />
            {/* Katalogda fotoğrafın başka modelden / temsili olduğu belirtilmiş (teklif kataloğu). */}
            {p.meta?.representativeImage && <p className="am-small">Görsel temsilidir.</p>}
          </div>
          <div className="ur-sag">
            <section className="ur-kutu pk-pricebox" id="pk-pricebox" aria-label="Satın alma">
              <ul className="ur-onay">
                {quote ? (
                  <>
                    <Check ok={p.in_stock} title={p.in_stock ? QUOTE_BADGE : 'Şu an satışta değil'}>Güncel fiyatı ve teslim süresini size özel bildiriyoruz.</Check>
                    <Check ok title="Teklif ücretsizdir">Sizi hiçbir yükümlülük altına sokmaz.</Check>
                  </>
                ) : (
                  <>
                    <Check ok={buyable} title={buyable ? 'Stokta' : 'Stokta yok'}>{buyable ? shipText : 'E-postanızı bırakın, gelince haber verelim.'}</Check>
                    {priced && <Check ok title={shipExtra ? `Kargo ${feeText()}` : 'Kargo ücretsiz'}>{shipExtra ? `${thresholdText()} ve üzeri ürünlerde ücretsizdir.` : 'Kargo ücreti fiyata dahildir.'}{zincir ? ` ${AGIR_ZINCIR_NOTU}` : ''}</Check>}
                    <Check ok title={`${WITHDRAWAL_DAYS} gün cayma hakkı`}><a href="/iade-ve-cayma">İade ve cayma koşulları</a></Check>
                  </>
                )}
              </ul>
              {opts.rows.length > 0 && <VariantPick opts={opts} />}
              {quote ? (
                <>
                  <p className="ur-fiyat is-teklif"><strong>{QUOTE_LABEL}</strong></p>
                  <QuoteActions slug={p.slug} wa={quoteWa} tel={seller.phone ? telHref(seller.phone) : ''} phone={seller.phone || ''} />
                </>
              ) : (
                <>
                  {priced ? (
                    <>
                      <p className="ur-fiyat"><strong>{priceText(price)}</strong> <span>{fiyatNotu ? `${fiyatNotu}, ` : ''}KDV dahil</span></p>
                      {excludedNote(p) && <p className="ur-haric">{excludedNote(p)}</p>}
                      {buyable && <AddToCart max={maxQtyOf(p.meta, p.admin_qty)} birim={birimOf(p.attrs)} sku={p.sku} inStock info={addedInfo} ga={ga} />}
                      {ga && <GaEvent name="view_item" items={[gaItem(ga)]} />}
                    </>
                  ) : <p className="ur-fiyat is-teklif"><strong>Fiyat bilgisi için bize ulaşın</strong></p>}
                  {/* Stokta yoksa ana düğme "Gelince haber ver"dir; ödeme yöntemleri yazılmaz. */}
                  {!buyable && <AlertForm slug={p.slug} inStock={false} main />}
                  {buyable && <div className="ur-odeme">
                    <ul aria-label="Ödeme yöntemleri">
                      {cardProvider() && <li><Icon d={ICONS.card} />Kredi kartı</li>}
                      <li><Icon d={ICONS.bank} />Havale / EFT</li>
                    </ul>
                    <small>{cardProvider() ? 'Kart bilgileriniz sitemizde saklanmaz.' : 'Hesap bilgisi siparişten sonra bildirilir.'}</small>
                  </div>}
                  {(wa || seller.phone) && (
                    <div className="pk-pb-help">
                      {wa && <a className="pk-pb-wa" href={wa} target="_blank" rel="noopener noreferrer"><Icon d={ICONS.chat} />WhatsApp'tan sorun</a>}
                      {seller.phone && <a className="pk-pb-tel" href={telHref(seller.phone)}><Icon d={ICONS.phone} />{seller.phone}</a>}
                    </div>
                  )}
                </>
              )}
              <div className="pk-pb-more">
                <FavToggle id={p.id} name={p.name} inline />
                {!quote && buyable && <AlertForm slug={p.slug} inStock />}
                {!quote && <p className="pk-meta pk-b2b"><a className="pk-b2b-link" href={`/teklif?urun=${encodeURIComponent(p.slug)}`}>Toplu alım teklifi</a></p>}
              </div>
            </section>

            <section className="ur-kutu ur-hizmet" aria-labelledby="hizmet-baslik">
              <h2 id="hizmet-baslik">Hizmetlerimiz</h2>
              <ul>
                {!quote && <li><Icon d={ICONS.truck} /><p><strong>Kargo</strong>{`${confirm ? 'Teslim tarihini siparişte teyit ediyoruz.' : `${handlingText()} içinde kargoya verilir.`} ${thresholdText()} ve üzeri ürünlerde ücretsizdir.${zincir ? ` ${AGIR_ZINCIR_NOTU}` : ''}`}</p></li>}
                <li><Icon d={ICONS.back} /><p><strong>İade</strong><a href="/iade-ve-cayma">{WITHDRAWAL_DAYS} gün içinde cayma hakkı</a></p></li>
                {warranty && <li><Icon d={ICONS.shield} /><p><strong>Garanti</strong>{warranty.strong} garantili ürün.</p></li>}
                <li><Icon d={ICONS.chat} /><p><strong>Destek</strong><a href="/iletisim">Satış öncesi ve sonrası bize yazın</a></p></li>
              </ul>
              {!quote && priced && <Carriers logos={carrierLogos()} />}
            </section>
          </div>

          {/* 3. Hızlı özellikler, araçlar; 4. gruplanmış teknik tablolar */}
          <div className="ur-alt">
          <section className="ur-kutu ur-teknik" id="ozellikler" aria-labelledby="ozellik-baslik">
            <h2 id="ozellik-baslik" className="pk-sr">Teknik özellikler</h2>
            {quick.length > 0 && (
              <dl className="ur-hizli">
                {quick.map((x) => (
                  <div key={x.k}><SpecIcon name={specIconFor(x.k, x.v)} size={38} /><dt>{attrLabel(x.k)}</dt><dd>{nbspTL(x.v)}</dd></div>
                ))}
              </dl>
            )}
            <ProductTools slug={p.slug} compare={!quote && priced} />
            <SpecFold fold={quick.length > 0}>
            <div className={`ur-tablolar ${right.length ? '' : 'is-tek'}`}>
              {[left, right].filter((c) => c.length).map((col, i) => (
                <div key={i}>
                  {col.map((g) => (
                    <div key={g.key} className="ur-grup">
                      <h3>{g.title}</h3>
                      <dl>{g.rows.map(([k, v]) => <div key={k}><dt>{attrLabel(k)}</dt><dd>{nbspTL(v)}</dd></div>)}</dl>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            </SpecFold>
          </section>
          {how && p.source !== 'deka' && (
              <section className="ur-kutu ur-nasil" id="nasil-secilir">
                <h2>Nasıl seçilir?</h2>
                <p>{nbspTL(how.giris[0])}</p>
                {how.table ? <a className="am-more" href={`/kategori/${p.group_slug}#tablo-${how.table.n}`}>Karşılaştırma tablosu: {how.table.baslik}</a> : how.guide && <a className="am-more" href={`/kategori/${p.group_slug}#rehber`}>{labels[p.group_slug]} seçim rehberi</a>}
                <a className="am-more" href={`/kategori/${p.group_slug}/${p.subgroup}`}>Bütün ürünler: {subName}</a>
              </section>
            )}
          </div>
        </div>

        </div>

        {opts.rows.length > 0 && <VariantTable opts={opts} quote={quote} />}

        {/* 5. Birlikte alınabilecekler */}
        {extras.length > 0 && (
          <section className="ur-bolge" aria-labelledby="birlikte-baslik">
            <h2 id="birlikte-baslik">Birlikte alınabilecekler</h2>
            <div className="ur-kutu ur-birlikte">
              <div className="ur-bu"><SafeImg src={hero} alt="" width="240" height="240" widths={[240, 400]} sizes="200px" loading="lazy" decoding="async" /><p>{p.name}</p>{priced && <strong>{priceText(price)}</strong>}</div>
              <span className="ur-arti" aria-hidden="true">+</span>
              <ul>
                {extras.map((x) => (
                  <li key={x.sku}>
                    <a href={`/urun/${x.slug}`}><SafeImg src={x.thumb} alt="" width="160" height="160" widths={[240]} sizes="140px" loading="lazy" decoding="async" /><span>{x.name}</span></a>
                    <strong>{priceText(x.price)}</strong>
                    <AddOne sku={x.sku} name={x.name} info={{ name: x.name, thumb: x.thumb || '', price: x.price, note: priceNote(x.price) }} ga={{ sku: x.sku, name: x.name, price: x.price, brand: p.brand || '', category: labels[x.group] || '' }} />
                  </li>
                ))}
              </ul>
              <p className="ur-birlikte-not">Bu modelle uyumlu aksesuarlar. Her birini ayrı ayrı sepetinize ekleyebilirsiniz.</p>
            </div>
          </section>
        )}

        {/* 6. Şu an baktığınız ve benzerleri */}
        {cards.length > 0 && (
          <section className="ur-bolge ur-benzer" id="karsilastirma" aria-labelledby="benzer-baslik">
            <div className="ur-raf">
              <div className="ur-raf-bu">
                <h2>Şu an baktığınız</h2>
                <Mini p={{ name: p.name, thumb: hero, price, quote, inStock: p.in_stock, rc: reviewStats.count, ra: p.review_avg, brand: p.brand, label: fiyatNotu }} on />
              </div>
              <div className="ur-raf-diger">
                <h2 id="benzer-baslik">Benzer ürünler</h2>
                <ul tabIndex={0} aria-labelledby="benzer-baslik">{cards.map((r) => <li key={r.id}><Mini p={r} /></li>)}</ul>
              </div>
            </div>
            {cmp.length > 0 && (
              <details className="ur-kars ur-ac">
                <summary><span className="ur-kapali">Karşılaştırmayı göster</span><span className="ur-acik">Karşılaştırmayı gizle</span></summary>
                <div className="ur-kars-in" role="region" aria-label="Karşılaştırma tablosu" tabIndex={0}>
                  <table>
                    <caption className="pk-sr">Benzer ürünlerin karşılaştırması</caption>
                    <thead><tr><td />{cmp.map((x) => <th key={x.slug || 'bu'} scope="col">{x.slug ? <a href={`/urun/${x.slug}`}>{x.name}</a> : <>{x.name} <small>Bu ürün</small></>}</th>)}</tr></thead>
                    <tbody>{cmpRows.map((r) => <tr key={r.key}><th scope="row">{r.key}</th>{r.cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              </details>
            )}
          </section>
        )}

        {/* 7. Açıklama */}
        {(parts.length > 0 || info) && (
          <section className="ur-bolge" id="aciklama" aria-labelledby="aciklama-baslik">
            <h2 className="ur-bant is-turuncu" id="aciklama-baslik">Açıklama</h2>
            <div className="ur-bolumler">{shownParts.map(part)}</div>
            {moreParts.length > 0 && (
              <details className="ur-ac ur-daha">
                <summary>Tüm ayrıntıları göster</summary>
                <div className="ur-bolumler">{moreParts.map(part)}</div>
              </details>
            )}
            {info && <p className="ur-kutu ur-bilgi-son">Bu ürünün Türkçe tanıtım sayfası da var. <a href={info.href} target="_blank" rel="noopener">{info.label}<Icon d={ICONS.out} /><span className="pk-sr"> (yeni sekmede açılır)</span></a></p>}
          </section>
        )}

        {/* 8. Yorumlar, soru ve cevap: masaüstünde yan yana, dar ekranda alt alta */}
        <div className="ur-cift">
          <section className="ur-bolge" id="yorumlar" aria-labelledby="yorum-baslik">
            <h2 className="ur-bant" id="yorum-baslik">Yorumlar</h2>
            <div className="ur-kutu ur-yorum">
              {reviewStats.count > 0 ? (
                <>
                  <div className="ur-puan"><strong>{ratingText(p.review_avg)}</strong><Stars value={p.review_avg} /><span>{reviewStats.count} değerlendirme. Yalnız bu ürünü satın alıp teslim alan müşterilerimiz yazabilir.</span></div>
                  <ReviewList
                    slug={p.slug}
                    total={reviewStats.count}
                    initial={reviews.map((r) => ({ id: Number(r.id), rating: r.rating, title: r.title, body: r.body, name: r.display_name, reply: r.reply, date: new Date(r.shown_at).toISOString(), edited: Boolean(r.edited_at) }))}
                  />
                </>
              ) : (
                <>
                  <h3>Henüz yorum yok</h3>
                  <p>Bu ürün için yayınlanmış değerlendirme bulunmuyor. Değerlendirmeleri yalnız ürünü bizden satın alıp teslim alan müşterilerimiz, sipariş sayfalarından yazabilir.</p>
                </>
              )}
            </div>
          </section>
          <section className="ur-bolge" id="sorular" aria-labelledby="soru-baslik">
            <h2 className="ur-bant" id="soru-baslik">Soru ve cevap</h2>
            <div className="ur-kutu ur-soru">
              {questions.length ? (
                <ul className="pk-qa-list">
                  {questions.map((q) => (
                    <li key={q.id}>
                      <p className="pk-qa-q"><strong>Soru:</strong> {q.question}</p>
                      <p className="pk-qa-meta">{q.display_name || 'Ziyaretçi'}, {new Date(q.created_at).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                      <p className="pk-qa-a"><strong>Cevap:</strong> {q.answer}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <><h3>Henüz soru yok</h3><p>Ürünle ilgili merak ettiğinizi yazın; cevabı e-postanıza gelir, onaylanınca burada yayınlanır.</p></>
              )}
              <details className="am-ask"><summary className="am-btn">Soru sorun</summary><QuestionForm slug={p.slug} /></details>
            </div>
          </section>
        </div>
      </div>
      <ViewCount slug={p.slug} />
      <StickyBuy mode={quote ? 'teklif' : buyable ? 'sepet' : 'haber'} wa={quoteWa} sku={p.sku} price={priced ? priceText(price) : ''} note={buyable ? `${fiyatNotu ? `${fiyatNotu}, ` : ''}${priceNote(price)}` : 'Stokta yok'} info={addedInfo} ga={ga} />
    </div>
  );
}
