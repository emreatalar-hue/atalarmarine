import { payText } from '@/lib/pay-text.js';
import './globals.css';
import { feeText, thresholdText } from '@/lib/ui-money.js';
import { lastSyncTime, menuGroups } from '@/lib/catalog.js';
import { currentCustomer } from '@/lib/auth.js';
import { CartLink } from '@/components/Cart.js';
import { FavLink } from '@/components/Favorites.js';
import { favoriteCount } from '@/lib/favorites.js';
import { CompareTray } from '@/components/Compare.js';
import CookieConsent, { CookieSettingsLink } from '@/components/CookieConsent.js';
import AddedDialog from '@/components/AddedDialog.js';
import Analytics from '@/components/Analytics.js';
import { analyticsConfig } from '@/lib/analytics.js';
import DeptMenu from '@/components/DeptMenu.js';
import MobileMenu from '@/components/MobileMenu.js';
import SearchBox from '@/components/SearchBox.js';
import { toDepartments } from '@/lib/departments.js';
import { shortStamp } from '@/lib/format.js';
import { sellerInfo } from '@/lib/shop.js';
import { headers } from 'next/headers';
import { telHref, waHref } from '@/lib/contact.js';
import { SITE_NAME, SITE_ALT_NAMES, SITE_EMAIL, HOME_TITLE, HOME_DESCRIPTION } from '@/lib/brand.js';

export const metadata = {
  metadataBase: new URL(process.env.APP_URL || 'https://atalarmarine.com'),
  title: { default: HOME_TITLE, template: `%s | ${SITE_NAME}` },
  description: HOME_DESCRIPTION,
  applicationName: SITE_NAME,
  appleWebApp: { title: SITE_NAME },
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'tr_TR' },
  twitter: { card: 'summary_large_image' },
};

export const viewport = { themeColor: '#0B2545' };

export const dynamic = 'force-dynamic';

// Yavaş bağlantıda paketler önbellekten hemen çalışıp sayfa verisinin kalanı gelmeden etkileşimi başlatınca React #418 (hydration) hatası oluşuyordu.
// Next.js başlamadan önce self.__next_s sırasını bekler (next/dist/client/app-bootstrap.js): sıra, HTML tamamen okununca biter.
// next/script "beforeInteractive" de aynı sırayı kullanır; eklenirse bu satır gözden geçirilmelidir.
const WAIT_FOR_DOM = "self.__next_s={length:1,reduce:function(){return new Promise(function(r){document.readyState==='loading'?document.addEventListener('DOMContentLoaded',function(){r()},{once:true}):r()})}}";

