import Phaser from 'phaser';

export class IntroScene extends Phaser.Scene {
  constructor() {
    super({ key: 'IntroScene' });
    this.phase = 0;
  }

  create() {
    const W = 1280, H = 720;

    // ── FAKE DESKTOP (pre-infection) ──────────────────────────────────────
    this.fakeDesktop = this.add.container(0, 0);

    // Wallpaper - a normal-looking light blue Windows-style desktop
    const wallpaper = this.add.rectangle(640, 360, W, H, 0x2a6abf);
    this.fakeDesktop.add(wallpaper);

    // Taskbar
    const taskbar = this.add.rectangle(640, 700, W, 40, 0x1a1a2e);
    this.fakeDesktop.add(taskbar);

    // Start button
    const startBtn = this.add.rectangle(30, 700, 50, 30, 0x0066cc);
    const startTxt = this.add.text(30, 700, '▶ Start', {
      fontFamily: 'monospace', fontSize: '11px', color: '#ffffff'
    }).setOrigin(0.5);
    this.fakeDesktop.add([startBtn, startTxt]);

    // Clock
    const clock = this.add.text(1250, 700, '10:47 AM', {
      fontFamily: 'monospace', fontSize: '11px', color: '#cccccc'
    }).setOrigin(1, 0.5);
    this.fakeDesktop.add(clock);

    // Desktop icons (normal looking)
    const iconData = [
      { x: 60, y: 80, label: 'My Computer' },
      { x: 60, y: 170, label: 'Recycle Bin' },
      { x: 60, y: 260, label: 'Documents' },
      { x: 60, y: 350, label: 'Notepad' },
    ];
    iconData.forEach(ic => {
      const box = this.add.rectangle(ic.x, ic.y, 48, 48, 0xffffff, 0.15);
      const lbl = this.add.text(ic.x, ic.y + 34, ic.label, {
        fontFamily: 'monospace', fontSize: '9px', color: '#ffffff',
        stroke: '#000000', strokeThickness: 2
      }).setOrigin(0.5);
      this.fakeDesktop.add([box, lbl]);
    });

    // Notepad window open
    const npWin = this.add.container(640, 340);
    const npBg = this.add.rectangle(0, 0, 500, 320, 0xf0f0f0);
    const npTitle = this.add.rectangle(0, -144, 500, 32, 0x0066cc);
    const npTitleTxt = this.add.text(-230, -144, 'Untitled - Notepad', {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffffff'
    }).setOrigin(0, 0.5);
    const npContent = this.add.text(-230, -120, 'Hello World\nThis is a test file.\nJust a normal document.', {
      fontFamily: 'monospace', fontSize: '12px', color: '#333333'
    });
    npWin.add([npBg, npTitle, npTitleTxt, npContent]);
    this.fakeDesktop.add(npWin);

    // ── OVERLAY LAYERS ────────────────────────────────────────────────────
    // Black overlay for screen-off effect
    this.blackOverlay = this.add.rectangle(640, 360, W, H, 0x000000).setAlpha(0);

    // Green scanline overlay (for "infected" look after boot)
    this.greenTint = this.add.rectangle(640, 360, W, H, 0x001100).setAlpha(0);

    // Glitch strips
    this.glitchStrips = [];
    for (let i = 0; i < 6; i++) {
      const strip = this.add.rectangle(640, 100 + i * 100, W, 3 + Math.random() * 8, 0x00ff64)
        .setAlpha(0);
      this.glitchStrips.push(strip);
    }

    // Center message overlay (lights-off room)
    this.roomOverlay = this.add.container(640, 360);
    this.roomOverlay.setAlpha(0);
    const roomBg = this.add.rectangle(0, 0, W, H, 0x000000, 0.97);
    // Ambient room glow - just barely visible
    const ambientGrad = this.add.rectangle(0, 80, 400, 2, 0x001a00, 0.3);

    // Tiny virus text that appears
    this.virusTxt = this.add.text(0, -30, 'INFECT.EXE', {
      fontFamily: 'monospace', fontSize: '36px', color: '#00ff64',
      stroke: '#003300', strokeThickness: 2
    }).setOrigin(0.5).setAlpha(0);

    this.subTxt = this.add.text(0, 20, 'payload injected into NOTEPAD.EXE', {
      fontFamily: 'monospace', fontSize: '14px', color: '#006633',
    }).setOrigin(0.5).setAlpha(0);

    this.countdownTxt = this.add.text(0, 60, '', {
      fontFamily: 'monospace', fontSize: '20px', color: '#00cc44',
    }).setOrigin(0.5);

    this.roomOverlay.add([roomBg, ambientGrad, this.virusTxt, this.subTxt, this.countdownTxt]);

    // Skip text
    this.skipTxt = this.add.text(1260, 710, 'PRESS SPACE TO SKIP', {
      fontFamily: 'monospace', fontSize: '10px', color: '#003322',
    }).setOrigin(1, 1);

    this.input.keyboard.on('keydown-SPACE', () => this.launchGame());

    // ── SEQUENCE ─────────────────────────────────────────────────────────
    this.runSequence();
  }

