const express = require('express');
const mongoose = require('mongoose');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();

// --- MIDDLEWARE ---
app.use(cors({
    origin: "*", 
    methods: ["GET", "POST", "DELETE", "PUT"],
    credentials: true
}));
app.use(express.json());

const server = http.createServer(app);

// --- SOCKET.IO CONFIG ---
const io = new Server(server, { 
    cors: { 
        origin: "*", 
        methods: ["GET", "POST"],
        credentials: true
    },
    transports: ['websocket', 'polling']
});

const ACCESS_SECRET = "sekret_access_123";
let db;

// --- SQLITE (SQL DATABASE) ---
(async () => {
    db = await open({ filename: './database.sqlite', driver: sqlite3.Database });
    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE, password TEXT, role TEXT DEFAULT 'user');
        CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, price REAL, stock INTEGER, category TEXT, image TEXT);
        CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, product_id INTEGER, quantity INTEGER, order_date DATE);
        CREATE TABLE IF NOT EXISTS suppliers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, contact TEXT);
    `);

    const admin = await db.get("SELECT * FROM users WHERE username = 'admin'");
    if (!admin) await db.run("INSERT INTO users (username, password, role) VALUES ('admin', '123456', 'admin')");
    
    console.log("✅ SQL Ready (SQLite)");
})();

// --- MONGODB ATLAS (NOSQL DATABASE) ---
const mongoURI = "mongodb+srv://sahitajelton:Kos1ova2@cluster0.8psysd9.mongodb.net/tech_store?retryWrites=true&w=majority&appName=Cluster0";

mongoose.connect(mongoURI)
    .then(() => console.log("✅ NoSQL Ready (MongoDB Atlas Cloud)"))
    .catch(err => console.log("❌ MongoDB Error", err));

const Log = mongoose.model('Log', new mongoose.Schema({ 
    action: String, 
    details: String, 
    time: { type: String, default: () => new Date().toLocaleString() } 
}));

// --- AUTH ROUTES ---
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await db.get("SELECT * FROM users WHERE username = ?", [username]);
    if (user && user.password === password) {
        const accessToken = jwt.sign({ id: user.id, username: user.username, role: user.role }, ACCESS_SECRET);
        await new Log({ action: "Login", details: `Përdoruesi ${username} hyri në sistem` }).save();
        res.json({ accessToken, role: user.role, username: user.username });
    } else { 
        res.status(401).json("Përdoruesi ose fjalëkalimi i gabuar!"); 
    }
});

app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        const userExists = await db.get("SELECT * FROM users WHERE username = ?", [username]);
        if (userExists) return res.status(400).json("Ky përdorues ekziston!");
        await db.run("INSERT INTO users (username, password, role) VALUES (?, ?, 'user')", [username, password]);
        await new Log({ action: "Register", details: `Llogari e re: ${username}` }).save();
        res.json("U regjistrua me sukses!");
    } catch (err) {
        res.status(500).json("Gabim gjatë regjistrimit!");
    }
});

// --- DATA GET ROUTES ---
app.get('/api/products', async (req, res) => res.json(await db.all("SELECT * FROM products")));
app.get('/api/orders', async (req, res) => res.json(await db.all("SELECT * FROM orders")));
app.get('/api/suppliers', async (req, res) => res.json(await db.all("SELECT * FROM suppliers")));
app.get('/api/logs', async (req, res) => res.json(await Log.find().sort({ _id: -1 }).limit(50)));

// --- CRUD: DELETE ---
app.delete('/api/logs/:id', async (req, res) => {
    await Log.findByIdAndDelete(req.params.id);
    res.json("Logu u fshi");
});

app.delete('/api/products/:id', async (req, res) => {
    const product = await db.get("SELECT name FROM products WHERE id = ?", req.params.id);
    await db.run("DELETE FROM products WHERE id = ?", req.params.id);
    if(product) await new Log({ action: "Fshirje Produkti", details: `U fshi: ${product.name}` }).save();
    res.json("Fshirë");
});

app.delete('/api/suppliers/:id', async (req, res) => {
    await db.run("DELETE FROM suppliers WHERE id = ?", req.params.id);
    res.json("Furnitori u fshi");
});

// --- CRUD: POST (CREATE) ---
app.post('/api/products', async (req, res) => {
    const { name, price, stock, category, image } = req.body;
    const result = await db.run("INSERT INTO products (name, price, stock, category, image) VALUES (?, ?, ?, ?, ?)", [name, price, stock, category, image]);
    await new Log({ action: "Shtim Produkti", details: `Produkti: ${name}` }).save();
    io.emit('receive_notification', { message: `🆕 Produkt i ri: ${name}` });
    res.json({ id: result.lastID });
});

app.post('/api/suppliers', async (req, res) => {
    const { name, contact } = req.body;
    await db.run("INSERT INTO suppliers (name, contact) VALUES (?, ?)", [name, contact]);
    await new Log({ action: "Shtim Furnitori", details: `Furnitori: ${name}` }).save();
    res.json("Furnitori u shtua");
});

app.post('/api/orders', async (req, res) => {
    const { user_id, product_id, quantity } = req.body;
    const date = new Date().toISOString();
    const result = await db.run("INSERT INTO orders (user_id, product_id, quantity, order_date) VALUES (?, ?, ?, ?)", [user_id || 1, product_id, quantity, date]);
    await new Log({ action: "Porosi e Re", details: `ID Porosise SQL: ${result.lastID}` }).save();
    io.emit('receive_notification', { message: `🛒 Porosi e re! ID: #${result.lastID}` });
    res.json("Porosia u krye");
});

// --- CRUD: PUT (UPDATE) - SHTIMI I RI ---

app.put('/api/products/:id', async (req, res) => {
    const { name, price, stock, category, image } = req.body;
    await db.run(
        "UPDATE products SET name = ?, price = ?, stock = ?, category = ?, image = ? WHERE id = ?",
        [name, price, stock, category, image, req.params.id]
    );
    await new Log({ action: "Update Produkti", details: `ID: ${req.params.id} u modifikua` }).save();
    res.json("Produkti u përditësua");
});

app.put('/api/suppliers/:id', async (req, res) => {
    const { name, contact } = req.body;
    await db.run("UPDATE suppliers SET name = ?, contact = ? WHERE id = ?", [name, contact, req.params.id]);
    await new Log({ action: "Update Furnitori", details: `ID: ${req.params.id} u modifikua` }).save();
    res.json("Furnitori u përditësua");
});

app.put('/api/orders/:id', async (req, res) => {
    const { quantity } = req.body;
    await db.run("UPDATE orders SET quantity = ? WHERE id = ?", [quantity, req.params.id]);
    res.json("Sasia e porosisë u ndryshua");
});

app.get('/api/stats', async (req, res) => {
    const totalProducts = await db.get("SELECT COUNT(*) as count, SUM(price * stock) as value FROM products");
    const totalOrders = await db.get("SELECT COUNT(*) as count FROM orders");
    res.json({
        productCount: totalProducts.count,
        inventoryValue: totalProducts.value || 0,
        orderCount: totalOrders.count
    });
});


// --- SERVER START ---
server.listen(5005, '0.0.0.0', () => {
    console.log("🚀 Serveri po punon në http://localhost:5005");
});