/**
 * src/reporter.js — Writes the final run report with honest metrics.
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORT_FILE = path.join(__dirname, '..', 'output', 'run-report.json');

/**
 * Builds and writes the run report.
 *
 * @param {Object} metrics
 * @param {string} metrics.started_at
 * @param {number} metrics.duration_seconds
 * @param {number} metrics.catalogue_pages_fetched
 * @param {number} metrics.book_pages_fetched
 * @param {number} metrics.cache_hits
 * @param {number} metrics.valid_records
 * @param {number} metrics.invalid_records
 * @param {number} metrics.failed_pages
 * @param {Array<string>} metrics.failed_urls
 */
export async function writeReport(metrics) {
  await fs.mkdir(path.dirname(REPORT_FILE), { recursive: true });
  await fs.writeFile(REPORT_FILE, JSON.stringify(metrics, null, 2), 'utf-8');
  console.log(`\n  Report written to output/run-report.json`);
}
