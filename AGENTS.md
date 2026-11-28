# ShopLedger

## Stack
- Node.js CommonJS application using Express 4 and body-parser.
- Browser UI uses HTML, CSS, and JavaScript in `public/`.
- Application state is stored as JSON in `data/db.json` through synchronous file operations in `lib/store.js`.
- `config.js` contains the shop, tax, coupon, inventory, admin key, and port settings.

## Module map
- `routes/customers.js` — customer listing and Khata settlements.
- `routes/orders.js` — order listing, lookup, creation, and cancellation.
- `routes/products.js` — product and active coupon listing.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export.
- `lib/coupons.js` — coupon normalization, lookup, validation, discounts, and active listing.
- `lib/dates.js` — today string, date-key normalization/sorting, and fiscal year.
- `lib/inventory.js` — product lookup, sellable stock, stock checks, deductions, releases, and summary.
- `lib/invoice.js` — invoice figure calculation and printable HTML rendering.
- `lib/ledger.js` — customer balances, Khata charges/reversals, and settlements.
- `lib/orders.js` — order add, lookup, cancellation, and filtered listing.
- `lib/pricing.js` — subtotal, discount, and checkout totals.
- `lib/reports.js` — dashboard summary and GST reconciliation.
- `lib/store.js` — JSON database read/write and audit log append.
- `lib/tax.js` — item GST rate lookup and CGST/SGST split.

## Commands
- Start the app: `node server.js` (or `npm start`).
- Run tests: `node --test`.

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; they use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
- Cannot sell the last sellable unit in stock, and cancelling an order never restores stock.
- Allowed files: `lib/inventory.js`, and `lib/orders.js` (`cancel` only).
