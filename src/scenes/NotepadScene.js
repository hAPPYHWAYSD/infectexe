// src/scenes/NotepadScene.js
// First infected app — the core click minigame.
// All progress tracked through GameState (server-synced).

import Phaser from 'phaser';
import { GameState } from '../systems/GameState.js';

const APP_ID = 'notepad';

const EXTRACT_LINES = [
  '>> extracting {n} bytes from buffer...',
  '>> found: user_data_{h}.tmp',
  '>> cracking encryption... [{p}%]',
  '>> packet intercepted [{ip}]',
  '>> injecting keylogger hook...',
  '>> memory dump: 0x{hex}',
  '>> reading: C:\\Users\\Owner\\Documents\\{doc}',
  '>> clipboard captured: {clip}',
  '>> registry key modified: HKLM\\{reg}',
  '>> shadow copy deleted.',
  '>> outbound route: {ip} → SECURE',
  '>> process injected: {proc}.exe',
  '>> disk sector {n} scanned.',
  '>> firewall rule disabled.',
  '>> DNS poisoned: {domain}',
];

const DOCS   = ['passwords.txt', 'banking.xls', 'notes_private.txt', 'resume.docx', 'secret.zip'];
const CLIPS   = ['hunter2', 'pass123', 'admin@company.com', 'letmein', '123456'];
const REGS   = ['SOFTWARE\\Microsoft\\Windows', 'SYSTEM\\CurrentControlSet', 'SOFTWARE\\WinAuth'];
const PROCS  = ['svchost', 'lsass', 'explorer', 'winlogon', 'csrss'];
const DOMAINS = ['bank.local', 'mail.corp', 'vpn.internal', 'updates.sys'];

const MILESTONES = [
  { pct: 25,  money: 5,   xp: 50,  msg: 'PARTIAL ACCESS GAINED' },
  { pct: 50,  money: 15,  xp: 100, msg: 'DEEP READ ACCESS' },
  { pct: 75,  money: 30,  xp: 200, msg: 'KERNEL LEVEL BREACH' },
  { pct: 100, money: 100, xp: 500, msg: 'TOTAL SYSTEM COMPROMISE' },
];

