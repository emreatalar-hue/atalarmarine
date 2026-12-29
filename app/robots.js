export default function robots() {
  const base = process.env.APP_URL || 'https://atalarmarine.com';
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/hesap', '/giris', '/kayit', '/sepet', '/odeme', '/siparis/'] }], sitemap: `${base}/sitemap.xml` };
}
