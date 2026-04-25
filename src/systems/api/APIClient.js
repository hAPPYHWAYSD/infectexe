// src/systems/api/APIClient.js
// All server communication goes through this module
// Token is stored in memory only — never localStorage

class APIClientClass {
  constructor() {
    this._token = null;
    this._player = null;
    this._baseURL = this._resolveBase();
    this._saveTimer = null;
    this._pendingSave = false;
  }

  _resolveBase() {
    // In production Vercel, API routes live at /api/...
    // In dev, Vite proxies /api to localhost:3000 (configure in vite.config.js)
    return '/api';
  }

  // ── Auth state ────────────────────────────────────────────

  get isLoggedIn() { return !!this._token; }
  get player() { return this._player; }
  get token() { return this._token; }

  _setSession(token, player) {
    this._token = token;
    this._player = player;
  }

  clearSession() {
    this._token = null;
    this._player = null;
    if (this._saveTimer) clearTimeout(this._saveTimer);
  }

  // ── HTTP helpers ──────────────────────────────────────────

  async _post(path, body) {
    const res = await fetch(`${this._baseURL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this._token ? { Authorization: `Bearer ${this._token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    return res.json();
  }

  async _get(path) {
    const res = await fetch(`${this._baseURL}${path}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(this._token ? { Authorization: `Bearer ${this._token}` } : {}),
      },
    });
    return res.json();
  }

  // ── Auth ──────────────────────────────────────────────────

  async register(username, password) {
    const data = await this._post('/auth/register', { username, password });
    if (data.ok) {
      this._setSession(data.token, data.player);
    }
    return data; // { ok, token, player } or { ok: false, error }
  }

  async login(username, password) {
    const data = await this._post('/auth/login', { username, password });
    if (data.ok) {
      this._setSession(data.token, data.player);
    }
    return data;
  }

  logout() {
    this.clearSession();
  }

  // ── Game state ────────────────────────────────────────────

  async loadState() {
    if (!this.isLoggedIn) return { ok: false, error: 'Not logged in' };
    return this._get('/game/load');
  }

  async saveState(gameState) {
    if (!this.isLoggedIn) return { ok: false, error: 'Not logged in' };

    const payload = this._serializeState(gameState);
    const data = await this._post('/game/save', payload);
    return data;
  }

  // Debounced save — call this on every important game event
  // Waits 10 seconds after last call before actually saving
  // Prevents hammering the DB on every click
  scheduleSave(gameState, delay = 10000) {
    this._pendingSave = true;
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(async () => {
      if (this._pendingSave && this.isLoggedIn) {
        this._pendingSave = false;
        const result = await this.saveState(gameState);
        if (!result.ok) {
          console.warn('[APIClient] Auto-save failed:', result.error);
        } else {
          console.log('[APIClient] Auto-saved at', new Date().toLocaleTimeString());
        }
      }
    }, delay);
  }

  // Force immediate save (call on tab close, scene transitions, etc.)
  async forceSave(gameState) {
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._pendingSave = false;
    return this.saveState(gameState);
  }

  _serializeState(gs) {
    return {
      level:            gs.level,
      xp:               gs.xp,
      money:            gs.money,
      totalMoneyCracked: gs.totalMoneyCracked,
      passiveIncome:    gs.passiveIncome,
      corruptionPower:  gs.corruptionPower,
      clicksTotal:      gs.clicksTotal,
      totalAppsCracked: gs.totalAppsCracked,
      infectedApps:     gs.infectedApps,
      upgrades:         gs.upgrades,
      appProgress:      gs.appProgress || {},
    };
  }

  // ── Leaderboard ───────────────────────────────────────────

  async getLeaderboard() {
    return this._get('/game/leaderboard');
  }

  async getProfile() {
    if (!this.isLoggedIn) return { ok: false, error: 'Not logged in' };
    return this._get('/game/profile');
  }
}

// Singleton
export const APIClient = new APIClientClass();
