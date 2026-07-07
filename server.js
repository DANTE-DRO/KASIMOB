// ==============================================
// KASIMOB Backend - Main Server
// ==============================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const rateLimit = require('express-rate-limit');

const productsRouter = require('./routes/products');
const ordersRouter = require('./routes/orders');
const mpesaRouter = require('./routes/mpesa');
const adminRouter = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

// ---------- Middleware ----------
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
app.use(morgan('tiny'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// CORS
const origins = (process.env.CORS_ORIGINS || '*').split(',').map(s => s.trim());
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || origins.includes('*') || origins.includes(origin)) return cb(null, true);
    return cb(null, true); // allow all for now
  },
  credentials: true
}));

// Basic rate limiter for admin login
app.use('/api/admin/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }));

// ---------- API meta ----------
app.get('/api', (req, res) => {
  res.json({
    name: 'KASIMOB API',
    version: '1.0.0',
    status: 'running',
    docs: '/api/health',
    endpoints: ['/api/products', '/api/orders', '/api/mpesa', '/api/admin']
  });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString(), env: process.env.NODE_ENV || 'development' });
});

app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/mpesa', mpesaRouter);
app.use('/api/admin', adminRouter);

// Serve frontend if placed in ../frontend (dev) or ./frontend (Render single-service)
const frontendPath = require('fs').existsSync(path.join(__dirname, '..', 'frontend'))
  ? path.join(__dirname, '..', 'frontend')
  : path.join(__dirname, 'frontend');
app.use(express.static(frontendPath));

// 404
app.use((req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Endpoint not found' });
  res.sendFile(path.join(frontendPath, 'index.html'), (err) => {
    if (err) res.status(404).send('Not found');
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Error:', err);
  res.status(500).json({ error: err.message || 'Server error' });
});

// ---------- Start ----------
app.listen(PORT, () => {
  console.log(`\n🏆 KASIMOB API running on http://localhost:${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   M-Pesa env: ${process.env.MPESA_ENV || 'sandbox'}\n`);
});
