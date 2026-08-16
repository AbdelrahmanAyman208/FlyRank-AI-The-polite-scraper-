/**
 * A9 — The Polite Scraper
 * Entry point: orchestrates the full scraping pipeline.
 */

import { fetchPage, getFetchStats, resetFetchStats } from './fetcher.js';
import { discoverBooks } from './catalogue.js';
import { extractBookDetails } from './extractor.js';
import { normalizeRecord } from './normalizer.js';
import { validateAndStore } from './validator.js';

const BASE_URL = 'https://books.toscrape.com/catalogue/page-1.html';

async function main() {
  console.log('=== A9 — The Polite Scraper ===');
  console.log('Pipeline starting...\n');

  resetFetchStats();

  // ── Stage 1 & 2: Fetch catalogue pages, discover book URLs ───────────
  console.log('── Stage 1–2: Discover books ──');
  const { bookUrls, cataloguePageCount } = await discoverBooks(BASE_URL);

  // ── Stage 3: Extract book details ────────────────────────────────────
  console.log('\n── Stage 3: Extract raw records ──');
  const rawRecords = [];
  for (let i = 0; i < bookUrls.length; i++) {
    const { url, sourcePage } = bookUrls[i];
    console.log(`  Extracting ${i + 1}/${bookUrls.length}: ${url}`);
    const record = await extractBookDetails(url, sourcePage);
    rawRecords.push(record);
  }

  console.log(`\n  detail_pages=${rawRecords.length}`);

  // ── Stage 4: Normalise, validate, store ──────────────────────────────
  console.log('\n── Stage 4: Normalise & Validate ──');
  const cleanRecords = rawRecords.map(normalizeRecord);
  const { validCount, invalidCount } = await validateAndStore(cleanRecords);

  console.log(`  valid_records=${validCount}  invalid_records=${invalidCount}`);

  // ── Summary ──────────────────────────────────────────────────────────
  const fetchStats = getFetchStats();
  console.log('\n── Run summary ──');
  console.log(`  catalogue_pages=${cataloguePageCount}`);
  console.log(`  discovered=${bookUrls.length}  unique_urls=${bookUrls.length}`);
  console.log(`  detail_pages=${rawRecords.length}`);
  console.log(`  valid_records=${validCount}  invalid_records=${invalidCount}`);
  console.log(`  fetches=${fetchStats.fetches}  cache_hits=${fetchStats.cacheHits}`);
  console.log('\nPipeline complete.');
}

main().catch((err) => {
  console.error('Pipeline failed:', err.message);
  process.exit(1);
});
