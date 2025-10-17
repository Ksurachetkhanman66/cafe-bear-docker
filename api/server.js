const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const PORT = process.env.PORT || 5000;
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || 3306;
const DB_NAME = process.env.DB_NAME || 'cafe_bear';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';

const app = express();
app.use(cors());
app.use(express.json());

let pool;
(async () => {
  pool = await mysql.createPool({
    host: DB_HOST, port: DB_PORT, user: DB_USER, password: DB_PASSWORD, database: DB_NAME,
    waitForConnections: true, connectionLimit: 10
  });
})();

app.get('/health', (_req, res) => res.json({ ok: true }));

// --- Auth (เดโม) ---
app.post('/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username/password required' });
  try {
    const [rows] = await pool.execute('SELECT id, display_name FROM users WHERE username=? AND password=?', [username, password]);
    if (rows.length === 0) return res.status(401).json({ error: 'invalid credentials' });
    // เดโม token แบบง่าย (งานจริงควรเป็น JWT + bcrypt)
    const token = Buffer.from(`${rows[0].id}:${Date.now()}`).toString('base64');
    res.json({ token, user: { id: rows[0].id, display_name: rows[0].display_name } });
  } catch (e) {
    console.error(e); res.status(500).json({ error: 'auth error' });
  }
});

// --- Products ---
app.get('/products', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products WHERE is_active=1 ORDER BY id ASC');
    res.json(rows);
  } catch (e) {
    console.error(e); res.status(500).json({ error: 'db error' });
  }
});

// --- Orders ---
app.post('/orders', async (req, res) => {
  // ใช้ token เดโม: "userId:timestamp" จาก localStorage
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'missing token' });

  let userId = 0;
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    userId = parseInt(decoded.split(':')[0], 10);
  } catch {
    return res.status(401).json({ error: 'invalid token' });
  }

  const { items, note } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'items required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // คำนวณราคาแต่ละรายการจากฐานข้อมูลเพื่อกันโกงราคา
    let total = 0;
    const pricedItems = [];
    for (const it of items) {
      const pid = Number(it.product_id);
      const qty = Number(it.qty || 1);
      if (!pid || qty <= 0) continue;
      const [prow] = await conn.execute('SELECT price FROM products WHERE id=? AND is_active=1', [pid]);
      if (prow.length === 0) continue;
      const price = Number(prow[0].price);
      total += price * qty;
      pricedItems.push({ product_id: pid, qty, price });
    }
    if (pricedItems.length === 0) {
      await conn.rollback();
      return res.status(400).json({ error: 'no valid items' });
    }

    // บันทึก order
    const [ord] = await conn.execute('INSERT INTO orders (user_id, total, note) VALUES (?, ?, ?)', [userId, total, note ?? null]);
    const orderId = ord.insertId;

    // บันทึก order_items
    for (const it of pricedItems) {
      await conn.execute(
        'INSERT INTO order_items (order_id, product_id, qty, price) VALUES (?, ?, ?, ?)',
        [orderId, it.product_id, it.qty, it.price]
      );
    }

    await conn.commit();
    res.status(201).json({ order_id: orderId, total, items: pricedItems });
  } catch (e) {
    console.error(e);
    try { await conn.rollback(); } catch {}
    res.status(500).json({ error: 'order error' });
  } finally {
    conn.release();
  }
});

app.listen(PORT, () => console.log(`API running on :${PORT}`));
