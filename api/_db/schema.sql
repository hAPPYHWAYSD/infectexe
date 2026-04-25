-- ============================================================
--  INFECT.EXE — Neon PostgreSQL Schema
--  Run this once to initialize your database
-- ============================================================

-- Players / Auth
CREATE TABLE IF NOT EXISTS players (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(32) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  last_login    TIMESTAMPTZ DEFAULT NOW(),
  session_token TEXT
);

-- Player game state (one row per player, upserted on save)
CREATE TABLE IF NOT EXISTS player_state (
  player_id         INTEGER PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  level             INTEGER DEFAULT 1,
  xp                INTEGER DEFAULT 0,
  money             NUMERIC(18,4) DEFAULT 0,
  total_money       NUMERIC(18,4) DEFAULT 0,
  passive_income    NUMERIC(10,4) DEFAULT 0,
  corruption_power  NUMERIC(10,4) DEFAULT 1,
  total_clicks      INTEGER DEFAULT 0,
  total_apps_cracked INTEGER DEFAULT 0,
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Infected apps per player
CREATE TABLE IF NOT EXISTS player_infected_apps (
  player_id  INTEGER REFERENCES players(id) ON DELETE CASCADE,
  app_id     VARCHAR(64) NOT NULL,
  infected_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (player_id, app_id)
);

-- Upgrades purchased per player
CREATE TABLE IF NOT EXISTS player_upgrades (
  player_id    INTEGER REFERENCES players(id) ON DELETE CASCADE,
  upgrade_id   VARCHAR(64) NOT NULL,
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (player_id, upgrade_id)
);

-- Store purchases (some are recurring so we log each one)
CREATE TABLE IF NOT EXISTS player_store_purchases (
  id           SERIAL PRIMARY KEY,
  player_id    INTEGER REFERENCES players(id) ON DELETE CASCADE,
  item_id      VARCHAR(64) NOT NULL,
  purchased_at TIMESTAMPTZ DEFAULT NOW()
);

-- Session log (optional, for anti-cheat later)
CREATE TABLE IF NOT EXISTS player_sessions (
  id          SERIAL PRIMARY KEY,
  player_id   INTEGER REFERENCES players(id) ON DELETE CASCADE,
  token       TEXT NOT NULL,
  ip          TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  expires_at  TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 days',
  invalidated BOOLEAN DEFAULT FALSE
);

-- App-specific progress (corruption levels per app, etc.)
CREATE TABLE IF NOT EXISTS player_app_progress (
  player_id        INTEGER REFERENCES players(id) ON DELETE CASCADE,
  app_id           VARCHAR(64) NOT NULL,
  corruption_level NUMERIC(5,2) DEFAULT 0,
  milestones_hit   TEXT[] DEFAULT '{}',
  extra_data       JSONB DEFAULT '{}',
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (player_id, app_id)
);

-- Leaderboard view (for future use)
CREATE OR REPLACE VIEW leaderboard AS
  SELECT
    p.username,
    ps.level,
    ps.total_money,
    ps.total_apps_cracked,
    ps.total_clicks,
    p.created_at
  FROM players p
  JOIN player_state ps ON ps.player_id = p.id
  ORDER BY ps.level DESC, ps.total_money DESC
  LIMIT 100;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_player_sessions_token ON player_sessions(token);
CREATE INDEX IF NOT EXISTS idx_player_sessions_player ON player_sessions(player_id);
CREATE INDEX IF NOT EXISTS idx_player_upgrades_player ON player_upgrades(player_id);
CREATE INDEX IF NOT EXISTS idx_player_infected_apps_player ON player_infected_apps(player_id);
