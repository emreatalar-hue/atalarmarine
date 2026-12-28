'use client';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { parseMarkdownLight, handoffText, PRIVACY_HINT, REDACTED_NOTICE } from '@/lib/asistan-text.js';
import { waHref, telHref } from '@/lib/contact.js';
import { kvkkInvalid, kvkkChange, fieldInvalid, fieldInput } from '@/lib/kvkk-check.js';

// Asistan sohbet paneli (components/AsistanLauncher.js gerektiğinde yükler). Masaüstünde sağ altta ~380×560 pencere, dar ekranda tam ekran.
// Erişilebilirlik: role="dialog", odak panel içinde döner, Esc kapatır, mesaj listesi aria-live; dokunma hedefleri ≥ 44 px.
// Model metni hafif Markdown olarak React öğeleriyle çizilir (HTML işlenmez; lib/asistan-text.js).
const CID_KEY = 'am_asistan_cid';
const store = {
  get: () => {
    try {
      return localStorage.getItem(CID_KEY) || '';
    } catch {
      return '';
    }
  },
  set: (v) => {
    try {
      if (v) localStorage.setItem(CID_KEY, v);
      else localStorage.removeItem(CID_KEY);
    } catch {
      /* gizli sekme: konuşma yalnız bu sayfada sürer */
    }
  },
};

function Inline({ nodes }) {
  return nodes.map((n, i) => {
    if (n.t === 'text') return <span key={i}>{n.v.replace(/(\d) TL(?!\p{L})/gu, '$1\u00a0TL')}</span>;
    if (n.t === 'br') return <br key={i} />;
    if (n.t === 'b') return <strong key={i}><Inline nodes={n.c} /></strong>;
    if (n.t === 'a')
      return n.external ? (
        <a key={i} href={n.href} target="_blank" rel="noopener noreferrer nofollow">
          <Inline nodes={n.c} />
        </a>
      ) : (
        <a key={i} href={n.href}>
          <Inline nodes={n.c} />
        </a>
      );
    return null;
  });
}

export function Md({ text, hosts = null }) {
  return parseMarkdownLight(text, hosts).map((b, i) => {
    if (b.t === 'p') return <p key={i}><Inline nodes={b.c} /></p>;
    const L = b.t === 'ol' ? 'ol' : 'ul';
    return <L key={i}>{b.items.map((c, j) => <li key={j}><Inline nodes={c} /></li>)}</L>;
  });
}

/** Akan yanıtta henüz kapanmamış bağlantı ve kalın yazı işaretleri görünmez. */
const liveText = (t) => {
  const s = t.replace(/\[[^\]\n]*(?:\](?:\([^)\n]*)?)?$/, '').replace(/\*$/, (m, i, all) => (all[i - 1] === '*' ? m : ''));
  return (s.split('**').length - 1) % 2 ? s.slice(0, s.lastIndexOf('**')) + s.slice(s.lastIndexOf('**') + 2) : s;
};

