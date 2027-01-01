// Eşitleme işçisi. "--once": tek sefer çalışır ("--marintek" ile önce marintek.store tam taraması). Aksi halde SYNC_TIMES saatlerinde
// (İstanbul saati, varsayılan 15:30) tüm listeler kontrol edilir; yeni ürünler kurallara göre eklenir, fiyat ve stok
// güncellenir. marintek.store tam taraması her gün 15:30'da (MARINTEK_SCHEDULE; kaçırılan dilim açılışta bir kez) ayrı çalışır,
// bitince eşitleme sonucu ürünlere uygular (lib/sync/marintek-store.js, lib/sync/marintek-schedule.js).
import { pool, query } from '../lib/db.js';
import { syncAll, releaseTeklifPhotos } from '../lib/sync/run.js';
import { applyManualDescriptions, applyManualImages, rewriteBatch } from '../lib/rewrite.js';
import { warmImages } from '../lib/image-cache.js';
import { applyRemovedProducts } from '../lib/removed.js';
import { processOrderTasks } from '../lib/order-tasks.js';
import { processEngageTasks } from '../lib/engage-tasks.js';
import { processAsistanTasks } from '../lib/asistan-tasks.js';
import { purgeViews } from '../lib/sayac.js';
import { purgeHits } from '../lib/tarayici.js';
import { processGuestOrderTasks } from '../lib/guest-orders.js';
import { runDekaScan, dekaDue, closeStaleDeka } from '../lib/sync/deka.js';
import { runMarintekScan, scanDue, cleanupStaleScans } from '../lib/sync/marintek-store.js';

const once = process.argv.includes('--once');
const TIMES = String(process.env.SYNC_TIMES || '15:30').split(',').map((s) => s.trim()).filter((s) => /^\d{2}:\d{2}$/.test(s));
const istanbulHHMM = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false });
const istanbulDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
const stamp = () => new Date().toISOString();

async function run() {
  let failed = false;
  try {
    const r = await syncAll((m) => console.log(`[sync ${stamp()}] ${m}`));
    if (r?.skipped) console.log(`[sync ${stamp()}] ${r.skipped}`);
    failed = Boolean(r?.skipped || r?.failed?.length);
  } catch (err) {
    failed = true;
    console.error(`[sync ${stamp()}] ${err.message}`);
  }
  // Eşitleme başarısız olsa da elle yazılmış açıklamalar uygulanır.
  try {
    await applyManualDescriptions((m) => console.log(`[sync ${stamp()}] ${m}`));
  } catch (err) {
    console.error(`[sync ${stamp()}] ${err.message}`);
  }
  try {
    await applyManualImages((m) => console.log(`[sync ${stamp()}] ${m}`));
  } catch (err) {
    console.error(`[sync ${stamp()}] ${err.message}`);
  }
  // Mükerrer / kaldırılan ürünler (data/removed.json) en son gizlenir: önceki adımlar onları yeniden açamaz.
  try {
    await applyRemovedProducts((m) => console.log(`[sync ${stamp()}] ${m}`));
  } catch (err) {
    console.error(`[sync ${stamp()}] ${err.message}`);
  }
  // kadmec.com fotoğrafları bizde saklanır: yeni gelenler sırayla, aralıklı indirilir (karşı sunucu zorlanmaz).
  try {
    await warmImages({ limit: Number(process.env.IMAGE_WARM_LIMIT) || 600, log: (m) => console.log(`[sync ${stamp()}] ${m}`) });
  } catch (err) {
    console.error(`[sync ${stamp()}] ${err.message}`);
  }
  // Teklif ürünleri (dıştan takma motorlar): fotoğrafı yeni inen ürün hemen açılır (bir sonraki eşitlemeyi beklemez).
  try {
    const g = await releaseTeklifPhotos();
    if (g.shown || g.hidden) console.log(`[sync ${stamp()}] teklif: fotoğrafı inen ${g.shown} ürün açıldı; fotoğraf bekleyen ${g.waiting} ürün${g.lowQuality.length ? ` (düşük kaliteli fotoğraf nedeniyle ${g.lowQuality.length})` : ''}.`);
  } catch (err) {
    console.error(`[sync ${stamp()}] teklif fotoğraf kapısı: ${err.message}`);
  }
  return !failed;
}

