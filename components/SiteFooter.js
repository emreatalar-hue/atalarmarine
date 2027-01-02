import { CookieSettingsLink } from './CookieConsent.js';
import { payText } from '@/lib/pay-text.js';
import { feeText, thresholdText } from '@/lib/ui-money.js';
import { shortStamp } from '@/lib/format.js';
import { addressLines, mapsHref, telHref, waAsk, waHref } from '@/lib/contact.js';
import { SITE_EMAIL, SITE_NAME } from '@/lib/brand.js';

const ICONS = {
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
  chat: 'M4 19l1.4-4A8 8 0 1 1 9 18.6zM9 10h6M9 13h4',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
};
const Icon = ({ d }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

const MENUS = [
  ['Alışveriş', [['Mağaza', '/#magaza'], ['Kategoriler', '/#kategoriler'], ['Yeni gelenler ve fırsatlar', '/yeni-ve-firsatlar'], ['Hazır setler', '/setler'], ['Sipariş takibi', '/siparis-takip'], ['Favoriler', '/favoriler'], ['Toplu alım teklifi', '/teklif']]],
  [SITE_NAME, [['Hakkımızda', '/hakkimizda'], ['Markalar', '/markalar'], ['Blog', '/blog'], ['Hesaplama araçları', '/araclar'], ['Teknem', '/teknem'], ['İletişim', '/iletisim'], ['İade ve cayma', '/iade-ve-cayma']]],
  ['Bilgilendirme', [['Ön bilgilendirme formu', '/on-bilgilendirme'], ['Mesafeli satış sözleşmesi', '/mesafeli-satis-sozlesmesi'], ['Üyelik sözleşmesi', '/uyelik-sozlesmesi'], ['Gizlilik ve ödeme güvenliği', '/gizlilik'], ['KVKK aydınlatma metni', '/kvkk'], ['Çerez politikası', '/cerez-politikasi']]],
];

/** Altbilgi: lacivert zemin; solda logo ve iletişim (simgeli), sağda bağlantı sütunları, en altta ödeme, kargo ve satıcı bilgisi. */
export default function SiteFooter({ seller, updated }) {
  const map = mapsHref(seller.address);
  return (
    <footer className="pk-footer">
      <div className="pk-wrap">
        <div className="am-foot">
          <div className="am-foot-firma">
            <a className="pk-logo" href="/"><img src="/marka/logo-koyu-zemin.svg" width="252" height="31" alt={`${SITE_NAME} ana sayfa`} loading="lazy" /></a>
            <address>
              {seller.address && (
                <a href={map} target="_blank" rel="noopener noreferrer">
                  <Icon d={ICONS.pin} /><span>{addressLines(seller.address).map((l) => <span key={l}>{l} </span>)}<em>Haritada aç</em></span>
                </a>
              )}
              {seller.phone && <a href={telHref(seller.phone)}><Icon d={ICONS.phone} /><span>{seller.phone}</span></a>}
              {seller.mobile && <a href={waHref(seller.mobile, waAsk('Ürünleriniz'))} target="_blank" rel="noopener noreferrer"><Icon d={ICONS.chat} /><span>WhatsApp {seller.mobile}</span></a>}
              <a href={`mailto:${SITE_EMAIL}`}><Icon d={ICONS.mail} /><span>{SITE_EMAIL}</span></a>
            </address>
          </div>
          {MENUS.map(([title, links], i) => (
            <nav key={title} aria-labelledby={`alt-${i + 1}`}>
              <h2 id={`alt-${i + 1}`}>{title}</h2>
              <ul>
                {links.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}
                {i === MENUS.length - 1 && <li><CookieSettingsLink /></li>}
              </ul>
            </nav>
          ))}
        </div>
        <div className="am-foot-end">
          <p><strong>Ödeme:</strong> {payText()}</p>
          <p>Fiyatlara KDV dahildir. {thresholdText()} ve üzeri ürünlerde kargo ücretsizdir; altındaki her ürün için {feeText()} kargo ücreti eklenir, ana parçaları birlikte alınan hazır setlerde alınmaz.{updated && <> Fiyat ve stok bilgisi {shortStamp(updated)} itibarıyla günceldir.</>}</p>
          <p>© {new Date().getFullYear()} {SITE_NAME}{seller.title && <>. Satıcı: {seller.title}. <a href="/iletisim">Şirket bilgileri</a></>}</p>
        </div>
      </div>
    </footer>
  );
}
