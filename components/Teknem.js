'use client';
import { useEffect, useState } from 'react';
import { TEKNEM_KEY, temizle } from '@/lib/teknem.js';

const EVT = 'am-teknem';
function oku() {
  try {
    return temizle(JSON.parse(window.localStorage.getItem(TEKNEM_KEY) || 'null'));
  } catch {
    return null;
  }
}
/** Kaydeder (null: siler). Dönüş: kayıt tarayıcıda durdu mu (gizli sekmede false). */
export function teknemYaz(t) {
  let ok = true;
  try {
    if (t) window.localStorage.setItem(TEKNEM_KEY, JSON.stringify(t));
    else window.localStorage.removeItem(TEKNEM_KEY);
  } catch {
    ok = false;
  }
  window.dispatchEvent(new Event(EVT));
  return ok;
}
/** { tekne, ready }: tarayıcıdaki tekne kaydı. */
export function useTeknem() {
  const [s, set] = useState({ tekne: null, ready: false });
  useEffect(() => {
    const f = () => set({ tekne: oku(), ready: true });
    f();
    window.addEventListener(EVT, f);
    window.addEventListener('storage', f);
    return () => {
      window.removeEventListener(EVT, f);
      window.removeEventListener('storage', f);
    };
  }, []);
  return s;
}