// marintek.store tam taraması (~90 dk, sırayla ve aralıklı); eşitlemeden bağımsız kendi kilidiyle çalışır, bitince eşitleme çağrılır.
const mtLog = (m) => console.log(`[marintek ${stamp()}] ${m}`);
async function marintekScan() {
  const r = await runMarintekScan({ log: mtLog });
  if (r.skipped) mtLog(r.skipped);
  return r;
}

if (once && process.argv.includes('--marintek') && process.env.MARINTEK !== '0') await marintekScan();
if (once && process.argv.includes('--deka') && process.env.DEKA !== '0') await runDekaScan({ log: (m) => console.log(`[deka ${stamp()}] ${m}`) });
if (once) {
  await run();
  await pool().end();
} else {
  let running = false;
  // Bir kaynağa ulaşılamazsa 20 dakika sonra yeniden denenir (en çok 6 kez üst üste).
  let retryAt = 0;
  let retries = 0;
  const guarded = async () => {
    if (running) return;
    running = true;
    try {
      const ok = await run();
      retries = ok ? 0 : retries + 1;
      retryAt = !ok && retries <= 6 ? Date.now() + 20 * 60_000 : 0;
    } catch (err) {
      console.error(`[sync ${stamp()}] ${err.message}`);
    } finally {
      running = false;
    }
  };
  // Dakikada iki kez bakılır: bugünün saati gelmiş her dilim günde bir kez çalışır. Başka bir eşitleme sürüyorsa dilim kaybolmaz,
  // biter bitmez çalışır. Açılıştaki ilk tur, saati geçmiş dilimleri de karşılar.
  const done = new Set();
  const dueSlots = () => TIMES.filter((t) => t <= istanbulHHMM()).map((t) => `${istanbulDay()} ${t}`).filter((x) => !done.has(x));
  const mark = (slots) => {
    for (const x of slots) done.add(x);
    while (done.size > 50) done.delete(done.values().next().value);
  };
  const tick = () => {
    const due = dueSlots();
    if (running || (!due.length && !(retryAt && Date.now() >= retryAt))) return;
    if (due.length) retries = 0;
    mark(due);
    guarded();
  };
  mark(dueSlots());
  guarded(); // beklenmez: takvim ve sipariş işleri ilk turu (fotoğraf indirme dahil) beklemesin
  setInterval(tick, 30_000);
  // marintek.store taraması: dakikada bir takvime bakılır (her gün 15:30 İstanbul; kaçırılan dilim açılışta bir kez). Tarama
  // bitince sonucu ürünlere uygulamak için eşitleme çalışır (başka eşitleme sürüyorsa bitmesi beklenir).
  let mtBusy = false;
  const mtTick = async () => {
    if (mtBusy || process.env.MARINTEK === '0') return;
    mtBusy = true;
    try {
      const d = await scanDue();
      if (!d.due) return;
      mtLog(`tarama başlıyor (${d.reason}; dilim ${d.slot.toISOString()}).`);
      const r = await marintekScan();
      if (r.status === 'done') {
        while (running) await new Promise((ok) => setTimeout(ok, 30_000));
        await guarded();
      }
    } catch (err) {
      console.error(`[marintek ${stamp()}] ${err.message}`);
    } finally {
      mtBusy = false;
    }
  };
  if (process.env.MARINTEK !== '0') {
    await cleanupStaleScans().then((n) => n && mtLog(`yarıda kalmış ${n} tarama geçersiz sayıldı.`)).catch((err) => console.error(`[marintek ${stamp()}] ${err.message}`));
    mtTick();
  }
  setInterval(mtTick, 60_000);
  // dekamarine.com listesi (~4 dk): her gün 19:20 İstanbul (DEKA_SCHEDULE; lib/sync/deka.js), bitince eşitleme çalışır.
  let dekaBusy = false;
  const dekaTick = async () => {
    if (dekaBusy || process.env.DEKA === '0') return;
    dekaBusy = true;
    try {
      if (!(await dekaDue()).due) return;
      const r = await runDekaScan({ log: (m) => console.log(`[deka ${stamp()}] ${m}`) });
      if (r.status === 'done') {
        while (running) await new Promise((ok) => setTimeout(ok, 30_000));
        await guarded();
      }
    } catch (err) {
      console.error(`[deka ${stamp()}] ${err.message}`);
    } finally {
      dekaBusy = false;
    }
  };
  await closeStaleDeka().catch((err) => console.error(`[deka ${stamp()}] ${err.message}`));
  dekaTick();
  setInterval(dekaTick, 60_000);
  // Yönetici panelinden istenen elle eşitleme: dakikada bir bekleyen istek var mı bakılır.
  setInterval(async () => {
    if (running) return;
    try {
      const r = await query('UPDATE sync_requests SET taken_at = now() WHERE taken_at IS NULL RETURNING id');
      if (r.rowCount) await guarded();
    } catch (err) {
      console.error(`[sync ${stamp()}] ${err.message}`);
    }
  }, 60_000);
  // Özgün açıklamalar: API anahtarı tanımlıysa 5 dakikada bir küçük gruplar hâlinde yazılır.
  let busy = false;
  setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      await rewriteBatch(undefined, (m) => console.log(`[yazım ${stamp()}] ${m}`));
    } catch (err) {
      console.error(`[yazım ${stamp()}] ${err.message}`);
    } finally {
      busy = false;
    }
  }, 5 * 60_000);
  // Sipariş bildirimi (e-posta) ve Bizimhesap aktarımı: dakikada bir.
  let orderBusy = false;
  const orderTick = async () => {
    if (orderBusy) return;
    orderBusy = true;
    try {
      await processOrderTasks((m) => console.log(`[sipariş ${stamp()}] ${m}`));
    } catch (err) {
      console.error(`[sipariş ${stamp()}] ${err.message}`);
    } finally {
      orderBusy = false;
    }
  };
  setInterval(orderTick, 60_000);
  orderTick();
  // Ürün soruları, stok/fiyat bildirimleri ve teklif talepleri: dakikada bir.
  let engageBusy = false;
  const engageTick = async () => {
    if (engageBusy) return;
    engageBusy = true;
    try {
      await processEngageTasks((m) => console.log(`[bildirim ${stamp()}] ${m}`));
    } catch (err) {
      console.error(`[bildirim ${stamp()}] ${err.message}`);
    } finally {
      engageBusy = false;
    }
  };
  setInterval(engageTick, 60_000);
  engageTick();
  // Misafir siparişlerin e-posta özeti (eski siparişler, partiler hâlinde) ve bekleyen sipariş bağlama istekleri: dakikada bir.
  let guestBusy = false;
  const guestTick = async () => {
    if (guestBusy) return;
    guestBusy = true;
    try {
      await processGuestOrderTasks((m) => console.log(`[hesap ${stamp()}] ${m}`));
    } finally {
      guestBusy = false;
    }
  };
  setInterval(guestTick, 60_000);
  // Yapay zekâ asistanı: destek talebi bildirimi, saklama süresi temizliği (saatte bir), 09:00 günlük özet. Dakikada bir.
  let asistanBusy = false;
  let viewsDay = '';
  const asistanTick = async () => {
    if (asistanBusy) return;
    asistanBusy = true;
    // Görüntülenme ve tarayıcı sayaçlarının eski günleri (günde bir).
    if (stamp().slice(0, 10) !== viewsDay) {
      viewsDay = stamp().slice(0, 10);
      await purgeViews().catch((err) => console.error(`[sayac ${stamp()}] ${err.message}`));
      await purgeHits().catch((err) => console.error(`[tarayici ${stamp()}] ${err.message}`));
    }
    try {
      await processAsistanTasks((m) => console.log(`[asistan ${stamp()}] ${m}`));
    } catch (err) {
      console.error(`[asistan ${stamp()}] ${err.message}`);
    } finally {
      asistanBusy = false;
    }
  };
  setInterval(asistanTick, 60_000);
  asistanTick();
  guestTick();
}
