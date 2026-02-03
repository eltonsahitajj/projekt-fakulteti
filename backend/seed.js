const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

async function seedDatabase() {
    const db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    const products = [
        // LAPTOPS
        ['MacBook Pro 14', 1999.99, 10, 'Laptops', 'https://images.unsplash.com/photo-1517336714460-450d749500c7'],
        ['Dell XPS 15', 1549.00, 5, 'Laptops', 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45'],
        ['ASUS ROG Zephyrus', 2100.00, 3, 'Laptops', 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed'],
        ['Lenovo ThinkPad X1', 1300.00, 8, 'Laptops', 'https://images.unsplash.com/photo-1541807084-5c52b6b3adef'],
        
        // PHONES
        ['iPhone 15 Pro', 1199.00, 15, 'Phones', 'https://images.unsplash.com/photo-1696446701796-da61225697cc'],
        ['Samsung Galaxy S24', 999.99, 12, 'Phones', 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf'],
        ['Google Pixel 8', 799.00, 7, 'Phones', 'https://images.unsplash.com/photo-1598327105666-5b89351aff97'],
        ['OnePlus 12', 899.00, 6, 'Phones', 'https://images.unsplash.com/photo-1678911820864-e2c567c655d7'],

        // ACCESSORIES
        ['AirPods Max', 549.00, 20, 'Accessories', 'https://images.unsplash.com/photo-1613040819283-b7cf1a3c0b20'],
        ['Sony WH-1000XM5', 399.00, 14, 'Accessories', 'https://images.unsplash.com/photo-1618366712277-7216174d8226'],
        ['Logitech MX Master 3S', 99.00, 25, 'Accessories', 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46'],
        ['Mechanical Keyboard RGB', 129.99, 30, 'Accessories', 'https://images.unsplash.com/photo-1511467687858-23d96c32e4ae'],
        
        // MONITOR & GAMING
        ['Samsung Odyssey G9', 1299.00, 4, 'Gaming', 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf'],
        ['PlayStation 5', 499.99, 10, 'Gaming', 'https://images.unsplash.com/photo-1606813907291-d86ebb9c74ad'],
        ['Xbox Series X', 499.00, 8, 'Gaming', 'https://images.unsplash.com/photo-1621259182978-f09e5e2ca1ff'],
        ['Nintendo Switch OLED', 349.00, 11, 'Gaming', 'https://images.unsplash.com/photo-1578303512726-804f1e27ee3b'],

        // SMART HOME & OTHERS
        ['Apple Watch Ultra', 799.00, 9, 'Watches', 'https://images.unsplash.com/photo-1434493907317-a46b5bc78344'],
        ['iPad Pro M2', 1099.00, 6, 'Tablets', 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0'],
        ['DJI Mini 4 Pro', 759.00, 3, 'Drones', 'https://images.unsplash.com/photo-1473968512647-3e44a224fe8f'],
        ['GoPro Hero 12', 399.00, 10, 'Cameras', 'https://images.unsplash.com/photo-1526170315873-3a56162820d2']
    ];

    console.log("⏳ Duke shtuar produktet...");

    for (const p of products) {
        await db.run(
            "INSERT INTO products (name, price, stock, category, image) VALUES (?, ?, ?, ?, ?)",
            p
        );
    }

    console.log("✅ U shtuan 20 produkte me sukses!");
    process.exit();
}

seedDatabase();