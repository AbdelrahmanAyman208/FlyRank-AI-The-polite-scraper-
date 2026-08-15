/**
 * A9 — The Polite Scraper
 * Entry point: orchestrates the full scraping pipeline.
 */

import { fetchPage, getFetchStats, resetFetchStats } from './fetcher.js';
import { discoverBooks } from './catalogue.js';

const BASE_URL = 'https://books.toscrape.com/catalogue/page-1.html';

async function main() {
  console.log('=== A9 — The Polite Scraper ===');
  console.log('Pipeline starting...\n');

  resetFetchStats();

  // ── Stage 1 & 2: Fetch catalogue pages, discover book URLs ───────────
  console.log('── Stage 1–2: Discover books ──');
  const { bookUrls, cataloguePageCount } = await discoverBooks(BASE_URL);

  // ── Summary ──────────────────────────────────────────────────────────
  const fetchStats = getFetchStats();
  console.log('\n── Run summary ──');
  console.log(`  catalogue_pages=${cataloguePageCount}`);
  console.log(`  discovered=${bookUrls.length}  unique_urls=${bookUrls.length}`);
  console.log(`  fetches=${fetchStats.fetches}  cache_hits=${fetchStats.cacheHits}`);
  console.log('\nPipeline complete.');
}

main().catch((err) => {
  console.error('Pipeline failed:', err.message);
  process.exit(1);
});
