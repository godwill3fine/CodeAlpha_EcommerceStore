# Requirement Analysis: Simple E-commerce Website

## 1. Scope

### In scope

- Product catalogue (browse and search)
- Product details
- Shopping cart
- Registration and login
- Order processing (simple checkout)
- Stock validation (simple)

### Out of scope (for now)

These were deliberately left out. Do not design for them yet.

- Product variants
- Customer reviews or ratings
- Advanced filtering and sorting
- Coupon codes and discounts
- Email verification
- Password reset
- Guest carts and guest cart merging
- Payment gateway integration
- Shipping methods and address management
- Wishlist and "save for later"
- "Buy now" (checkout is always through the cart)
- Related products
- Product categories and breadcrumbs
- Multiple images, video, rich text descriptions and technical specification tables
- User roles and an admin interface (products come from seed data)
- Account lockout and rate limiting
- Taxes and shipping costs

---

## 2. General Rules

- **Authentication:** Browsing and searching products is public. Adding to cart, checkout and viewing orders require login.
- **Authorization:** A user can only see and change their own cart and orders.
- **Money:** One currency. Store amounts as integers in minor units (e.g. cents), or as `DECIMAL`. Never use floating point.
- **Email:** Trimmed and lowercased before use.
- **Passwords:** Sent as plain text only over HTTPS. Stored hashed (bcrypt or argon2), never in plain text.
- **Quantity:** A whole number of at least 1.

---

## 3. Product Listing

### User actions

- **Browse** the product catalogue as a grid or list, moving between pages (standard pagination).
- **Search** products by keyword.
- **View quick details** on each product card: thumbnail, title, price, brand.
- **Open** the full product details page.
- **Add to cart** directly from a card (requires login; see Shopping Cart).

### Information the application needs

- Product: `product_id`, title, price, brand, thumbnail image, stock status (in stock / out of stock).
- Search term (trimmed). An empty search returns the full catalogue.
- Pagination: current page and page size (default 20).
- Sort order: fixed, newest first. This keeps pagination stable. User-selectable sorting is out of scope.
- Whether the user is logged in.

### On success

- Render the products as a grid or list.
- Update the pagination controls.
- Keep the browser URL in sync with the page and search term.
- **Zero results** is a valid success. Show `No products found`.

### On failure

- Show a friendly message: `We are having trouble loading products right now`.
- Provide a **Retry** button that repeats the request.

---

## 4. Product Details

### 4.1. User actions

- View the product's image, description and price.
- See whether the product is in stock.
- Choose a quantity.
- **Add to cart.**

### 4.2. Information the application needs

- `product_id` and a URL-friendly `slug`.
- Title, brand, price.
- Description (plain text).
- Main image (`image_url`, `alt_text`).
- Stock quantity (used for availability).
- Whether the user is logged in.

### 4.3. On success

- Render the full product view.
- If out of stock, show `Out of stock` and disable the Add to cart button.

### 4.4. On failure

- `404`: show a "Product not found" page with a link back to the catalogue.
- `500` / `503`: show a friendly error with a Retry button.

---

## 5. Stock (Simple)

- `stock_quantity` is stored on the product and is never negative.
- **Product pages and cards** show in stock or out of stock.
- **Adding to cart:** reject a quantity that would put the cart above the available stock. Show `Only N left in stock`.
- **Checkout:** stock is checked again at checkout and decremented in the same database transaction that creates the order (see Order Processing).
- Stock is not reserved while items sit in a cart.

---

## 6. Shopping Cart

### 6.1. User actions

- View cart contents.
- Update item quantity.
- Remove an item.
- Clear the entire cart.
- Proceed to checkout.

Adding to the cart requires login. A logged-out user who clicks **Add to cart** is redirected to login, then returned to the product they were viewing.

### 6.2. Information the application needs

- `cart_id`, owned by one `user_id`. Each user has one active cart.
- Cart items:
  - `cart_item_id`
  - `product_id`
  - `quantity`
- A product appears at most once per cart (unique on `cart_id` + `product_id`).
- Price is **not** stored on the cart item. The cart shows the product's current price, and the price is only copied when an order is placed.

### 6.3. On success

