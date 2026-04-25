// AssetFactory - generates all game textures procedurally
// No external images needed - everything is canvas-drawn

export class AssetFactory {
  constructor(scene) {
    this.scene = scene;
  }

  generateAll() {
    this.makeDesktopWallpaper();
    this.makeTaskbar();
    this.makeAppIcons();
    this.makeWindowFrame();
    this.makeVirusParticle();
    this.makeGlitchOverlay();
    this.makeHUDBar();
    this.makeButtons();
    this.makeCursor();
    this.makePixelFont();
    this.makeCorruptionBar();
    this.makeNotepadTexture();
    this.makeScanlines();
    this.makeStartupScreen();
    this.makeLockIcon();
  }

  _c(key, w, h, drawFn) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, w, h);
    this.scene.textures.addCanvas(key, canvas);
  }

  makeDesktopWallpaper() {
    this._c('wallpaper', 1280, 720, (ctx, w, h) => {
      // Deep dark blue-black gradient
      const grad = ctx.createRadialGradient(640, 360, 0, 640, 360, 800);
      grad.addColorStop(0, '#0a0f1a');
      grad.addColorStop(0.5, '#060c14');
      grad.addColorStop(1, '#020408');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle grid lines
      ctx.strokeStyle = 'rgba(0,255,100,0.04)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      // Corner hex code decoration
      ctx.fillStyle = 'rgba(0,255,100,0.08)';
      ctx.font = '11px monospace';
      const chars = '01ABCDEF';
      for (let i = 0; i < 80; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        let str = '';
        for (let j = 0; j < 8; j++) str += chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(str, x, y);
      }
    });
  }

  makeTaskbar() {
    this._c('taskbar', 1280, 40, (ctx, w, h) => {
      // Deep dark glass taskbar
      ctx.fillStyle = 'rgba(5,8,15,0.97)';
      ctx.fillRect(0, 0, w, h);
      // Top border glow
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(0,255,100,0)');
      grad.addColorStop(0.3, 'rgba(0,255,100,0.6)');
      grad.addColorStop(0.7, 'rgba(0,200,255,0.6)');
      grad.addColorStop(1, 'rgba(0,255,100,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, 1);
    });
  }

  makeHUDBar() {
    this._c('hudbar', 1280, 52, (ctx, w, h) => {
      // Dark glass HUD with green tint
      ctx.fillStyle = 'rgba(3,6,12,0.98)';
      ctx.fillRect(0, 0, w, h);
      // Bottom glow line
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(0,255,100,0)');
      grad.addColorStop(0.2, 'rgba(0,255,100,0.5)');
      grad.addColorStop(0.8, 'rgba(0,180,255,0.5)');
      grad.addColorStop(1, 'rgba(0,255,100,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, h - 1, w, 1);
      // Subtle scanline
      ctx.fillStyle = 'rgba(0,255,100,0.02)';
      for (let y = 0; y < h; y += 2) ctx.fillRect(0, y, w, 1);
    });
  }

  makeAppIcons() {
    const apps = [
      { key: 'icon_notepad', color: '#00ff64', label: 'NOTE', shape: 'note' },
      { key: 'icon_calculator', color: '#888', label: 'CALC', shape: 'calc' },
      { key: 'icon_browser', color: '#444', label: 'WEB', shape: 'globe' },
      { key: 'icon_terminal', color: '#333', label: 'TERM', shape: 'term' },
      { key: 'icon_taskmanager', color: '#333', label: 'TASK', shape: 'chart' },
      { key: 'icon_camera', color: '#333', label: 'CAM', shape: 'cam' },
      { key: 'icon_music', color: '#333', label: 'MUS', shape: 'music' },
      { key: 'icon_files', color: '#333', label: 'FILE', shape: 'folder' },
    ];

    apps.forEach(app => {
      this._c(app.key, 72, 80, (ctx, w, h) => {
        const infected = app.color !== '#888' && app.color !== '#444' && app.color !== '#333';

        // Icon background
        ctx.fillStyle = infected ? 'rgba(0,20,8,0.85)' : 'rgba(15,15,20,0.7)';
        this._roundRect(ctx, 4, 4, 64, 60, 8);
        ctx.fill();

        // Border
        ctx.strokeStyle = infected ? 'rgba(0,255,100,0.7)' : 'rgba(80,80,100,0.3)';
        ctx.lineWidth = 1.5;
        this._roundRect(ctx, 4, 4, 64, 60, 8);
        ctx.stroke();

        if (infected) {
          // Glow effect
          ctx.shadowColor = '#00ff64';
          ctx.shadowBlur = 10;
        }

        // Shape
        ctx.fillStyle = app.color;
        ctx.font = 'bold 22px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const icons = { note: '📋', calc: '🔢', globe: '🌐', term: '⬛', chart: '📊', cam: '📷', music: '🎵', folder: '📁' };
        // Draw letter-based icon instead of emoji for crispness
        ctx.font = 'bold 11px monospace';
        ctx.fillStyle = infected ? '#00ff64' : '#555';
        ctx.fillText(app.label, 36, 38);

        // Draw shape symbol
        ctx.font = '20px monospace';
        ctx.fillStyle = infected ? '#00ff64' : '#444';
        if (app.shape === 'note') this._drawNote(ctx, 36, 28);
        else if (app.shape === 'calc') this._drawCalc(ctx, 36, 28);
        else if (app.shape === 'term') this._drawTerm(ctx, 36, 28);
        else if (app.shape === 'folder') this._drawFolder(ctx, 36, 28);
        else this._drawGeneric(ctx, 36, 28, app.label[0]);

        ctx.shadowBlur = 0;

        // Label below
        ctx.fillStyle = infected ? '#aaffcc' : '#666';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(app.label + '.EXE', 36, 70);
      });
    });
  }

  _drawNote(ctx, x, y) {
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(x - 12, y - 14, 24, 28);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 8 + i * 7);
      ctx.lineTo(x + 8, y - 8 + i * 7);
      ctx.stroke();
    }
  }

  _drawCalc(ctx, x, y) {
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 11, y - 14, 22, 28);
    const colors = [ctx.fillStyle, ctx.fillStyle];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        ctx.fillRect(x - 9 + col * 12, y - 6 + row * 7, 8, 5);
      }
    }
  }

  _drawTerm(ctx, x, y) {
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 12, y - 14, 24, 28);
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('>', x - 9, y - 4);
    ctx.fillText('_', x - 9, y + 6);
  }

  _drawFolder(ctx, x, y) {
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 6);
    ctx.lineTo(x - 12, y + 12);
    ctx.lineTo(x + 12, y + 12);
    ctx.lineTo(x + 12, y - 6);
    ctx.lineTo(x + 2, y - 6);
    ctx.lineTo(x - 2, y - 12);
    ctx.lineTo(x - 12, y - 12);
    ctx.closePath();
    ctx.stroke();
  }

  _drawGeneric(ctx, x, y, letter) {
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, x, y);
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  makeWindowFrame() {
    this._c('window_frame', 700, 440, (ctx, w, h) => {
      // Glass dark window
      ctx.fillStyle = 'rgba(6,10,18,0.96)';
      this._roundRect(ctx, 0, 0, w, h, 6);
      ctx.fill();

      // Title bar
      ctx.fillStyle = 'rgba(0,20,8,0.98)';
      this._roundRect(ctx, 0, 0, w, 32, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(6,10,18,0.98)';
      ctx.fillRect(0, 16, w, 16);

      // Border glow
      ctx.strokeStyle = 'rgba(0,255,100,0.4)';
      ctx.lineWidth = 1;
      this._roundRect(ctx, 0, 0, w, h, 6);
      ctx.stroke();

      // Title bar separator
      ctx.fillStyle = 'rgba(0,255,100,0.2)';
      ctx.fillRect(0, 31, w, 1);

      // Traffic lights (close/min/max)
      const btns = ['#ff4444', '#ffaa00', '#44ff44'];
      btns.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(14 + i * 20, 16, 6, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }

  makeNotepadTexture() {
    this._c('notepad_bg', 680, 400, (ctx, w, h) => {
      // Dark "infected" notepad
      ctx.fillStyle = '#030a05';
      ctx.fillRect(0, 0, w, h);

      // Subtle green lines like a notepad
      ctx.strokeStyle = 'rgba(0,100,30,0.15)';
      ctx.lineWidth = 1;
      for (let y = 30; y < h; y += 22) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      // Left margin line
      ctx.strokeStyle = 'rgba(255,50,50,0.15)';
      ctx.beginPath(); ctx.moveTo(50, 0); ctx.lineTo(50, h); ctx.stroke();

      // Scanlines
      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      for (let y = 0; y < h; y += 2) ctx.fillRect(0, y, w, 1);
    });
  }

  makeVirusParticle() {
    this._c('virus_particle', 16, 16, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
      grad.addColorStop(0, 'rgba(0,255,100,1)');
      grad.addColorStop(0.5, 'rgba(0,200,80,0.6)');
      grad.addColorStop(1, 'rgba(0,255,100,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 16, 16);
    });
  }

  makeGlitchOverlay() {
    this._c('glitch_overlay', 1280, 720, (ctx, w, h) => {
      // Random glitch bars
      for (let i = 0; i < 8; i++) {
        const y = Math.random() * h;
        const barH = Math.random() * 4 + 1;
        ctx.fillStyle = `rgba(0,${Math.floor(Math.random() * 255)},${Math.floor(Math.random() * 100)},${Math.random() * 0.3})`;
        ctx.fillRect(0, y, w, barH);
      }
    });
  }

  makeScanlines() {
    this._c('scanlines', 1280, 720, (ctx, w, h) => {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      for (let y = 0; y < h; y += 2) {
        ctx.fillRect(0, y, w, 1);
      }
    });
  }

  makeCorruptionBar() {
    this._c('corruption_bar_bg', 200, 16, (ctx, w, h) => {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0,255,100,0.4)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0, 0, w, h);
    });
    this._c('corruption_bar_fill', 200, 16, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#00ff64');
      grad.addColorStop(1, '#00ccff');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });
  }

  makeButtons() {
    ['btn_normal', 'btn_hover', 'btn_active'].forEach((key, i) => {
      this._c(key, 160, 36, (ctx, w, h) => {
        const alpha = i === 0 ? 0.15 : i === 1 ? 0.3 : 0.5;
        ctx.fillStyle = `rgba(0,255,100,${alpha})`;
        this._roundRect(ctx, 0, 0, w, h, 4);
        ctx.fill();
        ctx.strokeStyle = `rgba(0,255,100,${0.4 + i * 0.2})`;
        ctx.lineWidth = 1;
        this._roundRect(ctx, 0, 0, w, h, 4);
        ctx.stroke();
      });
    });
  }

  makeCursor() {
    this._c('cursor', 20, 20, (ctx) => {
      ctx.fillStyle = '#00ff64';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(4, 12);
      ctx.lineTo(7, 18);
      ctx.lineTo(9, 17);
      ctx.lineTo(6, 11);
      ctx.lineTo(11, 11);
      ctx.closePath();
      ctx.fill();
    });
  }

  makePixelFont() {
    // Already using monospace - this is a placeholder for future bitmap font
  }

  makeStartupScreen() {
    this._c('startup_screen', 1280, 720, (ctx, w, h) => {
      ctx.fillStyle = '#0a1a0a';
      ctx.fillRect(0, 0, w, h);
      // CRT vignette
      const grad = ctx.createRadialGradient(640, 360, 200, 640, 360, 700);
      grad.addColorStop(0, 'rgba(0,30,10,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.8)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });
  }

  makeLockIcon() {
    this._c('lock_icon', 24, 24, (ctx, w, h) => {
      ctx.strokeStyle = '#ff4444';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(255,50,50,0.2)';
      // Padlock body
      ctx.fillRect(4, 12, 16, 11);
      ctx.strokeRect(4, 12, 16, 11);
      // Shackle
      ctx.beginPath();
      ctx.arc(12, 11, 5, Math.PI, 0);
      ctx.stroke();
      // Keyhole
      ctx.fillStyle = '#ff4444';
      ctx.beginPath();
      ctx.arc(12, 16, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(11, 17, 2, 4);
    });
  }
}
