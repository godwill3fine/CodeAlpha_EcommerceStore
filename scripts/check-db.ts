import { pool } from "../src/config/db.js";

async function checkDB() {
    try {
        const result = await pool.query("SELECT count(*) FROM products");
        console.log("Products count", result.rows[0].count);
    } catch (err) {
        console.error("Database query failed!", err);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

checkDB();