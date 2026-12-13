/**
 * hud.ts — top HUD bar recreating the reference layout:
 * ENERGY (blue label, purple->orange bar) / LIFE (red) on the left,
 * LASER (green bar) / SCORE (yellow label, silver box) on the right,
 * pause button top-center. Chunky pixel font + silver frames.
 */

import { PixelLabel, staticPixelText } from './font';

export const HUD_COLORS = {
  energy: '#3a9ef5',
  life: '#e83a4e',
  laser: '#58d858',
  score: '#ffd23e',
  frame: '#d9dee9',
  frameDark: '#5a5f74',
  barEmpty: '#3f2058',
  barEnergy: '#ff8a2a',
  barLife: '#d43a4a',
  barLaser: '#58d858',
  boxBg: '#1a1e2e',
  text: '#f2f4f8',
};

function drawBarFrame(scene: Phaser.Scene, key: string, w: number, h: number): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  // silver bevel frame
  ctx.fillStyle = HUD_COLORS.frameDark;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = HUD_COLORS.frame;
  ctx.fillRect(2, 2, w - 4, h - 4);
  ctx.fillStyle = HUD_COLORS.frameDark;
  ctx.fillRect(5, 5, w - 10, h - 10); // hollow -> inner slot
  // corner studs
  ctx.fillStyle = HUD_COLORS.frame;
  ctx.fillRect(0, 0, 4, 4);
  ctx.fillRect(w - 4, 0, 4, 4);
  ctx.fillRect(0, h - 4, 4, 4);
  ctx.fillRect(w - 4, h - 4, 4, 4);
  tex.refresh();
}

function drawScoreBox(scene: Phaser.Scene, key: string, w: number, h: number): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  ctx.fillStyle = HUD_COLORS.frameDark;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = HUD_COLORS.frame;
  ctx.fillRect(2, 2, w - 4, h - 4);
  ctx.fillStyle = HUD_COLORS.boxBg;
  ctx.fillRect(6, 6, w - 12, h - 12);
  ctx.fillStyle = HUD_COLORS.frame;
  ctx.fillRect(0, 0, 4, 4);
  ctx.fillRect(w - 4, 0, 4, 4);
  ctx.fillRect(0, h - 4, 4, 4);
  ctx.fillRect(w - 4, h - 4, 4, 4);
  tex.refresh();
}

interface Bar {
  img: Phaser.GameObjects.Image;
  fill: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  w: number;
  h: number;
  inset: number;
  color: number;
}

export class Hud {
  readonly scene: Phaser.Scene;
  private energyBar: Bar;
  private lifeBar: Bar;
  private laserBar: Bar;
  private scoreLabel: PixelLabel;
  private laserReady: boolean = false;
  private readyFlash: Phaser.GameObjects.Image;
  private pauseBtn: Phaser.GameObjects.Image;
  onLaserClick: (() => void) | null = null;
  onPauseClick: (() => void) | null = null;

