import Phaser from 'phaser';
import { GameState } from '../systems/GameState.js';

const APPS = [
  { id: 'notepad',     label: 'NOTEPAD.EXE',    x: 80,  y: 100 },
  { id: 'calculator',  label: 'CALC.EXE',        x: 80,  y: 210 },
  { id: 'browser',     label: 'BROWSER.EXE',     x: 80,  y: 320 },
  { id: 'terminal',    label: 'TERMINAL.EXE',    x: 80,  y: 430 },
  { id: 'taskmanager', label: 'TASKMGR.EXE',     x: 80,  y: 540 },
  { id: 'camera',      label: 'CAMERA.EXE',      x: 185, y: 100 },
  { id: 'music',       label: 'MUSIC.EXE',       x: 185, y: 210 },
  { id: 'files',       label: 'FILES.EXE',       x: 185, y: 320 },
];

export class DesktopScene extends Phaser.Scene {
  constructor() {
    super({ key: 'DesktopScene' });
    this.virusParticles = [];
    this.glitchTimer = 0;
    this.passiveTimer = 0;
  }

  create() {
    const W = 1280, H = 720;

    // Wallpaper
    this.add.image(640, 360, 'wallpaper');

    // Scanlines overlay
    this.add.image(640, 360, 'scanlines').setAlpha(0.6);

    // App icons
    this.appContainers = {};
    APPS.forEach(app => this.createAppIcon(app));

    // Floating virus particles
    this.createVirusParticles();

    // Glitch effect container
    this.glitchBars = [];
    for (let i = 0; i < 5; i++) {
      const bar = this.add.rectangle(640, 200, W, 4, 0x00ff64).setAlpha(0);
      this.glitchBars.push(bar);
    }

    // Clock display top-right
    this.clockTxt = this.add.text(1270, 60, this.getTime(), {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#00cc44',
    }).setOrigin(1, 0.5);

    // Corruption meter label
    this.add.text(640, 60, '◈ SYSTEM CORRUPTION', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#006633',
    }).setOrigin(0.5);

