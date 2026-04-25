// api/game/leaderboard.js
// GET /api/game/leaderboard
// Public endpoint — no auth required
// Returns top 50 players by level + total money

import { getDB, corsHeaders, handleOptions } from '../_db/client.js';



export default async function handler(req) {
  if (req.method === 'OPTIONS') return handleOptions(req);

  const headers = corsHeaders(req);

  if (req.method !== 'GET') {
    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405, headers });
  }

  const sql = getDB();

  try {
    const rows = await sql`
      SELECT
        p.username,
        ps.level,
        ps.total_money,
        ps.total_apps_cracked,
        ps.total_clicks,
        ps.updated_at
      FROM players p
      JOIN player_state ps ON ps.player_id = p.id
      ORDER BY ps.level DESC, ps.total_money DESC
      LIMIT 50
    `;

    return Response.json({
      ok: true,
      leaderboard: rows.map((r, i) => ({
        rank:            i + 1,
        username:        r.username,
        level:           r.level,
        totalMoney:      parseFloat(r.total_money),
        appsCracked:     r.total_apps_cracked,
        clicks:          r.total_clicks,
        lastActive:      r.updated_at,
      }))
    }, { status: 200, headers });

  } catch (e) {
    console.error('[leaderboard] DB error:', e);
    return Response.json({ ok: false, error: 'Failed to fetch leaderboard' }, { status: 500, headers });
  }
}
