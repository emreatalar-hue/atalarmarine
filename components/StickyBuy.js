'use client';
import { useEffect, useState } from 'react';
import { useCart } from '@/components/Cart.js';
import { showAdded } from '@/components/AddedDialog.js';
import { trackItems } from '@/components/Analytics.js';
import { gaItem } from '@/lib/analytics.js';

// Fiyat kutusundaki formu açar ve kutuyu görünür kılar (form açılınca ilk alanına kendisi odaklanır).
function openForm(button) {
  const b = document.querySelector(`#pk-pricebox ${button}`);
  if (b?.getAttribute('aria-expanded') === 'false') b.click();
  else document.querySelector('#pk-pricebox form input:not([name="website"])')?.focus();
  document.getElementById('pk-pricebox')?.scrollIntoView({ block: 'start' });
}

/**
 * Mobilde ürün sayfası: fiyat kutusu ekrandan çıkınca altta sabit çubuk görünür. Masaüstünde CSS ile gizlidir.
 * mode: 'sepet' (Sepete ekle), 'teklif' (fiyatsız motor: Fiyat teklifi al + WhatsApp), 'haber' (stokta yok: Gelince haber ver).
 */
export default function StickyBuy({ mode = 'sepet', wa = '', sku, price, note = '', info = null, ga = null }) {
  const { add } = useCart();
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const box = document.getElementById('pk-pricebox');
    if (!box || !('IntersectionObserver' in window)) return;
    // Gözlem alanı aşağı doğru uzatılır: kutu yalnız ekranın üstünden çıkınca alan dışıdır; hızlı kaydırmada ya da sayfa içi bağlantıda da kaçmaz.
    const io = new IntersectionObserver((list) => setShow(!list.at(-1).isIntersecting), { rootMargin: '0px 0px 100000px 0px' });
    io.observe(box);
    return () => io.disconnect();
  }, []);
  let action;
  if (mode === 'teklif') action = <button type="button" className="pk-btn" onClick={() => openForm('.pk-quote-main')}>Fiyat teklifi al</button>;
  else if (mode === 'haber') action = <button type="button" className="pk-btn" onClick={() => openForm('.ur-haber')}>Gelince haber ver</button>;
  else if (done) action = <a className="pk-btn" href="/sepet">Sepete git</a>;
  else action = <button type="button" className="pk-btn" onClick={() => { add(sku, 1); setDone(true); if (info) showAdded({ ...info, qty: 1 }); if (ga) trackItems('add_to_cart', [gaItem({ ...ga, qty: 1 })]); }}>Sepete ekle</button>;
  return (
    // Gizliyken inert: ekran okuyucudan ve klavye sırasından çıkar (aria-hidden + odaklanabilir öğe sorunu olmaz).
    <div className={`pk-sticky ${mode === 'sepet' ? '' : `is-${mode}`} ${show ? 'is-on' : ''}`} inert={!show}>
      {mode !== 'teklif' && <span className="pk-sticky-price">{price && <strong>{price}</strong>}{note && <small>{note}</small>}</span>}
      {action}
      {mode === 'teklif' && wa && <a className="pk-btn is-wa" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
    </div>
  );
}
