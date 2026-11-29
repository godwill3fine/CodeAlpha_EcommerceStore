import { Request, Response, NextFunction } from "express";
import { AppError } from "../middleware/error.middleware.js";
import { currentUserId } from "../middleware/auth.middleware.js";
import { placeOrder, listOrders, getOrder } from "../services/order.service.js";
import type { ShippingAddress } from "../services/order.service.js";

function validationError(details: Record<string, string>): AppError {
    return new AppError(400, "VALIDATION_ERROR", "Invalid request details.", details);
}

const POSTAL_CODE_PATTERN = /^[A-Za-z0-9 -]{3,20}$/;

function readText(value: unknown): string | null {
    return typeof value === "string" ? value.trim() : null;
}

function parseShippingAddress(body: unknown): ShippingAddress {
    const raw = (body as { shippingAddress?: unknown } | null | undefined)?.shippingAddress;

    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
        throw validationError({ shippingAddress: "Shipping address is required." });
    }

    const source = raw as Record<string, unknown>;
    const fullName = readText(source.fullName);
    const address = readText(source.address);
    const city = readText(source.city);
    const postalCode = readText(source.postalCode);

    const problems: Record<string, string> = {};

    if (fullName === null || fullName === "") {
        problems["shippingAddress.fullName"] = "Enter the recipient's full name.";
    } else if (fullName.length > 100) {
        problems["shippingAddress.fullName"] = "Full name must be 100 characters or fewer.";
    }

    if (address === null || address === "") {
        problems["shippingAddress.address"] = "Enter the street address.";
    } else if (address.length > 255) {
        problems["shippingAddress.address"] = "Address must be 255 characters or fewer.";
    }

    if (city === null || city === "") {
        problems["shippingAddress.city"] = "Enter the city.";
    } else if (city.length > 100) {
        problems["shippingAddress.city"] = "City must be 100 characters or fewer.";
    }

    if (postalCode === null || postalCode === "") {
        problems["shippingAddress.postalCode"] = "Enter the postal code.";
    } else if (!POSTAL_CODE_PATTERN.test(postalCode)) {
        problems["shippingAddress.postalCode"] = "Postal code must be 3 to 20 letters, numbers, spaces or hyphens.";
    }

    if (
        Object.keys(problems).length > 0 ||
        fullName === null || address === null || city === null || postalCode === null
    ) {
        throw validationError(problems);
    }

    return { fullName, address, city, postalCode };
}

export async function checkout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const shipping = parseShippingAddress(req.body);
        const order = await placeOrder(currentUserId(req), shipping);
        res.status(201).json({ data: order });
    } catch (err) {
        next(err);
    }
}

function parseOrderId(raw: unknown): number {
    if (typeof raw !== "string" || !/^[1-9][0-9]*$/.test(raw)) {
        throw validationError({ orderId: "Order id must be a positive whole number." });
    }
    const id = Number(raw);
    if (!Number.isSafeInteger(id)) {
        throw validationError({ orderId: "Order id must be a positive whole number." });
    }
    return id;
}

export async function listMyOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const orders = await listOrders(currentUserId(req));
        res.status(200).json({ data: orders });
    } catch (err) {
        next(err);
    }
}

export async function viewOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const orderId = parseOrderId(req.params.orderId);
        const order = await getOrder(currentUserId(req), orderId);
        res.status(200).json({ data: order });
    } catch (err) {
        next(err);
    }
}