/** SSE metnini olaylara böler (akış ve tek parça yanıt için ortak). */
function sseEvents(buf, onEvent) {
  let rest = buf;
  let i;
  while ((i = rest.indexOf('\n\n')) >= 0) {
    const chunk = rest.slice(0, i);
    rest = rest.slice(i + 2);
    let event = 'message';
    let data = '';
    for (const line of chunk.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    try {
      onEvent(event, data ? JSON.parse(data) : {});
    } catch {
      /* bozuk olay atlanır */
    }
  }
  return rest;
}

function Contacts({ c, refNo, intro }) {
  const wa = c.waNumber ? waHref(c.waNumber, handoffText(refNo)) : '';
  if (!wa && !c.phone) return <p className="pk-asistan-note">Temsilcimize <a href="/iletisim">iletişim sayfasından</a> ulaşabilirsiniz.</p>;
  return (
    <div className="pk-asistan-card pk-asistan-contact">
      <p>{intro}</p>
      <div className="pk-asistan-btns">
        {wa && (
          <a className="pk-btn pk-asistan-wa" href={wa} target="_blank" rel="noopener noreferrer">
            WhatsApp'tan yaz
          </a>
        )}
        {c.phone && (
          <a className="pk-btn is-ghost" href={telHref(c.phone)}>
            Ara: {c.phone}
          </a>
        )}
      </div>
      <p className="pk-asistan-meta">
        {c.hours ? `Çalışma saatleri: ${c.hours}. ` : ''}
        {refNo ? <>Görüşme no: <strong>{refNo}</strong></> : null}
      </p>
    </div>
  );
}

function SupportForm({ note, cid, onDone, onCid, onCancel }) {
  const [st, setSt] = useState({ busy: false, error: '' });
  const nameRef = useRef(null);
  const id = useId();
  useEffect(() => {
    nameRef.current?.focus({ preventScroll: true });
  }, []);
  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setSt({ busy: true, error: '' });
    try {
      const res = await fetch('/api/asistan/destek', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ cid: cid || undefined, path: window.location.pathname, name: f.name, phone: f.phone, email: f.email, note: f.note, kvkk: f.kvkk === 'on', website: f.website || '' }),
      });
      const r = await res.json().catch(() => ({}));
      if (!res.ok || !r.ok) return setSt({ busy: false, error: r.error || 'Talebiniz gönderilemedi. Lütfen tekrar deneyin.' });
      if (r.cid) onCid(r.cid, r.ref);
      onDone(r.text || 'Destek talebiniz alındı.');
    } catch {
      setSt({ busy: false, error: 'Bağlantı kurulamadı. Lütfen tekrar deneyin.' });
    }
  }
  return (
    <form className="pk-asistan-card pk-asistan-form" onSubmit={submit} aria-labelledby={`${id}-t`}>
      <strong id={`${id}-t`}>Size dönüş yapabilmemiz için bilgilerinizi alabilir miyiz?</strong>
      <p className="pk-asistan-meta">Ad soyadınızla birlikte telefon numaranızı ya da e-posta adresinizi yazmanız yeterli. Bu bilgiler yapay zekâya gönderilmez; yalnız ekibimiz görür.</p>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="pk-hp" aria-hidden="true" />
      <label>Ad soyad<input ref={nameRef} name="name" autoComplete="name" required minLength={3} maxLength={120} onInvalid={fieldInvalid} onInput={fieldInput} /></label>
      <label>Telefon<input name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="05XX XXX XX XX" maxLength={20} onInvalid={fieldInvalid} onInput={fieldInput} /></label>
      <label>E-posta<input name="email" type="email" autoComplete="email" maxLength={254} onInvalid={fieldInvalid} onInput={fieldInput} /></label>
      <label>Kısa not<textarea name="note" rows={3} maxLength={1000} defaultValue={note || ''} /></label>
      <label className="pk-check pk-asistan-kvkk">
        <input type="checkbox" name="kvkk" required onInvalid={kvkkInvalid} onChange={kvkkChange} />
        <span>Kişisel verilerimin destek talebimin yanıtlanması amacıyla işlenmesine ilişkin <a href="/kvkk#asistan" target="_blank">KVKK aydınlatma metnini</a> okudum ve onaylıyorum.</span>
      </label>
      {st.error && <p className="pk-error" role="alert">{st.error}</p>}
      <div className="pk-asistan-btns">
        <button className="pk-btn" disabled={st.busy}>{st.busy ? 'Gönderiliyor…' : 'Gönder'}</button>
        <button type="button" className="pk-btn is-ghost" onClick={onCancel} disabled={st.busy}>Vazgeç</button>
      </div>
    </form>
  );
}

