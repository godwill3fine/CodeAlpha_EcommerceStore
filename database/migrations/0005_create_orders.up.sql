CREATE TABLE orders (
    order_id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT         NOT NULL,
    status      VARCHAR(20)    NOT NULL DEFAULT 'placed',
    total       NUMERIC(12, 2) NOT NULL,
    created_at  TIMESTAMPTZ    NOT NULL DEFAULT now(),

    -- RESTRICT: a user with orders cannot be deleted, so order history is kept.
    CONSTRAINT orders_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE RESTRICT,
    CONSTRAINT orders_status_valid CHECK (status IN ('placed')),
    CONSTRAINT orders_total_non_negative CHECK (total >= 0)
);

CREATE INDEX orders_user_created_idx ON orders (user_id, created_at DESC);