  constructor(scene: Phaser.Scene, W: number) {
    this.scene = scene;
    const pad = 18;

    // ---- left column: ENERGY + LIFE ----
    staticPixelText(scene, pad, 10, 'ENERGY', 3, HUD_COLORS.energy, { originX: 0, originY: 0, shadow: '#0b1030' });
    this.energyBar = this.makeBar(pad, 40, 262, 26, 'bar_energy');

    staticPixelText(scene, pad, 80, 'LIFE', 3, HUD_COLORS.life, { originX: 0, originY: 0, shadow: '#0b1030' });
    this.lifeBar = this.makeBar(pad, 110, 170, 24, 'bar_life');

    // ---- right column: LASER + SCORE ----
    staticPixelText(scene, W - pad, 10, 'LASER', 3, HUD_COLORS.laser, { originX: 1, originY: 0, shadow: '#0b1030' });
    this.laserBar = this.makeBar(W - pad - 262, 40, 262, 26, 'bar_laser');

    staticPixelText(scene, W - pad, 80, 'SCORE', 3, HUD_COLORS.score, { originX: 1, originY: 0, shadow: '#0b1030' });
    drawScoreBox(scene, 'scorebox', 176, 34);
    scene.add.image(W - pad, 122, 'scorebox').setOrigin(1, 0);
    this.scoreLabel = new PixelLabel(scene, W - pad - 14, 127, '0', 3, HUD_COLORS.text);
    this.scoreLabel.image.setOrigin(1, 0);

    // laser-ready flash overlay (glows when beam is charged)
    this.readyFlash = scene.add
      .image(W - pad - 131, 53, 'glow')
      .setScale(4, 1.4)
      .setAlpha(0)
      .setTint(0x58d858)
      .setBlendMode(Phaser.BlendModes.ADD);

    // ---- pause button top-center ----
    this.pauseBtn = this.makePauseButton(scene, W / 2, 28);
    this.pauseBtn.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      if (this.onPauseClick) this.onPauseClick();
    });
    // tapping the LASER label/bar triggers the beam
    scene.add
      .rectangle(W - pad - 131, 26, 262, 60, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (this.onLaserClick) this.onLaserClick();
      });
  }

  private makeBar(x: number, y: number, w: number, h: number, key: string): Bar {
    drawBarFrame(this.scene, key, w, h);
    const img = this.scene.add.image(x, y, key).setOrigin(0, 0);
    const fill = this.scene.add.graphics();
    return { img, fill, x, y, w, h, inset: 7, color: 0xffffff };
  }

  private makePauseButton(scene: Phaser.Scene, cx: number, cy: number): Phaser.GameObjects.Image {
    const key = 'pausebtn';
    if (!scene.textures.exists(key)) {
      const w = 74;
      const h = 34;
      const tex = scene.textures.createCanvas(key, w, h)!;
      const ctx = tex.getContext();
      ctx.fillStyle = HUD_COLORS.frameDark;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = HUD_COLORS.frame;
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = HUD_COLORS.boxBg;
      ctx.fillRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#f2f4f8';
      ctx.fillRect(24, 10, 8, 14);
      ctx.fillRect(42, 10, 8, 14);
      tex.refresh();
    }
    return scene.add.image(cx, cy, key).setOrigin(0.5, 0.5);
  }

  private paintBar(bar: Bar, frac: number, color: number): void {
    bar.fill.clear();
    const fw = (bar.w - bar.inset * 2) * Phaser.Math.Clamp(frac, 0, 1);
    const fh = bar.h - bar.inset * 2;
    if (fw <= 0) return;
    bar.fill.fillStyle(color, 1);
    bar.fill.fillRect(bar.x + bar.inset, bar.y + bar.inset, fw, fh);
    // glossy top line
    bar.fill.fillStyle(0xffffff, 0.25);
    bar.fill.fillRect(bar.x + bar.inset, bar.y + bar.inset, fw, 3);
  }

  setEnergy(v01: number): void {
    this.paintBar(this.energyBar, v01, 0xff8a2a);
  }

  setLife(v01: number): void {
    this.paintBar(this.lifeBar, v01, 0xd43a4a);
  }

  setLaser(v01: number, ready: boolean): void {
    this.paintBar(this.laserBar, v01, 0x58d858);
    if (ready && !this.laserReady) {
      this.laserReady = true;
      this.scene.tweens.add({
        targets: this.readyFlash,
        alpha: { from: 0.9, to: 0.15 },
        duration: 380,
        yoyo: true,
        repeat: -1,
      });
    } else if (!ready && this.laserReady) {
      this.laserReady = false;
      this.scene.tweens.killTweensOf(this.readyFlash);
      this.readyFlash.setAlpha(0);
    }
  }

  setScore(n: number): void {
    this.scoreLabel.setText(String(n));
  }

  get laserReadyNow(): boolean {
    return this.laserReady;
  }
}
