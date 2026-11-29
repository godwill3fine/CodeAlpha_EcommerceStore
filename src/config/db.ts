import { Pool, QueryResult, QueryResultRow} from "pg";
import { PoolClient } from "pg";
import { env } from "./env.js";

export const pool = new Pool ({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.name,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000
});

pool.on("error", (err) => {
    console.error("Unexpected PostgreSQL idle client error:", err);
    process.exit(1);
});

export const query = <T extends QueryResultRow = QueryResultRow> (
    text: string,
    params?: unknown[]
): Promise<QueryResult<T>> => {
    return pool.query<T>(text, params);
}
export const connectDB = async (): Promise <void> => {
    const client = await pool.connect();
    try {
        await client.query("SELECT 1");
        console.log(`Connected to PostgreSQL database: ${env.db.name}`);
    } finally {
        client.release();
    }
};

export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await work(client);
        await client.query("COMMIT");
        return result;
    } catch (err) {
        try {
            await client.query("ROLLBACK");
        } catch {
            // the connection itself failed; the original error is the one to report
        }
        throw err;
    } finally {
        client.release();
    }
}