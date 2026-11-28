import { AppError } from "../middleware/error.middleware.js";
import { CartItemInput } from "../services/cart.service.js";
import { Request, Response, NextFunction } from "express";
import { getCartSummary } from "../services/cart.service.js";

const MAX_CART_ITEMS = 50;
const MAX_INT32 = 2147483647;

const cartError = (details: Record<string, string>) => 
    new AppError(400, "VALIDATION_ERROR", "Invalid cart.", details);

function isWholeNumber(value: unknown, max: number): value is number {
    return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= max;
}

function parseCartItems(body: unknown): CartItemInput[]{
    const items = (body as {items?: unknown} | null | undefined)?.items;

    if(!Array.isArray(items)){
        throw cartError({
            items: "Items must be an array"
        });
    }
    if(items.length > MAX_CART_ITEMS){
        throw cartError({
            items: `Items cannot contain more than ${MAX_CART_ITEMS} entries`
        })
    }

    const problems: Record<string, string> = {};
    const cleaned: CartItemInput[] = [];

    const seen = new Set<number>();
    
    for (let i=0; i<items.length; i++){
        const { productId, quantity } = ((items[i] ?? {}) as { productId?: unknown; quantity?: unknown });

        if (!isWholeNumber(productId, MAX_INT32)) {
            problems[`items[${i}].productId`] = "Product id must be a whole number of at least 1.";
        }

        if (!isWholeNumber(quantity, MAX_INT32)) {
            problems[`items[${i}].quantity`] = "Quantity must be a whole number of at least 1.";
        }
        if(isWholeNumber(productId, MAX_INT32) && isWholeNumber(quantity, MAX_INT32)){
            if(seen.has(productId)){
                problems[`items[${i}].productId`] = "This product appears more than once. Combine ot into one entry."
            } else {
                seen.add(productId);
                cleaned.push({ productId, quantity })
            }
        }
    }
    if(Object.keys(problems).length > 0){
        throw cartError(problems);
    }
    return cleaned;

}

export const summarizeCart = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try{
        const items = parseCartItems(req.body);
        const summary = await getCartSummary(items);

        res.status(200).json({data: summary});

    } catch(err) {
        next(err);
    }
}