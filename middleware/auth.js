// ==============================================
// KASIMOB - JWT Admin Auth Middleware
// ==============================================
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'kasimob_default_secret_change_me';

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : (req.query.token || null);

  if (!token) return res.status(401).json({ error: 'Unauthorized - no token' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (!decoded.admin) return res.status(403).json({ error: 'Forbidden' });
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function signAdminToken() {
  return jwt.sign({ admin: true, iat: Date.now() }, JWT_SECRET, { expiresIn: '30d' });
}

module.exports = { requireAdmin, signAdminToken, JWT_SECRET };
