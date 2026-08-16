/**
 * A9 — The Polite Scraper
 * Entry point: orchestrates the full scraping pipeline.
 */

import { fetchPage, getFetchStats, resetFetchStats, sleep } from './fetcher.js';
import { discoverBooks } from './catalogue.js';
import { extractBookDetails } from './extractor.js';
import { normalizeRecord } from './normalizer.js';
import { validateAndStore } from './validator.js';
import { writeReport } from './reporter.js';

const BASE_URL = 'https://books.toscrape.com/catalogue/page-1.html';

async function main() {
  const startedAt = new Date();
  console.log('=== A9 — The Polite Scraper ===');
  console.log('Pipeline starting...\n');

  resetFetchStats();

  // ── Stage 1 & 2: Fetch catalogue pages, discover book URLs ───────────
  console.log('── Stage 1–2: Discover books ──');
  const { bookUrls, cataloguePageCount } = await discoverBooks(BASE_URL);

  // ── Stage 5: Inject fake URL to prove failure survival ───────────────
  bookUrls.push({ url: 'https://books.toscrape.com/fake-book', sourcePage: BASE_URL });
  
  // ── Stage 3 & 5: Extract book details with error handling ────────────
  console.log('\n── Stage 3: Extract raw records ──');
  const rawRecords = [];
  const failedUrls = [];

  for (let i = 0; i < bookUrls.length; i++) {
    const { url, sourcePage } = bookUrls[i];
    console.log(`  Extracting ${i + 1}/${bookUrls.length}: ${url}`);
    
    let success = false;
    let attempts = 0;
    
    while (!success && attempts < 2) {
      attempts++;
      try {
        const record = await extractBookDetails(url, sourcePage);
        rawRecords.push(record);
        success = true;
      } catch (err) {
        const status = err.statusCode;
        
        if (status === 404 || status === 403) {
          console.log(`  [SKIP] ${status} for ${url}`);
          failedUrls.push(url);
          break; // Skip, don't retry
        }
        
        if (attempts < 2) {
          console.log(`  [RETRY] Error on ${url} (${err.message}). Retrying in 2s...`);
          await sleep(2000);
        } else {
          console.log(`  [FAIL] Failed ${url} after 2 attempts: ${err.message}`);
          failedUrls.push(url);
        }
      }
    }
  }

  console.log(`\n  detail_pages=${rawRecords.length}`);

  // ── Stage 4: Normalise, validate, store ──────────────────────────────
  console.log('\n── Stage 4: Normalise & Validate ──');
  const cleanRecords = rawRecords.map(normalizeRecord);
  const { validCount, invalidCount } = await validateAndStore(cleanRecords);

  console.log(`  valid_records=${validCount}  invalid_records=${invalidCount}`);

  // ── Stage 5: Report the run ──────────────────────────────────────────
  const fetchStats = getFetchStats();
  const durationSeconds = (Date.now() - startedAt.getTime()) / 1000;
  
  const report = {
    started_at: startedAt.toISOString(),
    duration_seconds: parseFloat(durationSeconds.toFixed(1)),
    catalogue_pages_fetched: cataloguePageCount,
    book_pages_fetched: bookUrls.length,
    cache_hits: fetchStats.cacheHits,
    valid_records: validCount,
    invalid_records: invalidCount,
    failed_pages: failedUrls.length,
    failed_urls: failedUrls
  };
  
  await writeReport(report);

  // ── Summary ──────────────────────────────────────────────────────────
  console.log('\n── Run summary ──');
  console.log(`  catalogue_pages=${cataloguePageCount}`);
  console.log(`  discovered=${bookUrls.length - 1}  unique_urls=${bookUrls.length - 1}`); // -1 for fake URL
  console.log(`  detail_pages=${rawRecords.length}`);
  console.log(`  valid_records=${validCount}  invalid_records=${invalidCount}`);
  console.log(`  failed_pages=${failedUrls.length}`);
  console.log(`  fetches=${fetchStats.fetches}  cache_hits=${fetchStats.cacheHits}`);
  console.log('\nPipeline complete.');
}

main().catch((err) => {
  console.error('Pipeline failed:', err.message);
  process.exit(1);
});
