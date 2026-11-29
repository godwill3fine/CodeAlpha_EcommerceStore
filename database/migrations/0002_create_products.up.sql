CREATE TABLE products (
    product_id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug            VARCHAR(255)  NOT NULL,
    title           VARCHAR(255)  NOT NULL,
    brand           VARCHAR(255),
    description     TEXT,
    price           NUMERIC(12, 2) NOT NULL,
    image_url       TEXT,
    image_alt       VARCHAR(255),
    stock_quantity  INTEGER       NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT products_slug_key UNIQUE (slug),
    CONSTRAINT products_price_non_negative CHECK (price >= 0),
    CONSTRAINT products_stock_non_negative CHECK (stock_quantity >= 0)
);