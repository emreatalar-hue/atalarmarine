// Sunucu açılışında bir kez çalışır (Next.js). Arama ve yapay zekâ tarayıcısı sayacını başlatır; başlatılamazsa site yine açılır.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    try {
      const { startCrawlerLog } = await import('./lib/tarayici.js');
      await startCrawlerLog();
    } catch (err) {
      console.error('[tarayici]', err.message);
    }
  }
}
