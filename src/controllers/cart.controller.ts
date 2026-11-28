import { AppError } from "../middleware/error.middleware.js";
import { CartItemInput, getCartSummary, getCart, addToCart, updateCartItem, removeCartItem } from "../services/cart.service.js";
import { Request, Response, NextFunction } from "express";
import { currentUserId } from "../middleware/auth.middleware.js"

const MAX_CART_ITEMS = 50;
const MAX_INT32 = 2147483647;

const cartError = (details: Record<string, string>) => 
    new AppError(400, "VALIDATION_ERROR", "Invalid cart.", details);

function isWholeNumber(value: unknown, max: number): value is number {
    return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= max;
}

function parseAddItemBody(body: unknown): { productId: number; quantity: number } {
    const productId = (body as { productId?: unknown } | null | undefined)?.productId;
    const quantity = (body as { quantity?: unknown } | null | undefined)?.quantity;
    const problems: Record<string, string> = {};

    if (typeof productId !== "number" || !Number.isInteger(productId) || productId < 1) {
        problems["productId"] = "Product id must be a positive whole number.";
    }
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_CART_ITEMS) {
        problems["quantity"] = `Quantity must be a whole number from 1 to ${MAX_CART_ITEMS}.`;
    }

    if (Object.keys(problems).length > 0 || typeof productId !== "number" || typeof quantity !== "number") {
        throw cartError(problems);
    }
    return { productId, quantity };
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

export async function viewCart(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const cart = await getCart(currentUserId(req));
        res.status(200).json({ data: cart });
    } catch (err) {
        next(err);
    }
}

export async function addCartItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const { productId, quantity } = parseAddItemBody(req.body);
        const cart = await addToCart(currentUserId(req), productId, quantity);
        res.status(201).json({ data: cart });
    } catch (err) {
        next(err);
    }
}

function parseItemId(raw: unknown): number {
    if (typeof raw !== "string" || !/^[1-9][0-9]*$/.test(raw)) {
        throw cartError({ itemId: "Item id must be a positive whole number." });
    }
    const id = Number(raw);
    if (!Number.isSafeInteger(id)) {
        throw cartError({ itemId: "Item id must be a positive whole number." });
    }
    return id;
}

function parseQuantityBody(body: unknown): number {
    const quantity = (body as { quantity?: unknown } | null | undefined)?.quantity;

    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        throw cartError({ quantity: "Quantity must be a whole number from 1 to 99." });
    }
    return quantity;
}
export async function changeCartItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const itemId = parseItemId(req.params.itemId);
        const quantity = parseQuantityBody(req.body);
        const cart = await updateCartItem(currentUserId(req), itemId, quantity);
        res.status(200).json({ data: cart });
    } catch (err) {
        next(err);
    }
}

export async function deleteCartItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const itemId = parseItemId(req.params.itemId);
        const cart = await removeCartItem(currentUserId(req), itemId);
        res.status(200).json({ data: cart });
    } catch (err) {
        next(err);
    }
}