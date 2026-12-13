/**
 * title.ts — title screen: parallax starfield, pixel logo, blinking start prompt,
 * control hints, best score. Any tap/key starts the game (and unlocks audio).
 */

import Phaser from 'phaser';
import { audio } from './audio';
import { staticPixelText } from './font';
import { buildTextures } from './textures';
import { Starfield } from './starfield';

export class TitleScene extends Phaser.Scene {
  private field!: Starfield;
  private started = false;

  constructor() {
    super('Title');
  }

  create(): void {
    this.started = false;
    buildTextures(this);
    this.field = new Starfield(this, 720, 1280, 130, -10);

    staticPixelText(this, 360, 380, 'GALAXY', 13, '#3a9ef5', { outline: '#0b1030' });
    staticPixelText(this, 360, 480, 'STRIKER', 13, '#ff8a2a', { outline: '#180602' });
    staticPixelText(this, 360, 560, 'PIXEL SPACE SHOOTER', 3, '#8a90a2');

    // hero ship preview with engine glow
    const ship = this.add.image(360, 760, 'player').setScale(1.7).setDepth(5);
    this.tweens.add({ targets: ship, y: 740, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const engine = this.add.particles(0, 0, 'px', {
      follow: ship,
      followOffset: { x: 0, y: 74 },
      speedY: { min: 180, max: 320 },
      lifespan: 340,
      scale: { start: 2.4, end: 0 },
      alpha: { start: 0.8, end: 0 },
      frequency: 24,
      blendMode: Phaser.BlendModes.ADD,
      tint: [0xf2f4f8, 0x3ae2ea],
    });
    engine.setDepth(4);

    const prompt = staticPixelText(this, 360, 950, 'TAP TO START', 5, '#f2f4f8', { outline: '#0b1030' });
    this.tweens.add({ targets: prompt, alpha: 0.15, duration: 460, yoyo: true, repeat: -1 });

    staticPixelText(this, 360, 1040, 'DRAG : MOVE    AUTO : FIRE', 3, '#8a90a2');
    staticPixelText(this, 360, 1080, 'GREEN CUBE : LASER CHARGE', 3, '#58d858');
    staticPixelText(this, 360, 1120, 'SHIELD BADGE : 3 HITS', 3, '#3ae2ea');
    staticPixelText(this, 360, 1160, 'SPACE : FIRE LASER    P : PAUSE', 3, '#8a90a2');

    let best = 0;
    try {
      best = parseInt(localStorage.getItem('gs_best') ?? '0', 10) || 0;
    } catch {
      /* ignore */
    }
    if (best > 0) {
      staticPixelText(this, 360, 1230, `BEST ${best}`, 4, '#ffd23e', { outline: '#180602' });
    }

    const start = (): void => {
      if (this.started) return;
      this.started = true;
      audio.unlock();
      audio.uiClick();
      this.cameras.main.fadeOut(240, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game'));
    };

    this.input.once('pointerdown', start);
    this.input.keyboard!.once('keydown', start);
  }

  override update(_t: number, deltaMs: number): void {
    this.field.update(Math.min(deltaMs / 1000, 0.05));
  }
}
