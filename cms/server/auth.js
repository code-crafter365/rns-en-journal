// Single editor account, configured in cms/.env.
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const secret = () => process.env.JWT_SECRET;

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export function login(req, res) {
  const { username = '', password = '' } = req.body || {};
  const ok = process.env.ADMIN_PASSWORD
    && safeEqual(username, process.env.ADMIN_USERNAME || 'admin')
    && safeEqual(password, process.env.ADMIN_PASSWORD);
  if (!ok) return res.status(401).json({ error: 'Invalid username or password' });
  res.json({ token: jwt.sign({ u: username }, secret(), { expiresIn: '12h' }), username });
}

export function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  try {
    req.user = jwt.verify(token, secret());
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}
