# CodeAlpha Ecommerce Store

## Requirement Analysis

The requirement analysis is documented in the [Requirements analysis](/docs/requirements.md) file.\
The wire frames are in [Project wire frames and prototypes](/docs/figures/ui_wireframes.md) + the user journeys [User journeys](/docs/user-journeys.md)

## Database Design

### Schema design

The database structure contained six core tables:
 `users`, `products`, `carts`, `cart_items`, `orders`, `order_items`

The main relationships are:

- One user has one active cart.
- One user can have many orders.
- One cart contains many cart items.
- One product can appear in many cart items.
- One order contains many order items.
- One product can appear in many order items.

![Entity Relationship Diagram](/docs/figures/erdiagram.png)

Important **constraints**:

- `email` in `users` was set to unique because it will be the main form of identification.
- `slug`in `products` also set to unique and `stock_quantity` cannot be *negative*.
- `user_id` in `carts` is also unique.
- Money uses PostgreSQL `NUMERIC(12, 2)`. Avoided floating point numbers as per the requirements.
- Added `product_title` and `unit_price` in `order_items` as product purchase snapshots for order history.

### Database migrations

The tables were created through migrations.\
The migration process is to accomplish the following:

1. Track which migrations have already run.
2. Apply migration versions in order.
3. Avoid applying the same migration twice.
4. Support rollback in the development environment.
5. Report errors without leaving the database in a partially migrated state.

The six tables are created by numbered SQL files and applied by a small Node script. They can also be undone in the development environment by a rollback script.\
Each migration is a pair or files in `database/migrations`. The `.up` file creates the table and the `.down` file drops it.\
The number in the name also sets the order, and tables with foreign keys come after the tables they point to.

| Number | Table | What it adds |
| ----- | ----- | ----- |
| `0001` | `create_users` | Users with unique normalized email |
| `0002` | `create_products` | Products with unique slugs, non negative price and stock |
| `0003` | `create_carts` | One cart per user |
| `0004` | `create_cart_items` | Cart lines, each product once per cart |
| `0005` | `create_orders` | Orders linked to users |
| `0006` | `create_order_items` | Order lines with title and price snapshot |

The `schema_migrations` table is the database's memory of what has run. It has a `version` as primary key, so the same version cannot be recorded twice, plus the migration `name` and an `applied_at` timestamp. It is not one of the numbered migrations, because the script has to read it before deciding which migrations to run. The script creates it if it is missing.

#### The two scripts

The script `scripts/migrate.js` reads the `.up.sql` files, sorts them by version number and skips every version already recorded. For each pending file it opens a transaction, runs the SQL, records the version and name, and commits. If anything fails it rolls back, prints the file name and the database error, and exits with an error code.

The script `scripts/rollback.js` is for development only and refuses to run when NODE_ENV is production. It finds the latest applied version, runs that migration's down file, and deletes its tracking row inside one transaction. Both scripts are wired into `package.json` as `npm run migrate` and `npm run migrate:down`

`migrate.js`

``` Javascript
// Read and sort files in /migrations
    const migrationsDir = path.resolve(__dirname, "../database/migrations");
    const files = fs
        .readdirSync(migrationsDir)
        .filter((file) => file.endsWith(".up.sql"))
        .map((file)=> {
            const match = /^(\d+)_(.+)\.up\.sql$/.exec(file);
            if(!match){
                throw new Error("Bad migration file name ${file}. Expected something like 0001_create_users.up.sql");
            }
            return { file, version: Number(match[1]), name: match[2] };
        })
        .sort((a, b) => a.version - b.version);
```

`rollback.js`

