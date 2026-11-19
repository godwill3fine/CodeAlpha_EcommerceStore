CREATE TABLE cart_items (
    cart_item_id  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cart_id       BIGINT  NOT NULL,
    product_id    BIGINT  NOT NULL,
    quantity      INTEGER NOT NULL,

    CONSTRAINT cart_items_cart_id_fkey
        FOREIGN KEY (cart_id) REFERENCES carts (cart_id) ON DELETE CASCADE,
    CONSTRAINT cart_items_product_id_fkey
        FOREIGN KEY (product_id) REFERENCES products (product_id) ON DELETE CASCADE,
    -- Each product may appear only once per cart.
    CONSTRAINT cart_items_cart_product_key UNIQUE (cart_id, product_id),
    CONSTRAINT cart_items_quantity_positive CHECK (quantity >= 1)
);