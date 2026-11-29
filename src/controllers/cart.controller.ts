import { AppError } from "../middleware/error.middleware.js";
import { getCart, addToCart, updateCartItem, removeCartItem } from "../services/cart.service.js";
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

    if (!isWholeNumber(productId, MAX_INT32)) {
        problems["productId"] = "Product id must be a whole number of at least 1.";
    }
    if (!isWholeNumber(quantity, 99)) {
        problems["quantity"] = "Quantity must be a whole number from 1 to 99.";
    }

    if (Object.keys(problems).length > 0 || typeof productId !== "number" || typeof quantity !== "number") {
        throw cartError(problems);
    }
    return { productId, quantity };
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