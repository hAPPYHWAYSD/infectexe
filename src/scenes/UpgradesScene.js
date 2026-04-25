import Phaser from 'phaser';
import { GameState } from '../systems/GameState.js';

const UPGRADES = [
  {
    id: 'click_power_1',
    name: 'ENHANCED PAYLOAD',
    desc: 'Double your click extraction power.',
    cost: 10,
    icon: '⚡',
    color: '#00ff64',
    effect: () => { GameState.corruptionPower *= 2; },
  },
  {
    id: 'auto_extract_1',
    name: 'AUTO-KEYLOGGER',
    desc: 'Passively earn $0.50/sec from Notepad.',
    cost: 25,
    icon: '🔄',
    color: '#00ccff',
    effect: () => { GameState.passiveIncome += 0.5; },
  },
  {
    id: 'click_power_2',
    name: 'MEMORY EXPLOIT',
    desc: 'Triple total click extraction.',
    cost: 60,
    icon: '💾',
    color: '#ff9900',
    effect: () => { GameState.corruptionPower *= 3; },
  },
  {
    id: 'auto_extract_2',
    name: 'BACKGROUND DAEMON',
    desc: 'Passively earn $2/sec.',
    cost: 120,
    icon: '👾',
    color: '#ff44ff',
    effect: () => { GameState.passiveIncome += 2; },
  },
  {
    id: 'multi_infection',
    name: 'POLYMORPHIC CODE',
    desc: 'Infect CALCULATOR.EXE — new minigame.',
    cost: 200,
    icon: '🔢',
    color: '#44ffaa',
    effect: () => { GameState.infectApp('calculator'); },
  },
  {
    id: 'click_power_3',
    name: 'ROOT ACCESS',
    desc: 'x10 click power. Full system access.',
    cost: 500,
    icon: '🔓',
    color: '#ff4444',
    effect: () => { GameState.corruptionPower *= 10; },
  },
  {
    id: 'auto_extract_3',
    name: 'BOTNET NODE',
    desc: 'Passively earn $10/sec.',
    cost: 800,
    icon: '🌐',
    color: '#aaffff',
    effect: () => { GameState.passiveIncome += 10; },
  },
  {
    id: 'infect_browser',
    name: 'BROWSER HIJACK',
    desc: 'Infect BROWSER.EXE — access the web.',
    cost: 1500,
    icon: '🌐',
    color: '#4488ff',
    effect: () => { GameState.infectApp('browser'); },
  },
];

