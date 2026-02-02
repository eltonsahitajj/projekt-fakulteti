const express = require('express');
const mysql = require('mysql2');
const mongoose = require('mongoose');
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

// 1. Lidhja me MySQL
const db = mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DB
});

db.connect(err => {
    if (err) console.log("MySQL Error: ", err);
    else console.log("✅ MySQL u lidh!");
});

// 2. Lidhja me MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ MongoDB u lidh!"))
    .catch(err => console.log("MongoDB Error: ", err));

// Model NoSQL (për Logs)
const LogSchema = new mongoose.Schema({ action: String, time: Date });
const Log = mongoose.model('Log', LogSchema);

// 3. API - Regjistrimi (SQL)
app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    const query = "INSERT INTO users (username, password) VALUES (?, ?)";
    db.query(query, [username, password], (err, result) => {
        if (err) return res.status(500).json(err);
        
        // Ruajmë veprimin në NoSQL (Kërkesa 1 - NoSQL Integration)
        const newLog = new Log({ action: `User ${username} u regjistrua`, time: new Date() });
        newLog.save();

        res.json({ message: "User i regjistruar!" });
    });
});

// 4. Real-time Notifications (Veçoria Shtesë 4)
io.on('connection', (socket) => {
    console.log('Një përdorues u lidh');
    socket.on('send_notification', (data) => {
        io.emit('receive_notification', data);
    });
});

// 5. Data Export (Veçoria Shtesë 11)
app.get('/api/export', (req, res) => {
    db.query("SELECT * FROM users", (err, results) => {
        if (err) return res.status(500).send(err);
        res.setHeader('Content-Type', 'application/json');
        res.attachment('users.json');
        res.send(JSON.stringify(results));
    });
});

server.listen(5000, () => console.log("Serveri po punon në portin 5000"));