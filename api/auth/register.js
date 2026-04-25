// api/auth/register.js
// POST /api/auth/register
// Body: { username, password }

import bcrypt from 'bcryptjs';
import { getDB, ok, err, corsHeaders, handleOptions } from '../_db/client.js';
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

  // Validation
  if (!username || typeof username !== 'string') {
    return Response.json({ ok: false, error: 'Username is required' }, { status: 400, headers });
  }
  if (!password || typeof password !== 'string') {
    return Response.json({ ok: false, error: 'Password is required' }, { status: 400, headers });
  }

  const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (cleanUsername.length < 3 || cleanUsername.length > 24) {
    return Response.json({
      ok: false,
      error: 'Username must be 3–24 characters (letters, numbers, underscores only)'
    }, { status: 400, headers });
  }
  if (password.length < 6) {
    return Response.json({ ok: false, error: 'Password must be at least 6 characters' }, { status: 400, headers });
  }

  const sql = getDB();

  try {
    // Check if username already taken
    const existing = await sql`
      SELECT id FROM players WHERE username = ${cleanUsername}
    `;
    if (existing.length > 0) {
      return Response.json({ ok: false, error: 'Username already taken' }, { status: 409, headers });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create player record
    const [player] = await sql`
      INSERT INTO players (username, password_hash, last_login)
      VALUES (${cleanUsername}, ${passwordHash}, NOW())
      RETURNING id, username, created_at
    `;

    // Create initial game state row
    await sql`
      INSERT INTO player_state (player_id, level, xp, money, corruption_power)
      VALUES (${player.id}, 1, 0, 0, 1)
    `;

    // Seed initial infected app (notepad — always starts here)
    await sql`
      INSERT INTO player_infected_apps (player_id, app_id)
      VALUES (${player.id}, 'notepad')
      ON CONFLICT DO NOTHING
    `;

    // Issue JWT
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
        createdAt: player.created_at,
      }
    }, { status: 201, headers });

  } catch (e) {
    console.error('[register] DB error:', e);
    return Response.json({ ok: false, error: 'Server error during registration' }, { status: 500, headers });
  }
}
