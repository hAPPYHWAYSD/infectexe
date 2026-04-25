// api/game/profile.js
// GET /api/game/profile
// Protected — returns own player profile + stats

import { getDB, corsHeaders, handleOptions } from '../_db/client.js';
import { requireAuth } from '../_lib/auth.js';



export default async function handler(req) {
  if (req.method === 'OPTIONS') return handleOptions(req);

  const headers = corsHeaders(req);

  if (req.method !== 'GET') {
    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405, headers });
  }

  const { payload, errorResponse } = requireAuth(req);
  if (errorResponse) return new Response(errorResponse.body, { status: 401, headers });

  const { playerId, username } = payload;
  const sql = getDB();

  try {
    const [player] = await sql`
      SELECT p.id, p.username, p.created_at, p.last_login, ps.*
      FROM players p
      LEFT JOIN player_state ps ON ps.player_id = p.id
      WHERE p.id = ${playerId}
    `;

    if (!player) {
      return Response.json({ ok: false, error: 'Player not found' }, { status: 404, headers });
    }

    // Rank
    const [rankRow] = await sql`
      SELECT COUNT(*) AS rank FROM player_state
      WHERE level > ${player.level}
        OR (level = ${player.level} AND total_money > ${player.total_money})
    `;

    return Response.json({
      ok: true,
      profile: {
        id:              player.id,
        username:        player.username,
        createdAt:       player.created_at,
        lastLogin:       player.last_login,
        level:           player.level,
        xp:              player.xp,
        money:           parseFloat(player.money || 0),
        totalMoney:      parseFloat(player.total_money || 0),
        passiveIncome:   parseFloat(player.passive_income || 0),
        corruptionPower: parseFloat(player.corruption_power || 1),
        totalClicks:     player.total_clicks || 0,
        appsCracked:     player.total_apps_cracked || 0,
        globalRank:      parseInt(rankRow.rank) + 1,
      }
    }, { status: 200, headers });

  } catch (e) {
    console.error('[profile] DB error:', e);
    return Response.json({ ok: false, error: 'Failed to fetch profile' }, { status: 500, headers });
  }
}
