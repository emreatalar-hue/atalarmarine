import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = (code, env) => spawnSync(process.execPath, ['--input-type=module', '-e', `import { loadKeys, createKeys } from '${new URL('../scripts/anahtar.mjs', import.meta.url)}'; ${code}`], { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' });

test('anahtar: ilk kurulumda bir kez üretilir, sonra dosyadan okunur; şifreli veri varken yeniden üretilmez', () => {
  const dir = mkdtempSync(join(tmpdir(), 'anahtar-'));
  assert.match(run('createKeys({ hasData: true })', { KEY_DIR: dir }).stderr, /yeni anahtar üretilmedi/);
  assert.equal(run("console.log(loadKeys(), createKeys({ hasData: false }))", { KEY_DIR: dir }).stdout.trim(), 'false true');
  const file = join(dir, 'anahtar.json');
  assert.equal(statSync(file).mode & 0o777, 0o600);
  const k = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(run('console.log(process.env.INDEX_KEY)', { KEY_DIR: dir }).stdout.trim(), k.INDEX_KEY);
  assert.notEqual(run('createKeys({ hasData: false })', { KEY_DIR: dir }).status, 0, 'var olan dosyanın üstüne yazılmaz');
  assert.match(run('createKeys({ hasData: false })', {}).stderr, /kalıcı birim değil/);
});

test('anahtar: şifreli sütunu olan her tablo denetlenir', async () => {
  const { HAS_ENCRYPTED_SQL } = await import('../scripts/anahtar.mjs');
  const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
  const tables = new Set();
  for (const m of schema.matchAll(/CREATE TABLE IF NOT EXISTS (\w+) \(([\s\S]*?)\n\);/g)) if (/^\s+\w+_enc\s/m.test(m[2])) tables.add(m[1]);
  for (const m of schema.matchAll(/ALTER TABLE (\w+) ADD COLUMN IF NOT EXISTS \w+_enc\b/g)) tables.add(m[1]);
  assert.ok(tables.size >= 8);
  // payment_attempts siparişe bağlıdır (orders satırı olmadan oluşmaz).
  for (const t of tables) if (t !== 'payment_attempts') assert.ok(HAS_ENCRYPTED_SQL.includes(`FROM ${t}`), t);
});
