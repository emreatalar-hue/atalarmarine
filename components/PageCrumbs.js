import { Fragment } from 'react';
import { headers } from 'next/headers';
import { pageCrumbLd } from '@/lib/seo.js';

/** Bilgi ve yasal sayfaların yolu (Ana sayfa / Sayfa) ve aynı yolun BreadcrumbList verisi. name: sayfanın adı, path: canonical adresi, ust: aradaki sayfalar [[ad, adres]]. */
export default async function PageCrumbs({ name, path, ust = [] }) {
  const nonce = (await headers()).get('x-nonce') || undefined;
  const ld = pageCrumbLd(process.env.APP_URL || 'https://atalarmarine.com', name, path, ust);
  return (
    <>
      <script type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <nav className="pk-crumbs am-info-crumbs" aria-label="Konum"><a href="/">Ana sayfa</a> / {ust.map(([n, h]) => <Fragment key={h}><a href={h}>{n}</a> / </Fragment>)}<span aria-current="page">{name}</span></nav>
    </>
  );
}
