import Phaser from 'phaser';
import { AuthScene }     from './scenes/AuthScene.js';
import { LoadingScene }  from './scenes/LoadingScene.js';
import { BootScene }     from './scenes/BootScene.js';
import { IntroScene }    from './scenes/IntroScene.js';
import { DesktopScene }  from './scenes/DesktopScene.js';
import { HUDScene }      from './scenes/HUDScene.js';
import { NotepadScene }  from './scenes/NotepadScene.js';
import { UpgradesScene } from './scenes/UpgradesScene.js';
import { StoreScene }    from './scenes/StoreScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';
import { GameState }     from './systems/GameState.js';
import { APIClient }     from './systems/api/APIClient.js';

export const W = 1280;
export const H = 720;

const config = {
  type: Phaser.AUTO,
  width: W,
  height: H,
  backgroundColor: '#000000',
  parent: 'game-container',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // AuthScene is the entry point — gates everything else
  scene: [
    AuthScene,
    LoadingScene,
    BootScene,
    IntroScene,
    DesktopScene,
    HUDScene,
    NotepadScene,
    UpgradesScene,
    StoreScene,
    SettingsScene,
  ],
  render: {
    antialias: true,
    pixelArt: false,
  },
  dom: {
    createContainer: true, // Required for HTML input overlays in AuthScene
  },
};

new Phaser.Game(config);

// Reliable tab-close save via sendBeacon (non-blocking, browser-guaranteed)
window.addEventListener('beforeunload', () => {
  if (GameState._dirty && APIClient.isLoggedIn && APIClient.token) {
    const payload = JSON.stringify(APIClient._serializeState(GameState));
    const blob = new Blob([payload], { type: 'application/json' });
    // sendBeacon doesn't support custom headers, so token goes in URL param
    navigator.sendBeacon(`/api/game/save?token=${APIClient.token}`, blob);
  }
});
