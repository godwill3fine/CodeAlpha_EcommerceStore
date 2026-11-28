import { AppError } from "../middleware/error.middleware.js";
import { registerUser, RegisterInput, LoginInput, loginUser, getUserById } from "../services/auth.service.js";
import { Request, Response, NextFunction } from "express";
import { AUTH_COOKIE_NAME, TOKEN_LIFETIME_SECONDS, signAuthToken } from "../services/token.service.js";
import { env } from "../config/env.js";

const validationError = (details: Record<string, string>) => 
    new AppError(400, "VALIDATION_ERROR", "Invalid request details.", details);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(raw: string): string {
    return raw.trim().toLowerCase();
}

function parseRegisterBody(body: unknown): RegisterInput {
    const email = (body as { email?: unknown } | null | undefined )?.email;
    const password = (body as { password?: unknown } | null | undefined)?.password;
    const fullName = (body as { fullName?: unknown } | null | undefined)?.fullName;

    const problems: Record<string, string> = {};

    if(typeof email !== "string" || !(email.length <= 255) || !EMAIL_PATTERN.test(normalizeEmail(email))){
        problems["email"] = "Enter a valid email address."
    }
    if(typeof password !== "string" || password.length < 8 || password.length > 128){
        problems["password"] = "Password must be between 8 and 128 characters."
    }
    if(typeof fullName !== "string" || fullName.trim().length < 1 || fullName.trim().length > 255){
        problems["fullName"] = "Enter your full name."
    }

    if (
        Object.keys(problems).length > 0 ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        typeof fullName !== "string"
        ) {
        throw validationError(problems);
    }

    return { email: normalizeEmail(email), password, fullName: fullName.trim() };
}

function setAuthCookie(
    res: Response, 
    token: string): void {
        res.cookie(AUTH_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.nodeEnv === "production",
        maxAge: TOKEN_LIFETIME_SECONDS * 1000,
    });
}

export const register = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const input = parseRegisterBody(req.body);
        const user = await registerUser(input);
        setAuthCookie(res, signAuthToken(user.id));
        res.status(201).json({ data: { user } });

    } catch(err){
        next(err);
    }
}

export async function login(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const input = parseLoginBody(req.body);
        const user = await loginUser(input);
        setAuthCookie(res, signAuthToken(user.id));

        res.status(200).json({ data: { user } });
    } catch(err) {
        next(err);
    }
}

export function logout(
    req: Request, 
    res: Response): void {
        res.clearCookie(AUTH_COOKIE_NAME, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.nodeEnv === "production",
    });
    res.status(204).send();
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        if (!req.user) {
            throw new AppError(401, "UNAUTHENTICATED", "Please log in to continue.");
        }
        const user = await getUserById(req.user.id);
        if (!user) {
            throw new AppError(401, "UNAUTHENTICATED", "Please log in to continue.");
        }
        res.status(200).json({ data: { user } });
    } catch (err) {
        next(err);
    }
}

function parseLoginBody(body: unknown): LoginInput {
    const email = (body as { email?: unknown } | null | undefined )?.email;
    const password = (body as { password?: unknown } | null | undefined)?.password;

    const problems: Record<string, string> = {};

    if(typeof email !== "string" || normalizeEmail(email).length > 255 || normalizeEmail(email) === ""){
        problems["email"] = "Enter your email address."
    }
    if(typeof password !== "string" || password.length < 1 || password.length > 128){
        problems["password"] = "Enter your password."
    }

    if (
        Object.keys(problems).length > 0 ||
        typeof email !== "string" ||
        typeof password !== "string"
        ) {
        throw validationError(problems);
    }
    return { email: normalizeEmail(email), password };
}

