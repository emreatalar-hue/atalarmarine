'use client';
import { useEffect, useRef, useState } from 'react';

/** Yatay kayan liste ve kenar okları. Oklar yalnız kayacak içerik varsa görünür; betik yokken de dokunarak, tekerlekle ve Tab ile kayar. */
export default function ScrollRow({ id, label, children }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  useEffect(() => {
    const el = ref.current;
    const update = () => setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, []);
  const go = (dir) => ref.current.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const arrow = (dir, d, text) => (
    <button type="button" className={`kt-arrow ${dir < 0 ? 'is-prev' : 'is-next'}`} aria-controls={id} aria-label={`${text} ${label}`} onClick={() => go(dir)}>
      <svg width="14" height="24" viewBox="0 0 14 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
    </button>
  );
  return (
    <div className="kt-scroll">
      {!edge.start && arrow(-1, 'M12 2 2 12l10 10', 'Önceki')}
      <ul id={id} ref={ref}>{children}</ul>
      {!edge.end && arrow(1, 'm2 2 10 10L2 22', 'Sonraki')}
    </div>
  );
}
