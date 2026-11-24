import { AppError } from "../middleware/error.middleware.js";
import { Request, Response, NextFunction } from "express";
import { getProducts } from "../services/product.services.js";


const pageError = () =>
    new AppError(400, "VALIDATION_ERROR", "Invalid query parameters.", {
        page: "Page must be a whole number between 1 and 10000.",
    });

const searchError = () =>
    new AppError(400, "VALIDATION_ERROR", "Invalid query parameters.", {
        search: "Search must be text of 100 characters or fewer.",
    });

// Check page function
function parsePage(value: unknown): number {
    if (value === undefined) return 1;
    if (typeof value !== "string" || !/^\d+$/.test(value)) throw pageError();

    const page = Number(value);
    if (page < 1 || page > 10000) throw pageError();

    return page;
}

// Search function
function parseSearch(value: unknown): string {
    if (value === undefined) return "";
    if (typeof value !== "string") throw searchError();

    const search = value.trim();
    if (search.length > 100) throw searchError();

    return search;
}

function toSearchPattern(search: string): string {
    const escaped = search.replace(/[\\%_]/g, "\\$&");
    return `%${escaped}%`;
}


export const listProducts = async ( 
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const page = parsePage(req.query.page);
        const search = parseSearch(req.query.search);
        const pattern = toSearchPattern(search);

        const result = await getProducts(pattern, page);

        res.status(200).json(result);
    } catch (err) {
        next(err);
    }
}

