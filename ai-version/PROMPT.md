# AI Tool Used: Claude Opus 4.6
# Date: 2026-08-16

Write a complete Node.js scraping pipeline to scrape books from the Books to Scrape sandbox (books.toscrape.com). You must follow these exact rules:

1. Target: The start URL is https://books.toscrape.com/catalogue/page-1.html. You must only scrape the first 3 catalogue pages. Follow the "next" link on the page to find the next catalogue pages (do not hardcode the URLs). Collect all book detail URLs from these 3 pages.
2. Fields: For each book detail page, extract these 8 raw string fields exactly as they appear on the page: `title`, `product_url`, `price_text`, `availability_text`, `rating_text`, `description`, `source_page` (the catalogue page where this book was found), and `fetched_at` (the current ISO timestamp). If the description is missing, set it to `null`.
3. Normalization: Normalize `price_text` into a numeric float field called `price_gbp`. Normalize `rating_text` into an integer field called `rating` (e.g. "Three" -> 3). Keep both the raw and normalized fields in the final record.
4. Politeness: Use this exact User-Agent string: "FlyRankInternshipA9/1.0 (+https://github.com/flyrank-intern/polite-scraper-a9)". Delay at least 500ms between each HTTP request. Add a 10 second timeout to every request.
5. Caching: Save every fetched HTML page to a `cache/` directory. On subsequent runs, if the file exists in the cache, read from the cache instead of making an HTTP request.
6. Validation: Use Zod to validate the clean records. Required fields are title, product_url, price_text, price_gbp, availability_text, rating_text, rating, source_page, fetched_at. Description is nullable.
7. Output & Idempotency: Save valid records to `output/books.json` and bad records (with validation error reasons) to `output/errors.json`. The run must be idempotent: read `books.json` first, and merge the new records using `product_url` to deduplicate, so running it twice produces exactly 60 records, not 120.
8. Failure handling: If a request times out or returns a 5xx server error, wait 2 seconds and retry exactly once. If it returns 404 or 403, log it and skip it entirely (do not retry).
9. Run report: After the run completes, write a `output/run-report.json` containing: `started_at`, `duration_seconds`, `catalogue_pages_fetched`, `book_pages_fetched`, `cache_hits`, `valid_records`, `invalid_records`, `failed_pages`, and `failed_urls` (an array of URLs that failed).
10. Tech Stack: Node.js 20+, use the built-in `fetch` for HTTP requests, `cheerio` for HTML parsing, and `zod` for validation. Do not use external HTTP libraries like axios or node-fetch.
