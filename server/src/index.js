const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const pool = require("../db"); // satu connection pool untuk SEMUA route

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// =====================================================================
// FUNGSI BANTU
// =====================================================================
// Express 4 tidak menangkap error dari async function, jadi dibungkus.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const isBlank = (v) => typeof v !== "string" || v.trim() === "";

// SELECT produk + nama kategori. Tidak ada input pengguna di sini.
const PRODUCT_SELECT = `
  SELECT p.id, p.title, p.price, p.description, p.image, p.stock,
         p.category_id, c.name AS category
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id`;

// DECIMAL dikirim mysql2 sebagai string ("59.90"), ubah jadi angka untuk JSON.
const toProduct = (row) => ({ ...row, price: Number(row.price) });

function validateProduct(body) {
  const errors = [];
  const { title, price, description, category, image, stock } = body || {};
  if (isBlank(title)) errors.push("title is required (string)");
  if (typeof price !== "number" || !(price > 0)) errors.push("price is required (number > 0)");
  if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) errors.push("stock must be an integer >= 0");
  for (const [name, value] of Object.entries({ description, category, image })) {
    if (value !== undefined && value !== null && typeof value !== "string") errors.push(`${name} must be a string`);
  }
  return errors;
}

// Nama kategori -> id. Kalau belum ada, dibuat. Semua query memakai placeholder (?).
async function categoryIdFromName(name) {
  const clean = (name || "").trim();
  if (clean === "") return null;
  const [found] = await pool.query("SELECT id FROM categories WHERE name = ?", [clean]);
  if (found.length > 0) return found[0].id;
  const [created] = await pool.query("INSERT INTO categories (name) VALUES (?)", [clean]);
  return created.insertId;
}

async function findProduct(id) {
  const [rows] = await pool.query(`${PRODUCT_SELECT} WHERE p.id = ?`, [id]);
  return rows[0] ? toProduct(rows[0]) : null;
}

// =====================================================================
// MIDDLEWARE
// =====================================================================
// 1) auth: token dicocokkan ke tabel sessions. Role SELALU dibaca dari database.
const auth = wrap(async (req, res, next) => {
  const [type, token] = (req.headers.authorization || "").split(" ");
  if (type !== "Bearer" || !token) {
    return res.status(401).json({ message: "Token is missing. Login first, then send header Authorization: Bearer <token>" });
  }
  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.role
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ?`,
    [token]
  );
  if (rows.length === 0) return res.status(401).json({ message: "Token is invalid or expired" });
  req.user = rows[0];
  req.token = token;
  next();
});

// 2) requireAdmin: dipasang SETELAH auth. Token user biasa -> 403.
function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Forbidden: admin only" });
  next();
}

// =====================================================================
// ENDPOINT
// =====================================================================
app.get("/health", (req, res) => res.json({ status: "ok" }));

// LOGIN: ambil user dari database, cek hash bcrypt, simpan token ke tabel sessions
app.post("/api/login", wrap(async (req, res) => {
  const { username, password } = req.body || {};
  if (isBlank(username) || typeof password !== "string" || password === "") {
    return res.status(400).json({ message: "username and password are required" });
  }
  const [rows] = await pool.query("SELECT id, username, password, role FROM users WHERE username = ?", [username]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Invalid username or password" });
  }
  const token = crypto.randomBytes(32).toString("hex");
  await pool.query("INSERT INTO sessions (user_id, token) VALUES (?, ?)", [user.id, token]);
  // password TIDAK ikut dikirim
  res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
}));

app.post("/api/logout", auth, wrap(async (req, res) => {
  await pool.query("DELETE FROM sessions WHERE token = ?", [req.token]);
  res.json({ message: "Logged out" });
}));

// Siapa saya? Dipakai front-end untuk mengetahui role dari database.
app.get("/api/me", auth, (req, res) => res.json(req.user));

// Route "pintu" halaman /admin: hanya admin yang lolos (401 tanpa token, 403 untuk user).
app.get("/api/admin", auth, requireAdmin, (req, res) => res.json({ ok: true, user: req.user }));

// ---- Produk ----
// GET /api/products?search=kata  -> LIKE di database (bukan filter di front-end)
app.get("/api/products", wrap(async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  if (search === "") {
    const [rows] = await pool.query(`${PRODUCT_SELECT} ORDER BY p.id`);
    return res.json(rows.map(toProduct));
  }
  // % dan _ buatan pengguna di-escape supaya dianggap huruf biasa
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const [rows] = await pool.query(`${PRODUCT_SELECT} WHERE p.title LIKE ? ORDER BY p.id`, [pattern]);
  res.json(rows.map(toProduct));
}));

app.get("/api/products/:id", wrap(async (req, res) => {
  const product = await findProduct(Number(req.params.id));
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json(product);
}));

app.get("/api/categories", wrap(async (req, res) => {
  const [rows] = await pool.query("SELECT id, name FROM categories ORDER BY name");
  res.json(rows);
}));

app.post("/api/products", auth, requireAdmin, wrap(async (req, res) => {
  const errors = validateProduct(req.body);
  if (errors.length > 0) return res.status(400).json({ message: "Validation failed", errors });

  const { title, price, description = "", image = "", stock = 10, category } = req.body;
  const categoryId = await categoryIdFromName(category);
  const [result] = await pool.query(
    "INSERT INTO products (title, price, description, image, stock, category_id) VALUES (?, ?, ?, ?, ?, ?)",
    [title.trim(), price, description, image, stock, categoryId]
  );
  res.status(201).json(await findProduct(result.insertId));
}));

app.put("/api/products/:id", auth, requireAdmin, wrap(async (req, res) => {
  const id = Number(req.params.id);
  if (!(await findProduct(id))) return res.status(404).json({ message: "Product not found" });

  const errors = validateProduct(req.body);
  if (errors.length > 0) return res.status(400).json({ message: "Validation failed", errors });

  const { title, price, description = "", image = "", stock = 10, category } = req.body;
  const categoryId = await categoryIdFromName(category);
  await pool.query(
    "UPDATE products SET title = ?, price = ?, description = ?, image = ?, stock = ?, category_id = ? WHERE id = ?",
    [title.trim(), price, description, image, stock, categoryId, id]
  );
  res.json(await findProduct(id));
}));

app.delete("/api/products/:id", auth, requireAdmin, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const product = await findProduct(id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  await pool.query("DELETE FROM products WHERE id = ?", [id]);
  res.json({ message: "Product deleted", product });
}));

// =====================================================================
// ERROR
// =====================================================================
app.use((req, res) => res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found` }));

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON body" });
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
