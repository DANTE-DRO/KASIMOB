// ==============================================
// KASIMOB - Products API
// ==============================================
const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAdmin } = require('../middleware/auth');

// GET /api/products - list (public)
router.get('/', (req, res) => {
  const { category, subcategory, featured, search, limit = 200, offset = 0, sort = 'newest' } = req.query;
  const where = ['active = 1'];
  const params = {};

  if (category) { where.push('category = @category'); params.category = category; }
  if (subcategory) { where.push('subcategory = @subcategory'); params.subcategory = subcategory; }
  if (featured) { where.push('featured = 1'); }
  if (search) { where.push('(LOWER(name) LIKE @search OR LOWER(description) LIKE @search OR LOWER(brand) LIKE @search)'); params.search = `%${search.toLowerCase()}%`; }

  let orderBy = 'created_at DESC';
  if (sort === 'price_asc') orderBy = 'price ASC';
  else if (sort === 'price_desc') orderBy = 'price DESC';
  else if (sort === 'rating') orderBy = 'rating DESC';
  else if (sort === 'popular') orderBy = 'reviews DESC';

  params.limit = Number(limit);
  params.offset = Number(offset);

  const rows = db.prepare(
    `SELECT * FROM products WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT @limit OFFSET @offset`
  ).all(params);

  const total = db.prepare(`SELECT COUNT(*) as c FROM products WHERE ${where.join(' AND ')}`).get(params).c;

  res.json({ products: rows, total });
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Product not found' });
  res.json(row);
});

// POST /api/products - admin create
router.post('/', requireAdmin, (req, res) => {
  const p = req.body;
  if (!p.name || !p.price || !p.category) return res.status(400).json({ error: 'name, price, category required' });

  const stmt = db.prepare(`INSERT INTO products
    (name, description, price, old_price, category, subcategory, image, stock, rating, reviews, featured, sizes, colors, brand, sku)
    VALUES (@name, @description, @price, @old_price, @category, @subcategory, @image, @stock, @rating, @reviews, @featured, @sizes, @colors, @brand, @sku)`);

  const info = stmt.run({
    name: p.name,
    description: p.description || '',
    price: Number(p.price),
    old_price: p.old_price ? Number(p.old_price) : null,
    category: p.category,
    subcategory: p.subcategory || null,
    image: p.image || '',
    stock: p.stock != null ? Number(p.stock) : 100,
    rating: p.rating != null ? Number(p.rating) : 4.5,
    reviews: p.reviews != null ? Number(p.reviews) : 0,
    featured: p.featured ? 1 : 0,
    sizes: typeof p.sizes === 'string' ? p.sizes : JSON.stringify(p.sizes || []),
    colors: typeof p.colors === 'string' ? p.colors : JSON.stringify(p.colors || []),
    brand: p.brand || 'Kasimob',
    sku: p.sku || `KSM-${Date.now()}`
  });
  res.json({ id: info.lastInsertRowid, success: true });
});

// PUT /api/products/:id - admin update
router.put('/:id', requireAdmin, (req, res) => {
  const p = req.body;
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });

  const merged = { ...existing, ...p };
  if (typeof merged.sizes !== 'string') merged.sizes = JSON.stringify(merged.sizes || []);
  if (typeof merged.colors !== 'string') merged.colors = JSON.stringify(merged.colors || []);
  merged.featured = merged.featured ? 1 : 0;
  merged.active = merged.active != null ? (merged.active ? 1 : 0) : 1;

  db.prepare(`UPDATE products SET
    name=@name, description=@description, price=@price, old_price=@old_price,
    category=@category, subcategory=@subcategory, image=@image, stock=@stock,
    rating=@rating, reviews=@reviews, featured=@featured, active=@active,
    sizes=@sizes, colors=@colors, brand=@brand, sku=@sku,
    updated_at=CURRENT_TIMESTAMP
    WHERE id=@id`).run({ ...merged, id: Number(req.params.id) });

  res.json({ success: true });
});

// DELETE /api/products/:id - admin (soft delete)
router.delete('/:id', requireAdmin, (req, res) => {
  db.prepare('UPDATE products SET active = 0 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// GET /api/products/meta/categories
router.get('/meta/categories', (req, res) => {
  const rows = db.prepare(`SELECT category, subcategory, COUNT(*) as count
    FROM products WHERE active = 1 GROUP BY category, subcategory`).all();
  res.json(rows);
});

module.exports = router;