export default function AsistanPanel({ cfg, onClose }) {
  const [cid, setCid] = useState('');
  const [refNo, setRefNo] = useState('');
  const [msgs, setMsgs] = useState([]);
  const [live, setLive] = useState(null); // akan yanıt: { text, status }
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(null); // { note } | null
  const [handoff, setHandoff] = useState(false);
  const [budget, setBudget] = useState(false);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const box = useRef(null);
  const list = useRef(null);
  const input = useRef(null);
  const titleId = useId();
  const contacts = { waNumber: cfg.waNumber, phone: cfg.phone, hours: cfg.hours };

  // Geçmiş: tarayıcıdaki konuşma belirteciyle sunucudan.
  useEffect(() => {
    const saved = store.get();
    if (!saved) return setLoading(false);
    setCid(saved);
    fetch(`/api/asistan/gecmis?cid=${encodeURIComponent(saved)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        setRefNo(d.ref || '');
        setMsgs(d.messages || []);
        setHandoff(Boolean(d.handoff));
        setBudget(Boolean(d.budget));
      })
      .catch((status) => {
        if (status === 404 || status === 400) {
          store.set('');
          setCid('');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    input.current?.focus();
  }, []);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    // Destek formu açılınca başı görünür (form listeden uzundur; en alta kaydırılırsa başlık ve ilk alan görünmez kalır).
    const f = form && el.querySelector('.pk-asistan-form');
    el.scrollTop = f ? f.offsetTop - el.offsetTop - 8 : el.scrollHeight;
  }, [msgs, live, form, handoff, budget]);

  // Odak pencere dışında (body) kalsa da Esc kapatır.
  useEffect(() => {
    const esc = (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented && document.activeElement === document.body) onClose();
    };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  // Odak tuzağı ve Esc.
  const onKey = useCallback(
    (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...box.current.querySelectorAll('a[href], button:not([disabled]), textarea, input:not([type="hidden"]):not(.pk-hp), [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [onClose]
  );

  function reset() {
    store.set('');
    setCid('');
    setRefNo('');
    setMsgs([]);
    setForm(null);
    setHandoff(false);
    setBudget(false);
    setLive(null);
    setText('');
    input.current?.focus();
  }

  function askHuman() {
    setHandoff(true);
    // Basılan düğme kaybolur: odak pencerede kalsın.
    setTimeout(() => input.current?.focus(), 0);
    if (cid) fetch('/api/asistan/temsilci', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cid }) }).catch(() => {});
  }

  async function send(e) {
    e?.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    if (t.length > cfg.maxChars) return;
    setText('');
    setBusy(true);
    // Açık destek formu kapanır: yeni soru ve yanıt formun altında kalıp görünmez olmasın.
    setForm(null);
    setMsgs((m) => [...m, { role: 'user', text: t }]);
    const userIndex = msgs.length;
    let acc = '';
    let sources = null;
    let hosts = null;
    let failed = '';
    setLive({ text: '', status: '' });
    const onEvent = (ev, d) => {
      if (ev === 'meta') {
        if (d.cid) {
          store.set(d.cid);
          setCid(d.cid);
        }
        if (d.ref) setRefNo(d.ref);
      } else if (ev === 'delta') {
        acc += d.t || '';
        setLive({ text: acc, status: '' });
      } else if (ev === 'status') setLive({ text: acc, status: d.text || '' });
      else if (ev === 'form') setForm({ note: d.note || '' });
      // Kişisel bilgi gizlendi: müşterinin mesajının altında not.
      else if (ev === 'redacted') setMsgs((m) => m.map((x, k) => (k === userIndex && x.role === 'user' ? { ...x, redacted: true } : x)));
      else if (ev === 'handoff') setHandoff(true);
      else if (ev === 'budget') setBudget(true);
      else if (ev === 'sources') {
        sources = d.list?.length ? d.list : null;
        hosts = d.hosts?.length ? d.hosts : null;
      }
      else if (ev === 'error') failed = d.message || 'Bir sorun oluştu.';
    };
    try {
      const res = await fetch('/api/asistan/mesaj', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
        body: JSON.stringify({ cid: cid || undefined, text: t, path: window.location.pathname }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('text/event-stream')) {
        const r = await res.json().catch(() => ({}));
        failed = r.error || 'Mesajınız iletilemedi. Lütfen tekrar deneyin.';
      } else if (res.body?.getReader) {
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf = sseEvents(buf + dec.decode(value, { stream: true }).replace(/\r\n?/g, '\n'), onEvent);
        }
        sseEvents(`${buf}\n\n`, onEvent);
      } else {
        // Akış desteklenmiyorsa yanıt bütün olarak okunur.
        sseEvents(`${(await res.text()).replace(/\r\n?/g, '\n')}\n\n`, onEvent);
      }
    } catch {
      failed = 'Bağlantı kurulamadı. Lütfen tekrar deneyin.';
    }
    // Hata olursa akan metnin ardına hata metni eklenir (sunucunun kaydettiğiyle aynı: yarım yanıt + hazır metin).
    const final = failed ? (acc.trim() ? `${acc.trim()}\n\n${failed}` : failed) : acc;
    if (final) setMsgs((m) => [...m, { role: 'assistant', text: final, ...(failed ? { error: true } : {}), ...(sources ? { sources } : {}), ...(hosts ? { hosts } : {}) }]);
    setLive(null);
    setBusy(false);
    setTimeout(() => input.current?.focus(), 0);
  }

  const over = text.length > cfg.maxChars;
  return (
    <div className="pk-asistan" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={box} tabIndex={-1} onKeyDown={onKey}>
      <header className="pk-asistan-head">
        <span className="pk-asistan-avatar" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><circle cx="8" cy="10" r="1.4" fill="#E07A3F" /><circle cx="12" cy="10" r="1.4" fill="#E07A3F" /><circle cx="16" cy="10" r="1.4" fill="#E07A3F" /></svg></span>
        <h2 className="pk-asistan-title" id={titleId}>Yapay zekâ asistanı<span className="pk-sr">, </span><span className="pk-asistan-sub">Atalar Marine</span></h2>
        <button type="button" className="pk-asistan-hbtn pk-asistan-new" onClick={reset} disabled={busy} title="Yeni konuşma">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          <span className="pk-asistan-new-txt">Yeni<span className="pk-sr"> konuşma</span></span>
        </button>
        <button type="button" className="pk-asistan-hbtn pk-asistan-close" onClick={onClose} aria-label="Asistanı kapat">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
      </header>
      <div className="pk-asistan-list" ref={list} role="log" aria-live="polite" aria-busy={busy}>
        <div className="pk-asistan-msg is-bot">
          <Md text={cfg.welcome} />
        </div>
        {loading && <p className="pk-asistan-meta">Konuşmanız yükleniyor…</p>}
        {msgs.map((m, i) => (
          <div key={i} className={`pk-asistan-msg ${m.role === 'user' ? 'is-user' : 'is-bot'} ${m.error ? 'is-err' : ''}`}>
            {m.role === 'user' ? <p>{m.text}</p> : <Md text={m.text} hosts={m.hosts || null} />}
            {m.role === 'user' && m.redacted && <p className="pk-asistan-redacted">{REDACTED_NOTICE}</p>}
            {m.sources?.length > 0 && (
              <p className="pk-asistan-src">
                Kaynaklar:{' '}
                {m.sources.map((s, j) => (
                  <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer nofollow">
                    {s.title || s.url}
                    {j < m.sources.length - 1 ? ', ' : ''}
                  </a>
                ))}
              </p>
            )}
          </div>
        ))}
        {live && (
          <div className="pk-asistan-msg is-bot">
            {live.text ? <Md text={liveText(live.text)} /> : null}
            {(!live.text || live.status) && (
              <p className="pk-asistan-typing">
                <span className="pk-asistan-dots" aria-hidden="true"><i /><i /><i /></span>
                <span>{live.status || 'Asistan yazıyor…'}</span>
              </p>
            )}
          </div>
        )}
        {form && (
          <SupportForm
            note={form.note}
            cid={cid}
            onCancel={() => {
              setForm(null);
              setTimeout(() => input.current?.focus(), 0);
            }}
            onCid={(c, r) => {
              store.set(c);
              setCid(c);
              if (r) setRefNo(r);
            }}
            onDone={(t) => {
              setForm(null);
              setMsgs((m) => [...m, { role: 'assistant', text: t }]);
              setTimeout(() => input.current?.focus(), 0);
            }}
          />
        )}
        {(handoff || budget) && (
          <Contacts c={contacts} refNo={refNo} intro={budget ? 'Sorularınız için temsilcimize ulaşabilirsiniz:' : 'Bir müşteri temsilcimizle görüşmek için:'} />
        )}
      </div>
      <p className="pk-asistan-hint" id={`${titleId}-hint`}>
        {PRIVACY_HINT}{' '}
        {!form && (
          <button type="button" className="pk-link" onClick={() => setForm({ note: '' })}>Dönüş için destek formu</button>
        )}
      </p>
      <form className="pk-asistan-input" onSubmit={send}>
        <label className="pk-sr" htmlFor={`${titleId}-in`}>Asistana mesajınız</label>
        <textarea
          id={`${titleId}-in`}
          ref={input}
          rows={1}
          value={text}
          placeholder={budget ? 'Asistan şu an yanıt veremiyor' : 'Sorunuzu yazın…'}
          maxLength={cfg.maxChars + 50}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
          }}
          aria-invalid={over}
          aria-describedby={`${titleId}-hint`}
        />
        <button className="pk-asistan-send" disabled={busy || !text.trim() || over} aria-label="Gönder">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M3 20.5 21 12 3 3.5l.01 6.6L15 12 3.01 13.9Z" /></svg>
        </button>
      </form>
      <p className="pk-asistan-foot">
        {over ? <span className="pk-error">En fazla {cfg.maxChars} karakter ({text.length}).</span> : <>Yapay zekâ yanıtları hatalı olabilir. <a href="/kvkk#asistan" target="_blank">KVKK</a></>}
        {!handoff && !budget && (
          <button type="button" className="pk-link" onClick={askHuman}>Temsilciyle görüş</button>
        )}
      </p>
    </div>
  );
}
