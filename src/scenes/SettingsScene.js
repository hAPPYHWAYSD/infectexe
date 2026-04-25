// src/scenes/SettingsScene.js

import Phaser from 'phaser';
import { GameState } from '../systems/GameState.js';
import { APIClient } from '../systems/api/APIClient.js';

export class SettingsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SettingsScene' });
  }

  create() {
    const W = 1280, H = 720;

    // Background
    this.add.rectangle(640, 386, W, H - 52, 0x020207, 0.98).setPosition(640, 386 + 26);

    // Grid
    const g = this.add.graphics();
    g.lineStyle(1, 0xff4488, 0.03);
    for (let x = 0; x < W; x += 40) g.lineBetween(x, 52, x, H);
    for (let y = 52; y < H; y += 40) g.lineBetween(0, y, W, y);

    // Title
    this.add.text(640, 82, '⚙ SYSTEM CONFIG', {
      fontFamily: 'monospace', fontSize: '22px', color: '#ff4488', fontStyle: 'bold',
    }).setOrigin(0.5);

    // Player badge
    const username = APIClient.player?.username ?? 'unknown';
    this.add.text(640, 110, `LOGGED IN AS: ${username.toUpperCase()}`, {
      fontFamily: 'monospace', fontSize: '12px', color: '#441133',
    }).setOrigin(0.5);

    this.add.rectangle(640, 124, 700, 1, 0x441133);

    // ── LEFT: Stats ────────────────────────────────────────
    this.add.text(300, 142, '[ VIRUS STATISTICS ]', {
      fontFamily: 'monospace', fontSize: '13px', color: '#882244',
    }).setOrigin(0.5);

    this.statsTxt = this.add.text(130, 162, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#551133', lineSpacing: 7,
    });

    // ── CENTER: Save status ────────────────────────────────
    this.add.text(640, 142, '[ SYNC STATUS ]', {
      fontFamily: 'monospace', fontSize: '13px', color: '#882244',
    }).setOrigin(0.5);

    this.saveStatusTxt = this.add.text(640, 175, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#663344', lineSpacing: 7, align: 'center',
    }).setOrigin(0.5, 0);

    // Manual save button
    const saveBtn = this.add.rectangle(640, 310, 200, 36, 0x1a000e)
      .setStrokeStyle(1, 0x00ff64, 0.7).setInteractive({ cursor: 'pointer' });
    const saveBtnTxt = this.add.text(640, 310, '[ FORCE SAVE ]', {
      fontFamily: 'monospace', fontSize: '12px', color: '#00ff64',
    }).setOrigin(0.5);
    saveBtn.on('pointerover', () => saveBtn.setFillStyle(0x002211));
    saveBtn.on('pointerout',  () => saveBtn.setFillStyle(0x1a000e));
    saveBtn.on('pointerdown', () => this.forceSaveNow(saveBtnTxt));

    // ── RIGHT: Config sliders ──────────────────────────────
    this.add.text(980, 142, '[ CONFIGURATION ]', {
      fontFamily: 'monospace', fontSize: '13px', color: '#882244',
    }).setOrigin(0.5);

    this.buildSliders(760, 162);

    // ── DANGER ZONE ────────────────────────────────────────
    this.add.rectangle(640, 530, 800, 1, 0x330011);
    this.add.text(640, 544, '— DANGER ZONE —', {
      fontFamily: 'monospace', fontSize: '11px', color: '#440022',
    }).setOrigin(0.5);

    // Logout button
    const logoutBtn = this.add.rectangle(460, 585, 200, 38, 0x0a0005)
      .setStrokeStyle(1, 0x884466, 0.8).setInteractive({ cursor: 'pointer' });
    this.add.text(460, 585, '[ LOGOUT ]', {
      fontFamily: 'monospace', fontSize: '13px', color: '#884466',
    }).setOrigin(0.5);
    logoutBtn.on('pointerover', () => logoutBtn.setFillStyle(0x1a0010));
    logoutBtn.on('pointerout',  () => logoutBtn.setFillStyle(0x0a0005));
    logoutBtn.on('pointerdown', () => this.doLogout());

    // Purge/reset button
    const purgeBtn = this.add.rectangle(820, 585, 200, 38, 0x1a0008)
      .setStrokeStyle(1, 0xff4488, 0.7).setInteractive({ cursor: 'pointer' });
    this.add.text(820, 585, '[ PURGE SAVE ]', {
      fontFamily: 'monospace', fontSize: '13px', color: '#ff4488',
    }).setOrigin(0.5);
    purgeBtn.on('pointerover', () => purgeBtn.setFillStyle(0x330011));
    purgeBtn.on('pointerout',  () => purgeBtn.setFillStyle(0x1a0008));
    purgeBtn.on('pointerdown', () => this.confirmPurge());

    this.add.text(640, 630, 'LOGOUT keeps your save. PURGE SAVE wipes all progress permanently.', {
      fontFamily: 'monospace', fontSize: '10px', color: '#330022',
    }).setOrigin(0.5);

    // Footer
    this.add.text(640, 700, 'INFECT.EXE v0.1.0 — ALL SAVES ARE SERVER-SIDE', {
      fontFamily: 'monospace', fontSize: '10px', color: '#1a000a',
    }).setOrigin(0.5);

    this.updateStats();
    this.updateSaveStatus();

    // Live refresh
    this.time.addEvent({ delay: 2000, loop: true, callback: () => {
      this.updateStats();
      this.updateSaveStatus();
    }});
  }

  updateStats() {
    const s = GameState;
    if (!this.statsTxt) return;
    this.statsTxt.setText([
      `Total Money Extracted:  $${s.totalMoneyCracked.toFixed(2)}`,
      `Current Balance:        $${s.money.toFixed(2)}`,
      ``,
      `Virus Level:            ${s.level}`,
      `XP:                     ${s.xp} / ${s.xpForLevel(s.level)}`,
      ``,
      `Passive Income:         $${s.passiveIncome.toFixed(4)}/sec`,
      `Corruption Power:       x${s.corruptionPower.toFixed(2)}`,
      ``,
      `Apps Infected:          ${s.infectedApps.length} / ${s.unlockedApps.length}`,
      `Total Clicks:           ${s.clicksTotal.toLocaleString()}`,
      `Upgrades Installed:     ${Object.keys(s.upgrades).length}`,
    ].join('\n'));
  }

  updateSaveStatus() {
    if (!this.saveStatusTxt) return;
    const dirty     = GameState._dirty;
    const lastSave  = GameState._lastSaveTime;
    const loggedIn  = APIClient.isLoggedIn;
    const agoSec    = lastSave > 0 ? Math.floor((Date.now() - lastSave) / 1000) : null;

    let lines = [];
    lines.push(loggedIn ? '● CONNECTED' : '● OFFLINE');
    if (lastSave > 0) lines.push(`Last save: ${agoSec}s ago`);
    else lines.push('Not yet saved this session');
    lines.push(dirty ? '⚠ Unsaved changes pending' : '✓ All changes saved');

    this.saveStatusTxt.setText(lines.join('\n'));
    this.saveStatusTxt.setColor(dirty ? '#884422' : '#336633');
  }

  buildSliders(startX, startY) {
    const sliders = [
      { label: 'GLITCH INTENSITY', key: 'glitchIntensity', min: 0, max: 2, step: 0.25 },
      { label: 'SFX VOLUME',       key: 'sfxVolume',       min: 0, max: 1, step: 0.1  },
      { label: 'MUSIC VOLUME',     key: 'musicVolume',     min: 0, max: 1, step: 0.1  },
    ];

    sliders.forEach((s, i) => {
      const y = startY + i * 68;

      this.add.text(startX, y, s.label, {
        fontFamily: 'monospace', fontSize: '11px', color: '#661133',
      });

      const val  = GameState.settings[s.key];
      const pct  = (val - s.min) / (s.max - s.min);
      const barX = startX;
      const barW = 220;

      this.add.rectangle(barX + barW / 2, y + 22, barW, 4, 0x220011);
      const fill = this.add.rectangle(barX, y + 22, barW * pct, 4, 0xff4488).setOrigin(0, 0.5);

      const handle = this.add.circle(barX + barW * pct, y + 22, 9, 0xff4488)
        .setInteractive({ draggable: true, cursor: 'ew-resize' });

      const valTxt = this.add.text(barX + barW + 14, y + 22, val.toFixed(2), {
        fontFamily: 'monospace', fontSize: '10px', color: '#884466',
      }).setOrigin(0, 0.5);

      handle.on('drag', (ptr) => {
        const nx  = Phaser.Math.Clamp(ptr.x, barX, barX + barW);
        const np  = (nx - barX) / barW;
        const nv  = parseFloat((s.min + np * (s.max - s.min)).toFixed(2));
        GameState.settings[s.key] = nv;
        handle.x   = nx;
        fill.width = nx - barX;
        valTxt.setText(nv.toFixed(2));
      });
    });
  }

  async forceSaveNow(btnTxt) {
    btnTxt.setText('[ SAVING... ]');
    const result = await GameState.forceSave();
    if (result?.ok) {
      btnTxt.setText('[ ✓ SAVED ]');
      this.time.delayedCall(2000, () => btnTxt.setText('[ FORCE SAVE ]'));
    } else {
      btnTxt.setText('[ ✗ FAILED ]');
      this.time.delayedCall(2000, () => btnTxt.setText('[ FORCE SAVE ]'));
    }
    this.updateSaveStatus();
  }

  async doLogout() {
    // Save first then log out
    await GameState.forceSave();
    APIClient.logout();

    // Shut down all game scenes
    this.scene.stop('HUDScene');
    this.scene.stop('DesktopScene');
    this.scene.stop('NotepadScene');
    this.scene.stop('UpgradesScene');
    this.scene.stop('StoreScene');
    this.scene.stop('SettingsScene');
    this.scene.start('AuthScene');
  }

  confirmPurge() {
    const overlay = this.add.rectangle(640, 386, 1280, 720, 0x000000, 0.85).setDepth(50);

    const box = this.add.container(640, 386).setDepth(51);
    const boxBg = this.add.rectangle(0, 0, 480, 200, 0x0a0005).setStrokeStyle(1, 0xff4488, 0.9);
    const title = this.add.text(0, -72, '⚠ PURGE ALL SAVE DATA?', {
      fontFamily: 'monospace', fontSize: '17px', color: '#ff4488', fontStyle: 'bold',
    }).setOrigin(0.5);
    const sub = this.add.text(0, -38, 'This permanently wipes your progress on the server.\nYour account remains. This CANNOT be undone.', {
      fontFamily: 'monospace', fontSize: '11px', color: '#661133', align: 'center',
    }).setOrigin(0.5);

    const yesBtn = this.add.rectangle(-90, 46, 140, 36, 0x330011)
      .setStrokeStyle(1, 0xff4488, 0.9).setInteractive({ cursor: 'pointer' });
    const yesTxt = this.add.text(-90, 46, 'PURGE', {
      fontFamily: 'monospace', fontSize: '13px', color: '#ff4488', fontStyle: 'bold',
    }).setOrigin(0.5);

    const noBtn = this.add.rectangle(90, 46, 140, 36, 0x001100)
      .setStrokeStyle(1, 0x00ff64, 0.9).setInteractive({ cursor: 'pointer' });
    const noTxt = this.add.text(90, 46, 'ABORT', {
      fontFamily: 'monospace', fontSize: '13px', color: '#00ff64',
    }).setOrigin(0.5);

    box.add([boxBg, title, sub, yesBtn, yesTxt, noBtn, noTxt]);

    noBtn.on('pointerdown', () => { overlay.destroy(); box.destroy(); });

    yesBtn.on('pointerdown', async () => {
      overlay.destroy(); box.destroy();
      GameState.reset();
      // Push the wiped state to server
      await GameState.forceSave();
      // Restart from intro
      this.scene.stop('HUDScene');
      this.scene.stop('DesktopScene');
      this.scene.stop('NotepadScene');
      this.scene.stop('UpgradesScene');
      this.scene.stop('StoreScene');
      this.scene.start('BootScene', { skipIntro: false });
    });
  }
}
