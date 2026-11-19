const path = require("path");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const { Client } = require("pg");

const products = [
    {
        slug: "sony-wh-1000xm5-wireless-headphones",
        title: "Sony WH-1000XM5 Wireless Noise-Canceling Headphones",
        brand: "Sony",
        description: "Over-ear wireless headphones with dual-processor active noise cancellation, 30-hour battery life, multipoint Bluetooth connectivity, and a lightweight soft-fit leather design.",
        price: 349.99,
        image_url: "/images/products/sony-wh-1000xm5.jpg",
        image_alt: "Matte black Sony WH-1000XM5 over-ear wireless headphones angled to show the earcup and headband",
        stock_quantity: 24
    },
    {
        slug: "keychron-k2-pro-mechanical-keyboard",
        title: "Keychron K2 Pro QMK/VIA Wireless Mechanical Keyboard",
        brand: "Keychron",
        description: "Compact 75% layout mechanical keyboard featuring hot-swappable tactile switches, double-shot PBT keycaps, white LED backlighting, and Bluetooth or USB-C wired modes.",
        price: 119.00,
        image_url: "/images/products/keychron-k2-pro.jpg",
        image_alt: "Keychron K2 Pro 75% mechanical keyboard with dark gray and orange PBT keycaps on a desk",
        stock_quantity: 42
    },
    {
        slug: "logitech-mx-master-3s-wireless-mouse",
        title: "Logitech MX Master 3S Performance Wireless Mouse",
        brand: "Logitech",
        description: "Ergonomic wireless mouse equipped with an 8,000 DPI track-on-glass sensor, quiet-click buttons, MagSpeed electromagnetic scroll wheel, and USB-C quick charging.",
        price: 99.99,
        image_url: "/images/products/logitech-mx-master-3s.jpg",
        image_alt: "Graphite Logitech MX Master 3S ergonomic mouse showing the thumb wheel and side buttons",
        stock_quantity: 55
    },
    {
        slug: "anker-737-power-bank-24000mah",
        title: "Anker 737 Power Bank (PowerCore 24K)",
        brand: "Anker",
        description: "High-capacity 24,000mAh portable charger delivering up to 140W two-way USB-C Power Delivery with a smart digital display showing real-time wattage and battery health.",
        price: 109.99,
        image_url: "/images/products/anker-737-power-bank.jpg",
        image_alt: "Black Anker 737 portable power bank standing upright with its digital battery display lit",
        stock_quantity: 31
    },
    {
        slug: "bellroy-classic-backpack-20l",
        title: "Bellroy Classic Backpack 20L",
        brand: "Bellroy",
        description: "Everyday water-resistant recycled woven backpack with a padded 16-inch laptop sleeve, quick-access top valuables pocket, contoured back panel, and internal organization.",
        price: 149.00,
        image_url: "/images/products/bellroy-classic-backpack.jpg",
        image_alt: "Charcoal gray Bellroy Classic Backpack 20L photographed from a three-quarter front angle",
        stock_quantity: 19
    },
    {
        slug: "fellow-stagg-ekg-electric-kettle",
        title: "Fellow Stagg EKG Electric Pour-Over Kettle",
        brand: "Fellow",
        description: "0.9-liter stainless steel gooseneck electric kettle with degree-by-degree PID temperature control, a 60-minute hold mode, and a built-in brew stopwatch.",
        price: 165.00,
        image_url: "/images/products/fellow-stagg-ekg.jpg",
        image_alt: "Matte black Fellow Stagg EKG gooseneck kettle resting on its minimalist temperature control base",
        stock_quantity: 14
    },
    {
        slug: "hydro-flask-32oz-wide-mouth-bottle",
        title: "Hydro Flask 32 oz Wide Mouth Water Bottle",
        brand: "Hydro Flask",
        description: "Double-wall vacuum-insulated 18/8 pro-grade stainless steel bottle that keeps beverages cold for up to 24 hours, finished with a slip-free powder coat and leakproof Flex Cap.",
        price: 44.95,
        image_url: "/images/products/hydro-flask-32oz.jpg",
        image_alt: "Pacific blue 32-ounce Hydro Flask wide mouth insulated bottle with a black strap cap",
        stock_quantity: 78
    },
    {
        slug: "dell-ultrasharp-27-4k-usb-c-monitor",
        title: "Dell UltraSharp 27 4K USB-C Hub Monitor",
        brand: "Dell",
        description: "27-inch 4K UHD IPS Black display with 98% DCI-P3 color coverage, ComfortView Plus low blue light technology, and a built-in USB-C hub providing up to 90W laptop charging.",
        price: 579.99,
        image_url: "/images/products/dell-ultrasharp-27.jpg",
        image_alt: "Dell UltraSharp 27-inch 4K monitor with ultra-thin bezels mounted on a silver adjustable stand",
        stock_quantity: 8
    },
    {
        slug: "yeti-rambler-20oz-travel-mug",
        title: "YETI Rambler 20 oz Stainless Steel Travel Mug",
        brand: "YETI",
        description: "Cup-holder-friendly insulated stainless steel travel mug with a 360-degree welded handle, dishwasher-safe construction, and leak-resistant Stronghold lid.",
        price: 38.00,
        image_url: "/images/products/yeti-rambler-20oz.jpg",
        image_alt: "Navy blue YETI Rambler 20 oz travel mug with a side handle and black twist-on lid",
        stock_quantity: 64
    },
    {
        slug: "peak-design-tech-pouch-sage",
        title: "Peak Design Tech Pouch",
        brand: "Peak Design",
        description: "Weatherproof 200D recycled nylon organizer featuring origami-style internal pockets, elastic accessory loops, and a cable pass-through for charging devices inside the bag.",
        price: 59.95,
        image_url: "/images/products/peak-design-tech-pouch.jpg",
        image_alt: "Sage green Peak Design Tech Pouch unzipped slightly to show its structured exterior shell",
        stock_quantity: 0
    }

    
];

async function seedProducts() {
    const client = new Client({
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "ecommerce_store"
    });

    try {
        await client.connect();
        console.log("Connected to database.");

        await client.query("BEGIN");

        const query = `
            INSERT INTO products (
                slug,
                title,
                brand,
                description,
                price,
                image_url,
                image_alt,
                stock_quantity
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (slug) DO UPDATE SET
                title = EXCLUDED.title,
                brand = EXCLUDED.brand,
                description = EXCLUDED.description,
                price = EXCLUDED.price,
                image_url = EXCLUDED.image_url,
                image_alt = EXCLUDED.image_alt,
                stock_quantity = EXCLUDED.stock_quantity;
        `;

        for (const product of products) {
            await client.query(query, [
                product.slug,
                product.title,
                product.brand,
                product.description,
                product.price,
                product.image_url,
                product.image_alt,
                product.stock_quantity
            ]);
        }

        await client.query("COMMIT");
        console.log(`Seeded ${products.length} products successfully.`);
    } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
    } finally {
        await client.end();
        console.log("Database connection closed.");
    }
}

seedProducts()
    .then(() => {
        process.exit(0);
    })
    .catch((err) => {
        console.log("Seed failed:", err);
        process.exit(1);
    });
