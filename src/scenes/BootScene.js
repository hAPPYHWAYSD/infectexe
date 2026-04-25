import Phaser from 'phaser';
import { AssetFactory } from '../systems/AssetFactory.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
    this.skipIntro = false;
  }

  init(data) {
    this.skipIntro = data?.skipIntro ?? false;
  }

  preload() {
    // No external assets - everything is generated
  }

  create() {
    // Generate all procedural assets
    const factory = new AssetFactory(this);
    factory.generateAll();

    this.add.rectangle(640, 360, 1280, 720, 0x000000);
    this.add.text(640, 340, 'INFECT.EXE', {
      fontFamily: 'monospace',
      fontSize: '32px',
      color: '#00ff64',
    }).setOrigin(0.5);

    this.add.text(640, 390, this.skipIntro ? 'RESUMING SESSION...' : 'INITIALIZING PAYLOAD...', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#00aa44',
    }).setOrigin(0.5);

    let progress = 0;
    this.add.rectangle(540, 430, 200, 6, 0x001a00);
    const bar = this.add.rectangle(440, 430, 0, 6, 0x00ff64).setOrigin(0, 0.5);

    this.time.addEvent({
      delay: 12,
      repeat: 100,
      callback: () => {
        progress += 1;
        bar.width = progress * 2;
        if (progress >= 100) {
          this.time.delayedCall(200, () => {
            if (this.skipIntro) {
              this.scene.start('DesktopScene');
              this.scene.launch('HUDScene');
            } else {
              this.scene.start('IntroScene');
            }
          });
        }
      }
    });
  }
}
