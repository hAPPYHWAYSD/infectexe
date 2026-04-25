// src/scenes/LoadingScene.js
// Runs after successful auth.
// Fetches server state, hydrates GameState, then launches BootScene → game.

import Phaser from 'phaser';
import { APIClient } from '../systems/api/APIClient.js';
import { GameState } from '../systems/GameState.js';

export class LoadingScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LoadingScene' });
  }

  init(data) {
    this.isNewPlayer = data?.isNewPlayer ?? false;
  }

  create() {
    const W = 1280, H = 720;

    this.add.rectangle(640, 360, W, H, 0x000000);

    // Grid
    const g = this.add.graphics();
    g.lineStyle(1, 0x00ff64, 0.04);
    for (let x = 0; x < W; x += 40) g.lineBetween(x, 0, x, H);
    for (let y = 0; y < H; y += 40) g.lineBetween(0, y, W, y);

    this.add.text(640, 290, 'INFECT.EXE', {
      fontFamily: 'monospace', fontSize: '28px',
      color: '#00ff64', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.statusTxt = this.add.text(640, 340, 'CONNECTING TO HOST...', {
      fontFamily: 'monospace', fontSize: '13px', color: '#006633',
    }).setOrigin(0.5);

    this.logContainer = this.add.container(640, 380);
    this.logLines = [];

    // Progress bar
    const barBg = this.add.rectangle(640, 460, 400, 6, 0x001100);
    this.barFill = this.add.rectangle(440, 460, 0, 6, 0x00ff64).setOrigin(0, 0.5);

    this.playerTxt = this.add.text(640, 490, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#004422',
    }).setOrigin(0.5);

    this.cameras.main.fadeIn(300, 0, 0, 0);
    this.time.delayedCall(400, () => this.loadFromServer());
  }

  addLog(msg, color = '#004422') {
    const y = this.logLines.length * 18;
    const txt = this.add.text(0, y, `> ${msg}`, {
      fontFamily: 'monospace', fontSize: '11px', color,
    }).setOrigin(0.5);
    this.logContainer.add(txt);
    this.logLines.push(txt);
    if (this.logLines.length > 6) {
      this.logLines[0].destroy();
      this.logLines.shift();
      this.logContainer.each((child, idx) => child.setY(idx * 18));
    }
  }

  setProgress(pct) {
    this.barFill.width = 400 * Math.min(pct, 1);
  }

  async loadFromServer() {
    try {
      this.addLog('Authenticating session token...');
      this.setProgress(0.15);

      await this.delay(300);

      this.addLog(`Player: ${APIClient.player?.username || 'unknown'}`, '#00aa44');
      this.playerTxt.setText(`Logged in as: ${APIClient.player?.username}`);
      this.setProgress(0.35);

      if (this.isNewPlayer) {
        // Fresh account — skip load, use defaults
        this.addLog('New infection detected. Initializing payload...', '#00ff64');
        this.setProgress(0.6);
        await this.delay(400);
        this.addLog('Default state loaded.', '#00ff64');
        this.setProgress(1.0);
        await this.delay(500);
        this.launchGame(true);
        return;
      }

      this.addLog('Fetching saved game state...');
      this.setProgress(0.5);

      const result = await APIClient.loadState();

      if (!result.ok) {
        this.addLog(`Load failed: ${result.error}`, '#ff4444');
        this.addLog('Starting with default state...', '#ffaa00');
        this.setProgress(1.0);
        await this.delay(800);
        this.launchGame(false);
        return;
      }

      // Hydrate GameState from server
      this.addLog('Hydrating virus payload...', '#00cc44');
      this.setProgress(0.75);

      GameState.hydrateFromServer(result.state);

      this.addLog(`Level ${GameState.level} | $${GameState.money.toFixed(2)} | ${GameState.infectedApps.length} apps infected`, '#00ff64');
      this.setProgress(0.9);
      await this.delay(300);

      this.addLog('State synchronized. Booting...', '#00ff64');
      this.setProgress(1.0);
      await this.delay(500);

      this.launchGame(false);

    } catch (e) {
      console.error('[LoadingScene]', e);
      this.addLog('Network error. Starting offline...', '#ff4444');
      this.setProgress(1.0);
      await this.delay(1000);
      this.launchGame(false);
    }
  }

  launchGame(isNew) {
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      // BootScene generates assets, then IntroScene plays only for new players
      this.scene.start('BootScene', { skipIntro: !isNew });
    });
  }

  delay(ms) {
    return new Promise(resolve => this.time.delayedCall(ms, resolve));
  }
}