``` Javascript
// 2. Find the latest applied migration
        const { rows } = await client.query(
            "SELECT version, name FROM schema_migrations ORDER BY version DESC LIMIT 1"
        );

        if (rows.length === 0) {
            console.log("Nothing to roll back.");
            return;
        }

        const { version, name } = rows[0];

        // 3. Work out its down file name (pg returns BIGINT as a string)
        const paddedVersion = String(version).padStart(4, "0");
        const downFile = `${paddedVersion}_${name}.down.sql`;
        const migrationsDir = path.resolve(__dirname, "../database/migrations");
        const filePath = path.join(migrationsDir, downFile);

        if (!fs.existsSync(filePath)) {
            throw new Error(`Rollback file not found: ${downFile}`);
        }

        const sql = fs.readFileSync(filePath, "utf8");

        // 4. Run the down SQL and delete the tracking row in the same transaction
        console.log(`Rolling back ${downFile}...`);
        await client.query("BEGIN");
```

Every requirement from the original task is covered, and each was checked by running the scripts against the real database.

| Requirement | How it's met |
| ----- | ----- |
| Track which migrations have run | The `schema_migrations` table records each version |
| Apply in version order | Files are sorted by the number in their name |
| Never apply twice | The script skips any version already recorded |
| Rollback in development | `npm run migrate:down`, blocked when NODE_ENV is production |
| No partially applied migrations | Each file runs in a transaction and a failure rolls it back completely |

Each file has its own transaction, so if migration 4 fails, migrations 2 and 3 stay applied and the database sits cleanly at version 3. Wrapping the whole run in one transaction would make it all-or-nothing instead, and that is a small change if it is ever wanted.

The final state of the project up to this point:

``` txt
CodeAlpha_EcommerceStore/
├── database/
│   ├── migrations/
│   │   ├── 0001_create_users.up.sql / .down.sql
│   │   ├── 0002_create_products.up.sql / .down.sql
│   │   ├── 0003_create_carts.up.sql / .down.sql
│   │   ├── 0004_create_cart_items.up.sql / .down.sql
│   │   ├── 0005_create_orders.up.sql / .down.sql
│   │   └── 0006_create_order_items.up.sql / .down.sql  
│   └── seeds/
├── dist/
├── docs/
│   ├── figures/
│   ├── requirements.md
│   ├── user-journeys.md
│   └── erd.md
├── node_modules/
├── scripts/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   └── app.ts
├── .env
├── .gitattributes
├── .gitignore
├── package-lock.json
├── package.json
├── README.md
└── tsconfig.json
```

### Seeding

The database now has ten starter products, loaded by a seed script that was written and run after the migrations.\
**Why only products?**:\
Products are the one thing the app cannot work without, since there is no admin screen for adding them. Carts, orders and order items are created by using the app, so they are not seeded.

### Database tests

| Tests | Expected results | Result |
| ----- | ----- | ----- |
| Apply migrations | All six tables created | ✅ |
| Run migrations again | No duplicate table or errors | ✅ |
| Seed products | Sample products are inserted | ✅ |
| Run seed again | No duplicate products | ✅ |
| Insert products with negative stock | Rejected | ✅ |
| Insert a product with a negative price | Rejected | ✅ |
| Insert a duplicate product in the same cart | Rejected | ✅ |
| Insert a cart item with quantity zero | Rejected | ✅ |

### Challenges and resolutions

1. **`psql` said `“No such file or directory”`**. `\i` paths are relative to where you start psql. Start from the project root.
2. **Running the file without `BEGIN`**. psql saves each statement immediately, so the table existed with no tracking row.
3. **File problems**: a missing carts migration, a numbering gap, and _up instead of .up in a file name.
4. **Forgotten indexes**. Add them before a migration is applied. After that, add a new migration instead of editing it.
5. **Script bugs**: leftover top-level await, a deleted Client import, a filter that would have run the .down.sql files too, a tracking insert missing version, and a skip check comparing names instead of versions.
6. **“Client password must be a string”**. Project uses `DB_HOST` and the other `DB_` variables, not `DATABASE_URL`.
7. **Wrong migrations folder**. It’s database/migrations, not migrations.
8. **`name` instead of `database` in the `pg` config**. `pg` ignores unknown options silently, so the script connected to the postgres database and applied everything there while psql looked at `ecommerce_store`.
9. **A tracking row without its table**. After the manual drop, version 1 was recorded but users was gone. That’s why rollback deletes the row and drops the table together.

---
