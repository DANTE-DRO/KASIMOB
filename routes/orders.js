// ==============================================
// KASIMOB - Orders API
// ==============================================
const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAdmin } = require('../middleware/auth');

function generateOrderNumber() {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `KSM${stamp}${rand}`;
}

// POST /api/orders - customer creates order
router.post('/', (req, res) => {
  const { customer_name, customer_phone, customer_email, shipping_address, city, items, shipping_fee = 0, notes } = req.body;

  if (!customer_name || !customer_phone || !items || !items.length) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Calculate subtotal from DB (never trust client)
  let subtotal = 0;
  const enrichedItems = items.map(it => {
    const p = db.prepare('SELECT id, name, price, image FROM products WHERE id = ? AND active = 1').get(it.id);
    if (!p) throw new Error(`Product ${it.id} not found`);
    const qty = Math.max(1, Number(it.quantity) || 1);
    const lineTotal = p.price * qty;
    subtotal += lineTotal;
    return {
      id: p.id, name: p.name, price: p.price, image: p.image,
      quantity: qty, size: it.size || null, color: it.color || null,
      line_total: lineTotal
    };
  });

  const total = subtotal + Number(shipping_fee || 0);
  const order_number = generateOrderNumber();

  // Upsert customer
  let customer = db.prepare('SELECT * FROM customers WHERE phone = ?').get(customer_phone);
  if (!customer) {
    const info = db.prepare(`INSERT INTO customers (full_name, email, phone, address, city)
      VALUES (?, ?, ?, ?, ?)`).run(customer_name, customer_email || null, customer_phone, shipping_address || null, city || null);
    customer = { id: info.lastInsertRowid };
  }

  const info = db.prepare(`INSERT INTO orders
    (order_number, customer_id, customer_name, customer_phone, customer_email,
     shipping_address, city, items, subtotal, shipping_fee, total, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    order_number, customer.id, customer_name, customer_phone, customer_email || null,
    shipping_address || null, city || null, JSON.stringify(enrichedItems),
    subtotal, Number(shipping_fee || 0), total, notes || null
  );

  // Bump customer stats
  db.prepare('UPDATE customers SET total_orders = total_orders + 1, total_spent = total_spent + ? WHERE id = ?')
    .run(total, customer.id);

  const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(info.lastInsertRowid);
  res.json({ success: true, order: created });
});

// GET /api/orders/track/:orderNumber - public tracking
router.get('/track/:orderNumber', (req, res) => {
  const order = db.prepare('SELECT id, order_number, customer_name, total, payment_status, order_status, created_at FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// --- Admin routes below ---

// GET /api/orders - admin list
router.get('/', requireAdmin, (req, res) => {
  const { status, payment_status, limit = 200, offset = 0 } = req.query;
  const where = ['1=1'];
  const params = { limit: Number(limit), offset: Number(offset) };
  if (status) { where.push('order_status = @status'); params.status = status; }
  if (payment_status) { where.push('payment_status = @payment_status'); params.payment_status = payment_status; }

  const orders = db.prepare(`SELECT * FROM orders WHERE ${where.join(' AND ')}
    ORDER BY created_at DESC LIMIT @limit OFFSET @offset`).all(params);
  const total = db.prepare(`SELECT COUNT(*) as c FROM orders WHERE ${where.join(' AND ')}`).get(params).c;
  res.json({ orders, total });
});

// GET /api/orders/:id
router.get('/:id', requireAdmin, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Not found' });
  res.json(order);
});

// PATCH /api/orders/:id - admin update status
router.patch('/:id', requireAdmin, (req, res) => {
  const { order_status, payment_status, notes } = req.body;
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });

  db.prepare(`UPDATE orders SET
    order_status = COALESCE(?, order_status),
    payment_status = COALESCE(?, payment_status),
    notes = COALESCE(?, notes),
    updated_at = CURRENT_TIMESTAMP
    WHERE id = ?`).run(order_status || null, payment_status || null, notes || null, req.params.id);

  res.json({ success: true });
});

module.exports = router;
