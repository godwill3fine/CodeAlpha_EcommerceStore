import { query } from "../config/db.js";

interface Product {
    id: number;
    slug: string;
    title: string;
    brand: string | null;
    description: string | null;
    price: string;
    imageUrl: string | null;
    altText: string | null;
    stockQuantity: number;
}

const PAGE_SIZE = 20;

const WHERE_CLAUSE = "WHERE title ILIKE $1 OR brand ILIKE $1";

const LIST_SQL = `
    SELECT
        product_id::int AS id,
        slug,
        title,
        brand,
        description,
        price,
        image_url AS "imageUrl",
        image_alt AS "altText",
        stock_quantity AS "stockQuantity"
    FROM products
    ${WHERE_CLAUSE}
    ORDER BY created_at DESC, product_id DESC
    LIMIT $2 OFFSET $3
`;

const COUNT_SQL = `
    SELECT count(*)::int AS total
    FROM products
    ${WHERE_CLAUSE}
`;

const DETAIL_SQL = `
    SELECT product_id::int AS id, slug, title, brand, description, price,
        image_url AS "imageUrl", image_alt AS "altText",
        stock_quantity AS "stockQuantity"
FROM products
WHERE product_id = $1
`;

export async function getProducts(pattern: string, page: number) {
    const offset = (page - 1) * PAGE_SIZE;

    const list = await query<Product>(LIST_SQL, [pattern, PAGE_SIZE, offset]);
    const count = await query<{ total: number }>(COUNT_SQL, [pattern]);

    const totalItems = count.rows[0].total;

    return {
        data: list.rows,
        pagination: {
            page,
            pageSize: PAGE_SIZE,
            totalItems,
            totalPages: Math.ceil(totalItems / PAGE_SIZE),
        },
    };
}

export async function getProductById(id: number) {
    const productDetail = await query<Product>(DETAIL_SQL, [id]);

    return productDetail.rows[0] ?? null;
}