/**
 * gameover.ts — game over screen: final score, best score, new-record flash,
 * tap to retry / back to title.
 */

import Phaser from 'phaser';
import { audio } from './audio';
import { staticPixelText } from './font';
import { Starfield } from './starfield';

export interface GameOverData {
  score: number;
  best: number;
  isRecord: boolean;
}

export class GameOverScene extends Phaser.Scene {
  private field!: Starfield;
  private ready = false;

  constructor() {
    super('GameOver');
  }

  create(data: GameOverData): void {
    this.ready = false;
    const W = 720;
    this.field = new Starfield(this, W, 1280, 100, -10);

    staticPixelText(this, W / 2, 420, 'GAME OVER', 10, '#e83a4e', { outline: '#180602' });

    staticPixelText(this, W / 2, 560, 'SCORE', 4, '#8a90a2');
    staticPixelText(this, W / 2, 610, String(data.score), 7, '#f2f4f8', { outline: '#0b1030' });

    staticPixelText(this, W / 2, 730, 'BEST', 4, '#8a90a2');
    staticPixelText(this, W / 2, 780, String(data.best), 6, '#ffd23e', { outline: '#180602' });

    if (data.isRecord) {
      const rec = staticPixelText(this, W / 2, 880, 'NEW RECORD!', 5, '#ff8a2a', { outline: '#180602' });
      this.tweens.add({ targets: rec, scale: 1.12, duration: 380, yoyo: true, repeat: -1 });
    }

    const prompt = staticPixelText(this, W / 2, 1030, 'TAP TO RETRY', 5, '#3ae2ea', { outline: '#0b1030' });
    this.tweens.add({ targets: prompt, alpha: 0.15, duration: 460, yoyo: true, repeat: -1 });

    this.time.delayedCall(900, () => {
      this.ready = true;
    });

    const retry = (): void => {
      if (!this.ready) return;
      audio.uiClick();
      this.scene.start('Game');
    };
    this.input.once('pointerdown', retry);
    this.input.keyboard!.once('keydown', retry);
  }

  override update(_t: number, deltaMs: number): void {
    this.field.update(Math.min(deltaMs / 1000, 0.05));
  }
}
