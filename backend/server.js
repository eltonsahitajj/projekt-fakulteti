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
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// Sekretet për JWT
const ACCESS_SECRET = "sekret_access_123";
const REFRESH_SECRET = "sekret_refresh_456";

let db;

// 1. Lidhja me SQLite (SQL)
(async () => {
    db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    // Tabela e Përdoruesve
    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            password TEXT NOT NULL,
            refreshToken TEXT
        )
    `);

    // Tabela e Produkteve (Për CRUD dhe Dyqanin)
    await db.exec(`
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            price REAL NOT NULL,
            stock INTEGER NOT NULL,
            category TEXT
        )
    `);

    // Shto adminin nëse nuk ekziston
    const admin = await db.get("SELECT * FROM users WHERE username = 'admin'");
    if (!admin) await db.run("INSERT INTO users (username, password) VALUES ('admin', '123456')");

    console.log("✅ SQL Ready (Users & Products)");
})();

// 2. Lidhja me MongoDB (NoSQL)
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tech_store_db')
    .then(() => console.log("✅ NoSQL Ready (MongoDB)"))
    .catch(err => console.log("❌ MongoDB Error", err));

const LogSchema = new mongoose.Schema({ action: String, details: String, time: { type: Date, default: Date.now } });
const Log = mongoose.model('Log', LogSchema);

// --- FUNKSIONET NDIHMËSE (JWT) ---
const generateTokens = (user) => {
    const accessToken = jwt.sign({ id: user.id, username: user.username }, ACCESS_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign({ id: user.id }, REFRESH_SECRET, { expiresIn: '7d' });
    return { accessToken, refreshToken };
};

// --- ROUTES ---

// LOGIN me Access & Refresh Tokens (Pika 1 Shtesë)
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await db.get("SELECT * FROM users WHERE username = ?", [username]);

    if (user && user.password === password) {
        const tokens = generateTokens(user);
        await db.run("UPDATE users SET refreshToken = ? WHERE id = ?", [tokens.refreshToken, user.id]);
        
        await new Log({ action: "Login Success", details: `User: ${username}` }).save();
        res.json({ ...tokens, message: "Mirësevini në Tech Store!" });
    } else {
        res.status(401).json("Kredencialet gabim!");
    }
});

// --- CRUD PËR PRODUKTET (Dyqani) ---

// READ: Merr të gjitha produktet
app.get('/api/products', async (req, res) => {
    const products = await db.all("SELECT * FROM products");
    res.json(products);
});

// CREATE: Shto produkt të ri
app.post('/api/products', async (req, res) => {
    const { name, price, stock, category } = req.body;
    const result = await db.run(
        "INSERT INTO products (name, price, stock, category) VALUES (?, ?, ?, ?)",
        [name, price, stock, category]
    );
    await new Log({ action: "Product Added", details: `Emri: ${name}` }).save();
    res.json({ id: result.lastID, name, price, stock, category });
});

// UPDATE: Përditëso produktin
app.put('/api/products/:id', async (req, res) => {
    const { id } = req.params;
    const { price, stock } = req.body;
    await db.run("UPDATE products SET price = ?, stock = ? WHERE id = ?", [price, stock, id]);
    await new Log({ action: "Product Updated", details: `ID: ${id}` }).save();
    res.json("Përditësuar me sukses");
});

// DELETE: Fshij produktin
app.delete('/api/products/:id', async (req, res) => {
    const { id } = req.params;
    await db.run("DELETE FROM products WHERE id = ?", id);
    await new Log({ action: "Product Deleted", details: `ID: ${id}` }).save();
    res.json("Fshirë");
});

// --- KERKIMI I AVANCUAR (Pika 5 Shtesë) ---
app.get('/api/search', async (req, res) => {
    const { query } = req.query;
    const q = `%${query}%`;
    const users = await db.all("SELECT username FROM users WHERE username LIKE ?", [q]);
    const products = await db.all("SELECT name FROM products WHERE name LIKE ?", [q]);
    const logs = await Log.find({ action: { $regex: query, $options: 'i' } }).limit(5);
    const categories = ["Laptops", "Phones", "Accessories", "Gaming", "Audio"].filter(c => c.toLowerCase().includes(query.toLowerCase()));
    const regions = ["Prishtina", "Tirana", "Shkup"].filter(r => r.toLowerCase().includes(query.toLowerCase()));

    res.json({ users, products, logs, categories, regions });
});

// WEB SOCKETS
io.on('connection', (socket) => {
    socket.on('send_notification', (data) => {
        io.emit('receive_notification', data);
    });
});

// EXPORT JSON
app.get('/api/export', async (req, res) => {
    const users = await db.all("SELECT * FROM users");
    const products = await db.all("SELECT * FROM products");
    res.json({ users, products });
});

app.get('/api/logs', async (req, res) => {
    const logs = await Log.find().sort({ time: -1 }).limit(10);
    res.json(logs);
});

server.listen(5000, () => console.log("🚀 Tech Store Server: http://localhost:5000"));