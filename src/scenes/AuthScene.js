// src/scenes/AuthScene.js
// Shown before the game — player must log in or register
// On success → BootScene (which generates assets) → IntroScene

import Phaser from 'phaser';
import { APIClient } from '../systems/api/APIClient.js';

export class AuthScene extends Phaser.Scene {
  constructor() {
    super({ key: 'AuthScene' });
    this.mode = 'login'; // 'login' | 'register'
    this.isLoading = false;
  }

  create() {
    const W = 1280, H = 720;

    // ── Background ────────────────────────────────────────────
    this.add.rectangle(640, 360, W, H, 0x000000);

    // Animated scanline effect
    this.scanlineOffset = 0;
    this.scanlines = this.add.graphics();
    this.drawScanlines();

    // Grid
    const g = this.add.graphics();
    g.lineStyle(1, 0x00ff64, 0.04);
    for (let x = 0; x < W; x += 40) g.lineBetween(x, 0, x, H);
    for (let y = 0; y < H; y += 40) g.lineBetween(0, y, W, y);

    // Ambient radial glow
    const glow = this.add.graphics();
    const glowGrad = glow.fillGradientStyle(0x000000, 0x000000, 0x001a00, 0x001a00, 1);
    glow.fillRect(0, 0, W, H);

    // ── Logo ──────────────────────────────────────────────────
    this.add.text(640, 140, 'INFECT.EXE', {
      fontFamily: 'monospace',
      fontSize: '52px',
      color: '#00ff64',
      fontStyle: 'bold',
      stroke: '#003300',
      strokeThickness: 3,
    }).setOrigin(0.5);

    this.add.text(640, 198, 'YOU ARE THE VIRUS', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#006633',
      letterSpacing: 8,
    }).setOrigin(0.5);

    // Separator
    this.add.rectangle(640, 230, 500, 1, 0x003322);

    // ── Auth Panel ────────────────────────────────────────────
    this.panelContainer = this.add.container(640, 390);
    this.buildPanel();

    // ── Version ───────────────────────────────────────────────
    this.add.text(640, 700, 'v0.1.0 — CORE BUILD  •  ALL PROGRESS SAVED SERVER-SIDE', {
      fontFamily: 'monospace', fontSize: '10px', color: '#002211',
    }).setOrigin(0.5);

