/**
 * src/normalizer.js — Clean raw extracted strings into typed values.
 *
 * Rules:
 *  - Keep raw strings alongside clean values
 *  - Convert price text to a numeric GBP value
 *  - Convert word ratings to integer ratings
 */

const RATING_WORDS = {
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
};

/**
 * Normalises a raw record into a clean record ready for validation.
 *
 * @param {Object} rawRecord
 * @returns {Object} normalized record
 */
export function normalizeRecord(rawRecord) {
  // Strip non-numeric characters (like '£') and parse to float
  const price_gbp = rawRecord.price_text
    ? parseFloat(rawRecord.price_text.replace(/[^0-9.]/g, ''))
    : NaN;

  // Convert "Three" to 3
  const rating = rawRecord.rating_text ? RATING_WORDS[rawRecord.rating_text] || 0 : 0;

  return {
    ...rawRecord,
    price_gbp,
    rating,
  };
}
