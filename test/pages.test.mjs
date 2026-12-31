import test from 'node:test';
import assert from 'node:assert/strict';

const {
  CONSENT_COOKIE, CONSENT_MAX_AGE, DEFAULT_CONSENT, serializeConsent, parseConsent, readConsentCookie, consentCookieLine, allows,
} = await import('../lib/consent.js');
const { mapsHref, waHref } = await import('../lib/contact.js');
const policy = await import('../lib/policy.js');

const NOW = Date.UTC(2026, 11, 12, 12, 0, 0);

test('çerez izni: gidiş-dönüş ve varsayılan', () => {
  assert.equal(serializeConsent({ analytics: true }, NOW), `v2.a1.m0.${NOW / 1000}`);
  assert.deepEqual(parseConsent(serializeConsent({ analytics: true }, NOW), NOW), { necessary: true, analytics: true, marketing: false, decided: true, at: NOW });
  assert.equal(parseConsent(serializeConsent({ analytics: false, marketing: true }, NOW), NOW).marketing, true);
  assert.equal(DEFAULT_CONSENT.marketing, false, 'pazarlama varsayılan olarak kapalı');
  assert.equal(parseConsent(serializeConsent({ analytics: false }, NOW), NOW).analytics, false);
  assert.equal(parseConsent('', NOW), DEFAULT_CONSENT);
  assert.equal(DEFAULT_CONSENT.analytics, false, 'analiz varsayılan olarak kapalı');
  assert.equal(DEFAULT_CONSENT.decided, false);
});

test('çerez izni: geçersiz, eski sürüm, süresi dolmuş ve gelecekteki kayıt yeniden sorulur', () => {
  for (const v of ['v2.a2.m0.1', 'v0.a1.1765540800', 'v1.a1.1765540800', 'v2.a1.1765540800', 'v3.a1.m1.1765540800', 'x', 'v2.a1.m1.', 'v2.a1.m1.12abc', 'v2.a1.m1.1765540800;']) {
    assert.equal(parseConsent(v, NOW).decided, false, v);
  }
  const old = NOW - (CONSENT_MAX_AGE + 60) * 1000;
  assert.equal(parseConsent(serializeConsent({ analytics: true }, old), NOW).decided, false, '6 aydan eski');
  const almost = NOW - (CONSENT_MAX_AGE - 60) * 1000;
  assert.equal(parseConsent(serializeConsent({ analytics: true }, almost), NOW).decided, true, '6 aydan yeni');
  assert.equal(parseConsent(serializeConsent({ analytics: true }, NOW + 3600_000), NOW).decided, false, 'gelecek tarih');
  assert.ok(CONSENT_MAX_AGE >= 180 * 86400 && CONSENT_MAX_AGE <= 186 * 86400, '~6 ay');
});

test('çerez izni: Cookie dizesinden okuma ve çerez satırı', () => {
  assert.equal(readConsentCookie(`a=1; ${CONSENT_COOKIE}=v2.a0.m0.5; b=2`), 'v2.a0.m0.5');
  assert.equal(readConsentCookie(`x${CONSENT_COOKIE}=v1.a1.5`), '', 'benzer adlı çerez karışmaz');
  assert.equal(readConsentCookie(''), '');
  assert.equal(readConsentCookie(`${CONSENT_COOKIE}=%E0%A4%A`), '', 'bozuk kodlama');
  const line = consentCookieLine({ analytics: true }, { now: NOW });
  assert.match(line, new RegExp(`^${CONSENT_COOKIE}=v2\\.a1\\.m0\\.\\d+; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax; Secure$`));
  assert.doesNotMatch(consentCookieLine({ analytics: false }, { secure: false, now: NOW }), /Secure/);
});

test('çerez izni: kategori izinleri', () => {
  assert.equal(allows(DEFAULT_CONSENT, 'necessary'), true, 'zorunlu her zaman açık');
  assert.equal(allows(DEFAULT_CONSENT, 'analytics'), false);
  assert.equal(allows({ analytics: true, decided: false }, 'analytics'), false, 'karar verilmeden izin yok');
  assert.equal(allows(parseConsent(serializeConsent({ analytics: true }, NOW), NOW), 'analytics'), true);
  assert.equal(allows(parseConsent(serializeConsent({ analytics: false }, NOW), NOW), 'analytics'), false);
  assert.equal(allows(null, 'analytics'), false);
  assert.equal(allows(parseConsent(serializeConsent({ analytics: true }, NOW), NOW), 'marketing'), false, 'analiz onayı pazarlama sayılmaz');
  assert.equal(allows(parseConsent(serializeConsent({ analytics: true }, NOW), NOW), 'reklam'), false, 'bilinmeyen kategori kapalı');
});

test('iletişim: Google Haritalar arama bağlantısı', () => {
  const href = mapsHref('Mansuroğlu Mah. 288 Sokak 31A Bayraklı / İzmir');
  assert.ok(href.startsWith('https://www.google.com/maps/search/?api=1&query='));
  assert.equal(decodeURIComponent(href.split('query=')[1]), 'Mansuroğlu Mah. 288 Sokak 31A Bayraklı / İzmir, Türkiye');
  assert.equal(decodeURIComponent(mapsHref('Bayraklı, İzmir, Türkiye').split('query=')[1]), 'Bayraklı, İzmir, Türkiye');
  assert.equal(mapsHref(''), '');
  assert.equal(waHref('+90 532 171 48 64'), 'https://wa.me/905321714864');
});

