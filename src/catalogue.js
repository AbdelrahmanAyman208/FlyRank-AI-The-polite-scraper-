/**
 * src/catalogue.js — Discover book URLs from the first 3 catalogue pages.
 *
 * Follows the site's own "next" link — never hardcodes page URLs.
 * Resolves relative URLs with `new URL()` — never by gluing strings.
 * Deduplicates with a Set.
 */

import * as cheerio from 'cheerio';
import { fetchPage } from './fetcher.js';

const MAX_PAGES = 3;

/**
 * Crawls up to MAX_PAGES catalogue pages, collecting all book detail URLs.
 *
 * @param {string} startUrl - URL of the first catalogue page
 * @returns {Promise<{bookUrls: Array<{url: string, sourcePage: string}>, cataloguePageCount: number}>}
 */
export async function discoverBooks(startUrl) {
  const seenUrls = new Set();
  const bookEntries = []; // { url, sourcePage }
  let currentUrl = startUrl;
  let pageCount = 0;

  while (currentUrl && pageCount < MAX_PAGES) {
    pageCount++;
    console.log(`\n  Catalogue page ${pageCount}: ${currentUrl}`);

    const { html } = await fetchPage(currentUrl, { skipDelay: pageCount === 1 });
    const $ = cheerio.load(html);

    // Extract book links from the product pods
    $('article.product_pod h3 a').each((_i, el) => {
      const href = $(el).attr('href');
      if (!href) return;

      // Resolve relative URL using the current page URL as base
      const absoluteUrl = new URL(href, currentUrl).href;

      if (!seenUrls.has(absoluteUrl)) {
        seenUrls.add(absoluteUrl);
        bookEntries.push({ url: absoluteUrl, sourcePage: currentUrl });
      }
    });

    // Follow the "next" link — let the site tell us the next page
    const nextLink = $('li.next a').attr('href');
    if (nextLink && pageCount < MAX_PAGES) {
      currentUrl = new URL(nextLink, currentUrl).href;
    } else {
      currentUrl = null;
    }
  }

  console.log(`\n  catalogue_pages=${pageCount}  discovered=${bookEntries.length}  unique_urls=${seenUrls.size}`);

  return {
    bookUrls: bookEntries,
    cataloguePageCount: pageCount,
  };
}
