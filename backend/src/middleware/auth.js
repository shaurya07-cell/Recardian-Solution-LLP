import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { db } from '../db/database.js';

export const ADMIN_COOKIE_NAME = 'recardian_admin_token';

export function signAdminToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export function requireAdminAuth(req, res, next) {
  const token = req.cookies && req.cookies[ADMIN_COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const admin = db
      .prepare('SELECT id, email, name FROM admin_users WHERE id = ?')
      .get(payload.sub);
    if (!admin) {
      return res.status(401).json({ error: 'Session no longer valid.' });
    }
    req.admin = admin;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }
}
