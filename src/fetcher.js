/**
 * src/fetcher.js — Polite fetch with caching, timeout, and user-agent.
 *
 * Rules:
 *  - User-Agent identifies us honestly
 *  - 10-second timeout via AbortController
 *  - Only HTTP 200 is treated as success
 *  - HTML is cached to disk; subsequent calls read the cache
 *  - Prints FETCH or CACHE HIT + response size (never the full HTML)
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, '..', 'cache');

const USER_AGENT = 'FlyRankInternshipA9/1.0 (+https://github.com/flyrank-intern/polite-scraper-a9)';
const TIMEOUT_MS = 10_000;
const DELAY_MS = 500;

// Track stats for the run report
const stats = {
  fetches: 0,
  cacheHits: 0,
};

/**
 * Returns a safe filename for a URL — used as the cache key.
 * e.g. "https://books.toscrape.com/catalogue/page-2.html" → "catalogue--page-2.html"
 */
function urlToCacheFilename(url) {
  const u = new URL(url);
  // Remove leading slash and replace slashes with double dashes
  const safePath = u.pathname
    .replace(/^\//, '')
    .replace(/\//g, '--');
  return safePath || 'index.html';
}

/**
 * Ensures the cache directory exists.
 */
async function ensureCacheDir() {
  await fs.mkdir(CACHE_DIR, { recursive: true });
}

/**
 * Fetches a URL politely, or reads from cache if available.
 *
 * @param {string} url - The URL to fetch
 * @param {object} [options] - Options
 * @param {boolean} [options.skipDelay=false] - Skip the politeness delay (for the first request)
 * @returns {Promise<{html: string, fromCache: boolean, size: number}>}
 */
export async function fetchPage(url, options = {}) {
  await ensureCacheDir();

  const cacheFile = path.join(CACHE_DIR, urlToCacheFilename(url));

  // Try the cache first
  try {
    const cached = await fs.readFile(cacheFile, 'utf-8');
    stats.cacheHits++;
    const size = Buffer.byteLength(cached, 'utf-8');
    console.log(`  CACHE HIT  ${url}  (${size} bytes)`);
    return { html: cached, fromCache: true, size };
  } catch {
    // Cache miss — fetch from the network
  }

  // Politeness delay before real requests
  if (!options.skipDelay) {
    await sleep(DELAY_MS);
  }

  // Fetch with timeout
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });

    if (response.status !== 200) {
      const error = new Error(`HTTP ${response.status} for ${url}`);
      error.statusCode = response.status;
      throw error;
    }

    const html = await response.text();
    const size = Buffer.byteLength(html, 'utf-8');

    // Save to cache
    await fs.writeFile(cacheFile, html, 'utf-8');

    stats.fetches++;
    console.log(`  FETCH      ${url}  (${size} bytes)`);
    return { html, fromCache: false, size };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Returns the current fetch stats (for the run report).
 */
export function getFetchStats() {
  return { ...stats };
}

/**
 * Resets stats for a new run.
 */
export function resetFetchStats() {
  stats.fetches = 0;
  stats.cacheHits = 0;
}

/**
 * Sleep for a given number of milliseconds.
 */
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
