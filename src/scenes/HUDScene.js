import Phaser from 'phaser';
import { GameState } from '../systems/GameState.js';

export class HUDScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HUDScene' });
    this.activeTab = 'desktop';
  }

  create() {
    const W = 1280;

    // HUD background bar at top
    this.add.image(640, 26, 'hudbar');

    // Left: Game logo / name
    this.add.text(16, 26, 'INFECT.EXE', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#00ff64',
      fontStyle: 'bold',
    }).setOrigin(0, 0.5);

    // Nav tabs
    const tabs = [
      { id: 'desktop',  label: '⬛ DESKTOP',  x: 260 },
      { id: 'upgrades', label: '⬆ UPGRADES',  x: 400 },
      { id: 'store',    label: '◈ STORE',     x: 530 },
      { id: 'settings', label: '⚙ SETTINGS',  x: 650 },
    ];

    this.tabObjects = {};
    tabs.forEach(tab => {
      const bg = this.add.rectangle(tab.x, 26, 110, 36, 0x000000, 0);
      bg.setInteractive({ cursor: 'pointer' });

      const txt = this.add.text(tab.x, 26, tab.label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: tab.id === 'desktop' ? '#00ff64' : '#336644',
      }).setOrigin(0.5);

      const underline = this.add.rectangle(tab.x, 44, 100, 2, 0x00ff64)
        .setAlpha(tab.id === 'desktop' ? 1 : 0);

      this.tabObjects[tab.id] = { bg, txt, underline };

      bg.on('pointerover', () => {
        if (this.activeTab !== tab.id) {
          txt.setColor('#00cc44');
        }
      });
      bg.on('pointerout', () => {
        if (this.activeTab !== tab.id) {
          txt.setColor('#336644');
        }
      });
      bg.on('pointerdown', () => this.switchTab(tab.id));
    });

    // Right side: stats
    this.moneyHUD = this.add.text(1270, 16, '$0.00', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#00ff64',
      fontStyle: 'bold',
    }).setOrigin(1, 0.5);

    this.levelHUD = this.add.text(1270, 34, 'LVL 1', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#006633',
    }).setOrigin(1, 0.5);

    // Virus icon blinking
    this.virusDot = this.add.circle(820, 26, 4, 0x00ff64);
    this.add.text(830, 26, 'VIRUS ACTIVE', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#004422',
    }).setOrigin(0, 0.5);

    this.tweens.add({
      targets: this.virusDot,
      alpha: 0,
      duration: 800,
      yoyo: true,
      repeat: -1,
    });
  }

  switchTab(tabId) {
    // Deactivate current
    const prev = this.tabObjects[this.activeTab];
    if (prev) {
      prev.txt.setColor('#336644');
      prev.underline.setAlpha(0);
    }

    // Activate new
    this.activeTab = tabId;
    const curr = this.tabObjects[tabId];
    curr.txt.setColor('#00ff64');
    curr.underline.setAlpha(1);

    // Stop all overlays first
    this.scene.sleep('UpgradesScene');
    this.scene.sleep('StoreScene');
    this.scene.sleep('SettingsScene');
    this.scene.sleep('NotepadScene');

    if (tabId === 'desktop') {
      this.scene.wake('DesktopScene');
      this.scene.bringToTop('DesktopScene');
    } else if (tabId === 'upgrades') {
      this.scene.launch('UpgradesScene');
      this.scene.bringToTop('UpgradesScene');
    } else if (tabId === 'store') {
      this.scene.launch('StoreScene');
      this.scene.bringToTop('StoreScene');
    } else if (tabId === 'settings') {
      this.scene.launch('SettingsScene');
      this.scene.bringToTop('SettingsScene');
    }

    this.scene.bringToTop('HUDScene');
  }

  update() {
    this.moneyHUD.setText(`$${GameState.money.toFixed(2)}`);
    this.levelHUD.setText(`LVL ${GameState.level}`);
  }
}