    // Corruption bar
    this.corruptBg = this.add.rectangle(640, 74, 220, 8, 0x001100);
    this.corruptFill = this.add.rectangle(530, 74, 0, 8, 0x00ff64).setOrigin(0, 0.5);
    this.corruptPct = this.add.text(640, 74, '0%', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#00ff64',
    }).setOrigin(0.5);
    this.updateCorruptionBar();

    // Money display
    this.moneyTxt = this.add.text(1270, 80, '$0.00', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#00ff64',
      stroke: '#001100',
      strokeThickness: 1,
    }).setOrigin(1, 0.5);

    // XP / Level
    this.levelTxt = this.add.text(1270, 100, 'LVL 1 | XP 0/100', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#00aa44',
    }).setOrigin(1, 0.5);

    // Status line at bottom of desktop area
    this.statusTxt = this.add.text(640, 660, '> NOTEPAD.EXE infected. Awaiting commands...', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#006633',
    }).setOrigin(0.5).setAlpha(0.8);

    // Passive income ticker
    this.passiveTxt = this.add.text(10, 660, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#004422',
    });

    // Listen for events from other scenes
    this.events.on('resume', () => this.onResume());
    this.game.events.on('notepad_clicked', () => this.openNotepad());
    this.game.events.on('upgrade_purchased', () => this.onUpgrade());
    this.game.events.on('money_earned', (amt) => this.showFloatingMoney(amt));

    // Camera fade in
    this.cameras.main.fadeIn(500, 0, 0, 0);

    // Start ambient glitch
    this.startAmbientGlitch();
  }

  createAppIcon(app) {
    const infected = GameState.isInfected(app.id);
    const container = this.add.container(app.x, app.y);

    // Icon bg
    const iconKey = `icon_${app.id}`;
    const hasTexture = this.textures.exists(iconKey);

    // Glow for infected apps
    if (infected) {
      const glow = this.add.rectangle(0, 0, 74, 82, 0x00ff64, 0).setStrokeStyle(1, 0x00ff64, 0.3);
      container.add(glow);
      // Animated glow pulse
      this.tweens.add({
        targets: glow,
        fillAlpha: 0.05,
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // Icon image
    if (hasTexture) {
      const icon = this.add.image(0, -4, iconKey);
      container.add(icon);
    } else {
      const iconBg = this.add.rectangle(0, 0, 64, 60, infected ? 0x001a08 : 0x0f0f14, 0.85)
        .setStrokeStyle(1, infected ? 0x00ff64 : 0x303040, infected ? 0.7 : 0.3);
      const lbl = this.add.text(0, 0, app.id.substring(0, 4).toUpperCase(), {
        fontFamily: 'monospace', fontSize: '11px',
        color: infected ? '#00ff64' : '#555566',
      }).setOrigin(0.5);
      container.add([iconBg, lbl]);
    }

    // Lock icon for non-infected
    if (!infected) {
      if (this.textures.exists('lock_icon')) {
        const lock = this.add.image(22, -18, 'lock_icon').setAlpha(0.8);
        container.add(lock);
      }
    }

    // App name label
    const nameTxt = this.add.text(0, 36, app.label, {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: infected ? '#aaffcc' : '#444455',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);
    container.add(nameTxt);

    // Click zone
    const hitZone = this.add.rectangle(0, 4, 72, 90, 0x000000, 0).setInteractive({ cursor: infected ? 'pointer' : 'default' });
    container.add(hitZone);

    if (infected) {
      hitZone.on('pointerover', () => {
        this.tweens.add({ targets: container, scaleX: 1.06, scaleY: 1.06, duration: 100 });
        this.setStatus(`> OPENING ${app.label}...`);
      });
      hitZone.on('pointerout', () => {
        this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 });
      });
      hitZone.on('pointerdown', () => this.openApp(app.id, app.label));
    } else {
      hitZone.on('pointerover', () => {
        this.setStatus(`> ${app.label}: ACCESS DENIED - Not yet infected`);
      });
      hitZone.on('pointerdown', () => this.showLockedMessage(app));
    }

    container.setDepth(1);
    this.appContainers[app.id] = container;
  }

  openApp(id, label) {
    if (id === 'notepad') {
      this.scene.launch('NotepadScene');
      this.scene.bringToTop('NotepadScene');
      this.setStatus(`> ENTERING ${label} — exploitation active`);
    }
    // Other apps will be added as they get unlocked
  }

  showLockedMessage(app) {
    const popup = this.add.text(app.x + 50, app.y - 20,
      `LOCKED\nInfect ${app.id} first`, {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#ff4444',
      backgroundColor: '#1a0000',
      padding: { x: 6, y: 4 },
      align: 'center',
    }).setOrigin(0, 1).setDepth(10);

    this.tweens.add({
      targets: popup,
      alpha: 0,
      y: app.y - 50,
      duration: 1500,
      onComplete: () => popup.destroy(),
    });
  }

  createVirusParticles() {
    // Floating green particles drifting around infected apps
    for (let i = 0; i < 20; i++) {
      const p = this.add.circle(
        Math.random() * 300 + 30,
        Math.random() * 600 + 80,
        Math.random() * 2 + 1,
        0x00ff64,
        Math.random() * 0.6 + 0.2
      );
      this.virusParticles.push({ obj: p, vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.3 });
      this.tweens.add({
        targets: p,
        alpha: 0,
        duration: 1000 + Math.random() * 2000,
        yoyo: true,
        repeat: -1,
        delay: Math.random() * 2000,
      });
    }
  }

  startAmbientGlitch() {
    // Random glitch bursts
    this.time.addEvent({
      delay: 3000 + Math.random() * 5000,
      loop: true,
      callback: () => {
        if (Math.random() > 0.5) this.doGlitch();
      }
    });
  }

  doGlitch() {
    let flashes = 0;
    const glitchLoop = this.time.addEvent({
      delay: 60,
      repeat: 5,
      callback: () => {
        this.glitchBars.forEach(bar => {
          bar.y = Math.random() * 680 + 55;
          bar.height = Math.random() * 6 + 1;
          bar.width = (Math.random() * 0.5 + 0.5) * 1280;
          bar.x = bar.width / 2;
          bar.setAlpha(flashes % 2 === 0 ? Math.random() * 0.4 : 0);
        });
        flashes++;
        if (flashes > 5) {
          this.glitchBars.forEach(b => b.setAlpha(0));
        }
      }
    });
  }

  showFloatingMoney(amt) {
    const x = Phaser.Math.Between(400, 900);
    const y = Phaser.Math.Between(200, 500);
    const txt = this.add.text(x, y, `+$${amt.toFixed(2)}`, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#00ff64',
      stroke: '#001100',
      strokeThickness: 2,
    }).setDepth(20);

    this.tweens.add({
      targets: txt,
      y: y - 60,
      alpha: 0,
      duration: 1200,
      ease: 'Power2',
      onComplete: () => txt.destroy(),
    });
  }

  updateCorruptionBar() {
    const pct = Math.min(GameState.infectedApps.length / GameState.unlockedApps.length, 1);
    this.corruptFill.width = 220 * pct;
    this.corruptPct.setText(`${Math.floor(pct * 100)}%`);
  }

  setStatus(msg) {
    this.statusTxt.setText(msg);
  }

  getTime() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  onResume() {
    this.updateAll();
  }

  onUpgrade() {
    this.updateAll();
    this.refreshAppIcons();
  }

  updateAll() {
    this.moneyTxt.setText(`$${GameState.money.toFixed(2)}`);
    this.levelTxt.setText(`LVL ${GameState.level} | XP ${GameState.xp}/${GameState.xpForLevel(GameState.level)}`);
    this.updateCorruptionBar();
  }

  refreshAppIcons() {
    // Rebuild icons if new apps got infected
    Object.values(this.appContainers).forEach(c => c.destroy());
    this.appContainers = {};
    APPS.forEach(app => this.createAppIcon(app));
  }

  update(time, delta) {
    // Drift particles
    this.virusParticles.forEach(p => {
      p.obj.x += p.vx;
      p.obj.y += p.vy;
      if (p.obj.x < 20) p.vx = Math.abs(p.vx);
      if (p.obj.x > 280) p.vx = -Math.abs(p.vx);
      if (p.obj.y < 80) p.vy = Math.abs(p.vy);
      if (p.obj.y > 660) p.vy = -Math.abs(p.vy);
    });

    // Clock
    this.glitchTimer += delta;
    if (this.glitchTimer > 1000) {
      this.glitchTimer = 0;
      this.clockTxt.setText(this.getTime());
    }

    // Passive income
    this.passiveTimer += delta;
    if (this.passiveTimer > 1000 && GameState.passiveIncome > 0) {
      this.passiveTimer = 0;
      GameState.addMoney(GameState.passiveIncome);
      this.moneyTxt.setText(`$${GameState.money.toFixed(2)}`);
      this.passiveTxt.setText(`+$${GameState.passiveIncome.toFixed(2)}/s`);
    }

    // XP display
    this.levelTxt.setText(`LVL ${GameState.level} | XP ${GameState.xp}/${GameState.xpForLevel(GameState.level)}`);
    this.moneyTxt.setText(`$${GameState.money.toFixed(2)}`);
  }
}