- Update the cart badge and totals.
- Show a confirmation such as `Added to cart`.
- Adding a product already in the cart increases its quantity.
- When the quantity is updated or an item is removed, update the subtotal.
- When the last item is removed, show an empty cart state.

### 6.4. On failure

- Quantity above stock: show `Only N left in stock` and keep the current quantity.
- Item no longer available (out of stock or product removed): flag the item in the cart and block checkout until the user fixes it.
- Server or network error: show a friendly message with a retry option.

---

## 7. Registration

### 7.1. User actions

- Fill in and submit the registration form.

### 7.2. Information the application needs

- Email (trimmed, lowercased). Must be unique.
- Password (minimum 8 characters).
- Full name.

### 7.3. On success

- Create the account.
- Log the user in automatically and redirect them to the page they came from, or the catalogue.

### 7.4. On failure

- Show inline, field-level errors and highlight invalid fields.
- Keep non-sensitive inputs and clear the password field.
- **Duplicate email** (`409`): show `An account with this email already exists`, with a `Log in` link.
- Server or network error: show a friendly message and let the user retry.

---

## 8. Login and Logout

### 8.1. User actions

- Submit email and password.
- Log out.

### 8.2. Information the application needs

- Email (trimmed, lowercased) and password.

### 8.3. On success

- Login: redirect to the page the user originally wanted, or the catalogue.
- Logout: end the session and return to the catalogue.

### 8.4. On failure

- Show `Invalid email or password. Please try again.` Never reveal which of the two was wrong.
- Keep the email and clear the password field.

---

## 9. Order Processing

### 9.1. User actions

- Start checkout from the cart.
- Review the order and confirm it.
- View the order confirmation.

### 9.2. Information the application needs

- `user_id` and the active `cart_id`.
- Cart items with current prices.
- Order total (the sum of line totals, with no tax or shipping).

### Checkout steps

1. The customer reviews the cart items and the total.
2. The system validates that each product exists and has enough stock.
3. The customer confirms the order.
4. In **one database transaction**, the system:
   - re-checks and decrements stock using a condition such as `UPDATE ... SET stock_quantity = stock_quantity - qty WHERE product_id = ? AND stock_quantity >= qty`, so two buyers cannot take the last item
   - creates the order (`order_id`, `user_id`, `status = placed`, `total`, `created_at`)
   - creates the order items (`order_item_id`, `order_id`, `product_id`, `product_title`, `unit_price`, `quantity`)
   - clears the cart
5. If any step fails, the whole transaction rolls back. No partial orders and no stock changes.
6. The customer is shown an order confirmation.

Order items store the title and unit price at the time of purchase, so later product changes do not alter past orders.

### 9.3. On success

- Redirect to the order confirmation page (order number, items, total).
- Reset the header cart badge.

### 9.4. On failure

- **Item out of stock, or less stock than requested** (`409`): the order is not created. Show a message naming the affected item(s) and a link back to the cart.
- **Price changed since the user reviewed the order** (`409`): the order is not created. Show the updated total and ask the user to confirm again.
- **Server or network error:** show `We couldn't place your order. You have not been charged.` and a retry option. Retrying must not create a duplicate order.

### Viewing orders later

- A simple **My orders** page lists the user's orders, newest first.
- Each order has its own page (`/orders/{order_id}`), visible only to the user who placed it.

---

## 10. Backend Behaviour

### Status codes

| Code | When |
| ------ | ------ |
| `400` / `422` | Malformed or invalid input (bad quantity, short password, invalid email) |
| `401` | Not logged in, or invalid credentials |
| `403` | Logged in but not allowed to access the resource |
| `404` | Product, cart item or order does not exist (also used for another user's order, so its existence isn't revealed) |
| `409` | Conflict: duplicate email, or insufficient stock |
| `500` / `503` | Database failure, query timeout, or other system error |

### Error responses

- Sanitize every error response. Never expose stack traces, SQL or internal details.
- Return a consistent shape, for example `{ "error": { "code": "...", "message": "..." } }`.
- Log full error details on the server only.

### Testing failure

Each status code above should have at least one test: invalid input, unauthenticated access, accessing another user's order, missing product, duplicate registration, overselling, and a simulated database failure.

---

## 11. Later (not part of this version)

Items from the out-of-scope list are expected to be added later. The data model should not block them, but nothing needs to be built for them now.
