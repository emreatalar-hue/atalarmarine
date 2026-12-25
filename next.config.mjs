/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

export default {
  poweredByHeader: false,
  reactStrictMode: true,
  // İçerik Güvenlik Politikası istek başına middleware.js içinde üretilir.
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Kart ödemesinden dönüş PayTR çerçevesinin içinde açılabilir (yalnız kendi sitemizin çerçevesinde).
      { source: '/odeme/donus', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
      // public/ altındaki sabit görseller (varsayılan max-age=0): sahne fotoğrafları, banka / kargo logoları, site logosu ve simgeler bir
      // hafta önbellekte kalır. Ad değiştirmeden güncellenebildikleri için immutable değildir; en geç bir haftada tazelenir.
      { source: '/:dir(sahne|banka|kargo|marka|ana|bati-foto|urun-foto)/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
      { source: '/:file(logo\\.png|icon-192\\.png|icon-512\\.png|icon-maskable-512\\.png)', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
      // Yazı tipleri (adı değişmeden içeriği değişmez).
      { source: '/yazi/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      // Kategori görselleri (public/kategori/<slug>.webp).
      { source: '/kategori/:file([a-z0-9-]+\\.webp)', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
      { source: '/:section(admin|hesap|giris|kayit|sepet|odeme|siparis|bildirim)/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
      // API yanıtları önbelleklenmez; yazarken öneri (/api/oneri) kendi kısa önbellek başlığını verir (hata yanıtları no-store).
      { source: '/api/:path((?!oneri$).*)', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
  // Kalıcı yönlendirmeler (308).
  async redirects() {
    return [
      // www.atalarmarine.com → atalarmarine.com (kalıcı): Google'da tek adres, oturum ve sepet tek alan adında kalır. Sorgu dizesi korunur.
      { source: '/:path*', has: [{ type: 'host', value: 'www.atalarmarine.com' }], destination: 'https://atalarmarine.com/:path*', permanent: true },
    ];
  },
  // Kargo eşiği ve ücreti (lib/shipping.js) derleme anında hem sunucu hem tarayıcı paketine yazılır: ürün kartında,
  // sepette ve sunucudaki sipariş hesabında aynı değer kullanılır. Değiştirildiğinde yeniden derleme gerekir.
  env: { KARGO_ESIK: process.env.KARGO_ESIK || '', KARGO_UCRETI: process.env.KARGO_UCRETI || '', KARGO_UCRETI_OTOMOTIV: process.env.KARGO_UCRETI_OTOMOTIV || '' },
  serverExternalPackages: ['pg', 'sanitize-html', 'sharp'],
  // Düşük bellekli sunucuda derleme: tek işçi ve webpack bellek iyileştirmeleri.
  experimental: { webpackMemoryOptimizations: true, cpus: 1, workerThreads: false },
};
