import { requireAdminPage, ADMIN_META } from '@/lib/admin-guard.js';
import AdminNav from '@/components/AdminNav.js';
import { BOTS, KEEP_DAYS, KINDS, crawlerRows } from '@/lib/tarayici.js';
import { nf } from '@/lib/ui-money.js';

export const metadata = { title: 'Tarayıcılar · Yönetim', ...ADMIN_META };

const dayText = (d) => d.split('-').reverse().join('.');
const DAYS = 14; // gün gün tablo

/** Arama ve yapay zekâ tarayıcılarının istek sayıları; salt okunur (lib/tarayici.js). */
export default async function AdminCrawlersPage() {
  const st = await requireAdminPage();
  const rows = await crawlerRows();
  const sum = (test) => rows.reduce((n, r) => (test(r) ? n + r.hits : n), 0);
  const kinds = Object.keys(KINDS).filter((k) => rows.some((r) => r.kind === k && r.ago < 30));
  const days = [...new Set(rows.filter((r) => r.ago < DAYS).map((r) => r.day))];
  const cell = (n) => (n ? nf(n) : '-');
  return (
    <div className="pk-wrap">
      <h1>Tarayıcılar</h1>
      <AdminNav active="tarayicilar" admin={st.admin} />
      <p>Arama motorlarının ve yapay zekâ servislerinin siteyi ne kadar okuduğu. Sayılar dakikada bir yazılır, {KEEP_DAYS} gün saklanır; IP adresi ya da kişisel veri tutulmaz.</p>
      <p className="pk-note">Kimlik, tarayıcının kendini tanıttığı user-agent yazısına dayanır ve doğrulanmaz: başka bir program kendini aynı adla tanıtabilir.</p>

      <h2>Özet</h2>
      <div className="pk-table-wrap" tabIndex={0} role="region" aria-label="Tarayıcı özeti">
        <table className="pk-admin-table">
          <thead><tr><th scope="col">Tarayıcı</th><th scope="col">Bugün</th><th scope="col">Son 7 gün</th><th scope="col">Son 30 gün</th><th scope="col">Son {KEEP_DAYS} gün</th><th scope="col">Son görüldüğü gün</th></tr></thead>
          <tbody>{BOTS.map((b) => {
            const last = rows.find((r) => r.bot === b);
            return <tr key={b}><th scope="row">{b}</th>{[1, 7, 30, KEEP_DAYS].map((d) => <td key={d}>{cell(sum((r) => r.bot === b && r.ago < d))}</td>)}<td>{last ? dayText(last.day) : 'Henüz görülmedi'}</td></tr>;
          })}</tbody>
        </table>
      </div>

      {kinds.length > 0 && (
        <>
          <h2>Sayfa türüne göre, son 30 gün</h2>
          <div className="pk-table-wrap" tabIndex={0} role="region" aria-label="Sayfa türüne göre istekler">
            <table className="pk-admin-table">
              <thead><tr><th scope="col">Sayfa türü</th>{BOTS.map((b) => <th key={b} scope="col">{b}</th>)}</tr></thead>
              <tbody>{kinds.map((k) => <tr key={k}><th scope="row">{KINDS[k]}</th>{BOTS.map((b) => <td key={b}>{cell(sum((r) => r.kind === k && r.bot === b && r.ago < 30))}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </>
      )}

      {days.length > 0 && (
        <>
          <h2>Gün gün, son {DAYS} gün</h2>
          {days.map((d, i) => (
            <details key={d} className="pk-order" open={i === 0}>
              <summary>{dayText(d)}: {nf(sum((r) => r.day === d))} istek</summary>
              <div className="pk-table-wrap"><table className="pk-admin-table">
                <thead><tr><th scope="col">Tarayıcı</th><th scope="col">Sayfa türü</th><th scope="col">İstek</th></tr></thead>
                <tbody>{rows.filter((r) => r.day === d).map((r) => <tr key={`${r.bot}${r.kind}`}><td>{r.bot}</td><td>{KINDS[r.kind] || r.kind}</td><td>{nf(r.hits)}</td></tr>)}</tbody>
              </table></div>
            </details>
          ))}
        </>
      )}
    </div>
  );
}