export default async function RootLayout({ children }) {
  // Her parça bağımsız: biri hata verirse (ör. veritabanı henüz hazır değilse) diğerleri ve sayfa yine açılır.
  const [updated, menu, customer] = await Promise.all([
    lastSyncTime().catch(() => null),
    menuGroups().catch(() => []),
    currentCustomer().catch(() => null),
  ]);
  const favCount = customer ? await favoriteCount(customer.id).catch(() => 0) : 0;
  const depts = toDepartments(menu);
  const seller = sellerInfo();
  const nonce = (await headers()).get('x-nonce') || undefined;
  // GA4 / Google Ads: ortam değişkenleri boşsa hiçbir Google kodu eklenmez; doluysa yalnız çerez onayıyla yüklenir.
  const ga = analyticsConfig();
  const base = process.env.APP_URL || 'https://atalarmarine.com';
  // Mağaza bilgisi (arama motorları için): şirket unvanı, adres, telefon ve e-posta.
  const orgLd = {
    '@context': 'https://schema.org',
    '@type': 'OnlineStore',
    name: SITE_NAME,
    alternateName: [...SITE_ALT_NAMES],
    url: base,
    logo: `${base}/logo.png`,
    image: `${base}/icon-512.png`,
    telephone: seller.phone || seller.mobile || undefined,
    email: SITE_EMAIL,
    address: seller.address ? { '@type': 'PostalAddress', streetAddress: seller.address, addressCountry: 'TR' } : undefined,
  };
  const firstName = customer ? String(customer.name || customer.email || '').trim().split(/[\s@]/)[0].slice(0, 24) : '';
  return (
    <html lang="tr">
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: WAIT_FOR_DOM }} />
        <link rel="preload" href="/yazi/righteous-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/yazi/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <a className="am-skip" href="#icerik">İçeriğe geç</a>
        <div className="pk-strip">
          <div className="pk-wrap">
            {seller.mobile && <a href={waHref(seller.mobile)} target="_blank" rel="noopener noreferrer">WhatsApp<span className="am-wide-only">: {seller.mobile}</span></a>}
            {seller.phone && <a className="am-wide-only" href={telHref(seller.phone)}>Telefon: {seller.phone}</a>}
            <span className="am-strip-end"><span className="am-wide-only">KDV dahil fiyat, </span>{thresholdText()} ve üzeri<span className="am-wide-only"> ürünlerde</span> kargo ücretsiz</span>
          </div>
        </div>
        <header className="pk-header">
          <div className="pk-wrap pk-header-in">
            {depts.length > 0 && <MobileMenu depts={depts} />}
            <a className="pk-logo" href="/"><img src="/marka/logo-kirpik.svg" width="252" height="31" alt={`${SITE_NAME} ana sayfa`} /></a>
            <SearchBox />
            <nav aria-label="Hesap ve sepet">
              <a href="/hesap" className="pk-acct">
                <svg className="pk-hdr-ico" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.4 0-8 2.5-8 5.5V21h16v-1.5c0-3-3.6-5.5-8-5.5Z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /></svg>
                <span className="pk-hdr-lbl">{firstName || 'Giriş yap'}</span>
              </a>
              <FavLink member={Boolean(customer)} initial={favCount} />
              <CartLink />
            </nav>
          </div>
          {depts.length > 0 && (
            <nav className="pk-catnav" aria-label="Kategoriler">
              <DeptMenu depts={depts} blog />
            </nav>
          )}
        </header>
        <script type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd).replace(/</g, '\\u003c') }} />
        <main id="icerik" tabIndex={-1}>{children}</main>
        <footer className="pk-footer">
          <div className="pk-wrap">
            <div className="am-foot">
              <div>
                <a className="pk-logo" href="/"><img src="/marka/logo-kirpik.svg" width="252" height="31" alt={`${SITE_NAME} ana sayfa`} loading="lazy" /></a>
                <address>
                  {seller.address && <span>{seller.address}</span>}
                  {seller.phone && <a href={telHref(seller.phone)}>{seller.phone}</a>}
                  {seller.mobile && <a href={waHref(seller.mobile)} target="_blank" rel="noopener noreferrer">WhatsApp {seller.mobile}</a>}
                  <a href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a>
                </address>
              </div>
              <nav aria-labelledby="alt-1">
                <h2 id="alt-1">Alışveriş</h2>
                <ul>
                  <li><a href="/#magaza">Mağaza</a></li>
                  <li><a href="/#kategoriler">Kategoriler</a></li>
                  <li><a href="/siparis-takip">Sipariş takibi</a></li>
                  <li><a href="/favoriler">Favoriler</a></li>
                  <li><a href="/teklif">Toplu alım teklifi</a></li>
                </ul>
              </nav>
              <nav aria-labelledby="alt-2">
                <h2 id="alt-2">{SITE_NAME}</h2>
                <ul>
                  <li><a href="/hakkimizda">Hakkımızda</a></li>
                  <li><a href="/blog">Blog</a></li>
                  <li><a href="/iletisim">İletişim</a></li>
                  <li><a href="/iade-ve-cayma">İade ve cayma</a></li>
                </ul>
              </nav>
              <nav aria-labelledby="alt-3">
                <h2 id="alt-3">Bilgilendirme</h2>
                <ul>
                  <li><a href="/on-bilgilendirme">Ön bilgilendirme formu</a></li>
                  <li><a href="/mesafeli-satis-sozlesmesi">Mesafeli satış sözleşmesi</a></li>
                  <li><a href="/uyelik-sozlesmesi">Üyelik sözleşmesi</a></li>
                  <li><a href="/gizlilik">Gizlilik ve ödeme güvenliği</a></li>
                  <li><a href="/kvkk">KVKK aydınlatma metni</a></li>
                  <li><a href="/cerez-politikasi">Çerez politikası</a></li>
                  <li><CookieSettingsLink /></li>
                </ul>
              </nav>
            </div>
            <div className="am-foot-end">
              <p><strong>Ödeme:</strong> {payText()}</p>
              <p>Fiyatlara KDV dahildir. {thresholdText()} ve üzeri ürünlerde kargo ücretsizdir; altındaki her ürün için {feeText()} kargo ücreti eklenir.{updated && <> Fiyat ve stok bilgisi {shortStamp(updated)} itibarıyla günceldir.</>}</p>
              <p>© {new Date().getFullYear()} {SITE_NAME}{seller.title && <>. Satıcı: {seller.title}. <a href="/iletisim">Şirket bilgileri</a></>}</p>
            </div>
          </div>
        </footer>
        <CompareTray />
        <AddedDialog />
        <CookieConsent tracking={Boolean(ga)} />
        {ga && <Analytics cfg={ga} nonce={nonce} />}
      </body>
    </html>
  );
}
