import { requireAdminPage, ADMIN_META, when } from '@/lib/admin-guard.js';
import AdminNav from '@/components/AdminNav.js';
import AdminPager from '@/components/AdminPager.js';
import AdminAsistanSupport from '@/components/AdminAsistanSupport.js';
import AdminAsistanDelete from '@/components/AdminAsistanDelete.js';
import { Md } from '@/components/AsistanPanel.js';
import { adminConversations, adminConversation, adminSupport, supportCounts, spendSummary } from '@/lib/asistan-store.js';
import { dailyLimitUsd, retentionDays, asistanEnabled, asistanModel, usdText } from '@/lib/asistan-config.js';
import { validRef } from '@/lib/asistan-text.js';
import { pageOf } from '@/lib/admin-data.js';

export const metadata = { title: 'Yapay zekâ asistanı · Yönetim', ...ADMIN_META };
export const dynamic = 'force-dynamic';

const FILTERS = [['', 'Tümü'], ['destek', 'Destek talebi olan'], ['temsilci', 'Temsilci istenen'], ['butce', 'Bütçe dolan']];

// Yapay zekâ asistanı: yazışmalar (şifreli; yalnız bu sayfada, yönetici oturumunda çözülür), destek talepleri ve harcama.
// Yazışmalar ASISTAN_SAKLAMA_GUN (varsayılan 90) gün sonra kendiliğinden silinir.
export default async function AdminAsistanPage({ searchParams }) {
  const st = await requireAdminPage();
  const sp = await searchParams;
  const id = /^\d{1,12}$/.test(String(sp?.id || '')) ? Number(sp.id) : null;
  const destekNo = /^\d{1,12}$/.test(String(sp?.destek || '')) ? Number(sp.destek) : null;
  const section = sp?.bolum === 'destek' || destekNo ? 'destek' : 'konusma';
  const filter = FILTERS.some(([k]) => k === sp?.filtre) ? sp.filtre : '';
  const ref = validRef(String(sp?.ref || '').trim().toUpperCase()) ? String(sp.ref).trim().toUpperCase() : '';
  const [spend, counts] = await Promise.all([spendSummary(), supportCounts()]);
  const limit = dailyLimitUsd();
  const detail = id ? await adminConversation(id) : null;
  const list = !detail && section === 'konusma' ? await adminConversations({ page: pageOf(sp?.sayfa), filter, ref }) : null;
  const support = !detail && section === 'destek' ? await adminSupport() : null;
  return (
    <div className="pk-wrap">
      <h1>Yapay zekâ asistanı</h1>
      <AdminNav active="asistan" admin={st.admin} />
      <p className="pk-meta">
        Durum: <strong>{asistanEnabled() ? 'açık' : 'kapalı'}</strong> · Model: {asistanModel()} · Bugün: <strong>{usdText(spend.today.usd)}</strong> / {usdText(limit)} günlük tavan
        {' '}({spend.today.calls} API çağrısı, {spend.today.searches} web araması{spend.today.budgetHits ? `, bütçe dolduğu için yanıtlanmayan ${spend.today.budgetHits} mesaj` : ''}) · Bu ay: <strong>{usdText(spend.month.usd)}</strong>
      </p>
      <p className="pk-meta">Yazışmalar şifreli saklanır, yalnız bu sayfada görünür ve son mesajdan {retentionDays()} gün sonra kendiliğinden silinir. Günlük özet e-postasında (09:00) yalnız sayılar ve bu sayfanın bağlantısı bulunur. Harcama, API'nin bildirdiği token kullanımından tahmini hesaplanır; kesin tutar Anthropic faturasındadır.</p>
      <nav className="pk-chips" aria-label="Bölümler">
        <a className={`pk-chip ${section === 'konusma' && !detail ? 'is-on' : ''}`} href="/admin/asistan">Yazışmalar</a>
        <a className={`pk-chip ${section === 'destek' ? 'is-on' : ''}`} href="/admin/asistan?bolum=destek">Destek talepleri ({counts.yeni} yeni)</a>
      </nav>

      {sp?.silindi === '1' && !detail && <p className="pk-note" role="status">Yazışma ve bağlı destek talepleri silindi.</p>}
      {detail && (
        <section aria-labelledby="pk-asistan-detail">
          <h2 id="pk-asistan-detail">Yazışma {detail.conv.ref}</h2>
          <p className="pk-meta">
            Başlangıç: {when(detail.conv.createdAt)} · Son mesaj: {when(detail.conv.lastAt)} · Tahmini maliyet: {usdText(detail.conv.cost)} · Web araması: {detail.conv.searches}
            {detail.conv.path ? ` · Başladığı sayfa: ${detail.conv.path}` : ''}
            {detail.conv.handoffAt ? ` · Temsilci istendi: ${when(detail.conv.handoffAt)}` : ''}
            {detail.conv.budgetAt ? ' · Bütçe doldu' : ''}
          </p>
          {detail.support.length > 0 && <AdminAsistanSupport requests={JSON.parse(JSON.stringify(detail.support))} />}
          <ol className="pk-asistan-admin-log">
            {detail.messages.map((m) => (
              <li key={m.id} className={`pk-asistan-msg ${m.role === 'user' ? 'is-user' : 'is-bot'}`}>
                <small>{m.role === 'user' ? 'Müşteri' : 'Asistan'} · {when(m.at)}{m.meta?.tools?.length ? ` · araçlar: ${m.meta.tools.join(', ')}` : ''}{m.meta?.canned ? ' · hazır yanıt' : ''}{m.meta?.redacted ? ` · kişisel bilgi gizlendi (yapay zekâya giden kopyada: ${[].concat(m.meta.redacted).join(', ')})` : ''}</small>
                {m.role === 'user' ? <p>{m.text}</p> : <Md text={m.text} hosts={m.meta?.hosts || null} />}
                {m.meta?.sources?.length > 0 && <p className="pk-asistan-src">Kaynaklar: {m.meta.sources.map((s) => s.url).join(' · ')}</p>}
              </li>
            ))}
          </ol>
          <AdminAsistanDelete id={detail.conv.id} refNo={detail.conv.ref} />
          <p><a href="/admin/asistan">← Tüm yazışmalar</a></p>
        </section>
      )}

      {list && (
        <>
          <nav className="pk-chips" aria-label="Süzgeç">
            {FILTERS.map(([k, t]) => (
              <a key={k || 'tumu'} className={`pk-chip ${filter === k ? 'is-on' : ''}`} aria-current={filter === k ? 'page' : undefined} href={k ? `/admin/asistan?filtre=${k}` : '/admin/asistan'}>{t}</a>
            ))}
          </nav>
          <form className="pk-admin-search" action="/admin/asistan" method="get">
            <label>Görüşme no<input name="ref" defaultValue={ref} placeholder="P-XXXXXX" maxLength={8} /></label>
            <button className="pk-btn">Ara</button>
          </form>
          <p className="pk-meta">{list.total} yazışma</p>
          {list.rows.length ? (
            <div className="pk-table-wrap">
              <table className="pk-specs pk-asistan-table">
                <thead>
                  <tr><th>Tarih</th><th>Görüşme no</th><th>İlk soru</th><th>Mesaj</th><th>Destek / temsilci</th><th>Maliyet</th></tr>
                </thead>
                <tbody>
                  {list.rows.map((r) => (
                    <tr key={r.id}>
                      <td>{when(r.lastAt)}</td>
                      <td><a href={`/admin/asistan?id=${r.id}`}>{r.ref}</a></td>
                      <td>{r.first ? (r.first.length > 120 ? `${r.first.slice(0, 119)}…` : r.first) : '-'}</td>
                      <td>{r.messages}</td>
                      <td>{[r.support && 'Destek talebi', r.handoff && 'Temsilci istendi', r.budget && 'Bütçe doldu'].filter(Boolean).join(', ') || '-'}</td>
                      <td>{usdText(r.cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Bu listede yazışma yok.</p>
          )}
          <AdminPager base="/admin/asistan" params={{ filtre: filter, ref }} page={list.page} pages={list.pages} />
        </>
      )}

      {support && <AdminAsistanSupport requests={JSON.parse(JSON.stringify(support))} openId={destekNo} />}
    </div>
  );
}
