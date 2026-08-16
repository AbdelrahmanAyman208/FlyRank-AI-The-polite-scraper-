/**
 * src/extractor.js — Extract 8 raw fields from a book detail page.
 *
 * Rules:
 *  - Target selectors scoped to `article.product_page`
 *  - Return null for missing description, never invent text
 *  - Keep `source_page` and `fetched_at` for provenance
 */

import * as cheerio from 'cheerio';
import { fetchPage } from './fetcher.js';

/**
 * Extracts raw data from a single book detail page.
 *
 * @param {string} url - The URL of the book detail page
 * @param {string} sourcePage - The catalogue page where this book was found
 * @returns {Promise<Object>} The raw extracted record
 */
export async function extractBookDetails(url, sourcePage) {
  const { html } = await fetchPage(url);
  const $ = cheerio.load(html);

  const productArea = $('article.product_page');

  const title = productArea.find('h1').text().trim();
  const price_text = productArea.find('p.price_color').text().trim();
  const availability_text = productArea.find('p.availability').text().trim();

  // Rating is a class name on p.star-rating, e.g. "star-rating Three"
  let rating_text = null;
  const ratingElement = productArea.find('p.star-rating');
  if (ratingElement.length > 0) {
    const classAttr = ratingElement.attr('class') || '';
    // e.g. "star-rating Three" -> "Three"
    const match = classAttr.match(/star-rating\s+([a-zA-Z]+)/);
    if (match && match[1]) {
      rating_text = match[1];
    }
  }

  let description = null;
  // The description is the p tag immediately following #product_description
  const descElement = productArea.find('#product_description + p');
  if (descElement.length > 0) {
    description = descElement.text().trim() || null;
  }

  return {
    title,
    product_url: url,
    price_text,
    availability_text,
    rating_text,
    description,
    source_page: sourcePage,
    fetched_at: new Date().toISOString(),
  };
}
