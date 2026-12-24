'use client';
import { useState } from 'react';

/** Dar ekranda katlanan metin: ilk paragraf hep görünür, kalanı düğmeyle açılır; geniş ekranda tamamı açıktır (HTML'de her zaman vardır). */
export default function MoreText({ children, label = 'Devamını okuyun' }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`am-fold ${open ? 'is-open' : ''}`}>
      <div className="am-fold-in">{children}</div>
      {!open && <button type="button" className="pk-link" onClick={() => setOpen(true)}>{label}</button>}
    </div>
  );
}
