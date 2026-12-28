'use client';
import { useEffect, useRef, useState } from 'react';
import { nf } from '@/lib/ui-money.js';

/**
 * Üst kategori menüsü: ana başlıklar (Motorlar, Bot ve Su Sporu...) ve altında kategoriler. Tek öğeli başlık doğrudan bağlantıdır; tek kategorili
 * başlığın (Bakım) altında alt kategorileri vardır (lib/departments.js menuDepartments).
 * Masaüstünde fareyle üzerine gelince, dokunmatikte tıklayınca açılır; dışarı tıklayınca ya da Esc ile kapanır.
 */
export default function DeptMenu({ depts, blog = false }) {
  const [open, setOpen] = useState(null);
  const ref = useRef(null);
  const hoverable = useRef(false);

  useEffect(() => {
    hoverable.current = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
    const onDoc = (e) => ref.current && !ref.current.contains(e.target) && setOpen(null);
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      // Odak kapanan panelin içindeyse başlığın düğmesine döner (sayfa başına düşmez).
      const at = document.activeElement?.closest?.('.pk-dept-panel');
      if (at && ref.current?.contains(at)) at.parentElement.querySelector('.pk-dept-btn')?.focus();
      setOpen(null);
    };
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div className="pk-wrap pk-catnav-in" ref={ref} onBlur={(e) => !ref.current?.contains(e.relatedTarget) && setOpen(null)}>
      {depts.map((d) => {
        const isOpen = open === d.key;
        if (d.items.length === 1) return <div key={d.key} className="pk-dept"><a className="pk-dept-btn" href={d.items[0].href}>{d.name}</a></div>;
        return (
          <div
            key={d.key}
            className={`pk-dept ${isOpen ? 'is-open' : ''}`}
            onMouseEnter={() => hoverable.current && setOpen(d.key)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget && setOpen((k) => (k === d.key ? null : k))}
            onMouseLeave={() => hoverable.current && setOpen((k) => (k === d.key ? null : k))}
          >
            <button type="button" className="pk-dept-btn" aria-expanded={isOpen} aria-controls={`pk-dept-${d.key}`} onClick={(e) => setOpen(hoverable.current && e.detail > 0 ? d.key : isOpen ? null : d.key)}>
              {d.name} <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m1 1 5 5 5-5" /></svg>
            </button>
            <div id={`pk-dept-${d.key}`} className={`pk-dept-panel${d.items.length > 9 ? ' is-long' : ''}`} hidden={!isOpen}>
              {d.items.map((c) => (
                <a key={c.key} href={c.href}>
                  {c.name} {c.n ? <small>{nf(c.n)}</small> : null}
                </a>
              ))}
            </div>
          </div>
        );
      })}
      {blog && <div className="pk-dept"><a className="pk-dept-btn" href="/blog">Blog</a></div>}
    </div>
  );
}
