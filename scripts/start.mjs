// Kapsayıcı başlangıcı: şemayı uygular, eşitleme işçisini ve web sunucusunu başlatır.
import { spawn } from 'node:child_process';
import { loadKeys, createKeys } from './anahtar.mjs';
import { migrate } from './migrate.mjs';
import { seedCatalog } from './tohum.mjs';
import { pool, one } from '../lib/db.js';
import { encrypt, blindIndex } from '../lib/crypto.js';

for (const name of ['DATABASE_URL', 'APP_URL']) {
  if (!process.env[name]) {
    console.error(`Eksik ortam değişkeni: ${name}`);
    process.exit(1);
  }
}
try {
  new URL(process.env.APP_URL);
} catch {
  console.error('APP_URL "https://alanadi.com" biçiminde olmalı.');
  process.exit(1);
}
// Veritabanı kapsayıcısı henüz hazır değilse bir süre beklenir.
for (let i = 0; ; i++) {
  try {
    await migrate();
    break;
  } catch (err) {
    if (i >= 10) throw err;
    console.error(`Veritabanı bekleniyor: ${err.message}`);
    await new Promise((r) => setTimeout(r, 3000));
  }
}
// Anahtarlar: ortamdan ya da kalıcı birimdeki dosyadan; ilk kurulumda bir kez üretilir. Hatalıysa site yarım çalışmasın.
try {
  if (!loadKeys()) {
    const { x } = await one('SELECT (EXISTS (SELECT 1 FROM orders) OR EXISTS (SELECT 1 FROM users)) AS x');
    createKeys({ hasData: x });
    console.log('Şifreleme anahtarları üretildi ve kalıcı birime yazıldı; yedekleyin.');
  }
  encrypt('x', 'selftest');
  blindIndex('x', 'selftest');
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
await seedCatalog().catch((err) => console.error(`Başlangıç kataloğu yüklenemedi: ${err.message}`));
await pool().end();

const children = [];
// Her süreç için V8 bellek üst sınırı (MB). Konteyner sınırı 1024 MB: site + eşitleme + başlatıcı bu sınırın altında kalır.
const mem = (name, def) => Math.max(128, Math.floor(Number(process.env[name])) || def);
const start = (args, restart, mb) => {
  const child = spawn(process.execPath, [`--max-old-space-size=${mb}`, ...args], { stdio: 'inherit', env: process.env });
  children.push(child);
  child.on('exit', (code) => {
    if (restart) setTimeout(() => start(args, true, mb), 30_000); // işçi düşerse yeniden başlar; site etkilenmez
    else process.exit(code ?? 1);
  });
};
if (process.env.SYNC_DISABLED !== '1') start(['scripts/sync.mjs'], true, mem('SYNC_MEM_MB', 288));
start(['node_modules/next/dist/bin/next', 'start', '-p', process.env.PORT || '3000', '-H', '0.0.0.0'], false, mem('NEXT_MEM_MB', 416));
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => children.forEach((c) => c.kill(sig)));
