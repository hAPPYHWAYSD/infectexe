// api-dev-server.js
// Local development Express server that simulates Vercel API routes.
// Run: node api-dev-server.js
// (In a separate terminal from `npm run dev`)
//
// Requires: npm install express dotenv

import 'dotenv/config';
import express from 'express';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const app = express();
app.use(express.json());

// CORS for local dev
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'http://localhost:5173');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

// Adapter: Vercel edge functions expect a Request object and return a Response.
// This shim wraps them for Express.
async function runVercelHandler(handlerPath, req, res) {
  try {
    const mod = await import(handlerPath + '?t=' + Date.now()); // bust cache on reload
    const handler = mod.default;

    // Build a minimal Request-like object
    const url  = `http://localhost:3001${req.originalUrl}`;
    const headers = new Headers();
    Object.entries(req.headers).forEach(([k, v]) => headers.set(k, v));

    const fetchReq = new Request(url, {
      method:  req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : JSON.stringify(req.body),
    });

    const response = await handler(fetchReq);
    const text     = await response.text();

    res.status(response.status);
    response.headers.forEach((v, k) => res.setHeader(k, v));
    res.send(text);

  } catch (err) {
    console.error(`[dev-server] Error in ${handlerPath}:`, err);
    res.status(500).json({ ok: false, error: err.message });
  }
}

// ── Route mapping ──────────────────────────────────────────────────────────
app.all('/api/auth/register',      (req, res) => runVercelHandler('./api/auth/register.js',      req, res));
app.all('/api/auth/login',         (req, res) => runVercelHandler('./api/auth/login.js',         req, res));
app.all('/api/game/save',          (req, res) => runVercelHandler('./api/game/save.js',          req, res));
app.all('/api/game/load',          (req, res) => runVercelHandler('./api/game/load.js',          req, res));
app.all('/api/game/leaderboard',   (req, res) => runVercelHandler('./api/game/leaderboard.js',   req, res));
app.all('/api/game/profile',       (req, res) => runVercelHandler('./api/game/profile.js',       req, res));

app.listen(3001, () => {
  console.log('');
  console.log('  ██ INFECT.EXE API DEV SERVER');
  console.log('  ██ Listening on http://localhost:3001');
  console.log('  ██ Make sure DATABASE_URL and JWT_SECRET are in .env');
  console.log('');
});
