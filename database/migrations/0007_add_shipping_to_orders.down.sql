ALTER TABLE orders DROP CONSTRAINT orders_shipping_not_blank;
ALTER TABLE orders
    DROP COLUMN shipping_full_name,
    DROP COLUMN shipping_address,
    DROP COLUMN shipping_city,
    DROP COLUMN shipping_postal_code;