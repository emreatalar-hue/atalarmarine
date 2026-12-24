import { payText } from '@/lib/pay-text.js';
import { cardProvider } from '@/lib/payments/index.js';
import { attrLabel } from '@/lib/attr-label.js';
import { notFound, permanentRedirect } from 'next/navigation';
import { feeText, priceNote, priceText, thresholdText } from '@/lib/ui-money.js';
import { WITHDRAWAL_DAYS } from '@/lib/policy.js';
import { headers } from 'next/headers';
import { productBySlug, similarProducts, familyOf, subgroupName, slugRedirect } from '@/lib/catalog.js';
import { sellerInfo } from '@/lib/shop.js';
import StickyBuy from '@/components/StickyBuy.js';
import { telHref, waHref } from '@/lib/contact.js';
import { Card } from '@/components/Vitrin.js';
import { AddToCart } from '@/components/Cart.js';
import { GaEvent } from '@/components/Analytics.js';
import { gaItem } from '@/lib/analytics.js';
import Gallery from '@/components/Gallery.js';
import groups from '@/lib/sync/groups.js';
import { AlertForm, QuestionForm, QuoteActions } from '@/components/ProductForms.js';
import { isQuoteOnly, quoteWhatsapp, quoteWhatsappText, shownCode, QUOTE_LABEL, QUOTE_BADGE } from '@/lib/quote-only.js';
import { CompareToggle } from '@/components/Compare.js';
import { FavToggle } from '@/components/Favorites.js';
import { publicQuestions } from '@/lib/engage.js';
import { productPageDescription } from '@/lib/meta.js';
import { one } from '@/lib/db.js';
import { isShippingExtra, handlingText } from '@/lib/shipping.js';
import Carriers from '@/components/Carriers.js';
import { carrierLogos } from '@/lib/carrier-logos.js';
import { productTitle, productJsonLd, isPriced } from '@/lib/seo.js';
import { warrantyLine } from '@/lib/warranty.js';
import { shipBySentence } from '@/lib/ship-date.js';
import { isThinOutOfStock } from '@/lib/thin-page.js';
import { publicReviews } from '@/lib/reviews.js';
import { reviewJsonLd, ratingText, REVIEW_PAGE } from '@/lib/review-rules.js';
import Stars from '@/components/Stars.js';
import { ReviewList } from '@/components/Reviews.js';
import SafeImg from '@/components/SafeImg.js';
import { StackTable } from '@/components/CategoryView.js';
import { SITE_NAME } from '@/lib/brand.js';
import { descBlocks } from '@/lib/desc-blocks.js';
import { specBadges } from '@/lib/spec-badges.js';
import { attrRows, NO_VALUE } from '@/lib/compare-rules.js';
import { nbspTL } from '@/lib/ui-money.js';
import { subgroupGuide } from '@/lib/category-content.js';
import { variantOptions } from '@/lib/variants.js';
import { VariantPick, VariantTable } from '@/components/Variants.js';