test('politika: iade sayfasındaki süreler sözleşme metinleriyle aynı', async () => {
  const { readFile } = await import('node:fs/promises');
  // Sözleşme ve ön bilgilendirme metinlerinin tek kaynağı lib/legal-docs.js.
  const docs = await readFile(new URL('../lib/legal-docs.js', import.meta.url), 'utf8');
  assert.ok(!/\b10 gün\b/.test(docs), 'eski 10 günlük süre kalmamalı');
  // İade kargosu cümlesi tek sabittir (returnCarrierRule; yapay zekâ asistanı da kullanır): iki metnin çıktısında da bulunur.
  const LD = await import('../lib/legal-docs.js');
  for (const html of [LD.preInfoHtml({ seller: {}, payDays: 3 }), LD.contractHtml({ seller: {}, payDays: 3 })]) assert.equal((html.match(/İade kargo ücreti alıcıdan alınmaz/g) || []).length, 1, 'ücretsiz iade kargosu');
  for (const [name, text] of [['sözleşme/ön bilgilendirme', docs]]) {
    assert.ok(text.includes(`teslim aldığı tarihten itibaren ${policy.WITHDRAWAL_DAYS} gün`), `${name}: cayma süresi`);
    assert.ok(text.includes(`${policy.REFUND_DAYS} gün içinde`), `${name}: geri ödeme süresi`);
    assert.ok(text.includes(`bildiriminden itibaren ${policy.RETURN_SEND_DAYS} gün`) || text.includes(`bildirimden itibaren ${policy.RETURN_SEND_DAYS} gün`), `${name}: geri gönderme süresi`);
    assert.ok(text.includes(`${policy.MAX_DELIVERY_DAYS} günü aşamaz`), `${name}: en uzun teslim süresi`);
  }
  assert.equal(policy.SHIP_WITHIN, '1–3 iş günü');
});

test('menü başlıkları ve kısa tarih', async () => {
  const { toDepartments } = await import('../lib/departments.js');
  const { shortStamp } = await import('../lib/format.js');
  const depts = toDepartments([
    { slug: 'tekne-guverte', name: 'Güverte', n: 3 },
    { slug: 'deniz-motoru', name: 'Deniz Motorları', n: 9 },
    { slug: 'yeni-grup', name: 'Yeni', n: 1 },
  ]);
  assert.deepEqual(depts.map((d) => d.key), ['motor', 'guverte', 'diger']);
  assert.equal(depts[0].items[0].slug, 'deniz-motoru');
  const { DEPARTMENTS, DENIZ_GROUPS } = await import('../lib/departments.js');
  const { MARINE_GROUPS } = await import('../lib/sync/marintek-cats.js');
  const listed = DEPARTMENTS.flatMap((d) => d.groups);
  assert.equal(new Set(listed).size, listed.length, 'kategori tek başlıkta');
  assert.deepEqual([...MARINE_GROUPS, ...DENIZ_GROUPS].filter((g) => !listed.includes(g)), [], 'her kategorinin yeri var');
  assert.equal(shortStamp('2026-12-14T18:20:00Z'), '14.12 21:20', 'İstanbul saati, gün.ay saat:dakika');
  assert.equal(shortStamp('2026-01-05T06:07:00Z'), '05.01 09:07');
});

test('görünüm: 14 px altında yazı yok, başlık yazı tipi kendi sunucumuzdan', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /font-size:\s*(?:1[0-3]|[0-9])(?:\.\d+)?px/, 'en küçük yazı 14 px');
  assert.match(css, /font-family:\s*Righteous;\s*src:\s*url\(\/yazi\//);
});

test('görünüm: sayfalardaki tutarlarda sayı ile TL bölünmez', async () => {
  const U = await import('../lib/ui-money.js');
  assert.equal(U.priceText(1597.16), '1.597,16\u00a0TL');
  assert.equal(U.feeText(), '300\u00a0TL');
  assert.match(U.priceNote(990), /\+300\u00a0TL kargo/);
  const S = await import('../lib/shipping.js');
  assert.equal(S.feeText(), '300 TL', 'e-posta/belge metinleri değişmez');
});

test('menü: tek kategorili başlık (Bakım) alt kategorilerini listeler, alt kategorisi yoksa doğrudan bağlantıdır', async () => {
  const { menuDepartments, SOLO_GROUPS } = await import('../lib/departments.js');
  assert.ok(SOLO_GROUPS.includes('tekne-boya-bakim'));
  const cat = { slug: 'tekne-boya-bakim', name: 'Tekne Boya ve Bakım', n: 9 };
  const [b] = menuDepartments([{ ...cat, subs: [{ slug: 'vernik', name: 'Vernik', n: 6 }, { slug: 'kova', name: 'Kova', n: 3 }] }]);
  assert.equal(b.n, 9);
  assert.deepEqual(b.items.map((x) => x.href), ['/kategori/tekne-boya-bakim', '/kategori/tekne-boya-bakim/vernik', '/kategori/tekne-boya-bakim/kova']);
  assert.deepEqual(menuDepartments([cat])[0].items.map((x) => x.href), ['/kategori/tekne-boya-bakim']);
});

test('WhatsApp mesajı: "Merhaba Atalar Marine ekibi! … hakkında bilgi alabilir miyim?"', async () => {
  const { waAsk } = await import('../lib/contact.js');
  assert.equal(waAsk('Vapor'), 'Merhaba Atalar Marine ekibi! Vapor hakkında bilgi alabilir miyim?');
});
