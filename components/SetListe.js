import SafeImg from './SafeImg.js';
import { priceText } from '@/lib/ui-money.js';
import { setToplam } from '@/lib/setler.js';

/** Hazır set kartları: parça fotoğrafları, ad, kısa içerik ve ürün toplamı. */
export default function SetListe({ setler, h: H = 'h3', genis = false }) {
  return (
    <ul className={genis ? 'st-kartlar is-genis' : 'st-kartlar'}>
      {setler.map((s) => (
        <li key={s.slug}><a href={`/setler/${s.slug}`}>
          <span className="st-foto4">{s.parcalar.slice(0, 4).map((p) => <SafeImg key={p.urun.sku} src={p.urun.thumb} alt="" width="160" height="160" widths={[240]} sizes="140px" loading="lazy" decoding="async" />)}</span>
          <H>{s.ad}</H>
          <span>{s.kisa}</span>
          <strong>{priceText(setToplam(s.parcalar).ara)}</strong>
          <small>KDV dahil, kargo hariç</small>
        </a></li>
      ))}
    </ul>
  );
}
