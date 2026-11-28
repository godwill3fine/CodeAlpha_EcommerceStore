import dotenv from "dotenv";

dotenv.config();

function readJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if(!secret || secret.length < 32){
        throw new Error("JWT_SECRET must be set and at least 32 characters long.");
    }
    return secret;
}
interface EnvConfig {
    port: number;
    nodeEnv: string;
    db: {
        host: string;
        port: number;
        user: string;
        password: string;
        name: string;
    }
    auth: {
        jwtSecret: string;
    }
}

export const env: EnvConfig = {
    port: Number(process.env.PORT) || 3000,
    nodeEnv: process.env.NODE_ENV || "development",
    db: {
        host : process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "",
        name: process.env.DB_NAME || "ecommerce_store",
    },
    auth: {
        jwtSecret: readJwtSecret(),
    }
};