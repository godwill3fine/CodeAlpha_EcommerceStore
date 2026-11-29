# CircuitLine: CodeAlpha Ecommerce Store

CircuitLine is a small full-stack online store for electronics. Customers can browse products, create an account, fill a cart, check out with a shipping address and review their past orders. It was built as the CodeAlpha e-commerce project with **Node.js, Express, TypeScript and PostgreSQL**, with a plain HTML, CSS and JavaScript front end served by the same Express app.

> **No payment is taken.** Checkout creates an order and reduces stock, but no payment gateway is integrated. This was a deliberate scope decision.

## Contents

1. [Features](#features)
2. [Screenshots](#screenshots)
3. [Tech stack](#tech-stack)
4. [Running the project](#running-the-project)
5. [npm scripts](#npm-scripts)
6. [Troubleshooting](#troubleshooting)
7. [Project structure](#project-structure)
8. [Database design](#database-design)
9. [API reference](#api-reference)
10. [Security decisions](#security-decisions)
11. [Front end](#front-end)
12. [Testing](#testing)
13. [Known limitations and future work](#known-limitations-and-future-work)
14. [Project documents](#project-documents)
15. [Challenges and resolutions](#challenges-and-resolutions)

---

## Features

- **Catalogue and product pages** with a search form, prices and live stock levels.
- **Accounts**: register, log in, log out. Passwords are hashed with Argon2id and the session lives in an HttpOnly cookie.
- **Server-side cart** that belongs to the logged-in customer and survives across devices and browsers.
- **Checkout** with a shipping address. The server reads the cart, prices and stock from the database, creates the order and its items, reduces stock and empties the cart in one transaction.
- **Order history**: a list of past orders and a detail page for each one, with prices as they were when the order was placed.
- **Responsive layout** that works from phone width up to desktop.

## Screenshots

| Shop | Product details |
| ----- | ----- |
| ![Shop page](docs/figures/shop.png) | ![Product details page](docs/figures/product-detail.png) |

| Cart panel | Checkout form |
| ----- | ----- |
| ![Cart panel](docs/figures/cart.png) | ![Checkout form](docs/figures/checkout-form.png) |

| Order confirmation | My orders |
| ----- | ----- |
| ![Order confirmation](docs/figures/order-confirmation.png) | ![My orders page](docs/figures/orders.png) |

## Tech stack

| Area | Choice |
| ----- | ----- |
| Runtime | Node.js 22 |
| Language | TypeScript (run with `tsx` in development, compiled with `tsc` for production) |
| Web framework | Express 5 |
| Database | PostgreSQL (developed on 18.6) through the `pg` driver, with plain SQL and no ORM |
| Password hashing | `argon2` (Argon2id) |
| Sessions | `jsonwebtoken` (signed JWT in an HttpOnly cookie) and `cookie-parser` |
| Other | `cors`, `dotenv` |
| Front end | Static HTML, CSS and vanilla JavaScript in `public/` |

---

## Running the project

These steps assume a fresh machine. Commands work in PowerShell, Command Prompt, macOS and Linux shells unless a note says otherwise.

### 1. Prerequisites

| Tool | Version | Check with |
| ----- | ----- | ----- |
| Node.js | Node 22 recommended (the version it was developed on) | `node -v` |
| npm | Installed with Node.js | `npm -v` |
| PostgreSQL | A recent version (developed on 18) | `psql --version` |
| Git | Any recent version | `git --version` |

PostgreSQL must be running and you need the password for a database user that can create databases (the examples use the default `postgres` user).

### 2. Get the code and install dependencies

```bash
git clone https://github.com/godwill3fine/CodeAlpha_EcommerceStore.git
cd CodeAlpha_EcommerceStore
npm install
```

`npm install` also builds the native `argon2` package. It ships prebuilt binaries for common systems, so no compiler is normally needed.

### 3. Create the database

The project expects an empty database. The name `ecommerce_store` matches the default in the example below.

```bash
psql -U postgres -c "CREATE DATABASE ecommerce_store;"
```

If `psql` asks for a password, enter the password you set for the `postgres` user when installing PostgreSQL.

### 4. Create the `.env` file

The `.env` file holds settings and secrets, so it is **not** stored in the repository. Create a file named `.env` in the project root (next to `package.json`) with this content:

```dotenv
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_NAME=ecommerce_store

JWT_SECRET=paste_a_long_random_value_here
```

| Variable | Meaning |
| ----- | ----- |
| `PORT` | Port the web server listens on |
| `NODE_ENV` | `development` for local use. See the note on `production` below |
| `DB_HOST`, `DB_PORT` | Where PostgreSQL is running |
| `DB_USER`, `DB_PASSWORD` | PostgreSQL login |
| `DB_NAME` | Database created in step 3 |
| `JWT_SECRET` | Secret used to sign login tokens. **Must be at least 32 characters**; the server refuses to start otherwise |

Generate a suitable `JWT_SECRET` with Node (this works in any shell) and paste the output into `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> **About `NODE_ENV=production`:** in production mode the login cookie is marked `Secure`, so the browser only keeps it over HTTPS. For a local run or a demo on `http://localhost`, leave `NODE_ENV=development`.

### 5. Create the tables

```bash
npm run migrate
```

This applies the SQL files in `database/migrations/` in order and records each one in a `schema_migrations` table. Running it again is safe and does nothing once everything is applied.

### 6. Load the sample products

```bash
npm run seed
```

This inserts ten starter products. It can be run again without creating duplicates.

### 7. Start the server

For development (restarts when files change):

```bash
npm run dev
```

For a production-style run (compile first, then start the compiled code):

```bash
npm run build
npm start
```

When the server is up, open **<http://localhost:3000>** (or the port you set in `.env`).

### 8. Try it out

1. Open the shop and browse the products.
2. Choose **Log in**, then follow the link to create an account at `/register.html`.
3. Add products to the cart and open the cart panel.
4. Check out with a shipping address. You will see a confirmation, and the order appears under **My orders**.

Adding to the cart and checking out require an account, so an anonymous visitor is sent to the login page when they try.

### Starting over with a clean database

```bash
npm run migrate:down    # undoes the most recent migration; repeat to undo more
```

`migrate:down` undoes **one** migration per run and refuses to run when `NODE_ENV=production`. To rebuild everything from zero, you can also drop and recreate the database (`DROP DATABASE ecommerce_store;` then step 3) and run steps 5 and 6 again.

---

## npm scripts

| Script | What it does |
| ----- | ----- |
| `npm run dev` | Starts the server with `tsx watch` and restarts it on every change |
| `npm run build` | Compiles TypeScript from `src/` to `dist/` |
| `npm start` | Runs the compiled server (`dist/server.js`). Run `npm run build` first |
| `npm run typecheck` | Type-checks without producing files (`tsc --noEmit`) |
| `npm run migrate` | Applies all pending database migrations |
| `npm run migrate:down` | Rolls back the latest migration (development only) |
| `npm run seed` | Inserts the sample products |

There is no automated test script. See [Testing](#testing).

## Troubleshooting

| Symptom | Likely cause and fix |
| ----- | ----- |
| Server exits at start-up complaining about `JWT_SECRET` | The value is missing or shorter than 32 characters. Generate one with the command in step 4 |
| `password authentication failed for user "postgres"` | `DB_PASSWORD` in `.env` does not match your PostgreSQL password |
| `Client password must be a string` | `DB_PASSWORD` is missing from `.env`. The project reads the individual `DB_*` variables, not a `DATABASE_URL` |
| `database "ecommerce_store" does not exist` | Step 3 was skipped, or `DB_NAME` does not match the database you created |
| `ECONNREFUSED` on port 5432 | PostgreSQL is not running, or `DB_HOST` / `DB_PORT` are wrong |
| `EADDRINUSE` on start | Another program uses the port. Change `PORT` in `.env` or stop the other program |
| `npm start` says `Cannot find module dist/server.js` | The code has not been compiled. Run `npm run build` first |
| Login appears to succeed but you are logged out on the next page | `NODE_ENV=production` over plain HTTP. Use `development` locally, or serve the site over HTTPS |
| The shop is empty | The seed step was skipped. Run `npm run seed` |

---

## Project structure

```text
CodeAlpha_EcommerceStore/
├── database/
│   └── migrations/          # numbered .up.sql / .down.sql pairs (0001 to 0007)
├── docs/                    # requirements, user journeys, ERD and figures
│   └── figures/
├── public/                  # the front end (served as static files)
│   ├── index.html           # shop page
│   ├── product.html         # product details
│   ├── login.html
│   ├── register.html
│   ├── orders.html          # order list, and one order with ?id=N
│   ├── auth.js              # shared: login state, header, form helpers
│   ├── cart.js              # cart panel and checkout
│   ├── orders.js
│   ├── login.js
│   ├── register.js
│   ├── product.js
│   └── styles.css
├── scripts/
│   ├── migrate.js           # applies migrations
│   ├── rollback.js          # undoes the latest migration
│   └── seed.js              # inserts the sample products
├── src/
│   ├── config/              # database pool and transaction helper
│   ├── controllers/         # read and validate the HTTP request, shape the response
│   ├── middleware/          # authentication (requireAuth)
│   ├── routes/              # URL to controller mapping
│   ├── services/            # business rules and SQL
│   ├── app.ts               # Express app setup
│   └── server.ts            # entry point
├── .env                     # your settings (not committed)
├── package.json
└── tsconfig.json
```

### How a request flows

```text
route  →  (requireAuth)  →  controller  →  service  →  database
```

- **Routes** only map a URL and method to a controller, and put `requireAuth` in front of anything private.
- **Controllers** check the shape of the incoming data and turn results or errors into HTTP responses.
- **Services** hold the real rules (stock checks, ownership, the checkout transaction) and are the only place SQL is written.
- **Errors** are thrown as an `AppError` and always reach the client in one shape:

```json
{ "error": { "code": "INSUFFICIENT_STOCK", "message": "Human readable text", "details": { } } }
```

`details` is optional and is used for field-level validation problems, for example `{ "shippingAddress.city": "City is required" }`.

---

## Database design

### Tables

The database has six core tables: `users`, `products`, `carts`, `cart_items`, `orders` and `order_items`.

- One user has one active cart and can have many orders.
- One cart contains many cart items; one order contains many order items.
- One product can appear in many cart items and many order items.

![Entity Relationship Diagram](docs/figures/erdiagram.png)

### Constraints that protect the data

| Rule | How it is enforced |
| ----- | ----- |
| One account per email address | `UNIQUE` constraint `users_email_key` plus a check that stored emails are lowercase. This holds even when two sign-ups arrive at the same moment |
| Unique product slugs | `UNIQUE` on `products.slug` |
| Stock never goes negative | `CHECK` constraint `products_stock_non_negative` |
| Prices are never negative and never floats | `NUMERIC(12, 2)` with a non-negative check |
| One cart per user | `UNIQUE` on `carts.user_id` |
| A product appears once per cart, with quantity of at least 1 | Unique pair on the cart and product, plus a quantity check |
| Order history stays correct if a product changes | `order_items` stores a snapshot of `product_title` and `unit_price` |
| Orders and the products they contain cannot be deleted by accident | `ON DELETE RESTRICT` on `orders.user_id` and `order_items.product_id` |
| Every order has a usable shipping address | Four `NOT NULL` shipping columns and a check that none are blank |

### Migrations

Tables are created by numbered SQL files in `database/migrations/`. Each migration is a pair: an `.up.sql` file that makes the change and a `.down.sql` file that undoes it. The number sets the order, so tables with foreign keys come after the tables they point to.

| Number | Name | What it does |
| ----- | ----- | ----- |
| `0001` | `create_users` | Users with a unique, normalised email |
| `0002` | `create_products` | Products with unique slugs, non-negative price and stock |
| `0003` | `create_carts` | One cart per user |
| `0004` | `create_cart_items` | Cart lines, each product once per cart |
| `0005` | `create_orders` | Orders linked to users |
| `0006` | `create_order_items` | Order lines with a title and price snapshot |
| `0007` | `add_shipping_to_orders` | Shipping name, address, city and postal code on each order |

A `schema_migrations` table records which versions have run. It is created by the script itself because the script must read it before it decides what to apply.

- `scripts/migrate.js` sorts the `.up.sql` files by version, skips versions already recorded, and runs each pending file inside its own transaction. If a file fails, that file is rolled back, the error is printed and the script stops, leaving the database at the last good version.
- `scripts/rollback.js` finds the latest applied version, runs its `.down.sql` file and removes its tracking row in a single transaction. It refuses to run when `NODE_ENV=production`.

| Requirement | How it is met |
| ----- | ----- |
| Track which migrations have run | The `schema_migrations` table |
| Apply in version order | Files are sorted by the number in their name |
| Never apply twice | Recorded versions are skipped |
| Roll back in development | `npm run migrate:down`, blocked in production |
| No half-applied migrations | One transaction per file; a failure rolls the file back completely |

### Seeding

`npm run seed` loads ten starter products. Only products are seeded because the app has no admin screen for adding them. Carts, orders and users are created by using the app.

---

## API reference

All endpoints live under `/api`, accept and return JSON, and use the error format shown above. "Auth" means a logged-in customer is required (the login cookie is sent automatically by the browser). Anything that needs a customer takes the identity from the verified login cookie only; no endpoint reads a user ID from the URL, query string or body.

### Accounts

| Method and path | Auth | Purpose |
| ----- | ----- | ----- |
| `POST /api/auth/register` | No | Create an account from email, password and full name. `409 EMAIL_ALREADY_REGISTERED` if the email exists |
| `POST /api/auth/login` | No | Log in and set the cookie. Returns `id`, `email` and `fullName` only. Wrong email and wrong password give the identical `401 INVALID_CREDENTIALS` |
| `POST /api/auth/logout` | No | Clears the cookie. `204` |
| `GET /api/auth/me` | Yes | The current customer, or `401` |

### Products

| Method and path | Auth | Purpose |
| ----- | ----- | ----- |
| `GET /api/products` | No | List products |
| `GET /api/products/:id` | No | One product's details |

### Cart

| Method and path | Auth | Purpose |
| ----- | ----- | ----- |
| `GET /api/cart` | Yes | The customer's cart with its lines and a subtotal calculated by the database |
| `POST /api/cart/items` | Yes | Add a product: `{ "productId": 3, "quantity": 2 }`. Adding an existing product increases its quantity |
| `PATCH /api/cart/items/:itemId` | Yes | Set a line's quantity: `{ "quantity": 4 }` |
| `DELETE /api/cart/items/:itemId` | Yes | Remove a line |

Rules: quantity is a whole number from 1 to 99 per request; a cart holds at most 50 different products (`409 CART_FULL`); a quantity above the available stock is refused with a `409`. A line that does not exist and a line that belongs to someone else both return the same `404 CART_ITEM_NOT_FOUND`, so one customer cannot discover another customer's data.

### Orders

| Method and path | Auth | Purpose |
| ----- | ----- | ----- |
| `POST /api/orders` | Yes | Check out the current cart. Returns `201` with the new order |
| `GET /api/orders` | Yes | The customer's orders, newest first |
| `GET /api/orders/:orderId` | Yes | One of the customer's orders with its items. `404` if it is not theirs |

Checkout request body (the **only** thing the client supplies):

```json
{
  "shippingAddress": {
    "fullName": "Ada Lovelace",
    "address": "12 Example Street",
    "city": "Nairobi",
    "postalCode": "00100"
  }
}
```

Checkout errors:

| Status and code | When |
| ----- | ----- |
| `401` | Not logged in |
| `400 EMPTY_CART` | The cart has no items |
| `400 VALIDATION_ERROR` | A shipping field is missing or too long. `details` is keyed like `shippingAddress.city` |
| `409 INSUFFICIENT_STOCK` | A product no longer has enough stock. `details` is keyed by product, like `products.7`, and nothing is changed |

---

## Security decisions

| Topic | What was done |
| ----- | ----- |
| Passwords | Hashed with **Argon2id**. Plaintext passwords are never stored, logged or returned, and neither are hashes |
| Login session | A signed JWT (HS256) containing only the user ID, valid 7 days, stored in an **HttpOnly** cookie with `SameSite=Lax` (and `Secure` in production). The token is never in a response body, so page scripts cannot read it |
| Secret handling | `JWT_SECRET` must be at least 32 characters or the server will not start. `.env` is git-ignored |
| Unique emails | Emails are trimmed and lower-cased, then protected by a **database** unique constraint, so two simultaneous sign-ups cannot create duplicates (`23505` is turned into `409`) |
| Login responses | Unknown email and wrong password are indistinguishable, including timing (a dummy hash is checked for unknown emails) |
| Identity | `requireAuth` verifies the cookie and sets `req.user`. Controllers read the customer only from there, never from the request body, query or URL |
| Cart ownership | Every cart query is scoped to the customer's own cart. Another customer's item ID behaves exactly like a nonexistent one |
| Checkout trust | The client sends only the shipping address. The server reads the cart, quantities, prices and stock from PostgreSQL and computes the total in SQL |
| Checkout concurrency | One transaction: lock the cart row, lock the product rows in a fixed order (`FOR UPDATE`), check stock, insert the order and items, reduce stock with a guarded `UPDATE ... WHERE stock_quantity >= quantity`, then clear the cart. Any failure rolls everything back. The non-negative stock `CHECK` is a last safety net |
| Money | Stored as `NUMERIC(12, 2)` and sent as strings, never as floating point numbers |
| Front end | All dynamic text is inserted with `textContent` (no `innerHTML`), and the post-login redirect only accepts same-site paths to prevent open redirects |
| Errors | Unexpected failures return a generic `500` without internal details, and request bodies are never logged |

## Front end

The front end is served by Express from `public/` on the same origin as the API, so the browser sends the login cookie automatically and no CORS setup is needed for the site itself.

| Page | Purpose |
| ----- | ----- |
| `/` | Shop: product grid, search, cart button |
| `/product.html` | Product details with quantity and add-to-cart |
| `/login.html`, `/register.html` | Sign in and sign up with client-side checks and server error messages shown beside the field |
| `/orders.html` | **My orders** list; `/orders.html?id=N` shows a single order |

The **cart panel** slides over the page and has three views: the cart, the checkout form, and the order confirmation. Checkout is disabled when the cart is empty and while a request is in flight, which prevents double submits. Scripts are loaded in order, with `auth.js` first because the other scripts depend on the login state it provides.

---

## Testing

There is no automated test suite. The project was verified by hand against a real database, in these groups:

| Area | What was checked |
| ----- | ----- |
| Database | Migrations apply, re-run safely and roll back; seeding twice creates no duplicates; negative stock, negative price, duplicate cart lines and zero quantities are rejected |
| Accounts | Register, duplicate email, login with a wrong password and an unknown email, logout, `/me` with and without a cookie |
| Cart | Add, change and remove items; every validation rule; a second customer cannot read, change or delete the first customer's cart items |
| Checkout | Empty cart, validation errors, insufficient stock, correct totals and stock reduction, cart cleared afterwards, and rollback leaving the database unchanged on failure |
| Concurrency | Two customers checking out the last unit at the same time: exactly one order succeeds and stock never goes below zero |
| Front end | Register, login and logout flows, cart panel, checkout and confirmation, order list and detail, and layouts at phone, tablet and desktop widths |

`npm run typecheck` must finish with no errors.

## Known limitations and future work

- No payment gateway (out of scope). Orders are created with status `placed`.
- No admin interface; products are added through the seed script or SQL.
- No password reset or email verification.
- No rate limiting on login attempts. This would be the next security addition.
- No pagination on products or orders.
- No automated tests; adding integration tests for auth, cart ownership and the checkout race would be the next quality step.

## Project documents

- [Requirements analysis](docs/requirements.md)
- [Wireframes and prototypes](docs/figures/ui_wireframes.md)
- [User journeys](docs/user-journeys.md)

---

## Challenges and resolutions

### **Database and migrations**

1. **`psql` said "No such file or directory".** `\i` paths are relative to where psql was started. Start it from the project root.
2. **A migration run without `BEGIN`.** psql saves each statement immediately, so the table existed without a tracking row.
3. **File naming mistakes**: a missing carts migration, a numbering gap, and `_up` instead of `.up` in a file name.
4. **Forgotten indexes.** Add them before a migration is applied; afterwards, add a new migration rather than editing an applied one.
5. **Script bugs**: a leftover top-level await, a deleted `Client` import, a filter that would also have run the `.down.sql` files, a tracking insert missing the version, and a skip check that compared names instead of versions.
6. **"Client password must be a string".** The project uses the separate `DB_*` variables, not `DATABASE_URL`.
7. **Wrong migrations folder.** It is `database/migrations`.
8. **`name` instead of `database` in the `pg` config.** `pg` silently ignores unknown options, so migrations ran against the default `postgres` database while psql was looking at `ecommerce_store`.
9. **A tracking row without its table** after a manual drop. This is why rollback removes the row and drops the table together.

### **Application**

 1. **Silent `throw undefined`.** Helper functions that built an `AppError` but forgot to `return` it made Express answer "Cannot POST". Helpers that build errors must return them.
 2. **A SQL parameter missing from the query** (`bind message supplies 1 parameters, but prepared statement requires 0`) and a missing comma in a subquery. Both showed up immediately in the error output.
 3. **Huge product IDs reaching PostgreSQL.** A very large `productId` passed validation and caused a 500 from the integer column. IDs are now capped to the 32-bit integer range during validation.
 4. **BIGINT counts come back as strings from `pg`.** Counts are cast with `::int` where numbers are expected.
 5. **Spec and schema disagreements at checkout.** The shipping columns did not exist (added in migration `0007`), and the example status `pending` conflicted with the allowed `placed`, so the existing status was kept.
 6. **The cart panel did nothing on the product page** because `auth.js` was not loaded there. The cart scripts depend on it.
 7. **Header layout at awkward widths.** The header wrapped around 1280px and left the brand alone on a phone row. Fixed by shortening the header, narrowing the search box and moving the compact layout breakpoint.
