/**
 * src/validator.js — Validate records against the Zod schema and write to disk.
 *
 * Rules:
 *  - Idempotency: read existing books.json, merge with new records, write back.
 *  - Bad records go to errors.json with the reason.
 *  - Result must be exactly 60 unique records.
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { bookSchema } from './schema.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(__dirname, '..', 'output');
const BOOKS_FILE = path.join(OUTPUT_DIR, 'books.json');
const ERRORS_FILE = path.join(OUTPUT_DIR, 'errors.json');

/**
 * Ensures the output directory exists.
 */
async function ensureOutputDir() {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
}

/**
 * Validates a list of normalized records and writes them to disk.
 * Applies idempotency by merging with existing records by product_url.
 *
 * @param {Array<Object>} records - The newly scraped and normalized records
 * @returns {Promise<{validCount: number, invalidCount: number}>}
 */
export async function validateAndStore(records) {
  await ensureOutputDir();

  const goodRecords = new Map(); // product_url -> record
  const badRecords = [];

  // 1. Read existing good records to ensure idempotency (dedup by product_url)
  try {
    const existingData = await fs.readFile(BOOKS_FILE, 'utf-8');
    const existingRecords = JSON.parse(existingData);
    for (const record of existingRecords) {
      goodRecords.set(record.product_url, record);
    }
  } catch {
    // No existing file or invalid JSON, start fresh
  }

  // 2. Validate new records
  for (const record of records) {
    const result = bookSchema.safeParse(record);
    if (result.success) {
      // Overwrite or add the record (dedup)
      goodRecords.set(record.product_url, result.data);
    } else {
      badRecords.push({
        record,
        reason: result.error.errors,
      });
    }
  }

  // 3. Write results to disk
  await fs.writeFile(BOOKS_FILE, JSON.stringify(Array.from(goodRecords.values()), null, 2), 'utf-8');

  // We always overwrite errors.json with the current run's errors
  if (badRecords.length > 0) {
    await fs.writeFile(ERRORS_FILE, JSON.stringify(badRecords, null, 2), 'utf-8');
  }

  return {
    validCount: goodRecords.size,
    invalidCount: badRecords.length,
  };
}
