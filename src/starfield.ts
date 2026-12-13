/**
 * starfield.ts — parallax multicolor starfield + drifting nebulae,
 * shared by Title / Game / GameOver scenes (matches the reference backdrop).
 */

export class Starfield {
  private scene: Phaser.Scene;
  private stars: { img: Phaser.GameObjects.Image; layer: number }[] = [];
  private speeds = [70, 150, 260];
  private scales = [0.55, 0.85, 1.2];
  private tints = [0xffffff, 0xffd23e, 0x3ae2ea, 0xff8a2a, 0xff7aa8, 0x9adfff];
  private nebulae: Phaser.GameObjects.Image[] = [];
  W: number;
  H: number;

  constructor(scene: Phaser.Scene, W: number, H: number, count = 120, depth = -10) {
    this.scene = scene;
    this.W = W;
    this.H = H;

    for (let i = 0; i < 2; i++) {
      const neb = scene.add
        .image(Math.random() * W, Math.random() * H, 'glow')
        .setScale(i === 0 ? 9 : 6.5)
        .setTint(i === 0 ? 0x2a1a5e : 0x103a58)
        .setAlpha(i === 0 ? 0.16 : 0.13)
        .setDepth(depth - 1);
      this.nebulae.push(neb);
    }

    for (let i = 0; i < count; i++) {
      const layer = i % 3;
      const img = scene.add.image(Math.random() * W, Math.random() * H, 'star');
      img.setScale(this.scales[layer]);
      img.setTint(this.tints[Phaser.Math.Between(0, this.tints.length - 1)]);
      img.setAlpha(Phaser.Math.FloatBetween(0.45, 1));
      img.setDepth(depth);
      this.stars.push({ img, layer });
    }
  }

  update(dt: number): void {
    for (const s of this.stars) {
      s.img.y += this.speeds[s.layer] * dt;
      if (s.img.y > this.H + 4) {
        s.img.y = -4;
        s.img.x = Math.random() * this.W;
        s.img.setTint(this.tints[Phaser.Math.Between(0, this.tints.length - 1)]);
      }
    }
    for (const n of this.nebulae) {
      n.y += 12 * dt;
      if (n.y > this.H + 300) {
        n.y = -300;
        n.x = Math.random() * this.W;
      }
    }
  }

  destroy(): void {
    this.stars.forEach((s) => s.img.destroy());
    this.nebulae.forEach((n) => n.destroy());
    this.stars = [];
    this.nebulae = [];
  }
}
