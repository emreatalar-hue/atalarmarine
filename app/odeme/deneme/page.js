import { notFound } from 'next/navigation';
import { demoAllowed } from '@/lib/payments/index.js';

export const metadata = { title: 'Deneme ödeme', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function DemoPay({ searchParams }) {
  if (!demoAllowed()) notFound();
  const { r } = await searchParams;
  return (
    <div className="pk-wrap pk-mid">
      <h1>Deneme ödeme sayfası</h1>
      <p>Yalnız yerel geliştirme ortamında açılır; kart istenmez.</p>
      <form method="post" action="/api/odeme/deneme" className="pk-actions">
        <input type="hidden" name="r" value={typeof r === 'string' ? r : ''} />
        <button className="pk-btn" name="s" value="1">Ödeme başarılı</button>
        <button className="pk-btn is-ghost" name="s" value="0">Ödeme başarısız</button>
      </form>
    </div>
  );
}
