import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadImage } from '../lib/image-cache.js';

const MB = 1024 * 1024;
const ADRES = 'https://static.ticimax.cloud/59002/uploads/urunresimleri/buyuk/x.png';
test('büyük Dekamarine fotoğrafı küçültülüp WebP saklanır; aynı anda tek; başka kaynakta ve 30 MB üstünde reddedilir', async () => {
  const sharp = (await import('sharp')).default;
  const png = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#0b2545', noise: { type: 'gaussian', mean: 120, sigma: 60 } } }).png().toBuffer();
  assert.ok(png.length > 5 * MB, String(png.length));
  let acik = 0;
  let enCok = 0;
  const fetchImpl = async () => {
    let bas = false;
    const body = new ReadableStream({ async pull(c) { if (!bas) { bas = true; enCok = Math.max(enCok, ++acik); } await new Promise((r) => setTimeout(r, 5)); c.enqueue(new Uint8Array(png)); acik--; c.close(); } }, { highWaterMark: 0 });
    return new Response(body, { headers: { 'content-type': 'image/png', 'content-length': String(png.length) } });
  };
  const [a] = await Promise.all([1, 2, 3].map(() => downloadImage(ADRES, {}, { fetchImpl })));
  const m = await sharp(a.buf).metadata();
  assert.deepEqual([a.type, m.format, m.width, m.height], ['image/webp', 'webp', 1600, 800]);
  assert.equal(enCok, 1);
  await assert.rejects(downloadImage('https://marintek.store/x.png', {}, { fetchImpl, allow: () => true }), /çok büyük/);
  const dev = async () => new Response(new Uint8Array(1), { headers: { 'content-type': 'image/png', 'content-length': String(31 * MB) } });
  await assert.rejects(downloadImage(ADRES, {}, { fetchImpl: dev }), /çok büyük/);
});
