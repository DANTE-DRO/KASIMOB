// ==============================================
// KASIMOB - Admin routes (login + analytics)
// ==============================================
const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAdmin, signAdminToken } = require('../middleware/auth');

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '11kasisi72';

// POST /api/admin/login
router.post('/login', (req, res) => {
  const { password } = req.body;
  if (!password) return res.status(400).json({ error: 'Password required' });
  if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Invalid password' });
  const token = signAdminToken();
  res.json({ success: true, token });
});

// GET /api/admin/verify - check token validity
router.get('/verify', requireAdmin, (req, res) => {
  res.json({ valid: true });
});

// GET /api/admin/stats - dashboard analytics
router.get('/stats', requireAdmin, (req, res) => {
  const totalOrders = db.prepare('SELECT COUNT(*) as c FROM orders').get().c;
  const paidOrders = db.prepare("SELECT COUNT(*) as c FROM orders WHERE payment_status = 'paid'").get().c;
  const pendingOrders = db.prepare("SELECT COUNT(*) as c FROM orders WHERE order_status = 'pending'").get().c;
  const totalRevenue = db.prepare("SELECT COALESCE(SUM(total),0) as s FROM orders WHERE payment_status = 'paid'").get().s;
  const totalCustomers = db.prepare('SELECT COUNT(*) as c FROM customers').get().c;
  const totalProducts = db.prepare('SELECT COUNT(*) as c FROM products WHERE active = 1').get().c;
  const lowStock = db.prepare('SELECT COUNT(*) as c FROM products WHERE stock < 10 AND active = 1').get().c;

  const recentOrders = db.prepare(`SELECT id, order_number, customer_name, total, order_status, payment_status, created_at
    FROM orders ORDER BY created_at DESC LIMIT 10`).all();

  const topProducts = db.prepare(`SELECT id, name, price, image, reviews, rating, stock FROM products
    WHERE active = 1 ORDER BY reviews DESC LIMIT 5`).all();

  // Sales by day (last 7 days)
  const salesByDay = db.prepare(`
    SELECT DATE(created_at) as day, COUNT(*) as orders, COALESCE(SUM(total),0) as revenue
    FROM orders
    WHERE created_at >= date('now', '-7 days')
    GROUP BY DATE(created_at)
    ORDER BY day ASC
  `).all();

  // Sales by category
  const categoryRows = db.prepare(`SELECT category, COUNT(*) as c FROM products WHERE active = 1 GROUP BY category`).all();

  res.json({
    totalOrders, paidOrders, pendingOrders, totalRevenue,
    totalCustomers, totalProducts, lowStock,
    recentOrders, topProducts, salesByDay, categoryRows
  });
});

// GET /api/admin/customers
router.get('/customers', requireAdmin, (req, res) => {
  const rows = db.prepare(`SELECT * FROM customers ORDER BY total_spent DESC LIMIT 500`).all();
  res.json({ customers: rows });
});

module.exports = router;
