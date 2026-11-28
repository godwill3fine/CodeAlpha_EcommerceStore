import type { Request, Response, NextFunction } from "express";
import { AppError } from "./error.middleware.js";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "../services/token.service.js";

declare global {
    namespace Express {
        interface Request {
            user?: { id: number };
        }
    }
}

export function requireAuth(
    req: Request,
    res: Response,
    next: NextFunction
): void {
    const token: unknown = req.cookies?.[AUTH_COOKIE_NAME];
    const userId = typeof token === "string" ? verifyAuthToken(token) : null;

    if(userId === null){
        next(new AppError(401, "UNAUTHENTICATED", "Please log in to continue"));
        return;
    }
    req.user = { id: userId};
    next();
}

export function currentUserId(req: Request): number {
    if (!req.user) {
        throw new AppError(401, "UNAUTHENTICATED", "Please log in to continue.");
    }
    return req.user.id;
}

