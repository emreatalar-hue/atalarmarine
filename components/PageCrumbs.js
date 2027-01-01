import { headers } from 'next/headers';
import { pageCrumbLd } from '@/lib/seo.js';

/** Bilgi ve yasal sayfaların yolu (Ana sayfa / Sayfa) ve aynı yolun BreadcrumbList verisi. name: sayfanın adı, path: canonical adresi. */
export default async function PageCrumbs({ name, path }) {
  const nonce = (await headers()).get('x-nonce') || undefined;
  const ld = pageCrumbLd(process.env.APP_URL || 'https://atalarmarine.com', name, path);
  return (
    <>
      <script type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <nav className="pk-crumbs am-info-crumbs" aria-label="Konum"><a href="/">Ana sayfa</a> / <span aria-current="page">{name}</span></nav>
    </>
  );
}
