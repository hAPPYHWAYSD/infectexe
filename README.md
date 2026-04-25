# INFECT.EXE — Full Stack Game

A browser-based incremental game built with **Phaser 3 + Vite** on the frontend,
**Vercel Serverless Functions** for the API, and **Neon PostgreSQL** for all player data.

No localStorage. Everything is server-side.

---

## Project Structure

```
virusgame/
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
├── api-dev-server.js        ← Local dev Express server (mirrors Vercel API routes)
├── .env.example             ← Copy to .env, fill in your values
├── scripts/
│   └── setup-db.js          ← Run once to create all Neon tables
├── api/
│   ├── _db/
│   │   ├── client.js        ← Neon connection + response helpers
│   │   └── schema.sql       ← All table definitions
│   ├── _lib/
│   │   └── auth.js          ← JWT sign/verify middleware
│   ├── auth/
│   │   ├── register.js      ← POST /api/auth/register
│   │   └── login.js         ← POST /api/auth/login
│   └── game/
│       ├── save.js          ← POST /api/game/save
│       ├── load.js          ← GET  /api/game/load
│       ├── profile.js       ← GET  /api/game/profile
│       └── leaderboard.js   ← GET  /api/game/leaderboard
└── src/
    ├── main.js
    ├── scenes/
    │   ├── AuthScene.js     ← Login / Register screen (entry point)
    │   ├── LoadingScene.js  ← Fetches server state, hydrates GameState
    │   ├── BootScene.js     ← Generates all procedural assets
    │   ├── IntroScene.js    ← Tutorial: screen off → room dark → countdown
    │   ├── DesktopScene.js  ← Main desktop, app icons, particles
    │   ├── HUDScene.js      ← Always-on-top nav bar
    │   ├── NotepadScene.js  ← First infected app — click minigame
    │   ├── UpgradesScene.js ← Upgrade matrix
    │   ├── StoreScene.js    ← Underground store
    │   └── SettingsScene.js ← Stats, save status, logout, purge
    └── systems/
        ├── GameState.js     ← Central state with server sync & dirty tracking
        ├── AssetFactory.js  ← All game textures generated via Canvas API
        └── api/
            └── APIClient.js ← All HTTP calls to the backend
```

---

## Tech Stack

| Layer      | Tech                        | Purpose                              |
|------------|-----------------------------|--------------------------------------|
| Game       | **Phaser 3**                | WebGL renderer, scenes, tweens       |
| Bundler    | **Vite**                    | Dev server + production builds       |
| Assets     | **Canvas API**              | All textures procedurally generated  |
| API        | **Vercel Functions**        | Serverless Node.js API routes        |
| Database   | **Neon PostgreSQL**         | All player state, auth, progress     |
| Auth       | **bcryptjs + jsonwebtoken** | Password hashing + JWT sessions      |
| Deploy     | **Vercel**                  | Hosting + serverless functions       |

---

## Step 1 — Set Up Neon Database