export class UpgradesScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UpgradesScene' });
    this.cards = [];
  }

  create() {
    const W = 1280, H = 720;
    const HUD_H = 52;

    // Background
    this.add.rectangle(640, 360, W, H, 0x020509, 0.98);

    // Grid overlay
    this.drawGrid();

    // Title
    this.add.text(640, HUD_H + 30, '⬆ UPGRADE MATRIX', {
      fontFamily: 'monospace',
      fontSize: '22px',
      color: '#00ff64',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(640, HUD_H + 56, 'Invest extracted funds to expand your infection capabilities', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#005533',
    }).setOrigin(0.5);

    // Separator
    this.add.rectangle(640, HUD_H + 70, 800, 1, 0x003322);

    // Upgrades grid
    this.buildUpgradeCards();

    // Back hint
    this.add.text(640, 700, 'Navigate using the HUD bar above', {
      fontFamily: 'monospace', fontSize: '10px', color: '#002211',
    }).setOrigin(0.5);
  }

  drawGrid() {
    const g = this.add.graphics();
    g.lineStyle(1, 0x00ff64, 0.04);
    for (let x = 0; x < 1280; x += 40) { g.lineBetween(x, 52, x, 720); }
    for (let y = 52; y < 720; y += 40) { g.lineBetween(0, y, 1280, y); }
  }

  buildUpgradeCards() {
    this.cards.forEach(c => c.destroy());
    this.cards = [];

    const cols = 4;
    const cardW = 270;
    const cardH = 130;
    const startX = 100;
    const startY = 130;
    const padX = 290;
    const padY = 150;

    UPGRADES.forEach((upg, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * padX;
      const y = startY + row * padY + 52;

      const purchased = GameState.hasUpgrade(upg.id);
      const canAfford = GameState.money >= upg.cost;

      const container = this.add.container(x, y);

      // Card bg
      const alpha = purchased ? 0.08 : canAfford ? 0.15 : 0.05;
      const borderColor = purchased ? 0x004422 : canAfford ? 0x00ff64 : 0x223322;
      const borderAlpha = purchased ? 0.3 : canAfford ? 0.6 : 0.2;

      const bg = this.add.rectangle(cardW / 2, cardH / 2, cardW, cardH, 0x00ff64, alpha);
      const border = this.add.rectangle(cardW / 2, cardH / 2, cardW, cardH, 0x000000, 0)
        .setStrokeStyle(1, borderColor, borderAlpha);

      // Icon
      const iconTxt = this.add.text(16, 16, upg.icon, {
        fontSize: '24px',
      });

      // Name
      const nameTxt = this.add.text(48, 14, upg.name, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: purchased ? '#334433' : canAfford ? upg.color : '#334433',
        fontStyle: 'bold',
      });

      // Desc
      const descTxt = this.add.text(16, 46, upg.desc, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: purchased ? '#222' : '#335533',
        wordWrap: { width: cardW - 20 },
      });

      // Cost / status
      const statusTxt = this.add.text(16, 98, purchased ? '✓ INSTALLED' : `COST: $${upg.cost}`, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: purchased ? '#00ff64' : canAfford ? '#00cc44' : '#224422',
        fontStyle: purchased ? 'bold' : 'normal',
      });

      container.add([bg, border, iconTxt, nameTxt, descTxt, statusTxt]);

      // Buy button if affordable
      if (!purchased && canAfford) {
        const btn = this.add.rectangle(cardW - 50, cardH - 18, 80, 24, 0x003311)
          .setStrokeStyle(1, 0x00ff64, 0.8)
          .setInteractive({ cursor: 'pointer' });
        const btnTxt = this.add.text(cardW - 50, cardH - 18, 'INSTALL', {
          fontFamily: 'monospace', fontSize: '10px', color: '#00ff64',
        }).setOrigin(0.5);

        btn.on('pointerover', () => btn.setFillStyle(0x006622));
        btn.on('pointerout', () => btn.setFillStyle(0x003311));
        btn.on('pointerdown', () => this.purchaseUpgrade(upg));

        container.add([btn, btnTxt]);
      }

      container.setDepth(2);
      this.cards.push(container);
    });
  }

  purchaseUpgrade(upg) {
    if (GameState.money < upg.cost) return;
    if (GameState.hasUpgrade(upg.id)) return;

    const spent = GameState.spendMoney(upg.cost);
    if (!spent) return;
    GameState.purchaseUpgrade(upg.id);
    upg.effect();

    // Force-save immediately — purchase is critical state
    GameState.forceSave();

    // Flash effect
    const flash = this.add.rectangle(640, 386, 1280, 668, 0x00ff64).setAlpha(0).setDepth(50);
    this.tweens.add({
      targets: flash,
      alpha: 0.15,
      duration: 80,
      yoyo: true,
      repeat: 2,
      onComplete: () => flash.destroy(),
    });

    // Notification
    const note = this.add.text(640, 386, `✓ ${upg.name} INSTALLED`, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#00ff64',
      backgroundColor: '#001a00',
      padding: { x: 16, y: 8 },
    }).setOrigin(0.5).setDepth(60).setAlpha(0);

    this.tweens.add({
      targets: note,
      alpha: 1,
      duration: 200,
      hold: 1200,
      yoyo: true,
      onComplete: () => {
        note.destroy();
        this.buildUpgradeCards();
      }
    });
  }
}
