// api/game/save.js
// POST /api/game/save
// Headers: Authorization: Bearer <token>
// Also accepts ?token= query param for sendBeacon tab-close saves

import { getDB, corsHeaders, handleOptions } from '../_db/client.js';
import { verifyToken } from '../_lib/auth.js';



export default async function handler(req) {
  if (req.method === 'OPTIONS') return handleOptions(req);

  const headers = corsHeaders(req);

  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405, headers });
  }

  // Auth check — header OR query param (sendBeacon can't set headers)
  const urlObj   = new URL(req.url);
  const qToken   = urlObj.searchParams.get('token');
  const authHeader = req.headers.get('Authorization') || '';
  const token    = qToken || (authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null);

  if (!token) {
    return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401, headers });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return Response.json({ ok: false, error: 'Invalid or expired token' }, { status: 401, headers });
  }

  const { playerId } = payload;

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON body' }, { status: 400, headers });
  }

  const {
    level, xp, money, totalMoneyCracked, passiveIncome, corruptionPower,
    clicksTotal, totalAppsCracked, infectedApps, upgrades, appProgress,
  } = body || {};

  const sql = getDB();

  try {
    // Upsert core state
    await sql`
      INSERT INTO player_state (
        player_id, level, xp, money, total_money,
        passive_income, corruption_power, total_clicks,
        total_apps_cracked, updated_at
      )
      VALUES (
        ${playerId},
        ${level ?? 1},
        ${xp ?? 0},
        ${money ?? 0},
        ${totalMoneyCracked ?? 0},
        ${passiveIncome ?? 0},
        ${corruptionPower ?? 1},
        ${clicksTotal ?? 0},
        ${totalAppsCracked ?? 0},
        NOW()
      )
      ON CONFLICT (player_id) DO UPDATE SET
        level              = EXCLUDED.level,
        xp                 = EXCLUDED.xp,
        money              = EXCLUDED.money,
        total_money        = GREATEST(player_state.total_money, EXCLUDED.total_money),
        passive_income     = EXCLUDED.passive_income,
        corruption_power   = EXCLUDED.corruption_power,
        total_clicks       = GREATEST(player_state.total_clicks, EXCLUDED.total_clicks),
        total_apps_cracked = GREATEST(player_state.total_apps_cracked, EXCLUDED.total_apps_cracked),
        updated_at         = NOW()
    `;

    // Sync infected apps
    if (Array.isArray(infectedApps)) {
      for (const appId of infectedApps) {
        await sql`
          INSERT INTO player_infected_apps (player_id, app_id)
          VALUES (${playerId}, ${appId})
          ON CONFLICT DO NOTHING
        `;
      }
    }

    // Sync upgrades
    if (upgrades && typeof upgrades === 'object') {
      for (const upgradeId of Object.keys(upgrades)) {
        await sql`
          INSERT INTO player_upgrades (player_id, upgrade_id)
          VALUES (${playerId}, ${upgradeId})
          ON CONFLICT DO NOTHING
        `;
      }
    }

    // Sync per-app progress
    if (appProgress && typeof appProgress === 'object') {
      for (const [appId, progress] of Object.entries(appProgress)) {
        await sql`
          INSERT INTO player_app_progress (
            player_id, app_id, corruption_level, milestones_hit, extra_data, updated_at
          )
          VALUES (
            ${playerId}, ${appId},
            ${progress.corruptionLevel ?? 0},
            ${progress.milestonesHit ?? []},
            ${JSON.stringify(progress.extra ?? {})},
            NOW()
          )
          ON CONFLICT (player_id, app_id) DO UPDATE SET
            corruption_level = GREATEST(player_app_progress.corruption_level, EXCLUDED.corruption_level),
            milestones_hit   = EXCLUDED.milestones_hit,
            extra_data       = EXCLUDED.extra_data,
            updated_at       = NOW()
        `;
      }
    }

    return Response.json({ ok: true, savedAt: new Date().toISOString() }, { status: 200, headers });

  } catch (e) {
    console.error('[save] DB error:', e);
    return Response.json({ ok: false, error: 'Failed to save game state' }, { status: 500, headers });
  }
}
