const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
 
const app = express();
const PORT = 3000;
 
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));
 
// =========================
// MySQL Connection
// =========================
const db = mysql.createConnection({
  host: "db.it.pointpark.edu",
  user: "subscriptionprices",
  password: "zgZRxOybiaepQIwL",
  database: "subscriptionprices",
  port: 3306
});
 
db.connect((err) => {
  if (err) {
    console.error("Database connection failed:", err);
    return;
  }
 
  console.log("Connected to MySQL database");
 
  // Create tables if they don't exist yet
  db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => { if (err) console.error("Could not create users table:", err.message); });
 
  db.query(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_email VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      cost DECIMAL(10,2) NOT NULL,
      category VARCHAR(100),
      renewal_date DATE,
      notes TEXT,
      status VARCHAR(50) DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => { if (err) console.error("Could not create subscriptions table:", err.message); });
});
 
// =========================
// Root Route
// =========================
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/index.html");
});
 
// =========================
// Login Route
// =========================
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
 
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }
 
  const sql = `
    SELECT id, email
    FROM users
    WHERE email = ? AND password = ?
  `;
 
  db.query(sql, [email, password], (err, results) => {
    if (err) {
      console.error("Login error:", err);
      return res.status(500).json({ error: "Database error" });
    }
 
    if (results.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
 
    res.json({
      success: true,
      userId: results[0].id,
      email: results[0].email
    });
  });
});
 
// =========================
// Signup Route
// =========================
app.post("/api/signup", (req, res) => {
  const { email, password } = req.body;
 
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }
 
  const sql = `
    INSERT INTO users (email, password)
    VALUES (?, ?)
  `;
 
  db.query(sql, [email, password], (err, results) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ error: "Email already exists" });
      }
 
      console.error("Signup error:", err);
      return res.status(500).json({ error: "Database error" });
    }
 
    res.json({
      success: true,
      userId: results.insertId,
      email
    });
  });
});
 
// =========================
// Add Subscription
// =========================
app.post("/api/add-subscription", (req, res) => {
  const { user_email, name, cost, category, renewal_date, notes, status } = req.body;
 
  if (!user_email || !name || !cost) {
    return res.status(400).json({ error: "user_email, name, and cost are required" });
  }
 
  db.query(
    `INSERT INTO subscriptions (user_email, name, cost, category, renewal_date, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [user_email, name, cost, category || null, renewal_date || null, notes || null, status || "active"],
    (err, results) => {
      if (err) {
        console.error("Error adding subscription:", err.message);
        return res.status(500).json({ error: "Database error" });
      }
      res.json({ success: true, id: results.insertId });
    }
  );
});
 
// =========================
// Popular Services
// =========================
app.get("/api/subscriptions", (req, res) => {
  const sql = `
    SELECT 
      id AS service_id,
      name,
      category AS description,
      cost AS price,
      icon
    FROM popular_services
    ORDER BY id
  `;
 
  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching popular services:", err);
      return res.status(500).json({ error: "Database error" });
    }
 
    res.json(results);
  });
});
 
// =========================
// One Popular Service by ID
// =========================
app.get("/api/subscriptions/:id", (req, res) => {
  const { id } = req.params;
 
  const sql = `
    SELECT 
      id AS service_id,
      name,
      category AS description,
      cost AS price,
      icon
    FROM popular_services
    WHERE id = ?
  `;
 
  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error("Error fetching subscription detail:", err);
      return res.status(500).json({ error: "Database error" });
    }
 
    if (results.length === 0) {
      return res.status(404).json({ error: "Subscription not found" });
    }
 
    res.json(results[0]);
  });
});
 
// =========================
// News / Recent Updates
// =========================
app.get("/api/news-updates", (req, res) => {
  const sql = `
    SELECT
      id,
      title,
      tag,
      tag_class,
      price_change,
      created_at
    FROM news
    ORDER BY created_at DESC
  `;
 
  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching news:", err);
      return res.status(500).json({ error: "Database error" });
    }
 
    res.json(results);
  });
});
 
// =========================
// Other Plans
// =========================
app.get("/api/plans", (req, res) => {
  const sql = `
    SELECT
      name,
      category AS description,
      cost AS price
    FROM popular_services
    ORDER BY name
  `;
 
  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching plans:", err);
      return res.status(500).json({ error: "Database error" });
    }
 
    res.json(results);
  });
});
 
// =========================
// Saved Subscriptions
// =========================
app.get("/api/saved-subscriptions", (req, res) => {
  const { email } = req.query;
 
  let sql = `
    SELECT
      id,
      name,
      cost,
      category,
      renewal_date,
      notes,
      status,
      created_at,
      user_email
    FROM subscriptions
  `;
 
  const params = [];
 
  if (email) {
    sql += ` WHERE user_email = ?`;
    params.push(email);
  }
 
  sql += ` ORDER BY renewal_date ASC`;
 
  db.query(sql, params, (err, results) => {
    if (err) {
      console.error("Error fetching saved subscriptions:", err);
      return res.status(500).json({ error: "Database error" });
    }
 
    res.json(results);
  });
});
 
// =========================
// Price History for Chart
// =========================
app.get("/api/subscriptions/:id/prices", (req, res) => {
  const { id } = req.params;
 
  const sql = `
    SELECT 
      id AS service_id,
      name,
      cost
    FROM popular_services
    WHERE id = ?
  `;
 
  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error("Error fetching price history:", err);
      return res.status(500).json({ error: "Database error" });
    }
 
    if (results.length === 0) {
      return res.status(404).json({ error: "Subscription not found" });
    }
 
    const currentPrice = parseFloat(results[0].cost);
 
    const history = [
      { price: Math.max(currentPrice - 2, 0.99), effective_date: "2024-01-01" },
      { price: Math.max(currentPrice - 1, 0.99), effective_date: "2024-06-01" },
      { price: currentPrice, effective_date: "2025-01-01" }
    ];
 
    res.json(history);
  });
});
 
// =========================
// Start Server
// =========================
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});