  runSequence() {
    // Phase 1: Glitch corruption of the notepad (0.5s)
    this.time.delayedCall(600, () => this.phase1_glitchNotepad());
  }

  phase1_glitchNotepad() {
    // Rapid glitch flashes
    let count = 0;
    const glitchTimer = this.time.addEvent({
      delay: 80,
      repeat: 12,
      callback: () => {
        count++;
        this.glitchStrips.forEach(s => {
          s.y = Math.random() * 720;
          s.height = Math.random() * 10 + 1;
          s.setAlpha(count % 2 === 0 ? Math.random() * 0.6 : 0);
        });
        if (count >= 12) {
          this.glitchStrips.forEach(s => s.setAlpha(0));
          this.time.delayedCall(200, () => this.phase2_screenOff());
        }
      }
    });
  }

  phase2_screenOff() {
    // Screen turns off - shrink to horizontal line then black
    this.tweens.add({
      targets: this.fakeDesktop,
      scaleY: 0.002,
      duration: 300,
      ease: 'Power3',
      onComplete: () => {
        this.tweens.add({
          targets: this.fakeDesktop,
          scaleX: 0,
          duration: 150,
          ease: 'Power2',
          onComplete: () => {
            this.fakeDesktop.setVisible(false);
            this.time.delayedCall(200, () => this.phase3_lightsOff());
          }
        });
      }
    });
  }

  phase3_lightsOff() {
    // Room goes dark - black screen for a beat
    this.tweens.add({
      targets: this.blackOverlay,
      alpha: 1,
      duration: 800,
      ease: 'Power2',
      onComplete: () => {
        // Lights off — wait 1 second in darkness
        this.time.delayedCall(1000, () => this.phase4_virusAppears());
      }
    });
  }

  phase4_virusAppears() {
    // Room overlay fades in (pitch black with subtle glow)
    this.tweens.add({
      targets: this.roomOverlay,
      alpha: 1,
      duration: 300,
      onComplete: () => {
        // Virus text flickers in
        this.time.delayedCall(400, () => {
          this.tweens.add({
            targets: this.virusTxt,
            alpha: 1,
            duration: 200,
            yoyo: true,
            repeat: 2,
            onComplete: () => {
              this.virusTxt.setAlpha(1);
              this.time.delayedCall(300, () => {
                this.tweens.add({
                  targets: this.subTxt,
                  alpha: 1,
                  duration: 600,
                });
                // Start countdown
                this.time.delayedCall(800, () => this.startCountdown());
              });
            }
          });
        });
      }
    });
  }

  startCountdown() {
    let count = 5;
    this.countdownTxt.setText(`launching in ${count}...`);

    const timer = this.time.addEvent({
      delay: 1000,
      repeat: 4,
      callback: () => {
        count--;
        if (count > 0) {
          this.countdownTxt.setText(`launching in ${count}...`);
        } else {
          this.countdownTxt.setText('INFECTING...');
          this.time.delayedCall(600, () => this.launchGame());
        }
      }
    });
  }

  launchGame() {
    // Fade to game
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('DesktopScene');
      this.scene.start('HUDScene');
    });
  }
}
