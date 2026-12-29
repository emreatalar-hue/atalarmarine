'use client';
import { useEffect } from 'react';

/** Ürün sayfası 3 saniye görünür kalınca bir kez sayılır (/api/sayac). Çerez, kimlik ya da yerel depolama kullanılmaz; otomatik tarayıcılar sayılmaz. */
export default function ViewCount({ slug }) {
  useEffect(() => {
    if (navigator.webdriver) return undefined;
    let t;
    let sent = false;
    const send = () => {
      sent = true;
      fetch('/api/sayac', { method: 'POST', body: slug, keepalive: true, headers: { 'content-type': 'text/plain' } }).catch(() => {});
    };
    const check = () => {
      clearTimeout(t);
      if (!sent && document.visibilityState === 'visible') t = setTimeout(send, 3000);
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => {
      clearTimeout(t);
      document.removeEventListener('visibilitychange', check);
    };
  }, [slug]);
  return null;
}
