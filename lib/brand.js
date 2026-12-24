// Marka adı ve ana sayfa SEO metinleri: tek kaynak (og:site_name, uygulama adı, yapılandırılmış veri). Saf modül.

import { SELLER } from './seller-config.js';

export const SITE_NAME = 'Atalar Marine';
export const SITE_ALT_NAMES = Object.freeze(['atalarmarine.com']);
/** Müşteri iletişim e-postası (satıcı bilgisiyle aynı kaynaktan). */
export const SITE_EMAIL = SELLER.email;
/** Ödeme seçenekleri, kısa metin (altbilgi, ürün sayfası, sepet). */
export const PAY_TEXT = 'Kredi kartı ve havale / EFT';

// Ana sayfa başlığı (≤ 60 karakter) ve açıklaması (≤ 155 karakter).
export const HOME_TITLE = `Motor, Bot ve Tekne Malzemeleri | ${SITE_NAME}`;
export const HOME_DESCRIPTION =
  'Dıştan takma motor, şişme bot, su altı scooterı, elektronik, güverte ve bakım malzemeleri. KDV dahil fiyat, kredi kartı ya da havale / EFT ile ödeme.';

/** Ana sayfa schema.org WebSite verisi; site içi arama /ara?q= adresindedir (SearchAction). */
export function websiteJsonLd(base) {
  const root = String(base || '').replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    alternateName: [...SITE_ALT_NAMES],
    url: `${root}/`,
    inLanguage: 'tr-TR',
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${root}/ara?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}
