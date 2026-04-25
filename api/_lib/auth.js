// api/_lib/auth.js
// JWT token verification middleware

import jwt from 'jsonwebtoken';
import { err } from '../_db/client.js';

const JWT_SECRET = process.env.JWT_SECRET;

export function signToken(payload) {
  if (!JWT_SECRET) throw new Error('JWT_SECRET env var not set');
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token) {
  if (!JWT_SECRET) throw new Error('JWT_SECRET env var not set');
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

// Extract + verify token from Authorization header
// Returns { playerId, username } or null
export function getTokenPayload(req) {
  const authHeader = req.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return null;
  return verifyToken(token);
}

// Middleware: use in any protected route
// Returns { payload, errorResponse }
export function requireAuth(req) {
  const payload = getTokenPayload(req);
  if (!payload) {
    return { payload: null, errorResponse: err('Unauthorized — please log in', 401) };
  }
  return { payload, errorResponse: null };
}
