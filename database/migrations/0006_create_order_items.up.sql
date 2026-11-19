CREATE TABLE order_items (
    order_item_id  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id       BIGINT         NOT NULL,
    product_id     BIGINT         NOT NULL,
    product_title  VARCHAR(255)   NOT NULL,
    unit_price     NUMERIC(12, 2) NOT NULL,
    quantity       INTEGER        NOT NULL,

    CONSTRAINT order_items_order_id_fkey
        FOREIGN KEY (order_id) REFERENCES orders (order_id) ON DELETE CASCADE,
    -- RESTRICT: a product that has been ordered cannot be deleted.
    CONSTRAINT order_items_product_id_fkey
        FOREIGN KEY (product_id) REFERENCES products (product_id) ON DELETE RESTRICT,
    CONSTRAINT order_items_unit_price_non_negative CHECK (unit_price >= 0),
    CONSTRAINT order_items_quantity_positive CHECK (quantity >= 1)
);

CREATE INDEX order_items_order_idx ON order_items (order_id);