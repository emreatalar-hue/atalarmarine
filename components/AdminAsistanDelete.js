'use client';
import { useState } from 'react';

// Yönetici: yazışmayı ve bağlı destek taleplerini siler (KVKK silme talebi). Onay penceresi sorar; silinince listeye döner.
export default function AdminAsistanDelete({ id, refNo }) {
  const [st, setSt] = useState({ busy: false, error: '' });
  async function run() {
    if (!window.confirm(`${refNo} numaralı yazışma, mesajları ve bağlı destek talepleri kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) return;
    setSt({ busy: true, error: '' });
    try {
      const res = await fetch('/api/admin/asistan-sil', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) });
      const r = await res.json().catch(() => ({}));
      if (!res.ok || !r.ok) return setSt({ busy: false, error: r.error || 'Silinemedi.' });
      window.location.assign('/admin/asistan?silindi=1');
    } catch {
      setSt({ busy: false, error: 'Sunucuya ulaşılamadı.' });
    }
  }
  return (
    <div className="pk-actions">
      <button type="button" className="pk-btn is-ghost" onClick={run} disabled={st.busy}>{st.busy ? 'Siliniyor…' : 'Yazışmayı sil'}</button>
      {st.error && <p className="pk-error" role="alert">{st.error}</p>}
    </div>
  );
}
