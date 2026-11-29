import type { PoolClient } from "pg";
import { query, withTransaction } from "../config/db.js";
import { AppError } from "../middleware/error.middleware.js";

export type ShippingAddress = {
    fullName: string;
    address: string;
    city: string;
    postalCode: string;
};

export type OrderItem = {
    productId: number;
    productTitle: string;
    unitPrice: string;
    quantity: number;
    subtotal: string;
};

export type Order = {
    id: number;
    status: string;
    total: string;
    createdAt: Date;
    shippingAddress: ShippingAddress;
    items: OrderItem[];
};

type CartLineLocked = {
    productId: number;
    productTitle: string;
    unitPrice: string;
    stockQuantity: number;
    quantity: number;
};

export type OrderSummary = {
    id: number;
    status: string;
    total: string;
    createdAt: Date;
    itemCount: number;
};

type OrderRow = {
    id: number;
    status: string;
    total: string;
    createdAt: Date;
    fullName: string;
    address: string;
    city: string;
    postalCode: string;
};

function emptyCartError(): AppError {
    return new AppError(400, "EMPTY_CART", "Your cart is empty.");
}

function insufficientStockError(details: Record<string, string>): AppError {
    return new AppError(
        409,
        "INSUFFICIENT_STOCK",
        "Some items are no longer available in the quantity you asked for.",
        details
    );
}

function orderNotFoundError(): AppError {
    return new AppError(404, "ORDER_NOT_FOUND", "Order not found.");
}

function outOfStockMessage(line: CartLineLocked): string {
    if (line.stockQuantity === 0) {
        return `${line.productTitle} is out of stock.`;
    }
    return `Only ${line.stockQuantity} of ${line.productTitle} available, and your cart has ${line.quantity}.`;
}

const LOCK_CART_SQL = `
    SELECT cart_id::int AS "cartId"
    FROM carts
    WHERE user_id = $1
    FOR UPDATE`;

const LOCK_LINES_SQL = `
    SELECT  p.product_id::int AS "productId",
            p.title AS "productTitle",
            p.price AS "unitPrice",
            p.stock_quantity AS "stockQuantity",
            ci.quantity
    FROM cart_items AS ci
    JOIN products AS p ON p.product_id = ci.product_id
    WHERE ci.cart_id = $1
    ORDER BY p.product_id
    FOR UPDATE OF p`;

const TOTAL_SQL = `
    SELECT sum(p.price * ci.quantity) AS total
    FROM cart_items AS ci
    JOIN products AS p ON p.product_id = ci.product_id
    WHERE ci.cart_id = $1`;

const INSERT_ORDER_SQL = `
    INSERT INTO orders (user_id, total, shipping_full_name, shipping_address, shipping_city, shipping_postal_code)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING order_id::int AS id, status, total, created_at AS "createdAt"`;

const INSERT_ITEMS_SQL = `
    INSERT INTO order_items (order_id, product_id, product_title, unit_price, quantity)
    SELECT $1::bigint, p.product_id, p.title, p.price, ci.quantity
    FROM cart_items AS ci
    JOIN products AS p ON p.product_id = ci.product_id
    WHERE ci.cart_id = $2
    ORDER BY p.product_id
    RETURNING   product_id::int AS "productId",
                product_title AS "productTitle",
                unit_price AS "unitPrice",
                quantity,
                unit_price * quantity AS subtotal`;

const REDUCE_STOCK_SQL = `
    UPDATE products AS p
    SET stock_quantity = p.stock_quantity - ci.quantity
    FROM cart_items AS ci
    WHERE ci.cart_id = $1
        AND ci.product_id = p.product_id
        AND p.stock_quantity >= ci.quantity`;

const CLEAR_CART_SQL = `
    DELETE FROM cart_items
    WHERE cart_id = $1`;

const LIST_ORDERS_SQL = `
    SELECT  o.order_id::int AS id,
            o.status,
            o.total,
            o.created_at AS "createdAt",
            COALESCE(sum(oi.quantity), 0)::int AS "itemCount"
    FROM orders AS o
    LEFT JOIN order_items AS oi ON oi.order_id = o.order_id
    WHERE o.user_id = $1
    GROUP BY o.order_id
    ORDER BY o.created_at DESC, o.order_id DESC`;