export class NotepadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'NotepadScene' });
    this.currentLineY = 0;
    this.lineCount = 0;
  }

  create() {
    const W = 1280, H = 720;
    const WIN_X = 640, WIN_Y = 390;
    const WIN_W = 700, WIN_H = 440;

    // Darken desktop behind
    this.add.rectangle(640, 360, W, H, 0x000000, 0.55);

    // Window shadow
    this.add.rectangle(WIN_X + 4, WIN_Y + 4, WIN_W, WIN_H, 0x000000, 0.5);

    // Window frame
    this.add.image(WIN_X, WIN_Y, 'window_frame');

    // ── Title bar ──────────────────────────────────────────
    this.add.text(WIN_X - 325, WIN_Y - WIN_H / 2 + 16, '📋  NOTEPAD.EXE', {
      fontFamily: 'monospace', fontSize: '12px', color: '#00ff64',
    }).setOrigin(0, 0.5);

    this.add.text(WIN_X + 60, WIN_Y - WIN_H / 2 + 16, '[INFECTED]', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ff4444',
    }).setOrigin(0, 0.5);

    // Close button
    const closeBtn = this.add.circle(WIN_X + 336, WIN_Y - WIN_H / 2 + 16, 8, 0xff4444)
      .setInteractive({ cursor: 'pointer' });
    closeBtn.on('pointerdown', () => {
      const hud = this.scene.get('HUDScene');
      if (hud) hud.switchTab('desktop');
      else this.scene.sleep();
    });

    // ── Notepad body ───────────────────────────────────────
    this.add.image(WIN_X, WIN_Y + 20, 'notepad_bg').setDisplaySize(WIN_W - 20, WIN_H - 55);

    // Scrolling text feed
    this.textContainer = this.add.container(WIN_X - 320, WIN_Y - 195);

    // Mask so text doesn't overflow the window
    const mask = this.add.rectangle(WIN_X, WIN_Y + 10, WIN_W - 20, WIN_H - 80).setVisible(false);
    this.textContainer.setMask(new Phaser.Display.Masks.GeometryMask(this, mask));

    // Populate from saved state
    this.restoreProgress();

    // ── Click zone ─────────────────────────────────────────
    this.hoverGlow = this.add.rectangle(WIN_X, WIN_Y + 20, WIN_W - 24, WIN_H - 68, 0x00ff64, 0);

    const clickZone = this.add.rectangle(WIN_X, WIN_Y + 20, WIN_W - 24, WIN_H - 68, 0x000000, 0)
      .setInteractive({ cursor: 'pointer' });

    clickZone.on('pointerover', () => this.hoverGlow.setAlpha(0.03));
    clickZone.on('pointerout',  () => this.hoverGlow.setAlpha(0));
    clickZone.on('pointerdown', (ptr) => this.onClick(ptr.x, ptr.y));

    // Click ripple
    this.ripple = this.add.circle(0, 0, 5, 0x00ff64, 0).setDepth(20);

    // ── Bottom status bar ──────────────────────────────────
    const barY = WIN_Y + WIN_H / 2 - 28;

    this.add.text(WIN_X - 325, barY - 8, 'CORRUPTION:', {
      fontFamily: 'monospace', fontSize: '9px', color: '#005533',
    });

    this.corruptBarBg  = this.add.rectangle(WIN_X - 248, barY - 2, 220, 10, 0x001100).setOrigin(0, 0.5);
    this.corruptBarFill = this.add.rectangle(WIN_X - 358, barY - 2, 0, 10, 0x00ff64).setOrigin(0, 0.5);
    this.corruptPctTxt = this.add.text(WIN_X - 18,  barY - 2, '0%', {
      fontFamily: 'monospace', fontSize: '9px', color: '#00ff64',
    }).setOrigin(0, 0.5);

    this.clickPowerTxt = this.add.text(WIN_X + 20, barY - 12, '', {
      fontFamily: 'monospace', fontSize: '9px', color: '#004422',
    });
    this.autoTxt = this.add.text(WIN_X + 20, barY, '', {
      fontFamily: 'monospace', fontSize: '9px', color: '#003318',
    });

    // Save indicator
    this.saveTxt = this.add.text(WIN_X + 320, barY - 6, '', {
      fontFamily: 'monospace', fontSize: '9px', color: '#003322',
    }).setOrigin(1, 0.5);

    // Apply any saved corruption level
    this.updateCorruptBar();

    // Passive income tick
    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (GameState.passiveIncome > 0) {
          GameState.addMoney(GameState.passiveIncome);
          GameState.addXP(Math.ceil(GameState.passiveIncome * 0.5));
          this.addLine(`>> passive extract: +$${GameState.passiveIncome.toFixed(2)}`, '#003a1a');
          this.addCorruption(0.3);
        }
      }
    });

    // Save indicator blink
    this.time.addEvent({
      delay: 3000,
      loop: true,
      callback: () => {
        const ago = Math.floor((Date.now() - GameState._lastSaveTime) / 1000);
        if (GameState._lastSaveTime > 0) {
          this.saveTxt.setText(`saved ${ago}s ago`);
        } else {
          this.saveTxt.setText(GameState._dirty ? 'unsaved changes' : '');
        }
      }
    });
  }

  restoreProgress() {
    const prog = GameState.getAppProgress(APP_ID);
    const corr = prog.corruptionLevel;

    // Show boot lines
    const bootLines = [
      { t: '> NOTEPAD.EXE — PROCESS HIJACKED',   c: '#00ff64' },
      { t: '> PAYLOAD ACTIVE. DATA EXTRACTION ON.', c: '#00cc44' },
      { t: '',                                     c: '#000' },
      { t: `> Corruption level restored: ${corr.toFixed(1)}%`, c: corr > 0 ? '#00aa44' : '#005533' },
      { t: '> Click the document to extract data.', c: '#004422' },
      { t: '',                                     c: '#000' },
    ];
    bootLines.forEach(l => this.addLine(l.t, l.c, true));
  }

  onClick(wx, wy) {
    GameState.clicksTotal++;
    const earned = +(GameState.corruptionPower * 0.5 + Math.random() * GameState.corruptionPower * 0.5).toFixed(4);
    GameState.addMoney(earned);
    const levelled = GameState.addXP(Math.ceil(earned * 2));

    this.addCorruption(1.5 + GameState.level * 0.2);

    // Ripple
    this.ripple.setPosition(wx, wy).setAlpha(0.5).setRadius(5);
    this.tweens.add({ targets: this.ripple, radius: 45, alpha: 0, duration: 350, ease: 'Power2' });

    // Random extract line
    this.addLine(this.randomLine(earned), '#00aa55');

    // Floating +$ text
    this.spawnFloatingText(wx, wy - 14, `+$${earned.toFixed(4)}`, '#00ff64');

    if (levelled) {
      this.spawnFloatingText(wx, wy - 40, `▲ LEVEL ${GameState.level}`, '#ffcc00');
      GameState.forceSave();
    }

    // Camera micro-shake
    this.cameras.main.shake(25, 0.0008);
  }

  addCorruption(delta) {
    const prog = GameState.getAppProgress(APP_ID);
    const prev = prog.corruptionLevel;
    const next = Math.min(100, prev + delta);
    GameState.setAppCorruption(APP_ID, next);

    this.updateCorruptBar();

    // Check milestones
    MILESTONES.forEach(m => {
      if (next >= m.pct && !GameState.hasAppMilestone(APP_ID, m.pct)) {
        GameState.addAppMilestone(APP_ID, m.pct);
        this.triggerMilestone(m);
      }
    });
  }

  triggerMilestone(m) {
    GameState.addMoney(m.money);
    GameState.addXP(m.xp);

    // Force save on milestone — these are significant
    GameState.forceSave().then(r => {
      this.saveTxt.setText(r?.ok ? '✓ saved' : '⚠ save failed');
    });

    // Flash
    const flash = this.add.rectangle(640, 360, 1280, 720, 0x00ff64).setAlpha(0).setDepth(40);
    this.tweens.add({ targets: flash, alpha: 0.15, duration: 80, yoyo: true, repeat: 3, onComplete: () => flash.destroy() });

    // Banner
    const banner = this.add.container(640, 310).setDepth(50);
    const bannerBg = this.add.rectangle(0, 0, 560, 70, 0x000a03).setStrokeStyle(1, 0x00ff64, 0.9);
    const title = this.add.text(0, -14, `◈ ${m.msg}`, {
      fontFamily: 'monospace', fontSize: '18px', color: '#00ff64', fontStyle: 'bold',
    }).setOrigin(0.5);
    const sub = this.add.text(0, 14, `+$${m.money}  |  +${m.xp} XP  |  ${m.pct}% corruption`, {
      fontFamily: 'monospace', fontSize: '11px', color: '#006633',
    }).setOrigin(0.5);
    banner.add([bannerBg, title, sub]);
    banner.setAlpha(0);

    this.tweens.add({
      targets: banner, alpha: 1, duration: 200,
      hold: 2500, yoyo: true,
      onComplete: () => banner.destroy(),
    });

    this.addLine(`>> MILESTONE: ${m.msg} — +$${m.money} extracted`, '#00ff64');
  }

  updateCorruptBar() {
    const prog = GameState.getAppProgress(APP_ID);
    const pct  = prog.corruptionLevel / 100;
    this.corruptBarFill.width = 220 * pct;

    // Colour shifts green → yellow → red
    const r = Math.floor(255 * pct);
    const g = Math.floor(255 * (1 - pct * 0.7));
    const color = Phaser.Display.Color.GetColor(r, g, 0);
    this.corruptBarFill.setFillStyle(color);

    this.corruptPctTxt.setText(`${prog.corruptionLevel.toFixed(1)}%`);
  }

  addLine(text, color = '#004422', immediate = false) {
    const txt = this.add.text(0, this.currentLineY, text, {
      fontFamily: 'monospace', fontSize: '11px', color,
    });
    this.textContainer.add(txt);

    if (!immediate) {
      txt.setAlpha(0);
      this.tweens.add({ targets: txt, alpha: 1, duration: 120 });
    }

    this.currentLineY += 19;
    this.lineCount++;

    // Scroll the container up when text fills the area
    if (this.currentLineY > 340) {
      this.textContainer.y -= 19;
    }
  }

  randomLine(earned) {
    let line = EXTRACT_LINES[Math.floor(Math.random() * EXTRACT_LINES.length)];
    line = line
      .replace('{n}',      Math.floor(Math.random() * 99999))
      .replace('{h}',      Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase())
      .replace('{p}',      Math.floor(Math.random() * 100))
      .replace('{ip}',     `${rnd(1,254)}.${rnd(1,254)}.${rnd(1,254)}.${rnd(1,254)}`)
      .replace('{hex}',    Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase().padStart(6,'0'))
      .replace('{doc}',    DOCS[Math.floor(Math.random() * DOCS.length)])
      .replace('{clip}',   CLIPS[Math.floor(Math.random() * CLIPS.length)])
      .replace('{reg}',    REGS[Math.floor(Math.random() * REGS.length)])
      .replace('{proc}',   PROCS[Math.floor(Math.random() * PROCS.length)])
      .replace('{domain}', DOMAINS[Math.floor(Math.random() * DOMAINS.length)]);
    return line;
  }

  spawnFloatingText(x, y, text, color) {
    const t = this.add.text(x, y, text, {
      fontFamily: 'monospace', fontSize: '13px', color,
      stroke: '#001100', strokeThickness: 2,
    }).setDepth(30);
    this.tweens.add({
      targets: t, y: y - 55, alpha: 0, duration: 1100, ease: 'Power2',
      onComplete: () => t.destroy(),
    });
  }

  update() {
    this.clickPowerTxt.setText(`CLICK POWER: +$${GameState.corruptionPower.toFixed(4)}/click`);
    this.autoTxt.setText(GameState.passiveIncome > 0 ? `PASSIVE: $${GameState.passiveIncome.toFixed(4)}/sec` : '');
  }
}

function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