export const dynamic = 'force-dynamic';
const labels = Object.fromEntries(groups.map((g) => [g.slug, g.name]));
const plain = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const load = (slug) => (/^[a-z0-9-]{1,160}$/.test(slug) ? productBySlug(slug) : null);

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
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
};
function Icon({ d }) {
  return (
    <svg className="pk-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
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
  const [similar, family] = await Promise.all([similarProducts(p).catch(() => []), familyOf(p).catch(() => [])]);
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
  const addedInfo = {
    name: p.name,
    thumb: p.thumb || p.images?.[0]?.url || '',
    price,
    note: priceNote(price),
    related: related.filter((r) => r.inStock && Number(r.price) > 0).slice(0, 4).map((r) => ({ slug: r.slug, name: r.name, thumb: r.thumb || '', price: Number(r.price) })),
  };
  // Birim fiyatı eşiğin altındaysa kargo ayrıca alınır (her ürün için bir kez); üzerindeyse ücretsizdir (lib/shipping.js).
  const shipExtra = isShippingExtra(price);
  // Fiyatı 0 / geçersiz ürün satılmaz: JSON-LD'de fiyat yazılmaz, sayfada fiyat yerine iletişim notu gösterilir.
  const priced = isPriced(p.price);
  // Garanti satırı: marintek ve teklif ürünlerinde "Türkiye distribütörü", diğerlerinde "Resmi dağıtıcı" (lib/warranty.js).
  const warranty = warrantyLine(p);
  // Stoktaki ürünlerde tahmini kargoya veriliş tarihi (iş günü; hafta sonu ve resmi tatiller atlanır). Teslim tarihi değildir.
  const shipBy = p.in_stock && priced ? shipBySentence() : null;
  // Ölçüm (GA4/Google Ads, yalnız çerez onayıyla; components/Analytics.js): view_item ve add_to_cart için ürün bilgisi.
  const ga = priced ? { sku: p.sku, name: p.name, price, brand: p.brand || '', category: labels[p.group_slug] || '' } : null;
  // Teklif ürünü (lib/quote-only.js): fiyat, kargo, kargoya veriliş, havale kutusu ve sepet yok; "Fiyat teklifi al" formu + WhatsApp + telefon.
  const quote = isQuoteOnly(p);
  const quoteWa = quote ? waHref(quoteWhatsapp(seller), quoteWhatsappText(p, `${base}/urun/${p.slug}`)) : '';
  const jsonLd = productJsonLd(p, base, plain(p.short_html) || plain(p.description_html).slice(0, 500), reviewJsonLd(reviewStats, reviews));
  const images = [...new Set((p.images?.length ? p.images : [p.thumb]).filter(Boolean))];
  const specs = Object.entries(p.attrs || {}).map(([k, v]) => [attrLabel(k), [].concat(v).join(', ')]).filter(([, v]) => v);
  const badges = specBadges(p.attrs);
  // Açıklama blokları: her blok bir fotoğrafla dönüşümlü gösterilir. İlk fotoğraf galeride büyük durduğu için sıra ikinciden başlar; fotoğraf
  // tekrar etmez, biterse blok tek sütun kalır.
  const blocks = descBlocks(p.description_html);
  const blockPhotos = images.slice(1);
  // Aynı ürünün çeşitleri: değeri değişen özellikler sütun olur; kısa olanlar üstte seçim düğmesi olarak da gösterilir.
  const opts = variantOptions(family, p.id);
  // "Bu grupta nasıl seçilir?": alt kategori rehberi (data/kategori) ve ilgili karşılaştırma tablosu.
  const how = subName ? subgroupGuide(p.group_slug, p.subgroup, subName) : null;
  // Karşılaştırma tablosu: bu ürün + en yakın 3 ürün. Satır: ürün; sütun: fiyat, stok ve en az iki üründe aynı adla (aynı birimle) bulunan,
  // bu üründe de yazılı ilk 5 özellik. Bu üründen farklı değerler belirgin yazılır.
  // Yalnız aynı alt kategoriden aynı tür ürünler (similarProducts near); uygun aday yoksa bölüm gösterilmez.
  const near = similar.filter((r) => r.near).slice(0, 3);
  const cmp = near.length ? [{ slug: '', name: p.name, thumb: p.thumb || images[0], price, quote, inStock: p.in_stock, attrs: p.attrs || {} }, ...near] : [];
  const cmpAttrs = attrRows(cmp).map((r) => ({ ...r, n: r.values.filter((v) => v !== NO_VALUE).length })).filter((r) => r.n >= 2 && r.values[0] !== NO_VALUE && r.values.every((v) => v.length <= 60) && !/^model$|kod/i.test(r.key))
    .sort((x, y) => y.n - x.n || Number(y.differs) - Number(x.differs)).slice(0, 5);
  const cmpBrand = new Set(cmp.map((x) => brandOf(x, p)).filter(Boolean)).size > 1;
  // Ortak özellik yoksa her ürünün kendi öne çıkan özellikleri tek sütunda yazılır.
  const cmpNote = cmpAttrs.length ? [] : cmp.map((x) => specBadges(x.attrs, 3, 30).map((b) => `${attrLabel(b.k)}: ${b.v}`).join(', '));
  const cmpPrice = !cmp.every((x) => x.quote); // hepsi teklif ürünüyse fiyat sütunu yazılmaz
  const cmpHead = ['Ürün', ...(cmpPrice ? ['Fiyat'] : []), ...(cmpBrand ? ['Marka'] : []), ...cmpAttrs.map((r) => r.key), ...(cmpNote.some(Boolean) ? ['Öne çıkan özellik'] : []), 'Stok'];
  // Yazım farkı fark sayılmaz: "1000W" = "1000 Watt" = "1000" (biri yalın sayıysa sayılar karşılaştırılır; sütun aynı özelliktir).
  const flat = (v) => v.toLocaleLowerCase('tr-TR').replace(/\s+|\.$/g, '').replace(/(\d)(watt|volt|mt|litre|lt)$/, (m, d, u) => d + { watt: 'w', volt: 'v', mt: 'm', litre: 'l', lt: 'l' }[u]);
  const same = (x, y) => {
    const [a, b] = [flat(x), flat(y)];
    const bare = /^[\d.,]+$/;
    return a === b || ((bare.test(a) || bare.test(b)) && a.replace(/[a-z]+$/, '') === b.replace(/[a-z]+$/, ''));
  };
  const cmpRows = cmp.map((x, i) => [
    <span key="u" className="am-cmp-p"><SafeImg src={x.thumb} alt="" width="72" height="72" widths={[240]} sizes="72px" loading="lazy" decoding="async" />{x.slug ? <a href={`/urun/${x.slug}`}>{x.name}</a> : <span>{x.name} <small>Bu ürün</small></span>}</span>,
    ...(cmpPrice ? [x.quote ? QUOTE_LABEL : isPriced(x.price) ? <span key="f"><strong>{priceText(x.price)}</strong>{i > 0 && priced && !quote && Math.abs(x.price - price) >= 1 && <small className="am-gap">{priceText(Math.abs(x.price - price))} {x.price < price ? 'daha uygun' : 'daha yüksek'}</small>}</span> : 'Bize sorun'] : []),
    ...(cmpBrand ? [brandOf(x, p)] : []),
    ...cmpAttrs.map((r) => {
      // Kısa değerde sayı ile birim ayrı satıra düşmez ("2 kW").
      const raw = r.values[i] === NO_VALUE ? '' : r.values[i];
      const v = raw.length <= 12 ? raw.replace(/(\d) (?=\S+$)/, '$1\u00a0') : raw;
      return i > 0 && v && r.values[0] !== NO_VALUE && !same(v, r.values[0]) ? <b key={r.key} className="am-diff">{v}</b> : v;
    }),
    ...(cmpNote.some(Boolean) ? [cmpNote[i]] : []),
    x.inStock ? (x.quote ? QUOTE_BADGE : 'Stokta') : 'Stokta yok',
  ]);
  // Benzer ürünler: tabloda olmayanlar.
  const rest = similar.filter((r) => !near.includes(r)).slice(0, 4);
  const others = rest.length >= 2 ? rest : [];
  const nav = [opts.rows.length > 0 && ['#secenekler', 'Seçenekler'], specs.length > 1 && ['#ozellikler', 'Teknik özellikler'], blocks.length && ['#aciklama', 'Açıklama'], how && ['#nasil-secilir', 'Nasıl seçilir?'], cmp.length && ['#karsilastirma', 'Karşılaştırma'], ['#yorumlar', 'Yorumlar'], ['#sorular', 'Soru ve cevap']].filter(Boolean);
  const wa = seller.mobile ? waHref(seller.mobile, `Merhaba, ${p.name} (Kod: ${shownCode(p)}) hakkında bilgi almak istiyorum.`) : '';
  return (
    <div className="pk-product">
      {/* JSON içindeki "<" kaçırılır; ürün metni betik etiketini kapatamaz. */}
      {jsonLd && <script type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />}
      <script type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd).replace(/</g, '\\u003c') }} />
      <div className="pk-wrap">
        <nav className="pk-crumbs" aria-label="Konum">
          <a href="/">Ana sayfa</a> / <a href={`/kategori/${p.group_slug}`}>{labels[p.group_slug]}</a>{subName && <> / <a href={`/kategori/${p.group_slug}/${p.subgroup}`}>{subName}</a></>}<span className="pk-crumb-current" aria-current="page"> / {p.name}</span>
        </nav>
        <div className="pk-product-top">
          <div className="am-pgal">
            <Gallery images={images} name={p.name} />
            {/* Katalogda fotoğrafın başka modelden / temsili olduğu belirtilmiş (teklif kataloğu). */}
            {p.meta?.representativeImage && <p className="am-small">Görsel temsilidir.</p>}
          </div>
          <div className="am-phead">
            {p.brand && <a className="am-pbrand" href={`/ara?q=${encodeURIComponent(p.brand)}`}>{p.brand}</a>}
            <h1>{p.name}</h1>
            <p className="am-pcode">Ürün kodu: <span>{shownCode(p)}</span></p>
            {reviewStats.count > 0 && (
              <p className="pk-rv-sum">
                <a href="#yorumlar"><Stars value={p.review_avg} /> <strong>{ratingText(p.review_avg)}</strong> <span>({reviewStats.count} değerlendirme)</span></a>
              </p>
            )}
            {/* Açıklamalar eşitleme sırasında sanitize-html ile temizlenerek kaydedilir. */}
            {p.short_html && <div className="pk-prose pk-lead" dangerouslySetInnerHTML={{ __html: p.short_html }} />}
            {opts.rows.length > 0 && <VariantPick opts={opts} />}
          </div>
          <div className="pk-summary">
            <div className={`pk-pricebox ${quote ? 'pk-pricebox-quote' : ''}`} id="pk-pricebox">
              {quote ? (
                <>
                  <div className="am-pline">
                    <div className="pk-price pk-price-quote-lg"><span>{QUOTE_LABEL}</span></div>
                    <span className={`pk-pb-stock ${p.in_stock ? 'is-in' : 'is-out'}`}>{p.in_stock ? QUOTE_BADGE : 'Şu an satışta değil'}</span>
                  </div>
                  <p className="pk-pb-sub">Güncel fiyatı ve teslim süresini size özel bildiriyoruz. Formu doldurun ya da WhatsApp'tan, telefonla bize ulaşın.</p>
                  <QuoteActions slug={p.slug} wa={quoteWa} tel={seller.phone ? telHref(seller.phone) : ''} phone={seller.phone || ''} />
                </>
              ) : (
                <>
                  <div className="am-pline">
                    {priced && <div className="pk-price pk-price-lg"><span>{priceText(price)}</span></div>}
                    <span className={`pk-pb-stock ${p.in_stock && priced ? 'is-in' : 'is-out'}`}>{p.in_stock && priced ? 'Stokta' : 'Stokta yok'}</span>
                  </div>
                  {priced ? (
                    <>
                      <p className="pk-pb-sub">{p.price_label ? `${p.price_label}, ` : ''}{shipExtra ? `KDV dahil. Kargo için sepette ${feeText()} eklenir.` : 'KDV ve kargo dahil.'}</p>
                      <AddToCart sku={p.sku} inStock={p.in_stock} info={addedInfo} ga={ga} />
                      {ga && <GaEvent name="view_item" items={[gaItem(ga)]} />}
                    </>
                  ) : <p className="pk-pb-sub">Fiyat bilgisi için bize ulaşın.</p>}
                </>
              )}
              <ul className="pk-pb-trust">
                {!quote && priced && (
                  <li><Icon d={ICONS.truck} /><span><strong>{shipExtra ? `Kargo ${feeText()}` : 'Kargo ücretsiz'}</strong>{shipExtra ? `${thresholdText()} ve üzeri ürünlerde ücretsizdir.` : 'Fiyata kargo ücreti dahildir.'}</span></li>
                )}
                {!quote && priced && p.in_stock && (
                  <li><Icon d={ICONS.clock} /><span><strong>{handlingText()} içinde kargoda</strong>{shipBy ? `${shipBy.lead} ${shipBy.date} ${shipBy.tail}` : 'Süre, ödemeniz onaylanınca başlar.'}</span></li>
                )}
                {!quote && <li><Icon d={ICONS.card} /><span><strong>{payText()}</strong>{cardProvider() ? 'Kart bilgileriniz sitemizde saklanmaz.' : 'Hesap bilgisi siparişten sonra gösterilir.'}</span></li>}
                {!quote && <li><Icon d={ICONS.back} /><span><strong>{WITHDRAWAL_DAYS} gün cayma hakkı</strong><a href="/iade-ve-cayma">İade ve cayma koşulları</a></span></li>}
                {quote && <li><Icon d={ICONS.chat} /><span><strong>Teklif ücretsizdir</strong>Sizi hiçbir yükümlülük altına sokmaz.</span></li>}
                {warranty && <li><Icon d={ICONS.shield} /><span><strong>{warranty.strong} garantili</strong></span></li>}
              </ul>
              {!quote && (seller.mobile || seller.phone) && (
                <div className="pk-pb-help">
                  {wa && <a className="pk-pb-wa" href={wa} target="_blank" rel="noopener noreferrer"><Icon d={ICONS.chat} />WhatsApp'tan sorun</a>}
                  {seller.phone && <a className="pk-pb-tel" href={telHref(seller.phone)}><Icon d={ICONS.phone} />{seller.phone}</a>}
                </div>
              )}
              {!quote && priced && <Carriers logos={carrierLogos()} className="pk-carriers-pb" />}
            </div>
            <div className="pk-pb-more">
              <FavToggle id={p.id} name={p.name} inline />
              {!quote && <CompareToggle slug={p.slug} name={p.name} inline />}
              {!quote && <AlertForm slug={p.slug} inStock={p.in_stock && priced} />}
              {!quote && <p className="pk-meta pk-b2b"><a className="pk-b2b-link" href={`/teklif?urun=${encodeURIComponent(p.slug)}`}>Toplu alım teklifi</a></p>}
            </div>
          </div>
          {badges.length > 0 && (
            <dl className="am-badges" aria-label="Öne çıkan özellikler">
              {badges.map((x) => <div key={x.k}><dt>{attrLabel(x.k)}</dt><dd>{nbspTL(x.v)}</dd></div>)}
            </dl>
          )}
        </div>
      </div>
      {!quote && <StickyBuy sku={p.sku} inStock={p.in_stock && priced} price={priceText(price)} note={priceNote(price)} info={addedInfo} ga={ga} />}

      <nav className="am-pnav" aria-label="Sayfa bölümleri"><ul className="pk-wrap">{nav.map(([h, t]) => <li key={h}><a href={h}>{t}</a></li>)}</ul></nav>

      {opts.rows.length > 0 && <VariantTable opts={opts} quote={quote} />}
      {specs.length > 1 && (
        <section className="pk-wrap am-psec" id="ozellikler">
          <h2>Teknik özellikler</h2>
          <dl className="am-specs">{specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>
      )}
      {blocks.length > 0 && (
        <section className="pk-wrap am-psec am-blocks" id="aciklama" aria-label="Ürün açıklaması">
          {blocks.map((b, i) => {
            const img = blockPhotos[i];
            return (
              <article key={i} className={img ? (i % 2 ? 'has-img is-flip' : 'has-img') : ''}>
                <div>
                  <h2>{b.title || (i === 0 ? 'Ürün açıklaması' : p.name)}</h2>
                  <div className="pk-prose" dangerouslySetInnerHTML={{ __html: b.html }} />
                </div>
                {img && <figure><SafeImg src={img} alt={`${p.name}, fotoğraf ${i + 2}`} width="800" height="600" widths={[400, 800]} sizes="(max-width: 900px) 100vw, 640px" loading="lazy" decoding="async" /></figure>}
              </article>
            );
          })}
        </section>
      )}
      {how && (
        <section className="pk-wrap am-psec am-how" id="nasil-secilir">
          <h2>Bu grupta nasıl seçilir?</h2>
          <div>
            {how.giris.map((t, i) => <p key={i}>{nbspTL(t)}</p>)}
            <p className="am-how-links">
              {how.table ? <a className="am-more" href={`/kategori/${p.group_slug}#tablo-${how.table.n}`}>Karşılaştırma tablosu: {how.table.baslik}</a> : how.guide && <a className="am-more" href={`/kategori/${p.group_slug}#rehber`}>{labels[p.group_slug]} seçim rehberi</a>}
              <a className="am-more" href={`/kategori/${p.group_slug}/${p.subgroup}`}>Bütün ürünler: {subName}</a>
            </p>
          </div>
        </section>
      )}
      {cmp.length > 0 && (
        <section className="am-band" id="karsilastirma">
          <div className="pk-wrap am-cmp-block">
            <h2>Benzerleriyle karşılaştırın</h2>
            <p>{subName || labels[p.group_slug]} içinden bu ürüne en yakın seçenekler.{cmpAttrs.some((r) => r.values.slice(1).some((v) => v !== NO_VALUE && !same(v, r.values[0]))) && ' Renkli yazılan değerler bu üründen farklıdır.'}</p>
            <StackTable head={cmpHead} rows={cmpRows} caption="Benzer ürünlerin karşılaştırması" />
          </div>
        </section>
      )}
      <div className="pk-wrap am-talk">
        <section id="yorumlar">
          <h2>Alıcı yorumları</h2>
          {reviewStats.count > 0 ? (
            <>
              <p className="pk-rv-sum"><Stars value={p.review_avg} /> <strong>{ratingText(p.review_avg)}</strong> <span>{reviewStats.count} değerlendirme. Yalnız bu ürünü satın alıp teslim alan müşterilerimiz yazabilir.</span></p>
              <ReviewList
                slug={p.slug}
                total={reviewStats.count}
                initial={reviews.map((r) => ({ id: Number(r.id), rating: r.rating, title: r.title, body: r.body, name: r.display_name, reply: r.reply, date: new Date(r.shown_at).toISOString(), edited: Boolean(r.edited_at) }))}
              />
            </>
          ) : (
            <p>Bu ürün için henüz yayınlanmış değerlendirme yok. Değerlendirmeleri yalnız ürünü bizden satın alıp teslim alan müşterilerimiz, sipariş sayfalarından yazabilir.</p>
          )}
        </section>
        <section id="sorular">
          <h2>Soru ve cevaplar</h2>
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
            <p>Bu ürün hakkında henüz yayınlanmış soru yok. İlk soruyu siz sorun.</p>
          )}
          <details className="am-ask"><summary className="am-btn is-line">Soru sorun</summary><QuestionForm slug={p.slug} /></details>
        </section>
      </div>
      {others.length > 0 && (
        <section className="pk-wrap am-psec">
          <h2>Benzer ürünler</h2>
          <ul className="pk-grid">{others.map((r) => <Card key={r.id} p={r} label={labels[r.group] || ''} />)}</ul>
        </section>
      )}
    </div>
  );
}
