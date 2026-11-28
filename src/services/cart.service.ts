import { query } from "../config/db.js"
import { AppError } from "../middleware/error.middleware.js"


type CartLine = {
    productId: number,
    slug: string,
    title: string,
    imageUrl: string | null,
    altText: string |null,
    unitPrice: string,
    stockQuantity: number,
    quantity: number,
    lineTotal: string,
    subtotal: string
}

type CartEntry = CartLine & { cartItemId: number };

export type Cart = {
    items: Omit<CartEntry, "subtotal">[];
    subtotal: string;
    itemCount: number;
};

const MAX_CART_LINES = 50;

const productNotFoundError = (details: Record<string, string>) => 
    new AppError(404, "PRODUCT_NOT_FOUND", "Some products in the cart do not exist.", details);

const insufficientStockError = (details: Record<string, string>) => 
    new AppError(409, "INSUFFICIENT_STOCK", "Some quantities exceed the available stock",details);


const GET_OR_CREATE_CART_SQL = `
    INSERT INTO carts (user_id)
    VALUES ($1)
    ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
    RETURNING cart_id::int AS "cartId"`;

async function getOrCreateCartId(userId: number): Promise<number> {
    const result = await query<{ cartId: number }>(GET_OR_CREATE_CART_SQL, [userId]);
    return result.rows[0].cartId;
}

const CART_ITEMS_SQL = `
    SELECT  ci.cart_item_id::int AS "cartItemId",
            p.product_id::int AS "productId",
            p.slug,
            p.title,
            p.image_url AS "imageUrl",
            p.image_alt AS "altText",
            p.price AS "unitPrice",
            p.stock_quantity AS "stockQuantity",
            ci.quantity,
            p.price * ci.quantity AS "lineTotal",
            sum(p.price * ci.quantity) OVER () AS subtotal
    FROM cart_items AS ci
    JOIN products AS p ON p.product_id = ci.product_id
    WHERE ci.cart_id = $1
    ORDER BY ci.cart_item_id`;

function buildCart(rows: CartEntry[]): Cart {
    let itemCount = 0;
    for (const row of rows) {
        itemCount += row.quantity;
    }

    const items = rows.map(({ subtotal, ...line }) => line);

    return {
        items,
        subtotal: rows.length > 0 ? rows[0].subtotal : "0.00",
        itemCount,
    };
}

async function readCart(cartId: number): Promise<Cart> {
    const result = await query<CartEntry>(CART_ITEMS_SQL, [cartId]);
    return buildCart(result.rows);
}

export async function getCart(userId: number): Promise<Cart> {
    const cartId = await getOrCreateCartId(userId);
    return readCart(cartId);
}

const PRODUCT_STOCK_SQL = `
    SELECT  p.title,
            p.stock_quantity AS "stockQuantity",
            COALESCE(ci.quantity, 0) AS "inCart",
            (SELECT count(*)::int FROM cart_items WHERE cart_id = $1) AS "lineCount"
    FROM products AS p
    LEFT JOIN cart_items AS ci
        ON ci.product_id = p.product_id AND ci.cart_id = $1
    WHERE p.product_id = $2`;

const UPSERT_CART_ITEM_SQL = `
    INSERT INTO cart_items (cart_id, product_id, quantity)
    VALUES ($1, $2, $3)
    ON CONFLICT (cart_id, product_id)
    DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`;

function stockMessage(title: string, stock: number, inCart: number): string {
    if (stock === 0) {
        return `${title} is out of stock.`;
    }
    if (inCart > 0) {
        return `Only ${stock} of ${title} available, and you already have ${inCart} in your cart.`;
    }
    return `Only ${stock} of ${title} available.`;
}

export async function addToCart(userId: number, productId: number, quantity: number): Promise<Cart> {
    const cartId = await getOrCreateCartId(userId);

    const found = await query<{ title: string; stockQuantity: number; inCart: number; lineCount: number }>(
    PRODUCT_STOCK_SQL,
    [cartId, productId]
    );
    const product = found.rows[0];

    if (!product) {
        throw productNotFoundError({ productId: `Product ${productId} does not exist.` });
    }
    if (product.inCart === 0 && product.lineCount >= MAX_CART_LINES) {
    throw new AppError(409, "CART_FULL", `Your cart can hold at most ${MAX_CART_LINES} different products.`);
}

    if (product.inCart + quantity > product.stockQuantity) {
        throw insufficientStockError({
            quantity: stockMessage(product.title, product.stockQuantity, product.inCart),
        });
    }

    await query(UPSERT_CART_ITEM_SQL, [cartId, productId, quantity]);
    return readCart(cartId);
}

const ITEM_STOCK_SQL = `
    SELECT p.title, p.stock_quantity AS "stockQuantity"
    FROM cart_items AS ci
    JOIN products AS p ON p.product_id = ci.product_id
    WHERE ci.cart_item_id = $1 AND ci.cart_id = $2`;

const UPDATE_ITEM_QUANTITY_SQL = `
    UPDATE cart_items
    SET quantity = $1
    WHERE cart_item_id = $2 AND cart_id = $3`;

const DELETE_ITEM_SQL = `
    DELETE FROM cart_items
    WHERE cart_item_id = $1 AND cart_id = $2`;

function cartItemNotFoundError(): AppError {
    return new AppError(404, "CART_ITEM_NOT_FOUND", "That item is not in your cart.");
}

export async function updateCartItem(userId: number, itemId: number, quantity: number): Promise<Cart> {
    const cartId = await getOrCreateCartId(userId);

    const found = await query<{ title: string; stockQuantity: number }>(ITEM_STOCK_SQL, [itemId, cartId]);
    const item = found.rows[0];

    if (!item) {
        throw cartItemNotFoundError();
    }

    if (quantity > item.stockQuantity) {
        throw insufficientStockError({
            quantity: stockMessage(item.title, item.stockQuantity, 0),
        });
    }

    await query(UPDATE_ITEM_QUANTITY_SQL, [quantity, itemId, cartId]);
    return readCart(cartId);
}

export async function removeCartItem(userId: number, itemId: number): Promise<Cart> {
    const cartId = await getOrCreateCartId(userId);

    const result = await query(DELETE_ITEM_SQL, [itemId, cartId]);
    if ((result.rowCount ?? 0) === 0) {
        throw cartItemNotFoundError();
    }

    return readCart(cartId);
}



