'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

/** Sağlayıcının güvenli ödeme ekranını açar: PayTR sayfa içinde (iframe), iyzico kendi sayfasında. */
export default function CardPayment({ no, k, orderUrl, label }) {
  const [state, setState] = useState({ s: 'loading' });
  const once = useRef(false);
  const start = useCallback(async () => {
    setState({ s: 'loading' });
    try {
      const r = await (await fetch('/api/odeme/baslat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ no, k }) })).json();
      if (r.done) window.location.replace(orderUrl);
      else if (!r.ok) setState({ s: 'error', error: r.error });
      else if (r.type === 'iframe') setState({ s: 'frame', url: r.url });
      else {
        setState({ s: 'go' });
        window.location.replace(r.url); // geri tuşu yeni ödeme açmasın
      }
    } catch {
      setState({ s: 'error', error: 'Sunucuya ulaşılamadı. Bağlantınızı denetleyip yeniden deneyin.' });
    }
  }, [no, k, orderUrl]);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    start();
  }, [start]);
  return (
    <div className="pk-paystate" aria-live="polite">
      {(state.s === 'loading' || state.s === 'go') && <p>{state.s === 'go' ? `${label} ödeme sayfasına yönlendiriliyorsunuz…` : 'Güvenli ödeme sayfası açılıyor…'}</p>}
      {state.s === 'error' && (
        <>
          <p className="pk-error" role="alert">{state.error}</p>
          <button type="button" className="pk-btn" onClick={start}>Yeniden dene</button>
        </>
      )}
      {state.s === 'frame' && <div className="pk-payframe"><iframe src={state.url} title={`${label} güvenli ödeme formu`} allow="payment" /></div>}
      <p className="pk-meta">Kart bilgilerinizi {label || 'ödeme kuruluşu'} güvenli ödeme ekranına yazarsınız; bilgiler bize ulaşmaz ve sitemizde saklanmaz. <a href={orderUrl}>Sipariş sayfasına dön</a></p>
    </div>
  );
}
