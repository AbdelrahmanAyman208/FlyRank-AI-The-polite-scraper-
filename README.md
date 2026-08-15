# A9 — The Polite Scraper

> **FlyRank Internship · Backend Track · Week 5**

A small, polite scraping pipeline that downloads the first three catalogue pages of [Books to Scrape](https://books.toscrape.com), visits all 60 book detail pages, turns messy HTML into clean, schema-validated JSON records, survives broken pages without crashing, and ends every run with an honest report.

---

## Target Classification

| Field | Value |
|---|---|
| **Site** | [Books to Scrape](https://books.toscrape.com) — `books.toscrape.com` |
| **What it is** | A fictional bookstore sandbox built by [Zyte](https://www.zyte.com/) for practising web scraping. The site's own description: *"A fictional bookstore that desperately wants to be scraped. It's a safe place for beginners learning web scraping and for developers validating their scraping technologies."* |
| **Scope** | First **3 catalogue pages** only (pages 1–3), yielding exactly **60 book detail pages** |
| **Data collected** | 8 raw fields per book: `title`, `product_url`, `price_text`, `availability_text`, `rating_text`, `description`, `source_page`, `fetched_at` — plus normalized `price_gbp` and `rating` |
| **robots.txt result** | `https://books.toscrape.com/robots.txt` returns **HTTP 404** — no robots file found. A missing robots.txt is not permission; it is just a missing file. However, the site is an explicit sandbox built for scraping practice. |
| **Why appropriate** | The site explicitly invites scraping. We limit to 3 pages (60 books out of 1,000), add ≥500 ms delays, use an honest user-agent, cache every page, and never re-fetch during development. |

> **I will not reuse this code on another site without checking its rules and terms first.**

---

## Quick Start

```bash
# 1. Clone the repo
git clone https://github.com/<your-username>/polite-scraper-a9.git
cd polite-scraper-a9/scraper

# 2. Install dependencies
npm install

# 3. Run the scraper
npm start
```

One command, produces `output/books.json` + `output/run-report.json` in under 5 minutes.

---

## Lane & Tech Stack

| Concern | Tool |
|---|---|
| Runtime | Node.js 20+ |
| HTTP | Built-in `fetch` (no external HTTP library) |
| HTML parser | [Cheerio](https://cheerio.js.org/) |
| Schema validator | [Zod](https://zod.dev/) |
| Output | Built-in `fs/promises` → JSON files |

---

## Politeness Rules

This scraper follows these rules on every request:

1. **Honest User-Agent**: `FlyRankInternshipA9/1.0 (+https://github.com/<your-username>/polite-scraper-a9)` — any site owner who sees this in their logs can find out who we are.
2. **Delay**: ≥500 ms between real HTTP requests to the site. Cached reads have no delay.
3. **Timeout**: Every request gives up after 10 seconds — we never wait forever.
4. **Cache**: Every fetched HTML page is saved to `cache/`. During development, the script reads the cache instead of hitting the site again. Restart 50 times — the site feels it once.
5. **Status check**: Only `200` means "here is your page." Anything else is logged and skipped.
6. **Scope limit**: Only the first 3 catalogue pages. We never crawl the entire site.

---

## Record Schema

Each validated book record in `output/books.json` has this shape:

| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | ✅ | Book title from the `<h1>` tag |
| `product_url` | `string (URL)` | ✅ | Absolute canonical URL of the book page |
| `price_text` | `string` | ✅ | Raw price as scraped, e.g. `"£51.77"` |
| `price_gbp` | `number` | ✅ | Cleaned price as a number, e.g. `51.77` |
| `availability_text` | `string` | ✅ | Raw availability text |
| `rating_text` | `string` | ✅ | Rating as a word, e.g. `"Three"` |
| `rating` | `number (1–5)` | ✅ | Rating as an integer |
| `description` | `string \| null` | ❌ | Book description; `null` if missing (never invented) |
| `source_page` | `string (URL)` | ✅ | Which catalogue page this book was discovered on |
| `fetched_at` | `string (ISO 8601)` | ✅ | When the detail page was fetched |

---

## How It Works

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ Classify │ →  │  Fetch   │ →  │ Extract  │ →  │Normalize │ →  │ Validate │ →  │  Report  │
│ (Stage 0)│    │(Stage 1-2│    │(Stage 3) │    │(Stage 4) │    │(Stage 4) │    │(Stage 5) │
└──────────┘    └──────────┘    └──────────┘    └──────────┘    └──────────┘    └──────────┘
     ↓               ↓               ↓               ↓               ↓               ↓
  README.md      cache/*.html    raw records     clean values   books.json    run-report.json
                                                                errors.json
```

---

## Why No Browser?

The data on Books to Scrape is already present in the HTML the server sends — it does not require JavaScript to render. A headless browser (like Playwright) would add startup time, memory overhead, and complexity for zero benefit. Plain HTTP `fetch` + Cheerio is the right tool for this job.

---

## Ethics Note

- **Use an official API when one exists** — scraping is a last resort, not a first choice.
- **Never bypass logins, paywalls, or blocks** — if a site says no, respect it.
- **Collect only what you need** — we take 60 books from a 1,000-book sandbox, and only the fields we defined.
- **Be a polite guest** — identify yourself, go slowly, cache aggressively.

---

## Limitations

- **No JavaScript rendering**: If the target site ever switches to client-side rendering, this scraper will not work. (It doesn't need to — the data is in the HTML.)
- **Single retry only**: On server errors (5xx) or timeouts, we retry once. Production systems should use exponential backoff with jitter.
- **No proxy rotation**: Not needed for a sandbox, but real-world scraping at scale often requires it.

---

## Sample Run Report

```json
{
  "started_at": "2026-08-15T23:00:00.000Z",
  "duration_seconds": 45.2,
  "catalogue_pages_fetched": 3,
  "book_pages_fetched": 60,
  "cache_hits": 63,
  "valid_records": 60,
  "invalid_records": 0,
  "failed_pages": 0,
  "failed_urls": []
}
```

*(This will be replaced with a real report after the first successful run.)*

---

## License

MIT
