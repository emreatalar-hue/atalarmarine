'use client';
import { Children, useCallback, useEffect, useRef, useState } from 'react';

const WAIT = 7000;

/** Ana sayfa kapak afişleri: yatay kaydırma (dokunmatikte parmakla), adlı düğmeler ve duraklatma. Hareket azaltma seçiliyse kendiliğinden geçmez. */
export default function HeroSlider({ labels, children }) {
  const track = useRef(null);
  const [at, setAt] = useState(0);
  const [play, setPlay] = useState(false);
  const hold = useRef(false);
  const now = useRef(0); // açık afiş (yeniden boyutlandırmada kullanılır)
  now.current = at;
  const n = Children.count(children);
  const go = useCallback((i, smooth = true) => {
    const el = track.current;
    if (el) el.scrollTo({ left: ((i + n) % n) * el.clientWidth, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  }, [n]);
  useEffect(() => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setPlay(true);
    const el = track.current;
    let t;
    const onScroll = () => {
      clearTimeout(t);
      t = setTimeout(() => setAt(Math.round(el.scrollLeft / el.clientWidth)), 60);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    // Pencere genişliği değişince açık afiş yerinde kalır.
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === w) return;
      w = el.clientWidth;
      // Tarayıcı bu sırada kaydırmayı kendisi oynatmış olabilir: konum yerine bilinen afiş esas alınır.
      el.scrollTo({ left: now.current * w, behavior: 'instant' });
    });
    ro.observe(el);
    return () => {
      clearTimeout(t);
      el.removeEventListener('scroll', onScroll);
      ro.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!play) return undefined;
    const t = setInterval(() => {
      if (!hold.current && !document.hidden) go(at + 1);
    }, WAIT);
    return () => clearInterval(t);
  }, [play, at, go]);
  // Düğme sırası dar ekranda yana kayar: açık afişin düğmesi görünür yerde tutulur (sayfa kaydırılmaz).
  const tabs = useRef(null);
  useEffect(() => {
    const ul = tabs.current;
    const li = ul?.children[at];
    if (li) ul.scrollTo({ left: li.offsetLeft - ul.offsetLeft - (ul.clientWidth - li.clientWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [at]);
  const pick = (i) => {
    setPlay(false);
    go(i);
  };
  return (
    <div className="am-slider" role="region" aria-roledescription="kayan afiş" aria-label="Öne çıkanlar"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') hold.current = true; }}
      onPointerLeave={() => { hold.current = false; }}
      onFocusCapture={() => { hold.current = true; }}
      onBlurCapture={() => { hold.current = false; }}
      onTouchStart={() => setPlay(false)}>
      <div className="am-slides" ref={track}>
        {Children.map(children, (c, i) => <div className="am-slide" role="group" aria-roledescription="afiş" aria-label={`${labels[i]} (${i + 1} / ${n})`} inert={i !== at}>{c}</div>)}
      </div>
      <div className="am-slider-nav">
        <ul ref={tabs}>
          {labels.map((l, i) => <li key={l}><button type="button" className={i === at ? 'is-on' : ''} aria-current={i === at ? 'true' : undefined} onClick={() => pick(i)}>{l}</button></li>)}
        </ul>
        <div>
          <button type="button" className="am-slider-ico" onClick={() => setPlay((v) => !v)} aria-label={play ? 'Afişleri durdur' : 'Afişleri oynat'}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d={play ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5l11 7-11 7z'} /></svg>
          </button>
          <button type="button" className="am-slider-ico" onClick={() => pick(at - 1)} aria-label="Önceki afiş"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.2" d="M15 5l-7 7 7 7" /></svg></button>
          <button type="button" className="am-slider-ico" onClick={() => pick(at + 1)} aria-label="Sonraki afiş"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.2" d="M9 5l7 7-7 7" /></svg></button>
        </div>
      </div>
    </div>
  );
}
