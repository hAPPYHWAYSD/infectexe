// api/_db/client.js
// Shared Neon database client for all API routes

import { neon } from '@neondatabase/serverless';

let _sql = null;

export function getDB() {
  if (!_sql) {
    const connStr = process.env.DATABASE_URL;
    if (!connStr) {
      throw new Error('DATABASE_URL environment variable is not set. Add it to your Vercel project settings.');
    }
    _sql = neon(connStr);
  }
  return _sql;
}

// Helper: run a query and return rows
export async function query(strings, ...values) {
  const sql = getDB();
  return sql(strings, ...values);
}

// Standard API response helpers
export function ok(data, status = 200) {
  return Response.json({ ok: true, ...data }, { status });
}

export function err(message, status = 400) {
  return Response.json({ ok: false, error: message }, { status });
}

// CORS headers — allow your deployed domain + localhost dev
export function corsHeaders(req) {
  const origin = req?.headers?.get('origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Credentials': 'true',
  };
}

export function handleOptions(req) {
  return new Response(null, { status: 204, headers: corsHeaders(req) });
}
