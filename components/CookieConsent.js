'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  CONSENT_EVENT, CONSENT_OPEN_EVENT, DEFAULT_CONSENT, allows, consentCookieLine, parseConsent, readConsentCookie,
} from '@/lib/consent.js';

// Çerez izni bandı ve küçük bir API.
// - Tercih "pk_consent" çerezinde 6 ay saklanır (lib/consent.js). Analiz ve pazarlama çerezleri varsayılan olarak kapalıdır.
// - Google Analytics 4 / Google Ads (components/Analytics.js) yalnız bu onaylarla yüklenir: analiz → GA4, pazarlama → Google Ads.
// - window.pkConsent: { get(), allows(kategori), set({ analytics, marketing }), open(), onChange(fn) → aboneliği bırakma işlevi }.
//   İleride eklenecek analiz kodu YALNIZ izin verildiğinde yüklenmelidir, ör.:
//     onConsent('analytics', () => { const s = document.createElement('script'); s.src = '...'; document.head.append(s); });
//   İçerik Güvenlik Politikası 'strict-dynamic' kullandığından, nonce'lu Next.js paketlerinden eklenen betiğe izin verilir;
//   satır içi (inline) betik eklenmez. Analiz alan adı connect-src/img-src için middleware.js'e o zaman eklenmelidir.
// - React içinde: const consent = useConsent(); allows(consent, 'analytics').

let cache = null;
const read = () => parseConsent(readConsentCookie(typeof document === 'undefined' ? '' : document.cookie));
const getSnapshot = () => (cache ??= read());
const getServerSnapshot = () => DEFAULT_CONSENT;
function subscribe(fn) {
  window.addEventListener(CONSENT_EVENT, fn);
  return () => window.removeEventListener(CONSENT_EVENT, fn);
}

export function saveConsent({ analytics, marketing }) {
  const choice = { analytics: Boolean(analytics), marketing: Boolean(marketing) };
  document.cookie = consentCookieLine(choice, { secure: window.location.protocol === 'https:' });
  cache = read();
  // Çerez yazılamadıysa (tarayıcı engeli) tercih bu sayfa açık kaldıkça bellekte geçerli olur.
  if (!cache.decided) cache = { necessary: true, ...choice, decided: true, at: Date.now() };
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: cache }));
}

export const openConsent = () => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));

/** Güncel izin durumu (sunucuda ve ilk çizimde varsayılan: yalnız zorunlu). */
export function useConsent() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Kategoriye izin verildiğinde fn bir kez çalışır (şimdi ya da ileride). Aboneliği bırakan işlev döner. */
export function onConsent(category, fn) {
  let done = false;
  const check = () => {
    if (!done && allows(getSnapshot(), category)) {
      done = true;
      fn();
    }
  };
  check();
  if (done) return () => {};
  window.addEventListener(CONSENT_EVENT, check);
  return () => window.removeEventListener(CONSENT_EVENT, check);
}

function installApi() {
  if (window.pkConsent) return;
  window.pkConsent = Object.freeze({
    get: () => ({ ...getSnapshot() }),
    allows: (category) => allows(getSnapshot(), category),
    set: (choice) => saveConsent(choice || {}),
    open: openConsent,
    onChange(fn) {
      const h = () => fn({ ...getSnapshot() });
      window.addEventListener(CONSENT_EVENT, h);
      return () => window.removeEventListener(CONSENT_EVENT, h);
    },
  });
}

/** tracking: Google ölçümü kurulu mu (GA4_ID / GOOGLE_ADS_ID; app/layout.js). Metinler buna göre yazılır. */
export default function CookieConsent({ tracking = false }) {
  const consent = useConsent();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false); // kullanıcı alt bilgideki bağlantıyla yeniden açtı
  const [prefs, setPrefs] = useState(false); // "Ayarlar" paneli
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    installApi();
    setMounted(true);
    const reopen = () => {
      setAnalytics(allows(getSnapshot(), 'analytics'));
      setMarketing(allows(getSnapshot(), 'marketing'));
      setPrefs(true);
      setOpen(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
  }, []);

  const visible = mounted && (open || !consent.decided);
  useEffect(() => {
    if (visible && open) boxRef.current?.focus();
  }, [visible, open]);

  if (!visible) return null;
  const decide = (choice) => {
    saveConsent(choice);
    setOpen(false);
    setPrefs(false);
  };
  const onKey = (e) => {
    // Esc yalnız daha önce tercih yapılmışsa kapatır (tercih verilmeden bant kaybolmaz).
    if (e.key === 'Escape' && consent.decided) {
      setOpen(false);
      setPrefs(false);
    }
  };

  return (
    // İnce şerit: tek cümle ve düğmeler. "Ayarlar" açılınca seçenekler aynı şeridin üstünde küçük satırlar olarak görünür.
    <section ref={boxRef} tabIndex={-1} className="pk-cc" role="region" aria-labelledby="pk-cc-title" onKeyDown={onKey}>
      <h2 id="pk-cc-title" className="pk-sr">Çerez tercihleri</h2>
      {prefs && (
        <fieldset className="pk-cc-prefs" id="pk-cc-prefs">
          <legend className="pk-sr">Çerez kategorileri</legend>
          <label><input type="checkbox" checked disabled /><span><strong>Zorunlu</strong> oturum ve güvenlik, kapatılamaz</span></label>
          <label><input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} /><span><strong>Analiz</strong> {tracking ? 'ziyaret istatistikleri (Google Analytics)' : 'ziyaret istatistikleri, şu an kullanılmıyor'}</span></label>
          <label><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} /><span><strong>Pazarlama</strong> {tracking ? 'reklam ölçümü (Google Ads)' : 'reklam ölçümü, şu an kullanılmıyor'}</span></label>
        </fieldset>
      )}
      <p className="pk-cc-text">Zorunlu <a href="/cerez-politikasi" aria-label="çerezler (çerez politikası)">çerezler</a> kullanılır; analiz ve pazarlama yalnız onayınızla.</p>
      <div className="pk-cc-btns">
        {prefs ? (
          <button type="button" className="pk-cc-btn is-text" onClick={() => decide({ analytics, marketing })}>Seçimi kaydet</button>
        ) : (
          <button type="button" className="pk-cc-btn is-text" aria-expanded="false" onClick={() => setPrefs(true)}>Ayarlar</button>
        )}
        {/* KVKK Çerez Rehberi: reddetmek kabul etmek kadar kolay olmalı; iki düğme aynı görünümdedir. */}
        <button type="button" className="pk-cc-btn" onClick={() => decide({ analytics: false, marketing: false })}>Reddet</button>
        <button type="button" className="pk-cc-btn" onClick={() => decide({ analytics: true, marketing: true })}>Kabul et</button>
      </div>
    </section>
  );
}

/** Alt bilgideki "Çerez tercihleri" bağlantısı: bandı yeniden açar. */
export function CookieSettingsLink() {
  return (
    <button type="button" className="pk-link pk-cc-link" onClick={openConsent}>Çerez tercihleri</button>
  );
}
