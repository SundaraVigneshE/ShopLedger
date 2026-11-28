# ShopLedger

## Stack
- Node.js CommonJS app using Express 4 and body-parser; browser UI uses HTML, CSS, and JavaScript.
- Application data is persisted as JSON in `data/db.json` by synchronous `lib/store.js` file operations.
- `config.js` holds shop details, tax/HSN slabs, coupons, inventory settings, and port configuration.

## Module map
- `routes/customers.js` — lists customers and settlements; records Khata settlements.
- `routes/orders.js` — lists, fetches, creates, and cancels orders.
- `routes/products.js` — lists products and active coupons.
- `routes/reports.js` — dashboard and GST reports, pricing preview, and admin export.
- `lib/coupons.js` — normalizes, validates, calculates, and lists coupons.
- `lib/dates.js` — formats today, normalizes date keys, and derives fiscal years.
- `lib/inventory.js` — product lookup, stock checks, reserve/release, and summaries.
- `lib/invoice.js` — computes invoice figures and renders printable HTML.
- `lib/ledger.js` — customer balances, Khata charges/reversals, and settlements.
- `lib/orders.js` — adds, finds, cancels, and filters orders; this ticket may change `list` only.
- `lib/pricing.js` — subtotal, coupon discount, and checkout totals.
- `lib/reports.js` — dashboard summary and GST reconciliation.
- `lib/store.js` — reads/writes `data/db.json` and appends audit entries.
- `lib/tax.js` — resolves GST rates and splits CGST/SGST.

## Commands
- Start the app: `node server.js` (or `npm start`); listens on `PORT` or 3000.
- Run tests: `node --test` (uses Node's built-in test runner; `test/invoice.test.js` exists).
- `npm test` is currently a placeholder that exits with an error.

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
- Order history sorting and date filter are broken, and Khata settlements corrupt customer balances.
- Allowed files: `lib/orders.js` (`list` only), `lib/dates.js`, `lib/ledger.js`, `routes/customers.js`.
