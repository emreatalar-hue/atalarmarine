import { HOME_DESCRIPTION, SITE_NAME } from '@/lib/brand.js';

// Web uygulaması bildirimi: telefona "Ana ekrana ekle" yapıldığında ad, simge ve renkler.
export default function manifest() {
  return {
    name: `${SITE_NAME}, motor, bot ve tekne malzemeleri`,
    short_name: SITE_NAME,
    description: HOME_DESCRIPTION,
    start_url: '/',
    display: 'standalone',
    background_color: '#FFFFFF',
    theme_color: '#0B2545',
    lang: 'tr',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
