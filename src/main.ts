/**
 * main.ts — entry point. Boots the Phaser game (portrait 720x1280, FIT scaling,
 * pixel-art rendering) and registers all scenes.
 */

import Phaser from 'phaser';
import { TitleScene } from './title';
import { GameScene } from './game';
import { PauseScene } from './pause';
import { GameOverScene } from './gameover';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: 720,
  height: 1280,
  backgroundColor: '#04050c',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  input: {
    touch: { capture: true },
  },
  scene: [TitleScene, GameScene, PauseScene, GameOverScene],
};

window.addEventListener('load', () => {
  document.getElementById('boot')?.remove();
  const game = new Phaser.Game(config);
  // debug/testing hook (used by automated smoke tests)
  (window as unknown as { __SG?: Phaser.Game }).__SG = game;
  // block double-tap zoom / context menu on mobile
  document.addEventListener('contextmenu', (e) => e.preventDefault());
});
