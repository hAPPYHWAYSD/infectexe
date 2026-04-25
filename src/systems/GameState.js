// src/systems/GameState.js
// Central game state — all persistence is server-side via APIClient.
// Never write to localStorage.

import { APIClient } from './api/APIClient.js';

export const GameState = {
  // ── Core resources ───────────────────────────────────────
  money: 0,
  xp: 0,
  level: 1,
  corruptionPower: 1,
  passiveIncome: 0,

  // ── Infection tracking ───────────────────────────────────
  infectedApps: ['notepad'],
  unlockedApps: ['notepad', 'calculator', 'browser', 'terminal', 'taskmanager', 'camera', 'music', 'files'],

  // ── Upgrades purchased ───────────────────────────────────
  upgrades: {},

  // ── Lifetime stats ───────────────────────────────────────
  totalMoneyCracked: 0,
  totalAppsCracked: 0,
  clicksTotal: 0,

  // ── Per-app progress ─────────────────────────────────────
  // { [appId]: { corruptionLevel: 0-100, milestonesHit: string[], extra: {} } }
  appProgress: {},

  // ── Client-only settings (not persisted to DB) ───────────
  settings: {
    sfxVolume: 0.7,
    musicVolume: 0.4,
    glitchIntensity: 1.0,
  },

  // ── Internal ─────────────────────────────────────────────
  _dirty: false,
  _lastSaveTime: 0,

  // ── XP / Levelling ───────────────────────────────────────
  xpForLevel(lvl) {
    return Math.floor(100 * Math.pow(1.6, lvl - 1));
  },

  addXP(amount) {
    this.xp += Math.ceil(amount);
    let levelled = false;
    while (this.xp >= this.xpForLevel(this.level)) {
      this.xp -= this.xpForLevel(this.level);
      this.level++;
      levelled = true;
    }
    this._markDirty();
    return levelled;
  },

  // ── Money ─────────────────────────────────────────────────
  addMoney(amount) {
    const amt = Math.max(0, amount);
    this.money += amt;
    this.totalMoneyCracked += amt;
    this._markDirty();
  },

  spendMoney(amount) {
    if (this.money < amount) return false;
    this.money -= amount;
    this._markDirty();
    return true;
  },

  // ── App infection ─────────────────────────────────────────
  infectApp(appId) {
    if (!this.infectedApps.includes(appId)) {
      this.infectedApps.push(appId);
      this.totalAppsCracked++;
      this._markDirty();
    }
  },

  isInfected(appId) {
    return this.infectedApps.includes(appId);
  },

  // ── Per-app progress ──────────────────────────────────────
  getAppProgress(appId) {
    if (!this.appProgress[appId]) {
      this.appProgress[appId] = { corruptionLevel: 0, milestonesHit: [], extra: {} };
    }
    return this.appProgress[appId];
  },

  setAppCorruption(appId, level) {
    this.getAppProgress(appId).corruptionLevel = Math.min(100, Math.max(0, level));
    this._markDirty();
  },

  addAppMilestone(appId, milestone) {
    const prog = this.getAppProgress(appId);
    const key = String(milestone);
    if (!prog.milestonesHit.includes(key)) {
      prog.milestonesHit.push(key);
      this._markDirty();
    }
  },

  hasAppMilestone(appId, milestone) {
    return this.getAppProgress(appId).milestonesHit.includes(String(milestone));
  },

  // ── Upgrades ─────────────────────────────────────────────
  hasUpgrade(id) {
    return !!this.upgrades[id];
  },

  purchaseUpgrade(id) {
    this.upgrades[id] = true;
    this._markDirty();
  },

  // ── Server sync ───────────────────────────────────────────
  _markDirty() {
    this._dirty = true;
    if (APIClient.isLoggedIn) {
      APIClient.scheduleSave(this, 15000);
    }
  },

  async forceSave() {
    if (!APIClient.isLoggedIn) return { ok: false, error: 'Not logged in' };
    this._dirty = false;
    const result = await APIClient.forceSave(this);
    if (result.ok) this._lastSaveTime = Date.now();
    return result;
  },

  // Called by LoadingScene after successful server load
  hydrateFromServer(s) {
    this.level             = s.level             ?? 1;
    this.xp                = s.xp                ?? 0;
    this.money             = parseFloat(s.money   ?? 0);
    this.totalMoneyCracked = parseFloat(s.totalMoneyCracked ?? 0);
    this.passiveIncome     = parseFloat(s.passiveIncome ?? 0);
    this.corruptionPower   = parseFloat(s.corruptionPower ?? 1);
    this.clicksTotal       = s.clicksTotal       ?? 0;
    this.totalAppsCracked  = s.totalAppsCracked  ?? 0;
    this.infectedApps      = s.infectedApps      ?? ['notepad'];
    this.upgrades          = s.upgrades          ?? {};

    this.appProgress = {};
    if (s.appProgress) {
      for (const [appId, prog] of Object.entries(s.appProgress)) {
        this.appProgress[appId] = {
          corruptionLevel: parseFloat(prog.corruptionLevel ?? 0),
          milestonesHit:   Array.isArray(prog.milestonesHit) ? prog.milestonesHit : [],
          extra:           prog.extra ?? {},
        };
      }
    }
    this._dirty = false;
  },

  // Full wipe — called from SettingsScene purge
  reset() {
    this.money             = 0;
    this.xp                = 0;
    this.level             = 1;
    this.corruptionPower   = 1;
    this.passiveIncome     = 0;
    this.infectedApps      = ['notepad'];
    this.upgrades          = {};
    this.totalMoneyCracked = 0;
    this.totalAppsCracked  = 0;
    this.clicksTotal       = 0;
    this.appProgress       = {};
    this._dirty            = false;
  },
};
