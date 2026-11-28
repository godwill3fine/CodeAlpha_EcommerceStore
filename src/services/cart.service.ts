import { query } from "../config/db.js"
import { AppError } from "../middleware/error.middleware.js"

export type CartItemInput = {
    productId: number,
    quantity: number
}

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

const CART_LINES_SQL = `
    SELECT 	p.product_id::int AS "productId", 
		p.slug, 
		p.title, 
		p.image_url as "imageUrl", 
		p.image_alt as "altText",
		p.price as "unitPrice", 
		p.stock_quantity as "stockQuantity",
		c.quantity,
		p.price * c.quantity AS "lineTotal",
		sum(p.price * c.quantity) OVER () AS subtotal
    FROM unnest($1::int[], $2::int[]) WITH ORDINALITY AS c(product_id, quantity, position)
    JOIN products AS p ON p.product_id = c.product_id
    ORDER BY c.position;
`

export async function getCartLines(items: CartItemInput[]): 
    Promise<CartLine[]> {
        const ids =items.map((item) => item.productId);
        const quantities = items.map((item) => item.quantity);

        const result = await query <CartLine>(CART_LINES_SQL, [ids, quantities]);
        return result.rows;
    }

const productNotFoundError = (details: Record<string, string>) => 
    new AppError(404, "PRODUCT_NOT_FOUND", "Some products in the cart do not exist.", details);

const insufficientStockError = (details: Record<string, string>) => 
    new AppError(409, "INSUFFICIENT_STOCK", "Some quantities exceed the available stock",details);


export async function getCartSummary(items: CartItemInput[]){
    if(items.length === 0) {
        return { items: [], subtotal: "0.00", itemCount: 0};
    }

    const lines = await getCartLines(items);
    const found = new Set(lines.map((line) => line.productId));
    const problems: Record<string, string> = {};
    const stockProblems: Record<string, string> = {};

    for(let i=0; i<items.length; i++) {
        if(!found.has(items[i].productId)){
            problems[`items[${i}].productId`] = `Product ${items[i].productId} does not exist.`;

        }
    }

    if(Object.keys(problems).length > 0){
        throw productNotFoundError(problems);
    }

    for(let i=0; i<lines.length; i++) {
        if(lines[i].quantity > lines[i].stockQuantity){
            if(lines[i].stockQuantity === 0){
                stockProblems[`items[${i}].quantity`] = `${lines[i].title} is out of stock.`;
            } else {
                stockProblems[`items[${i}].quantity`] = `Only ${lines[i].stockQuantity} of ${lines[i].title} available.`;
            }
        }
    }

    if(Object.keys(stockProblems).length > 0) {
        throw insufficientStockError(stockProblems);
    }
    
    const subtotal = lines[0].subtotal;

    let itemCount = 0;
    for (const line of lines){
        itemCount += line.quantity;
    }

    const summaryItems = lines.map((line) => ({
        productId: line.productId,
        slug: line.slug,
        title: line.title,
        imageUrl: line.imageUrl,
        altText: line.altText,
        unitPrice: line.unitPrice,
        stockQuantity: line.stockQuantity,
        quantity: line.quantity,
        lineTotal: line.lineTotal
    }));

    return { items: summaryItems, subtotal, itemCount };
}