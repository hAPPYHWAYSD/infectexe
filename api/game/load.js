// api/game/load.js
// GET /api/game/load
// Headers: Authorization: Bearer <token>
// Returns full reconstructed GameState for the player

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
    // Core state
    const [state] = await sql`
      SELECT * FROM player_state WHERE player_id = ${playerId}
    `;

    if (!state) {
      // First time loading — return default fresh state
      return Response.json({
        ok: true,
        isNewPlayer: true,
        state: buildDefaultState(username),
      }, { status: 200, headers });
    }

    // Infected apps
    const infectedRows = await sql`
      SELECT app_id FROM player_infected_apps WHERE player_id = ${playerId}
    `;

    // Upgrades
    const upgradeRows = await sql`
      SELECT upgrade_id FROM player_upgrades WHERE player_id = ${playerId}
    `;

    // App progress
    const appProgressRows = await sql`
      SELECT app_id, corruption_level, milestones_hit, extra_data
      FROM player_app_progress
      WHERE player_id = ${playerId}
    `;

    // Build GameState snapshot
    const upgrades = {};
    upgradeRows.forEach(r => { upgrades[r.upgrade_id] = true; });

    const appProgress = {};
    appProgressRows.forEach(r => {
      appProgress[r.app_id] = {
        corruptionLevel: parseFloat(r.corruption_level),
        milestonesHit: r.milestones_hit || [],
        extra: r.extra_data || {},
      };
    });

    return Response.json({
      ok: true,
      isNewPlayer: false,
      player: { id: playerId, username },
      state: {
        level:             state.level,
        xp:                state.xp,
        money:             parseFloat(state.money),
        totalMoneyCracked: parseFloat(state.total_money),
        passiveIncome:     parseFloat(state.passive_income),
        corruptionPower:   parseFloat(state.corruption_power),
        clicksTotal:       state.total_clicks,
        totalAppsCracked:  state.total_apps_cracked,
        infectedApps:      infectedRows.map(r => r.app_id),
        upgrades,
        appProgress,
        updatedAt:         state.updated_at,
      }
    }, { status: 200, headers });

  } catch (e) {
    console.error('[load] DB error:', e);
    return Response.json({ ok: false, error: 'Failed to load game state' }, { status: 500, headers });
  }
}

function buildDefaultState(username) {
  return {
    level: 1,
    xp: 0,
    money: 0,
    totalMoneyCracked: 0,
    passiveIncome: 0,
    corruptionPower: 1,
    clicksTotal: 0,
    totalAppsCracked: 0,
    infectedApps: ['notepad'],
    upgrades: {},
    appProgress: {},
  };
}