    // Glitch loop
    this.time.addEvent({
      delay: 4000,
      loop: true,
      callback: () => { if (Math.random() > 0.4) this.doGlitch(); }
    });
  }

  buildPanel() {
    this.panelContainer.removeAll(true);

    const isLogin = this.mode === 'login';

    // Panel bg
    const panelBg = this.add.rectangle(0, 0, 440, 280, 0x010a03)
      .setStrokeStyle(1, 0x00ff64, 0.25);
    this.panelContainer.add(panelBg);

    // Mode tabs
    const loginTab  = this.add.text(-80, -118, 'LOGIN',    { fontFamily: 'monospace', fontSize: '13px', color: isLogin ? '#00ff64' : '#226633' }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });
    const regTab    = this.add.text(80,  -118, 'REGISTER', { fontFamily: 'monospace', fontSize: '13px', color: !isLogin ? '#00ff64' : '#226633' }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });
    const loginLine = this.add.rectangle(-80, -106, 80, 2, 0x00ff64).setAlpha(isLogin ? 1 : 0);
    const regLine   = this.add.rectangle(80,  -106, 80, 2, 0x00ff64).setAlpha(!isLogin ? 1 : 0);

    loginTab.on('pointerdown', () => { this.mode = 'login'; this.buildPanel(); });
    regTab.on('pointerdown',   () => { this.mode = 'register'; this.buildPanel(); });

    this.panelContainer.add([loginTab, regTab, loginLine, regLine]);

    // ── Username field ─────────────────────────────────────────
    this.add.text(-200, -68, 'USERNAME', { fontFamily: 'monospace', fontSize: '10px', color: '#004422' });
    const userBg = this.add.rectangle(0, -50, 380, 34, 0x000a04).setStrokeStyle(1, 0x00aa44, 0.5);
    this.userInput = this.createInput(0, -50, 380);
    this.panelContainer.add([userBg]);

    // ── Password field ─────────────────────────────────────────
    this.add.text(-200, 0, 'PASSWORD', { fontFamily: 'monospace', fontSize: '10px', color: '#004422' });
    const passBg = this.add.rectangle(0, 18, 380, 34, 0x000a04).setStrokeStyle(1, 0x00aa44, 0.5);
    this.passInput = this.createInput(18, 380, true);
    this.panelContainer.add([passBg]);

    // ── Submit button ──────────────────────────────────────────
    const btnBg = this.add.rectangle(0, 78, 380, 38, 0x002211)
      .setStrokeStyle(1, 0x00ff64, 0.8)
      .setInteractive({ cursor: 'pointer' });

    const btnLabel = isLogin ? '[ LOGIN ]' : '[ CREATE ACCOUNT ]';
    this.submitTxt = this.add.text(0, 78, btnLabel, {
      fontFamily: 'monospace', fontSize: '14px', color: '#00ff64', fontStyle: 'bold',
    }).setOrigin(0.5);

    btnBg.on('pointerover', () => btnBg.setFillStyle(0x004422));
    btnBg.on('pointerout',  () => btnBg.setFillStyle(0x002211));
    btnBg.on('pointerdown', () => this.submit());

    this.panelContainer.add([btnBg, this.submitTxt]);

    // ── Status / error text ────────────────────────────────────
    this.statusTxt = this.add.text(0, 116, '', {
      fontFamily: 'monospace', fontSize: '11px',
      color: '#ff4444', align: 'center',
    }).setOrigin(0.5);
    this.panelContainer.add(this.statusTxt);

    // ── DOM inputs (actual HTML inputs overlaid) ───────────────
    this.createDOMInputs();
  }

  createDOMInputs() {
    // Remove old DOM inputs
    if (this._userEl)   { this._userEl.remove(); this._userEl = null; }
    if (this._passEl)   { this._passEl.remove(); this._passEl = null; }
    if (this._formEl)   { this._formEl.remove(); this._formEl = null; }

    const gameCanvas = this.game.canvas;
    const rect = gameCanvas.getBoundingClientRect();
    const scaleX = rect.width  / this.game.config.width;
    const scaleY = rect.height / this.game.config.height;

    // Panel center in screen coords
    const panelScreenX = rect.left + 640 * scaleX;
    const panelScreenY = rect.top  + 390 * scaleY;

    // Create a form container for native submission
    const form = document.createElement('form');
    form.autocomplete = 'on';
    form.style.cssText = `
      position: fixed;
      left: 0; top: 0; width: 0; height: 0;
      overflow: hidden; pointer-events: none;
    `;

    const userField = this._makeInput('text', 'username', 'USERNAME', false);
    const passField = this._makeInput('password', 'password', 'PASSWORD', true);

    // Position username input
    const userW = 380 * scaleX;
    const userH = 34 * scaleY;
    userField.style.cssText += `
      position: fixed;
      left: ${panelScreenX - userW / 2}px;
      top:  ${panelScreenY - 50 * scaleY - userH / 2}px;
      width: ${userW}px; height: ${userH}px;
      pointer-events: auto;
    `;

    // Position password input
    passField.style.cssText += `
      position: fixed;
      left: ${panelScreenX - userW / 2}px;
      top:  ${panelScreenY + 18 * scaleY - userH / 2}px;
      width: ${userW}px; height: ${userH}px;
      pointer-events: auto;
    `;

    form.appendChild(userField);
    form.appendChild(passField);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submit();
    });

    document.body.appendChild(form);

    this._userEl = userField;
    this._passEl = passField;
    this._formEl = form;

    // Focus username
    setTimeout(() => userField.focus(), 50);
  }

  _makeInput(type, name, placeholder, isPass) {
    const el = document.createElement('input');
    el.type = type;
    el.name = name;
    el.placeholder = placeholder;
    el.autocomplete = isPass ? 'current-password' : 'username';
    el.style.cssText = `
      background: #000a03;
      border: 1px solid #00aa44;
      color: #00ff64;
      font-family: monospace;
      font-size: 14px;
      padding: 0 12px;
      outline: none;
      box-sizing: border-box;
      caret-color: #00ff64;
    `;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.submit();
    });
    return el;
  }

  createInput(y, w, isPass) {
    // Phaser placeholder text — DOM inputs overlay these
    return this.add.text(0, y, isPass ? '••••••••' : 'username', {
      fontFamily: 'monospace', fontSize: '13px', color: '#002a10',
    }).setOrigin(0.5);
  }

  setStatus(msg, isError = true) {
    if (this.statusTxt) {
      this.statusTxt.setText(msg);
      this.statusTxt.setColor(isError ? '#ff4444' : '#00ff64');
    }
  }

  setLoading(loading) {
    this.isLoading = loading;
    if (this.submitTxt) {
      this.submitTxt.setText(loading
        ? '[ CONNECTING... ]'
        : this.mode === 'login' ? '[ LOGIN ]' : '[ CREATE ACCOUNT ]'
      );
    }
  }

  async submit() {
    if (this.isLoading) return;

    const username = (this._userEl?.value || '').trim();
    const password = (this._passEl?.value || '').trim();

    if (!username) { this.setStatus('Enter your username'); return; }
    if (!password) { this.setStatus('Enter your password'); return; }

    this.setLoading(true);
    this.setStatus('');

    try {
      let result;
      if (this.mode === 'login') {
        result = await APIClient.login(username, password);
      } else {
        result = await APIClient.register(username, password);
      }

      if (!result.ok) {
        this.setStatus(result.error || 'Something went wrong');
        this.setLoading(false);
        return;
      }

      // Success — clean up DOM inputs
      this.cleanupDOM();

      this.setStatus('ACCESS GRANTED', false);

      // Short delay then launch game
      this.time.delayedCall(600, () => {
        this.cameras.main.fadeOut(400, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          // Pass the loaded state info along
          this.scene.start('LoadingScene', { isNewPlayer: result.isNewPlayer ?? (this.mode === 'register') });
        });
      });

    } catch (e) {
      console.error('[AuthScene] submit error:', e);
      this.setStatus('Connection failed — check network');
      this.setLoading(false);
    }
  }

  cleanupDOM() {
    if (this._userEl)   { this._userEl.remove(); this._userEl = null; }
    if (this._passEl)   { this._passEl.remove(); this._passEl = null; }
    if (this._formEl)   { this._formEl.remove(); this._formEl = null; }
  }

  doGlitch() {
    const g = this.add.graphics().setDepth(100);
    for (let i = 0; i < 4; i++) {
      const y = Math.random() * 720;
      g.fillStyle(0x00ff64, Math.random() * 0.2);
      g.fillRect(0, y, 1280, Math.random() * 5 + 1);
    }
    this.time.delayedCall(120, () => g.destroy());
  }

  drawScanlines() {
    this.scanlines.clear();
    this.scanlines.fillStyle(0x000000, 0.07);
    for (let y = 0; y < 720; y += 2) {
      this.scanlines.fillRect(0, y, 1280, 1);
    }
  }

  shutdown() {
    this.cleanupDOM();
  }

  destroy() {
    this.cleanupDOM();
  }
}
