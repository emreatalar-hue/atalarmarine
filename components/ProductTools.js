'use client';
import { useEffect, useState } from 'react';
import { useCart } from './Cart.js';
import { useCompare } from './Compare.js';
import { showAdded } from './AddedDialog.js';
import { trackItems } from './Analytics.js';
import { gaItem } from '@/lib/analytics.js';
import { COMPARE_MAX } from '@/lib/compare-rules.js';

const Ico = ({ d }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

/** Hızlı özelliklerin altındaki iki büyük düğme: karşılaştırma listesi ve yazdırma (tarayıcının "PDF olarak kaydet" seçeneğiyle PDF). */
export function ProductTools({ slug, compare = true }) {
  const { list, toggle } = useCompare();
  const [full, setFull] = useState(false);
  const on = list.includes(slug);
  // Yazdırırken katlanmış bölümler (<details class="ur-ac">) açılır, sonra eski hâline döner.
  useEffect(() => {
    let opened = [];
    const before = () => {
      opened = [...document.querySelectorAll('details.ur-ac:not([open])')];
      opened.forEach((d) => { d.open = true; });
    };
    const after = () => opened.forEach((d) => { d.open = false; });
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  return (
    <div className="ur-arac">
      {compare && (
        <button type="button" className="ur-dugme is-turuncu" onClick={() => setFull(!toggle(slug))}>
          <Ico d="M12 4v16M8 20h8M5 7h14M5 7l-3 7a3.2 3.2 0 0 0 6 0zM19 7l-3 7a3.2 3.2 0 0 0 6 0z" />
          {on ? 'Karşılaştırmadan çıkar' : 'Karşılaştırmaya ekle'}
        </button>
      )}
      <button type="button" className="ur-dugme is-gri" onClick={() => window.print()}>
        <Ico d="M7 9V3h10v6M7 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3M7 14h10v7H7z" />
        Yazdır / PDF
      </button>
      {compare && (full || on) && (
        <p className="ur-arac-not" role="status">{full ? `En fazla ${COMPARE_MAX} ürün karşılaştırılabilir. ` : ''}<a href="/karsilastir">{full ? 'Listeyi düzenleyin' : `Karşılaştırma listenizi açın (${list.length})`}</a></p>
      )}
    </div>
  );
}

/** "Birlikte alınabilecekler" kartındaki tek tıkla sepete ekleme. info: ekleme penceresi bilgisi, ga: ölçüm bilgisi. */
export function AddOne({ sku, name, info, ga }) {
  const { add } = useCart();
  const [done, setDone] = useState(false);
  const click = () => {
    add(sku, 1);
    setDone(true);
    showAdded({ ...info, qty: 1 });
    trackItems('add_to_cart', [gaItem({ ...ga, qty: 1 })]);
  };
  return (
    <>
      <button type="button" className="ur-dugme is-turuncu" aria-label={`Sepete ekle: ${name}`} onClick={click}>Sepete ekle</button>
      {done && <span className="pk-sr" role="status">Sepete eklendi.</span>}
    </>
  );
}

/**
 * Teknik tablolar: geniş ekranda hep açık; dar ekranda, değerleri zaten hızlı özelliklerde yazıyorsa (fold) "Tüm teknik özellikler" düğmesinin
 * altında katlanır. İçerik her zaman HTML'dedir; JS kapalıyken ve yazdırırken açık görünür (urun.css).
 */
export function SpecFold({ fold = true, children }) {
  const [open, setOpen] = useState(false);
  if (!fold) return children;
  return (
    <div className={`ur-katla ${open ? 'is-acik' : ''}`}>
      <button type="button" className="ur-katla-d" aria-expanded={open} aria-controls="teknik-tablolar" onClick={() => setOpen((v) => !v)}>Tüm teknik özellikler</button>
      <div id="teknik-tablolar" className="ur-katla-i">{children}</div>
    </div>
  );
}
