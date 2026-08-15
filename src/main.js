/**
 * A9 — The Polite Scraper
 * Entry point: orchestrates the full scraping pipeline.
 */

import { fetchPage, getFetchStats, resetFetchStats } from './fetcher.js';

const BASE_URL = 'https://books.toscrape.com/catalogue/page-1.html';

async function main() {
  console.log('=== A9 — The Polite Scraper ===');
  console.log('Pipeline starting...\n');

  resetFetchStats();

  // ── Stage 1: Fetch the first catalogue page ──────────────────────────
  console.log('── Stage 1: Fetch & cache ──');
  const page1 = await fetchPage(BASE_URL, { skipDelay: true });
  console.log(`  Page 1 size: ${page1.size} bytes, from cache: ${page1.fromCache}\n`);

  // ── Summary ──────────────────────────────────────────────────────────
  const fetchStats = getFetchStats();
  console.log('── Run summary ──');
  console.log(`  fetches=${fetchStats.fetches}  cache_hits=${fetchStats.cacheHits}`);
  console.log('\nPipeline complete.');
}

main().catch((err) => {
  console.error('Pipeline failed:', err.message);
  process.exit(1);
});
