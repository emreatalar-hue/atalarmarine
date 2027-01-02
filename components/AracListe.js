import { ARACLAR } from '@/lib/araclar.js';

/** Hesaplama araçlarının kart listesi (/araclar, ana sayfa, araç sayfası altı). haric: gösterilmeyecek araç. */
export default function AracListe({ haric = '', h: H = 'h3' }) {
  return (
    <ul className="ar-liste">
      {ARACLAR.filter((a) => a.slug !== haric).map((a) => (
        <li key={a.slug}><a href={`/araclar/${a.slug}`}><img src={`/ana/${a.gorsel}-320.webp`} width="96" height="96" alt="" loading="lazy" decoding="async" /><span><H>{a.ad}</H><span>{a.kisa}</span></span></a></li>
      ))}
    </ul>
  );
}
