'use client';
import { useEffect, useState } from 'react';
import { TEKNEM_KEY, temizle } from '@/lib/teknem.js';

// Tekne kaydı. Misafirde yalnız tarayıcıda (localStorage); üyede hesapta (/api/hesap/tekne*). Üyenin tarayıcısında kalmış tekne hesaba
// kendiliğinden gönderilmez: hesapta tekne yoksa o gösterilir, üye "kaydet"e basınca hesaba geçer ve tarayıcıdan silinir.
const EVT = 'am-teknem';
const uyeMi = () => document.body.dataset.uye === '1';
function oku() {
  try {
    return temizle(JSON.parse(window.localStorage.getItem(TEKNEM_KEY) || 'null'));
  } catch {
    return null;
  }
}
function yerel(t) {
  try {
    if (t) window.localStorage.setItem(TEKNEM_KEY, JSON.stringify(t));
    else window.localStorage.removeItem(TEKNEM_KEY);
    return true;
  } catch {
    return false;
  }
}
async function api(action, data) {
  try {
    const res = await fetch(`/api/hesap/${action}`, data === undefined ? { credentials: 'same-origin' } : { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    return await res.json();
  } catch {
    return { ok: false, error: 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip yeniden deneyin.' };
  }
}
const duyur = (s) => window.dispatchEvent(new CustomEvent(EVT, { detail: s }));

/** Kaydeder (null: siler). Dönüş: { ok, hesap } | { error }. hesap: üyelik hesabına yazıldı. */
export async function teknemYaz(t) {
  if (uyeMi()) {
    const r = await api(t ? 'tekne-kaydet' : 'tekne-sil', t ? { tekne: t } : {});
    if (!r.ok) return { error: r.login ? 'Oturumunuz kapanmış. Giriş yapıp yeniden deneyin.' : r.error || 'Kaydedilemedi, yeniden deneyin.' };
    yerel(null);
    duyur({ tekne: t, hesapta: Boolean(t) });
    return { ok: true, hesap: true };
  }
  if (!yerel(t)) return { error: 'Tarayıcınız kayda izin vermiyor (gizli sekme olabilir).' };
  duyur({ tekne: t, hesapta: false });
  return { ok: true, hesap: false };
}
/** { tekne, ready, uye, hesapta }: kayıtlı tekne. hesapta: üyelik hesabından geldi. */
export function useTeknem() {
  const [s, set] = useState({ tekne: null, ready: false, uye: false, hesapta: false });
  useEffect(() => {
    let canli = true;
    const uye = uyeMi();
    const yerelden = () => set({ tekne: oku(), ready: true, uye, hesapta: false });
    if (uye) {
      api('tekne').then((r) => {
        if (!canli) return;
        if (r.ok && r.tekne) set({ tekne: temizle(r.tekne), ready: true, uye, hesapta: true });
        else yerelden();
      });
    } else yerelden();
    const on = (e) => set({ ...e.detail, ready: true, uye });
    const depo = (e) => { if (!uye && (!e.key || e.key === TEKNEM_KEY)) yerelden(); };
    window.addEventListener(EVT, on);
    window.addEventListener('storage', depo);
    return () => {
      canli = false;
      window.removeEventListener(EVT, on);
      window.removeEventListener('storage', depo);
    };
  }, []);
  return s;
}
