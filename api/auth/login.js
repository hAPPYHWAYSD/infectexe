// api/auth/login.js
// POST /api/auth/login
// Body: { username, password }

import bcrypt from 'bcryptjs';
import { getDB, corsHeaders, handleOptions } from '../_db/client.js';
import { signToken } from '../_lib/auth.js';



export default async function handler(req) {
  if (req.method === 'OPTIONS') return handleOptions(req);

  const headers = corsHeaders(req);

  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405, headers });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON body' }, { status: 400, headers });
  }

  const { username, password } = body || {};

  if (!username || !password) {
    return Response.json({ ok: false, error: 'Username and password are required' }, { status: 400, headers });
  }

  const cleanUsername = username.trim().toLowerCase();
  const sql = getDB();

  try {
    // Fetch player
    const [player] = await sql`
      SELECT id, username, password_hash FROM players WHERE username = ${cleanUsername}
    `;

    if (!player) {
      return Response.json({ ok: false, error: 'Invalid username or password' }, { status: 401, headers });
    }

    // Verify password
    const match = await bcrypt.compare(password, player.password_hash);
    if (!match) {
      return Response.json({ ok: false, error: 'Invalid username or password' }, { status: 401, headers });
    }

    // Update last login
    await sql`UPDATE players SET last_login = NOW() WHERE id = ${player.id}`;

    // Issue fresh JWT
    const token = signToken({ playerId: player.id, username: player.username });

    // Log session
    await sql`
      INSERT INTO player_sessions (player_id, token)
      VALUES (${player.id}, ${token})
    `;

    return Response.json({
      ok: true,
      token,
      player: {
        id: player.id,
        username: player.username,
      }
    }, { status: 200, headers });

  } catch (e) {
    console.error('[login] DB error:', e);
    return Response.json({ ok: false, error: 'Server error during login' }, { status: 500, headers });
  }
}
