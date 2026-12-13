/**
 * pause.ts — pause overlay launched above the frozen Game scene.
 * Mirrors the reference overlay: big blue PAUSED text + BACK button,
 * plus RESTART / SOUND / TITLE controls.
 */

import Phaser from 'phaser';
import { audio } from './audio';
import { PixelLabel, staticPixelText } from './font';

interface MenuButton {
  box: Phaser.GameObjects.Image;
  label: PixelLabel;
}

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    const W = 720;
    this.add.rectangle(W / 2, 640, W, 1280, 0x04050c, 0.66).setDepth(0);

    staticPixelText(this, W / 2, 480, 'PAUSED', 10, '#3a9ef5', { outline: '#0b1030' }).setDepth(1);

    const resume = (): void => {
      audio.uiClick();
      audio.startMusic();
      this.scene.stop();
      this.scene.resume('Game');
    };

    const back = this.makeButton(W / 2, 660, 'BACK', () => resume());
    const restart = this.makeButton(W / 2, 760, 'RESTART', () => {
      audio.uiClick();
      const game = this.scene.get('Game') as unknown as { restartFromPause: () => void };
      this.scene.stop();
      game.restartFromPause();
    });
    const sound = this.makeButton(
      W / 2,
      860,
      audio.muted ? 'SOUND : OFF' : 'SOUND : ON',
      (btn: MenuButton) => {
        audio.setMuted(!audio.muted);
        audio.uiClick();
        btn.label.setText(audio.muted ? 'SOUND : OFF' : 'SOUND : ON');
      },
    );
    const quit = this.makeButton(W / 2, 960, 'TITLE', () => {
      audio.uiClick();
      const game = this.scene.get('Game') as unknown as { quitToTitle: () => void };
      this.scene.stop();
      game.quitToTitle();
    });
    void back;
    void restart;
    void quit;

    this.input.keyboard!.once('keydown-P', resume);
    this.input.keyboard!.once('keydown-ESC', resume);
  }

  private makeButton(cx: number, cy: number, label: string, onTap: (btn: MenuButton) => void): MenuButton {
    const boxKey = `pausebtnbox_${Math.random().toString(36).slice(2, 8)}`;
    const w = 320;
    const h = 62;
    const tex = this.textures.createCanvas(boxKey, w, h)!;
    const ctx = tex.getContext();
    ctx.fillStyle = '#5a5f74';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d9dee9';
    ctx.fillRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#1a1e2e';
    ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#d9dee9';
    ctx.fillRect(0, 0, 5, 5);
    ctx.fillRect(w - 5, 0, 5, 5);
    ctx.fillRect(0, h - 5, 5, 5);
    ctx.fillRect(w - 5, h - 5, 5, 5);
    tex.refresh();

    const box = this.add.image(cx, cy, boxKey).setDepth(1).setInteractive({ useHandCursor: true });
    const lbl = new PixelLabel(this, cx, cy - 3, label, 4, '#f2f4f8', { outline: '#0b1030' });
    lbl.image.setDepth(2);
    const btn: MenuButton = { box, label: lbl };
    box.on('pointerover', () => box.setScale(1.05));
    box.on('pointerout', () => box.setScale(1));
    box.on('pointerdown', () => onTap(btn));
    return btn;
  }
}