const GET_ORDER_SQL = `
    SELECT  order_id::int AS id,
            status,
            total,
            created_at AS "createdAt",
            shipping_full_name AS "fullName",
            shipping_address AS "address",
            shipping_city AS "city",
            shipping_postal_code AS "postalCode"
    FROM orders
    WHERE order_id = $1 AND user_id = $2`;

const GET_ORDER_ITEMS_SQL = `
    SELECT  product_id::int AS "productId",
            product_title AS "productTitle",
            unit_price AS "unitPrice",
            quantity,
            unit_price * quantity AS subtotal
    FROM order_items
    WHERE order_id = $1
    ORDER BY product_id`;

export async function placeOrder(userId: number, shipping: ShippingAddress): Promise<Order> {
    return withTransaction(async (client: PoolClient) => {
        // Lock this customer's cart, so the same cart can't be checked out twice at once.
        const cartResult = await client.query<{ cartId: number }>(LOCK_CART_SQL, [userId]);
        const cart = cartResult.rows[0];
        if (!cart) {
            throw emptyCartError();
        }
        const cartId = cart.cartId;

        // Read the cart's lines and lock the product rows they point to.
        const linesResult = await client.query<CartLineLocked>(LOCK_LINES_SQL, [cartId]);
        const lines = linesResult.rows;
        if (lines.length === 0) {
            throw emptyCartError();
        }

        // Every line must be covered by the stock we just locked.
        const problems: Record<string, string> = {};
        for (const line of lines) {
            if (line.quantity > line.stockQuantity) {
                problems[`products.${line.productId}`] = outOfStockMessage(line);
            }
        }
        if (Object.keys(problems).length > 0) {
            throw insufficientStockError(problems);
        }

        // The database works out the total from the current prices.
        const totalResult = await client.query<{ total: string }>(TOTAL_SQL, [cartId]);
        const total = totalResult.rows[0].total;

        const orderResult = await client.query<{ id: number; status: string; total: string; createdAt: Date }>(
            INSERT_ORDER_SQL,
            [userId, total, shipping.fullName, shipping.address, shipping.city, shipping.postalCode]
        );
        const order = orderResult.rows[0];

        const itemsResult = await client.query<OrderItem>(INSERT_ITEMS_SQL, [order.id, cartId]);

        // Take the stock. A line that no longer has enough stock is skipped by the SQL,
        // so a short row count means something changed and the whole order must be undone.
        const stockResult = await client.query(REDUCE_STOCK_SQL, [cartId]);
        if ((stockResult.rowCount ?? 0) !== lines.length) {
            throw new AppError(
                409,
                "INSUFFICIENT_STOCK",
                "Stock changed while your order was being placed. Please review your cart and try again."
            );
        }

        await client.query(CLEAR_CART_SQL, [cartId]);

        return {
            id: order.id,
            status: order.status,
            total: order.total,
            createdAt: order.createdAt,
            shippingAddress: shipping,
            items: itemsResult.rows,
        };
    });
}


export async function listOrders(userId: number): Promise<OrderSummary[]> {
    const result = await query<OrderSummary>(LIST_ORDERS_SQL, [userId]);
    return result.rows;
}

export async function getOrder(userId: number, orderId: number): Promise<Order> {
    const orderResult = await query<OrderRow>(GET_ORDER_SQL, [orderId, userId]);
    const row = orderResult.rows[0];
    if (!row) {
        throw orderNotFoundError();
    }

    const itemsResult = await query<OrderItem>(GET_ORDER_ITEMS_SQL, [orderId]);

    return {
        id: row.id,
        status: row.status,
        total: row.total,
        createdAt: row.createdAt,
        shippingAddress: {
            fullName: row.fullName,
            address: row.address,
            city: row.city,
            postalCode: row.postalCode,
        },
        items: itemsResult.rows,
    };
}
