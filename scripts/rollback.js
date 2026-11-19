const fs = require("fs");
const path = require("path");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const { Client } = require("pg");

async function rollbackMigration() {
    // 1. Refuse to run in production
    if (process.env.NODE_ENV === "production") {
        console.error("Refusing to run rollback in production.");
        process.exit(1);
    }

    const client = new Client({
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "ecommerce_store"
    });

    try {
        await client.connect();
        console.log("Connected to database.");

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

        try {
            await client.query(sql);
            await client.query(
                "DELETE FROM schema_migrations WHERE version = $1",
                [version]
            );
            await client.query("COMMIT");
            console.log(`Successfully rolled back ${downFile}`);
        } catch (err) {
            await client.query("ROLLBACK");
            throw new Error(`Failed rolling back ${downFile}: ${err.message}`);
        }
    } finally {
        await client.end();
        console.log("Database connection closed.");
    }
}

// Function call
rollbackMigration()
    .then(() => {
        process.exit(0);
    })
    .catch((err) => {
        console.error("Rollback failed:", err);
        process.exit(1);
    });