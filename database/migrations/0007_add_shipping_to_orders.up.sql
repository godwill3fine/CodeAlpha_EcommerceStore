ALTER TABLE orders
    ADD COLUMN shipping_full_name   VARCHAR(100) NOT NULL,
    ADD COLUMN shipping_address     VARCHAR(255) NOT NULL,
    ADD COLUMN shipping_city        VARCHAR(100) NOT NULL,
    ADD COLUMN shipping_postal_code VARCHAR(20)  NOT NULL;

ALTER TABLE orders
    ADD CONSTRAINT orders_shipping_not_blank CHECK (
        btrim(shipping_full_name) <> ''
        AND btrim(shipping_address) <> ''
        AND btrim(shipping_city) <> ''
        AND btrim(shipping_postal_code) <> ''
    );