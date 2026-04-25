import Phaser from 'phaser';
import { GameState } from '../systems/GameState.js';

const STORE_ITEMS = [
  {
    id: 'passive_node_1',
    name: 'ROGUE NODE α',
    desc: 'A compromised server earns $1/sec passively.',
    cost: 50,
    costType: 'money',
    icon: '🖥',
    color: '#00ffcc',
    recurring: true,
    effect: () => { GameState.passiveIncome += 1; },
  },
  {
    id: 'click_multi_1',
    name: 'PAYLOAD AMPLIFIER',
    desc: '+$0.50 per click, permanently.',
    cost: 80,
    costType: 'money',
    icon: '⚡',
    color: '#ffff00',
    recurring: false,
    effect: () => { GameState.corruptionPower += 0.5; },
  },
  {
    id: 'xp_boost',
    name: 'COMPILER BOOST',
    desc: 'Instantly gain 500 XP.',
    cost: 40,
    costType: 'money',
    icon: '📈',
    color: '#ff88ff',
    recurring: true,
    effect: () => { GameState.addXP(500); },
  },
  {
    id: 'passive_node_2',
    name: 'DARK WEB RELAY',
    desc: 'Hidden relay earns $5/sec.',
    cost: 300,
    costType: 'money',
    icon: '🕸',
    color: '#8844ff',
    recurring: false,
    effect: () => { GameState.passiveIncome += 5; },
  },
  {
    id: 'corruption_boost',
    name: 'ZERO-DAY EXPLOIT',
    desc: 'x5 click power. Limited use.',
    cost: 250,
    costType: 'money',
    icon: '💣',
    color: '#ff4444',
    recurring: false,
    effect: () => { GameState.corruptionPower *= 5; },
  },
  {
    id: 'passive_node_3',
    name: 'BOTNET CLUSTER',
    desc: 'Deploy 10 bots earning $20/sec.',
    cost: 1000,
    costType: 'money',
    icon: '🤖',
    color: '#00aaff',
    recurring: false,
    effect: () => { GameState.passiveIncome += 20; },
  },
];

export class StoreScene extends Phaser.Scene {
  constructor() {
    super({ key: 'StoreScene' });
  }

  create() {
    const W = 1280, H = 720;

    this.add.rectangle(640, 386, W, H - 52, 0x020308, 0.98).setPosition(640, 386 + 52 / 2);

    // Background grid
    const g = this.add.graphics();
    g.lineStyle(1, 0x00ccff, 0.04);
    for (let x = 0; x < W; x += 40) g.lineBetween(x, 52, x, H);
    for (let y = 52; y < H; y += 40) g.lineBetween(0, y, W, y);

    // Title
    this.add.text(640, 82, '◈ UNDERGROUND STORE', {
      fontFamily: 'monospace',
      fontSize: '22px',
      color: '#00ccff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Balance
    this.balanceTxt = this.add.text(640, 110, `BALANCE: $${GameState.money.toFixed(2)}`, {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#006688',
    }).setOrigin(0.5);

    this.add.rectangle(640, 122, 800, 1, 0x003344);

    // Items
    this.buildItems();
  }

  buildItems() {
    // Clear old
    if (this.itemCards) this.itemCards.forEach(c => c.destroy());
    this.itemCards = [];

    const cols = 3;
    const cardW = 350;
    const cardH = 140;
    const startX = 115;
    const startY = 145;

    STORE_ITEMS.forEach((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * 380;
      const y = startY + row * 160;

      const purchased = !item.recurring && GameState.hasUpgrade('store_' + item.id);
      const canAfford = GameState.money >= item.cost;

      const container = this.add.container(x, y);

      const bg = this.add.rectangle(cardW / 2, cardH / 2, cardW, cardH, 0x00ccff,
        purchased ? 0.03 : canAfford ? 0.07 : 0.03);

      const border = this.add.rectangle(cardW / 2, cardH / 2, cardW, cardH, 0, 0)
        .setStrokeStyle(1, purchased ? 0x002233 : canAfford ? 0x00ccff : 0x223344,
          purchased ? 0.2 : canAfford ? 0.5 : 0.15);

      const iconT = this.add.text(14, 14, item.icon, { fontSize: '28px' });

      const nameT = this.add.text(52, 14, item.name, {
        fontFamily: 'monospace', fontSize: '13px',
        color: purchased ? '#224433' : item.color,
        fontStyle: 'bold',
      });

      const descT = this.add.text(14, 52, item.desc, {
        fontFamily: 'monospace', fontSize: '11px',
        color: purchased ? '#1a2a22' : '#335544',
        wordWrap: { width: cardW - 20 },
      });

      const costT = this.add.text(14, 104, purchased ? '✓ PURCHASED' : `$${item.cost}`, {
        fontFamily: 'monospace', fontSize: '12px',
        color: purchased ? '#224433' : canAfford ? '#00ccff' : '#223344',
        fontStyle: purchased ? 'bold' : 'normal',
      });

      container.add([bg, border, iconT, nameT, descT, costT]);

      if (!purchased && canAfford) {
        const btn = this.add.rectangle(cardW - 55, cardH - 20, 90, 26, 0x001a22)
          .setStrokeStyle(1, 0x00ccff, 0.8)
          .setInteractive({ cursor: 'pointer' });
        const btnT = this.add.text(cardW - 55, cardH - 20, 'PURCHASE', {
          fontFamily: 'monospace', fontSize: '10px', color: '#00ccff',
        }).setOrigin(0.5);

        btn.on('pointerover', () => btn.setFillStyle(0x003344));
        btn.on('pointerout', () => btn.setFillStyle(0x001a22));
        btn.on('pointerdown', () => this.buyItem(item));

        container.add([btn, btnT]);
      }

      container.setDepth(2);
      this.itemCards.push(container);
    });
  }

  buyItem(item) {
    if (GameState.money < item.cost) return;
    const spent = GameState.spendMoney(item.cost);
    if (!spent) return;
    if (!item.recurring) GameState.purchaseUpgrade('store_' + item.id);
    item.effect();
    GameState.forceSave();

    const flash = this.add.rectangle(640, 386, 1280, 720, 0x00ccff).setAlpha(0).setDepth(50);
    this.tweens.add({
      targets: flash, alpha: 0.1, duration: 80, yoyo: true, repeat: 2,
      onComplete: () => flash.destroy(),
    });

    this.buildItems();
    this.balanceTxt.setText(`BALANCE: $${GameState.money.toFixed(2)}`);
  }

  update() {
    this.balanceTxt.setText(`BALANCE: $${GameState.money.toFixed(2)}`);
  }
}
