import argon2 from "argon2";
import { query } from "../config/db.js";
import { AppError } from "../middleware/error.middleware.js";

export type RegisterInput = { email: string, password: string, fullName: string };
export type PublicUser = { id: number; email: string; fullName: string };
export type LoginInput = { email: string, password: string };

const INSERT_USER_SQL = `
    INSERT INTO users (email, password_hash, full_name)
    VALUES ($1, $2, $3)
    RETURNING user_id::int AS id, email, full_name AS "fullName"
`

export async function registerUser(input: RegisterInput): Promise<PublicUser> {
    const passwordHash = await argon2.hash(input.password);

    try {
        const result = await query<PublicUser>(INSERT_USER_SQL, [input.email, passwordHash, input.fullName]);
        return result.rows[0];
    } catch (err) {
        if ((err as { code?: string }).code === "23505") {
            throw new AppError(409, "EMAIL_ALREADY_REGISTERED", "An account with this email already exists.");
        }
        throw err;
    }
}

type UserWithHash = PublicUser & { passwordHash: string };

const FIND_USER_BY_EMAIL_SQL = `
    SELECT user_id::int AS id, email, full_name AS "fullName", password_hash AS "passwordHash"
    FROM users
    WHERE email = $1
`

async function findUserByEmail(email: string): Promise<UserWithHash | null> {
    const result = await query<UserWithHash>(FIND_USER_BY_EMAIL_SQL, [email])
    return result.rows[0] ?? null;
}

let dummyHashPromise: Promise<string> | undefined;

function getDummyHash(): Promise<string> {
    if (!dummyHashPromise) {
        dummyHashPromise = argon2.hash("not-a-real-password");
    }
    return dummyHashPromise;
}

export async function loginUser(input: LoginInput): Promise<PublicUser> {
    const user = await findUserByEmail(input.email);

    // Always compare against some hash, whether or not the email has an account.
    const hash = user ? user.passwordHash : await getDummyHash();
    const passwordMatches = await argon2.verify(hash, input.password);

    if (!user || !passwordMatches) {
        throw new AppError(401, "INVALID_CREDENTIALS", "Incorrect email or password.");
    }

    return { id: user.id, email: user.email, fullName: user.fullName };
}

const FIND_PUBLIC_USER_BY_ID_SQL = `
    SELECT user_id::int AS id, email, full_name AS "fullName"
    FROM users
    WHERE user_id = $1`;

export async function getUserById(id: number): Promise<PublicUser | null> {
    const result = await query<PublicUser>(FIND_PUBLIC_USER_BY_ID_SQL, [id]);
    return result.rows[0] ?? null;
}