1. Go to [console.neon.tech](https://console.neon.tech) and create a free account
2. Create a new project (name it anything, e.g. `infectexe`)
3. Copy the **connection string** — it looks like:
   ```
   postgresql://user:password@ep-something.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
4. Create a `.env` file in the project root:
   ```bash
   cp .env.example .env
   ```
5. Paste your connection string as `DATABASE_URL`
6. Generate a JWT secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
7. Paste the output as `JWT_SECRET` in `.env`

---

## Step 2 — Initialize the Database

```bash
npm install
npm run setup-db
```

This runs `scripts/setup-db.js` which executes `api/_db/schema.sql` against your Neon instance.
It creates all 7 tables: `players`, `player_state`, `player_infected_apps`,
`player_upgrades`, `player_store_purchases`, `player_sessions`, `player_app_progress`.

---

## Step 3 — Local Development

You need two terminals running simultaneously:

**Terminal 1 — Game frontend:**
```bash
npm run dev
# → http://localhost:5173
```

**Terminal 2 — API server:**
```bash
npm run api
# → http://localhost:3001
```

Vite proxies all `/api/*` requests from port 5173 → 3001, so the game
hits your local API routes exactly as it would on Vercel.

---

## Step 4 — Deploy to Vercel

### Option A: GitHub + Vercel Dashboard (recommended)

1. Push this folder to a GitHub repo:
   ```bash
   git init
   git add .
   git commit -m "INFECT.EXE initial commit"
   git remote add origin https://github.com/YOURNAME/infectexe.git
   git push -u origin main
   ```
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import your repo
4. Add environment variables in Vercel dashboard → Settings → Environment Variables:
   - `DATABASE_URL` = your Neon connection string
   - `JWT_SECRET` = your secret key
5. Deploy

### Option B: Vercel CLI

```bash
npm install -g vercel
vercel
# Follow prompts, then:
vercel env add DATABASE_URL
vercel env add JWT_SECRET
vercel --prod
```

---

## API Reference

All API routes live under `/api/`.

| Method | Path                    | Auth     | Description                          |
|--------|-------------------------|----------|--------------------------------------|
| POST   | `/api/auth/register`    | None     | Create account → returns JWT         |
| POST   | `/api/auth/login`       | None     | Login → returns JWT                  |
| GET    | `/api/game/load`        | Required | Load full game state from DB         |
| POST   | `/api/game/save`        | Required | Upsert full game state to DB         |
| GET    | `/api/game/profile`     | Required | Own stats + global rank              |
| GET    | `/api/game/leaderboard` | None     | Top 50 players                       |

**Auth header:** `Authorization: Bearer <token>`

### Register / Login body:
```json
{ "username": "h4cker", "password": "mypassword" }
```

### Save body (sent automatically by APIClient):
```json
{
  "level": 3,
  "xp": 240,
  "money": 45.50,
  "totalMoneyCracked": 200.00,
  "passiveIncome": 1.5,
  "corruptionPower": 4,
  "clicksTotal": 1200,
  "totalAppsCracked": 2,
  "infectedApps": ["notepad", "calculator"],
  "upgrades": { "click_power_1": true, "auto_extract_1": true },
  "appProgress": {
    "notepad": { "corruptionLevel": 75, "milestonesHit": ["25", "50", "75"] }
  }
}
```

---

## Save System

- **Auto-save:** Triggers 15 seconds after any state change (debounced via `GameState._markDirty()`)
- **Force-save:** Triggers immediately on upgrade purchase, app infection, level-up, milestone hit
- **Tab-close save:** Uses `navigator.sendBeacon()` → fires reliably even if user closes the tab
- **No localStorage:** Token is stored in memory only (in `APIClient._token`). Refreshing = re-login.

---

## Database Schema Summary

```sql
players              -- id, username, password_hash, created_at, last_login
player_state         -- level, xp, money, total_money, passive_income, corruption_power ...
player_infected_apps -- which apps each player has infected
player_upgrades      -- which upgrades each player has purchased
player_store_purchases -- store purchase log (recurring items)
player_sessions      -- JWT session log (for future anti-cheat)
player_app_progress  -- per-app corruption %, milestones hit, extra JSONB
```

---

## Game Flow

```
AuthScene
  ↓ (login / register → JWT issued)
LoadingScene
  ↓ (GET /api/game/load → hydrates GameState)
BootScene
  ↓ (generates all Canvas textures)
  ├─ New player  → IntroScene (tutorial cutscene) → DesktopScene + HUDScene
  └─ Returning   → DesktopScene + HUDScene (direct)
      ↓
      ├─ NotepadScene    (click to extract, corruption meter, milestones)
      ├─ UpgradesScene   (purchase upgrades → force-save)
      ├─ StoreScene      (purchase items → force-save)
      └─ SettingsScene   (stats, manual save, logout, purge)
```

---

## Adding New App Minigames

1. Create `src/scenes/CalculatorScene.js` (or any app)
2. Register it in `src/main.js` scene array
3. Add unlock in `src/scenes/UpgradesScene.js` UPGRADES array with `effect: () => GameState.infectApp('calculator')`
4. Handle `openApp('calculator')` in `DesktopScene.js`
5. Use `GameState.getAppProgress('calculator')` / `GameState.setAppCorruption()` / `GameState.addAppMilestone()` — all auto-save

---

## Roadmap

### Minigames (next up)
- [ ] Calculator — number matching / equation solving
- [ ] Browser — fake URL bar cracking puzzle
- [ ] Terminal — command-line typing challenge
- [ ] Task Manager — process kill/dodge game
- [ ] Camera — pixel-decryption reveal mechanic
- [ ] Music — rhythm-based data extraction

### Systems
- [ ] Leaderboard UI scene
- [ ] Achievement system + notification toasts
- [ ] Prestige / "Reinfect" system with permanent multipliers
- [ ] Anti-cheat: server-side money validation (cap per-tick earn rates)
- [ ] Rate limiting on API routes (Vercel KV or Upstash)

### Infrastructure
- [ ] Refresh token flow (currently single 7-day JWT)
- [ ] Password reset via username + security question
- [ ] Admin dashboard for player management

---

*INFECT.EXE v0.1.0 — Core + Auth build*
