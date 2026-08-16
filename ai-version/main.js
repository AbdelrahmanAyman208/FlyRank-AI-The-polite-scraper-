import fs from 'fs/promises';
import path from 'path';
import * as cheerio from 'cheerio';
import { bookSchema } from './schema.js';

const CACHE_DIR = path.resolve('cache');
const OUTPUT_DIR = path.resolve('output');
const BOOKS_FILE = path.join(OUTPUT_DIR, 'books.json');
const ERRORS_FILE = path.join(OUTPUT_DIR, 'errors.json');
const REPORT_FILE = path.join(OUTPUT_DIR, 'run-report.json');

const USER_AGENT = 'FlyRankInternshipA9/1.0 (+https://github.com/flyrank-intern/polite-scraper-a9)';

const stats = {
  started_at: new Date().toISOString(),
  catalogue_pages_fetched: 0,
  book_pages_fetched: 0,
  cache_hits: 0,
  valid_records: 0,
  invalid_records: 0,
  failed_pages: 0,
  failed_urls: []
};

async function initDirs() {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
}

function getCachePath(url) {
  const safeName = url.replace(/[^a-zA-Z0-9]/g, '_') + '.html';
  return path.join(CACHE_DIR, safeName);
}

async function fetchWithRetry(url, isCatalogue = false) {
  const cachePath = getCachePath(url);
  try {
    const cached = await fs.readFile(cachePath, 'utf8');
    stats.cache_hits++;
    return cached;
  } catch (e) {}

  await new Promise(r => setTimeout(r, 500));

  let attempts = 0;
  while (attempts < 2) {
    attempts++;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.status === 404 || res.status === 403) {
        console.log(`Skipping ${res.status} for ${url}`);
        stats.failed_pages++;
        stats.failed_urls.push(url);
        return null;
      }

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const html = await res.text();
      await fs.writeFile(cachePath, html);
      
      if (isCatalogue) stats.catalogue_pages_fetched++;
      else stats.book_pages_fetched++;
      
      return html;
    } catch (err) {
      if (attempts === 2) {
        stats.failed_pages++;
        stats.failed_urls.push(url);
        return null;
      }
      console.log(`Error ${err.message}. Retrying in 2s...`);
      await new Promise(r => setTimeout(r, 2000));
    }
  }
}

const RATING_MAP = { 'One': 1, 'Two': 2, 'Three': 3, 'Four': 4, 'Five': 5 };

async function scrapeBook(url, source_page) {
  const html = await fetchWithRetry(url);
  if (!html) return null;

  const $ = cheerio.load(html);
  const title = $('h1').text().trim();
  const price_text = $('p.price_color').text().trim();
  const availability_text = $('p.availability').text().trim();
  
  let rating_text = '';
  const starClass = $('p.star-rating').attr('class');
  if (starClass) {
    rating_text = starClass.replace('star-rating', '').trim();
  }
  
  let description = $('#product_description').next('p').text().trim() || null;

  const price_gbp = parseFloat(price_text.replace(/[^0-9.]/g, ''));
  const rating = RATING_MAP[rating_text] || 0;

  return {
    title, product_url: url, price_text, price_gbp, availability_text,
    rating_text, rating, description, source_page, fetched_at: new Date().toISOString()
  };
}

async function main() {
  await initDirs();

  let nextUrl = 'https://books.toscrape.com/catalogue/page-1.html';
  let pagesDone = 0;
  const bookLinks = [];

  while (nextUrl && pagesDone < 3) {
    const html = await fetchWithRetry(nextUrl, true);
    if (!html) break;

    const $ = cheerio.load(html);
    $('article.product_pod h3 a').each((i, el) => {
      bookLinks.push({
        url: new URL($(el).attr('href'), nextUrl).href,
        source: nextUrl
      });
    });

    const nextHref = $('li.next a').attr('href');
    if (nextHref) {
      nextUrl = new URL(nextHref, nextUrl).href;
      pagesDone++;
    } else {
      break;
    }
  }

  const rawRecords = [];
  for (const {url, source} of bookLinks) {
    const record = await scrapeBook(url, source);
    if (record) rawRecords.push(record);
  }

  let existing = [];
  try {
    const data = await fs.readFile(BOOKS_FILE, 'utf8');
    existing = JSON.parse(data);
  } catch(e) {}

  const map = new Map();
  for (const r of existing) map.set(r.product_url, r);

  const errors = [];
  for (const r of rawRecords) {
    const res = bookSchema.safeParse(r);
    if (res.success) {
      map.set(r.product_url, r);
      stats.valid_records++;
    } else {
      errors.push({ record: r, reason: res.error });
      stats.invalid_records++;
    }
  }

  await fs.writeFile(BOOKS_FILE, JSON.stringify(Array.from(map.values()), null, 2));
  if (errors.length > 0) {
    await fs.writeFile(ERRORS_FILE, JSON.stringify(errors, null, 2));
  }

  stats.duration_seconds = (Date.now() - new Date(stats.started_at).getTime()) / 1000;
  await fs.writeFile(REPORT_FILE, JSON.stringify(stats, null, 2));
  console.log('Done!');
}

main();
