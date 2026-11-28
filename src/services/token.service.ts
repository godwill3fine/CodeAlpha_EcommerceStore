import  jwt  from "jsonwebtoken";
import { env } from "../config/env.js";

export const AUTH_COOKIE_NAME = "auth_token";
export const TOKEN_LIFETIME_SECONDS = 60 * 60 * 24 * 7;

export function signAuthToken(userId: number): string {
    return jwt.sign({}, env.auth.jwtSecret, {
        subject: String(userId),
        expiresIn: TOKEN_LIFETIME_SECONDS
    });
}

export function verifyAuthToken(token: string): number | null {
    try {
        const payload = jwt.verify(token, env.auth.jwtSecret, { algorithms: ["HS256"] });
        if (typeof payload === "string" || typeof payload.sub !== "string") {
            return null;
        }
        const id = Number(payload.sub);
        return Number.isInteger(id) && id > 0 ? id : null;
    } catch {
        return null;
    }
}