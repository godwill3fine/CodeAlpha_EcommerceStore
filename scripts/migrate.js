const fs = require("fs");
const path = require("path");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const { Client} = require("pg");

async function runMigrations() {
    const client = new Client({
        host : process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "ecommerce_store"
    });
    
    try {
        await client.connect();
        console.log("Connected to database.");

        //Ensures the migration tracking table exists
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version BIGINT PRIMARY KEY,
                name TEXT NOT NULL,
                applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
                );
            `);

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

        // Execute unapplied migrations in order
        for (const {file, version, name} of files) {
            const { rowCount } = await client.query(
                "SELECT 1 FROM schema_migrations WHERE version = $1", [version] 
            );

            if (rowCount > 0) {
                console.log(`Skipping ${file} (already applied)`);
                continue;
            }

            const filePath = path.join(migrationsDir, file);
            const sql = fs.readFileSync(filePath, "utf8");

            console.log(`Applying ${file}...`);
            await client.query("BEGIN");

            try {
                await client.query(sql);
                await client.query(
                    "INSERT INTO schema_migrations (version, name) VALUES ($1, $2)", [version, name]
                );
                await client.query("COMMIT");
                console.log(`Successfully applied ${file}`);
            } catch (err) {
                await client.query("ROLLBACK");
                throw new Error(`Failed on ${file}: ${err.message}`);
            }
        }
        console.log("All migrations are up to date.");
    } finally {
        await client.end();
        console.log("Database connection closed.");
    }
}

//function call
runMigrations()
    .then(() => {
        process.exit(0);
    })
    .catch((err) => {
        console.error("Migration failed:", err);
        process.exit(1);
    });
