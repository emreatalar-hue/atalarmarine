// Kapak afişlerinin stok durumu ve afiş adayları (günlük afiş görevi okur; CLAUDE.md "Stokta kalmayan afiş").
// Yalnız sitede zaten görünen bilgiler ve sıra döner; görüntülenme sayısı verilmez.
import { NextResponse } from 'next/server';
import { heroProducts } from '@/lib/home.js';
import { memLimiter } from '@/lib/mem-limit.js';
import { clientIp } from '@/lib/ip.js';
import { topViewed, VIEW_DAYS } from '@/lib/sayac.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const allow = memLimiter({ limit: 20, windowMs: 60_000 });

export async function GET(request) {
  const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
  if (!allow(clientIp(request.headers) || '-')) return NextResponse.json({ error: 'rate' }, { status: 429, headers });
  try {
    const [hero, top] = await Promise.all([heroProducts(), topViewed()]);
    return NextResponse.json({
      afisler: Object.entries(hero).map(([key, p]) => ({ key, stokta: Boolean(p?.price > 0), adres: p ? `/urun/${p.slug}` : null })),
      enCokBakilan: { gun: VIEW_DAYS, yeterliVeri: top.enough, urunler: top.items.map((p) => ({ kod: p.sku, ad: p.name, marka: p.brand, kategori: `/kategori/${p.group_slug}/${p.subgroup}`, adres: `/urun/${p.slug}` })) },
    }, { headers });
  } catch (err) {
    console.error('[kapak]', err.message);
    return NextResponse.json({ error: 'server' }, { status: 500, headers });
  }
}
