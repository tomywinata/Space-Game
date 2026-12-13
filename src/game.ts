/**
 * game.ts — main gameplay scene: player fighter, red enemy fleet (fighters,
 * striped gunners, gunships, carrier formations, capital mini-boss, asteroids),
 * energy/life/laser systems, pickups, score popups, wave director.
 * Recreates the uploaded reference video as a playable browser game.
 */

import Phaser from 'phaser';
import { audio } from './audio';
import { pixelText, staticPixelText } from './font';
import { Hud } from './hud';
import { buildTextures } from './textures';
import { Starfield } from './starfield';

export type EnemyKind = 'fighter' | 'striper' | 'gunship' | 'capital' | 'rock' | 'carrier';

export class Enemy extends Phaser.Physics.Arcade.Image {
  kind: EnemyKind = 'fighter';
  hp = 1;
  maxHp = 1;
  scoreVal = 0;
  age = 0;
  fireT = 0;
  spawnT = 0;
  swayAmp = 0;
  swayFreq = 1;
  baseX = 0;
  stopY: number | null = null;
  leaveAt = -1;
  leaving = false;
  slotsLeft = 0;
  releaseT = 0;
  hpBar: Phaser.GameObjects.Graphics | null = null;
  hitT = 0;
}

class Player extends Phaser.Physics.Arcade.Image {
  life = 100;
  energy = 100;
  laserCharge = 0;
  cubes = 0;
  weaponLvl = 1;
  shield = 0;
  fireCd = 0;
  lowEnergy = false;
  alive = true;
  invulnUntil = 0;
}

export class GameScene extends Phaser.Scene {
  private W = 720;
  private H = 1280;
  private PLAY_TOP = 168;

  private field!: Starfield;
  private hud!: Hud;
  private player!: Player;
  private shieldRing!: Phaser.GameObjects.Image;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private pointerTarget = new Phaser.Math.Vector2(360, 1100);

  private enemies!: Phaser.Physics.Arcade.Group;
  private pBullets!: Phaser.Physics.Arcade.Group;
  private eBullets!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;

  private boomFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  private engineFx!: Phaser.GameObjects.Particles.ParticleEmitter;

  private laserG!: Phaser.GameObjects.Graphics;
  private laserT = 0;

  // director state
  private elapsed = 0;
  private score = 0;
  private lastScoreShown = -1;
  private wave = 0;
  private spawnT = 2;
  private capitalT = 40;
  private carrierT = 24;
  private rockT = 12;
  private over = false;
  private onVisChange: (() => void) | null = null;

  constructor() {
    super('Game');
  }

  create(): void {
    this.over = false;
    this.elapsed = 0;
    this.score = 0;
    this.lastScoreShown = -1;
    this.wave = 0;
    this.spawnT = 2.2;
    this.capitalT = 40;
    this.carrierT = 24;
    this.rockT = 12;
    this.laserT = 0;
    this.pointerTarget.set(this.W / 2, this.H - 180);

    buildTextures(this);
    this.field = new Starfield(this, this.W, this.H, 120, -10);

    // ---- groups ----
    this.enemies = this.physics.add.group({ classType: Enemy, maxSize: -1 });
    this.pBullets = this.physics.add.group({ maxSize: -1 });
    this.eBullets = this.physics.add.group({ maxSize: -1 });
    this.pickups = this.physics.add.group({ maxSize: -1 });

    // ---- player ----
    this.player = new Player(this, this.W / 2, this.H - 190, 'player');
    this.add.existing(this.player); // `new`-created objects must join the display list explicitly
    this.physics.add.existing(this.player);
    this.player.setDepth(10);
    (this.player.body as Phaser.Physics.Arcade.Body).setSize(52, 56, true);
    this.shieldRing = this.add
      .image(this.player.x, this.player.y, 'ring')
      .setScale(1.15)
      .setTint(0x3ae2ea)
      .setAlpha(0)
      .setDepth(11);

    // ---- particles ----
    this.boomFx = this.add.particles(0, 0, 'px', {
      speed: { min: 90, max: 360 },
      angle: { min: 0, max: 360 },
      lifespan: { min: 320, max: 780 },
      scale: { start: 1.8, end: 0 },
      quantity: 1,
      emitting: false,
      blendMode: Phaser.BlendModes.ADD,
      tint: [0xffd23e, 0xff8a2a, 0xf2f4f8, 0xe83a4e],
    });
    this.boomFx.setDepth(20);

    this.sparkFx = this.add.particles(0, 0, 'px', {
      speed: { min: 60, max: 220 },
      angle: { min: 0, max: 360 },
      lifespan: { min: 160, max: 380 },
      scale: { start: 1.1, end: 0 },
      quantity: 1,
      emitting: false,
      blendMode: Phaser.BlendModes.ADD,
      tint: [0xf2f4f8, 0x3ae2ea, 0xffd23e],
    });
    this.sparkFx.setDepth(19);

    this.engineFx = this.add.particles(0, 0, 'px', {
      follow: this.player,
      followOffset: { x: 0, y: 38 },
      speedY: { min: 150, max: 260 },
      speedX: { min: -25, max: 25 },
      lifespan: 280,
      scale: { start: 1.15, end: 0 },
      alpha: { start: 0.85, end: 0 },
      frequency: 26,
      quantity: 1,
      blendMode: Phaser.BlendModes.ADD,
      tint: [0xf2f4f8, 0x3ae2ea],
    });
    this.engineFx.setDepth(9);

    // laser beam graphics
    this.laserG = this.add.graphics().setDepth(15);

    // ---- HUD ----
    this.hud = new Hud(this, this.W);
    this.hud.onPauseClick = () => this.openPause();
    this.hud.onLaserClick = () => this.tryFireLaser();
    this.hud.setScore(0);
    this.hud.setEnergy(1);
    this.hud.setLife(1);
    this.hud.setLaser(0, false);

    // ---- input ----
    this.keys = this.input.keyboard!.addKeys(
      'UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,P,ESC',
    ) as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.over) return;
      this.pointerTarget.set(p.worldX, p.worldY - 90);
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      audio.unlock();
      if (!this.over) this.pointerTarget.set(p.worldX, p.worldY - 90);
    });
    this.input.keyboard!.on('keydown-SPACE', () => this.tryFireLaser());
    this.input.keyboard!.on('keydown-P', () => this.openPause());
    this.input.keyboard!.on('keydown-ESC', () => this.openPause());

    // ---- collisions ----
    this.physics.add.overlap(this.pBullets, this.enemies, (b, e) => this.onBulletHit(b as Phaser.Physics.Arcade.Image, e as Enemy));
    this.physics.add.overlap(this.player, this.eBullets, (_p, b) => this.onPlayerShot(b as Phaser.Physics.Arcade.Image));
    this.physics.add.overlap(this.player, this.enemies, (_p, e) => this.onRam(e as Enemy));
    this.physics.add.overlap(this.player, this.pickups, (_p, k) => this.onPickup(k as Phaser.Physics.Arcade.Image));

    // ---- opening banner ----
    this.time.delayedCall(400, () => this.showBanner('GET READY', '#ffd23e'));
    this.time.delayedCall(1300, () => this.showWaveBanner(1));

    // auto pause on tab hide
    this.onVisChange = () => {
      if (document.hidden && !this.over && this.scene.isActive() && !this.scene.isPaused('Pause')) this.openPause();
    };
    document.addEventListener('visibilitychange', this.onVisChange);
    this.events.once('shutdown', () => {
      if (this.onVisChange) document.removeEventListener('visibilitychange', this.onVisChange);
    });

    audio.unlock();
    audio.startMusic();
  }

  // ================================================================ update
  override update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.field.update(dt);
    if (this.over) return;

    this.elapsed += dt;
    this.director(dt);
    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updatePickups(dt);
    this.updateBullets(dt);
    this.updateLaser(dt);
    this.updateShieldRing();
    this.syncHud();
  }

  // ================================================================ director
  private director(dt: number): void {
    const d = this.difficulty();

    const w = 1 + Math.floor(this.elapsed / 25);
    if (w !== this.wave) {
      this.wave = w;
      this.showWaveBanner(w);
    }

    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = Phaser.Math.Clamp(2.35 - d * 0.3, 0.8, 2.35);
      const roll = Math.random();
      if (d > 1.3 && roll < 0.28) this.spawnVFormation();
      else if (roll < 0.62) this.spawnFighterStream(d);
      else this.spawnStriper(d);
    }

    this.capitalT -= dt;
    if (this.capitalT <= 0) {
      this.capitalT = 42;
      this.spawnCapital();
    }

    if (d > 1.35) {
      this.carrierT -= dt;
      if (this.carrierT <= 0) {
        this.carrierT = 26;
        this.spawnCarrier();
      }
    }

    if (this.elapsed > 12) {
      this.rockT -= dt;
      if (this.rockT <= 0) {
        this.rockT = Phaser.Math.FloatBetween(5, 8);
        this.spawnRock();
        if (d > 2.1) this.spawnRock();
      }
    }
  }

  private difficulty(): number {
    return 1 + this.elapsed / 40;
  }

  // ================================================================ spawning
  private newEnemy(kind: EnemyKind, x: number, y: number, texKey: string): Enemy {
    const e = this.enemies.create(x, y, texKey) as Enemy;
    e.kind = kind;
    e.age = 0;
    e.fireT = 0;
    e.leaving = false;
    e.stopY = null;
    e.leaveAt = -1;
    e.hpBar = null;
    e.hitT = 0;
    e.setDepth(5);
    // size from the actual texture so programmatic textures (carrier) work too
    const src = e.texture.getSourceImage();
    const body = e.body as Phaser.Physics.Arcade.Body;
    body.setSize(src.width * 0.74, src.height * 0.74, true);
    return e;
  }

  private spawnFighterStream(d: number): void {
    const x = Phaser.Math.Between(70, this.W - 70);
    const n = Phaser.Math.Between(2, 3 + (d > 1.8 ? 1 : 0));
    for (let i = 0; i < n; i++) {
      this.time.delayedCall(i * 340, () => {
        if (this.over) return;
        const e = this.newEnemy('fighter', x + Phaser.Math.Between(-30, 30), -40, 'fighter');
        e.hp = e.maxHp = 1;
        e.scoreVal = 100;
        e.baseX = e.x;
        e.swayAmp = Phaser.Math.Between(30, 90);
        e.swayFreq = Phaser.Math.FloatBetween(0.9, 1.9);
        (e.body as Phaser.Physics.Arcade.Body).setVelocity(0, 210 + d * 45);
      });
    }
  }

  private spawnVFormation(): void {
    const cx = Phaser.Math.Between(150, this.W - 150);
    for (let i = -2; i <= 2; i++) {
      const e = this.newEnemy('fighter', cx + i * 74, -40 - Math.abs(i) * 52, 'fighter');
      e.hp = e.maxHp = 1;
      e.scoreVal = 100;
      e.baseX = e.x;
      e.swayAmp = 18;
      e.swayFreq = 0.7;
      (e.body as Phaser.Physics.Arcade.Body).setVelocity(0, 265);
    }
  }

  private spawnStriper(d: number): void {
    const n = d > 1.9 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const e = this.newEnemy('striper', Phaser.Math.Between(90, this.W - 90), -50, 'striper');
      e.hp = e.maxHp = 3;
      e.scoreVal = 250;
      e.baseX = e.x;
      e.stopY = Phaser.Math.Between(230, 430);
      e.leaveAt = Phaser.Math.FloatBetween(6.5, 8.5);
      e.fireT = Phaser.Math.FloatBetween(0.8, 1.4);
      e.swayAmp = Phaser.Math.Between(30, 70);
      e.swayFreq = Phaser.Math.FloatBetween(0.5, 0.9);
      (e.body as Phaser.Physics.Arcade.Body).setVelocity(0, 220);
    }
  }

  private spawnGunship(): void {
    const e = this.newEnemy('gunship', Phaser.Math.Between(110, this.W - 110), -50, 'gunship');
    e.hp = e.maxHp = 8;
    e.scoreVal = 400;
    e.baseX = e.x;
    e.swayAmp = Phaser.Math.Between(20, 46);
    e.swayFreq = Phaser.Math.FloatBetween(0.4, 0.7);
    e.fireT = 1.2;
    (e.body as Phaser.Physics.Arcade.Body).setVelocity(0, 82);
  }

  private spawnCarrier(): void {
    const e = this.newEnemy('carrier', this.W / 2, -40, 'carrier');
    e.hp = e.maxHp = 12;
    e.scoreVal = 500;
    e.baseX = Phaser.Math.Between(220, this.W - 220);
    e.stopY = Phaser.Math.Between(140, 190);
    e.slotsLeft = 6;
    e.releaseT = 1.2;
    (e.body as Phaser.Physics.Arcade.Body).setVelocity(0, 120);
    e.hpBar = this.add.graphics().setDepth(30);
  }

  private spawnCapital(): void {
    const e = this.newEnemy('capital', this.W / 2, -90, 'capital');
    e.hp = e.maxHp = 44 + this.wave * 9;
    e.scoreVal = 2000;
    e.baseX = Phaser.Math.Between(200, this.W - 200);
    e.stopY = 285;
    e.fireT = 2.2;
    e.spawnT = 5;
    (e.body as Phaser.Physics.Arcade.Body).setVelocity(0, 70);
    e.hpBar = this.add.graphics().setDepth(30);
    this.showBanner('WARNING', '#e83a4e');
    audio.enemyShoot();
  }

  private spawnRock(): void {
    const key = Math.random() < 0.5 ? 'rock0' : 'rock1';
    const e = this.newEnemy('rock', Phaser.Math.Between(40, this.W - 40), -40, key);
    e.hp = e.maxHp = 2;
    e.scoreVal = 50;
    const body = e.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(Phaser.Math.Between(-70, 70), Phaser.Math.Between(140, 210));
    body.setAngularVelocity(Phaser.Math.Between(-120, 120));
  }

  // ================================================================ enemies
  private updateEnemies(dt: number): void {
    const d = this.difficulty();
    const list = this.enemies.getChildren() as Enemy[];
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      if (!e.active) continue;
      e.age += dt;
      if (e.hitT > 0) {
        e.hitT -= dt;
        if (e.hitT <= 0) e.clearTint();
      }
      const body = e.body as Phaser.Physics.Arcade.Body;

      switch (e.kind) {
        case 'fighter': {
          e.x = e.baseX + Math.sin(e.age * e.swayFreq * 2) * e.swayAmp;
          break;
        }
        case 'striper': {
          if (e.leaving) {
            body.setVelocityY(Math.min(430, body.velocity.y + 320 * dt));
            e.x = e.baseX + Math.sin(e.age * e.swayFreq * 2) * e.swayAmp * 0.4;
          } else if (e.stopY !== null && e.y < e.stopY) {
            body.setVelocity(0, 220);
          } else {
            body.setVelocity(0, 0);
            e.x = e.baseX + Math.sin(e.age * e.swayFreq * 2) * e.swayAmp;
            e.leaveAt -= dt;
            e.fireT -= dt;
            if (e.fireT <= 0) {
              e.fireT = Phaser.Math.FloatBetween(1.3, 1.9);
              this.fireAimed(e.x, e.y + 26, 0, 300 + d * 22);
            }
            if (e.leaveAt <= 0) e.leaving = true;
          }
          break;
        }
        case 'gunship': {
          e.x = e.baseX + Math.sin(e.age * e.swayFreq * 2) * e.swayAmp;
          e.fireT -= dt;
          if (e.fireT <= 0 && e.y > 40) {
            e.fireT = Phaser.Math.FloatBetween(1.6, 2.1);
            this.fireSpread(e.x, e.y + 24, 3, 0.28, 280 + d * 20);
          }
          break;
        }
        case 'capital': {
          if (e.stopY !== null && e.y < e.stopY) {
            body.setVelocity(0, 70);
          } else {
            body.setVelocity(0, 0);
            e.x = e.baseX + Math.sin(e.age * 0.55) * 165;
            e.fireT -= dt;
            if (e.fireT <= 0) {
              e.fireT = Phaser.Math.FloatBetween(2.0, 2.6);
              this.fireSpread(e.x, e.y + 90, 5, 0.5, 300 + d * 22);
              audio.enemyShoot();
            }
            e.spawnT -= dt;
            if (e.spawnT <= 0) {
              e.spawnT = 6;
              for (const sx of [-40, 40]) {
                const f = this.newEnemy('fighter', e.x + sx, e.y + 60, 'fighter');
                f.hp = f.maxHp = 1;
                f.scoreVal = 100;
                f.baseX = f.x;
                f.swayAmp = 40;
                f.swayFreq = 1.4;
                (f.body as Phaser.Physics.Arcade.Body).setVelocity(0, 240);
              }
            }
          }
          this.paintHpBar(e, 170, 8);
          break;
        }
        case 'carrier': {
          if (e.stopY !== null && e.y < e.stopY) {
            body.setVelocity(0, 120);
          } else if (e.slotsLeft > 0) {
            body.setVelocity(0, 0);
            e.x = e.baseX + Math.sin(e.age * 0.42) * 90;
            e.releaseT -= dt;
            if (e.releaseT <= 0) {
              e.releaseT = 0.75;
              e.slotsLeft--;
              this.releaseSwoopFighter(e);
            }
          } else {
            body.setVelocity(0, 42);
          }
          this.paintHpBar(e, 192, 6);
          break;
        }
        case 'rock':
          break;
      }

      // cleanup offscreen
      if (e.y > this.H + 110 || e.y < -260 || e.x < -160 || e.x > this.W + 160) {
        this.destroyEnemy(e, false);
      }
    }
  }

  private releaseSwoopFighter(bar: Enemy): void {
    const slot = bar.slotsLeft;
    const f = this.newEnemy('fighter', bar.x - 40 + slot * 16, bar.y + 26, 'fighter');
    f.hp = f.maxHp = 1;
    f.scoreVal = 100;
    const targetX = Phaser.Math.Between(80, this.W - 80);
    const angle = Math.atan2(this.H + 80 - f.y, targetX - f.x);
    const sp = 335;
    (f.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(angle) * sp, Math.sin(angle) * sp);
    f.swayAmp = 0;
    this.sparkFx.explode(4, f.x, f.y);
  }

  private paintHpBar(e: Enemy, w: number, h: number): void {
    if (!e.hpBar) return;
    e.hpBar.clear();
    if (e.hp >= e.maxHp) return;
    const x = e.x - w / 2;
    const y = e.y - e.displayHeight / 2 - 18;
    e.hpBar.fillStyle(0x1a1e2e, 0.85).fillRect(x, y, w, h);
    e.hpBar.fillStyle(0xe83a4e, 1).fillRect(x + 2, y + 2, (w - 4) * (e.hp / e.maxHp), h - 4);
    e.hpBar.lineStyle(2, 0xd9dee9, 1).strokeRect(x, y, w, h);
  }

  private fireAimed(x: number, y: number, angleOffset: number, speed: number): void {
    if (!this.player.alive || this.over) return;
    if ((this.eBullets.getChildren() as Phaser.Physics.Arcade.Image[]).filter((b) => b.active).length >= 70) return;
    const angle = Math.atan2(this.player.y - y, this.player.x - x) + angleOffset;
    this.spawnEBolt(x, y, angle, speed);
    audio.enemyShoot();
  }

  private fireSpread(x: number, y: number, n: number, spread: number, speed: number): void {
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * spread;
      this.fireAimed(x, y, off, speed);
    }
  }

  private spawnEBolt(x: number, y: number, angle: number, speed: number): void {
    const b = this.eBullets.create(x, y, 'ebolt') as Phaser.Physics.Arcade.Image;
    b.setDepth(6);
    b.setRotation(angle + Math.PI / 2);
    (b.body as Phaser.Physics.Arcade.Body).setSize(10, 14, true);
    (b.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  // ================================================================ player
  private updatePlayer(dt: number): void {
    const p = this.player;
    if (!p.alive) return;

    // keyboard steering
    let kx = 0;
    let ky = 0;
    if (this.keys.LEFT.isDown || this.keys.A.isDown) kx -= 1;
    if (this.keys.RIGHT.isDown || this.keys.D.isDown) kx += 1;
    if (this.keys.UP.isDown || this.keys.W.isDown) ky -= 1;
    if (this.keys.DOWN.isDown || this.keys.S.isDown) ky += 1;
    if (kx !== 0 || ky !== 0) {
      const v = 460;
      const len = Math.hypot(kx, ky) || 1;
      this.pointerTarget.set(p.x + (kx / len) * 130, p.y + (ky / len) * 130);
    }

    const lerp = Math.min(1, dt * 13);
    p.x += (this.pointerTarget.x - p.x) * lerp;
    p.y += (this.pointerTarget.y - p.y) * lerp;
    p.x = Phaser.Math.Clamp(p.x, 34, this.W - 34);
    p.y = Phaser.Math.Clamp(p.y, this.PLAY_TOP + 46, this.H - 44);

    // invulnerability blink
    if (this.time.now < p.invulnUntil) {
      p.setAlpha(Math.floor(this.time.now / 80) % 2 === 0 ? 0.45 : 0.95);
    } else {
      p.setAlpha(1);
    }

    // autofire (disabled during laser beam)
    if (this.laserT <= 0) {
      p.fireCd -= dt;
      const cost = 3.2;
      if (p.energy <= 0.5) p.lowEnergy = true;
      if (p.lowEnergy && p.energy >= 30) p.lowEnergy = false;
      if (p.fireCd <= 0 && !p.lowEnergy && p.energy >= cost) {
        p.fireCd = 0.16;
        p.energy -= cost;
        this.fireVolley();
      }
      // regen
      p.energy = Math.min(100, p.energy + 27 * dt);
    }

    // shield ring follows
    this.shieldRing.setPosition(p.x, p.y);
  }

  private fireVolley(): void {
    const p = this.player;
    const noseY = p.y - 40;
    const mk = (dx: number, vx: number): void => {
      const b = this.pBullets.create(p.x + dx, noseY, 'pbolt') as Phaser.Physics.Arcade.Image;
      b.setDepth(8);
      (b.body as Phaser.Physics.Arcade.Body).setSize(9, 16, true);
      (b.body as Phaser.Physics.Arcade.Body).setVelocity(vx, -740);
    };
    switch (p.weaponLvl) {
      case 1:
        mk(-11, 0);
        mk(11, 0);
        break;
      case 2:
        mk(-12, 0);
        mk(12, 0);
        mk(0, 0);
        break;
      case 3:
        mk(-27, -46);
        mk(-11, 0);
        mk(11, 0);
        mk(27, 46);
        break;
      default:
        mk(-32, -70);
        mk(-16, -24);
        mk(0, 0);
        mk(16, 24);
        mk(32, 70);
        break;
    }
    this.sparkFx.explode(2, p.x, noseY);
    audio.shoot();
  }

  private tryFireLaser(): void {
    if (this.over || !this.player.alive) return;
    if (this.laserT > 0 || this.player.laserCharge < 100) return;
    this.laserT = 1.8;
    this.player.laserCharge = 100;
    this.cameras.main.shake(140, 0.006);
    audio.laserFire();
  }

  private updateLaser(dt: number): void {
    const g = this.laserG;
    if (this.laserT > 0 && this.player.alive) {
      this.laserT -= dt;
      this.player.laserCharge = Math.max(0, (this.laserT / 1.8) * 100);
      const x = this.player.x;
      const t = this.time.now;
      const wob = 3 + Math.sin(t / 40) * 2;
      const yTop = 0;
      const yBot = this.player.y - 36;
      g.clear();
      g.fillStyle(0x0e8ea0, 0.35).fillRect(x - 30 - wob, yTop, 60 + wob * 2, yBot - yTop);
      g.fillStyle(0x3ae2ea, 0.75).fillRect(x - 14, yTop, 28, yBot - yTop);
      g.fillStyle(0xffffff, 1).fillRect(x - 5, yTop, 10, yBot - yTop);
      g.fillStyle(0xffffff, 0.9).fillCircle(x, yBot, 12 + Math.sin(t / 50) * 3);

      const dps = 56 * dt;
      const enemies = this.enemies.getChildren() as Enemy[];
      for (const e of enemies) {
        if (!e.active) continue;
        if (Math.abs(e.x - x) < 34 + e.displayWidth * 0.3 && e.y > 12 && e.y < this.player.y) {
          this.damageEnemy(e, dps, false);
          if (Math.random() < 0.3) this.sparkFx.explode(2, x + Phaser.Math.Between(-20, 20), e.y + e.displayHeight / 2);
        }
      }
      const bolts = this.eBullets.getChildren() as Phaser.Physics.Arcade.Image[];
      for (const b of bolts) {
        if (b.active && Math.abs(b.x - x) < 42 && b.y < this.player.y) {
          this.sparkFx.explode(2, b.x, b.y);
          b.disableBody(true, true);
        }
      }
      if (Math.random() < 0.09) this.cameras.main.shake(50, 0.0025);
    } else {
      g.clear();
    }
  }

  // ================================================================ combat
  private onBulletHit(bullet: Phaser.Physics.Arcade.Image, enemy: Enemy): void {
    if (!bullet.active || !enemy.active) return;
    this.sparkFx.explode(3, bullet.x, bullet.y - 6);
    bullet.disableBody(true, true);
    this.damageEnemy(enemy, 1, true);
    audio.hitEnemy();
  }

  private damageEnemy(e: Enemy, dmg: number, flash: boolean): void {
    if (!e.active) return;
    e.hp -= dmg;
    if (flash) {
      e.setTint(0xffffff);
      e.hitT = 0.05;
    }
    if (e.hp <= 0) this.killEnemy(e);
  }

  private killEnemy(e: Enemy): void {
    this.addScore(e.scoreVal, e.x, e.y);
    this.maybeDrop(e);
    const big = e.kind === 'capital' || e.kind === 'gunship' || e.kind === 'carrier';
    this.explode(e.x, e.y, big ? 2.1 : e.kind === 'striper' ? 1.3 : 1);
    if (e.kind === 'capital') {
      this.cameras.main.shake(320, 0.012);
      audio.explodeBig();
    } else if (big) {
      this.cameras.main.shake(180, 0.007);
      audio.explodeBig();
    } else {
      audio.explodeSmall();
    }
    this.destroyEnemy(e, true);
  }

  private destroyEnemy(e: Enemy, scored: boolean): void {
    void scored;
    if (e.hpBar) {
      e.hpBar.destroy();
      e.hpBar = null;
    }
    e.disableBody(true, true);
    // remove from group pool so getFirstDead never resurrects stale enemies with old kind data
    this.enemies.remove(e, true, true);
  }

  private explode(x: number, y: number, scale: number): void {
    this.boomFx.explode(Math.round(16 * scale), x, y);
    const ring = this.add
      .image(x, y, 'ring')
      .setScale(0.3 * scale)
      .setTint(0xffd23e)
      .setAlpha(0.9)
      .setDepth(21)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: ring,
      scale: 1.6 * scale,
      alpha: 0,
      duration: 360,
      onComplete: () => ring.destroy(),
    });
    const glow = this.add
      .image(x, y, 'glow')
      .setScale(1.2 * scale)
      .setTint(0xff8a2a)
      .setAlpha(0.85)
      .setDepth(20)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: glow,
      scale: 2.6 * scale,
      alpha: 0,
      duration: 420,
      onComplete: () => glow.destroy(),
    });
  }

  private onPlayerShot(bullet: Phaser.Physics.Arcade.Image): void {
    if (!bullet.active || this.over) return;
    bullet.disableBody(true, true);
    this.hurtPlayer(12);
  }

  private onRam(e: Enemy): void {
    if (this.over || !this.player.alive || this.time.now < this.player.invulnUntil) return;
    switch (e.kind) {
      case 'fighter':
      case 'rock':
        e.hp = 0;
        this.killEnemy(e);
        this.hurtPlayer(e.kind === 'rock' ? 22 : 20);
        break;
      case 'striper':
        e.hp = 0;
        this.killEnemy(e);
        this.hurtPlayer(24);
        break;
      case 'gunship':
        this.damageEnemy(e, 6, true);
        this.hurtPlayer(28);
        break;
      case 'carrier':
        this.damageEnemy(e, 8, true);
        this.hurtPlayer(30);
        break;
      case 'capital':
        this.damageEnemy(e, 5, true);
        this.hurtPlayer(36);
        break;
    }
  }

  private hurtPlayer(dmg: number): void {
    const p = this.player;
    if (!p.alive || this.over) return;
    if (this.time.now < p.invulnUntil) return;
    if (p.shield > 0) {
      p.shield--;
      this.updateShieldRing();
      this.sparkFx.explode(10, p.x, p.y);
      this.cameras.main.shake(90, 0.004);
      this.shieldFlash();
      p.invulnUntil = this.time.now + 700;
      return;
    }
    p.life -= dmg;
    p.invulnUntil = this.time.now + 1150;
    this.cameras.main.shake(120, 0.006);
    this.cameras.main.flash(110, 120, 20, 20);
    this.sparkFx.explode(8, p.x, p.y);
    audio.playerHit();
    if (p.life <= 0) {
      p.life = 0;
      this.playerDie();
    }
  }

  private playerDie(): void {
    const p = this.player;
    p.alive = false;
    p.setVisible(false);
    (p.body as Phaser.Physics.Arcade.Body).enable = false;
    this.engineFx.stop();
    this.explode(p.x, p.y, 2.6);
    this.time.delayedCall(140, () => this.explode(p.x + Phaser.Math.Between(-40, 40), p.y + Phaser.Math.Between(-30, 30), 1.6));
    this.time.delayedCall(300, () => this.explode(p.x + Phaser.Math.Between(-50, 50), p.y + Phaser.Math.Between(-40, 40), 1.2));
    this.cameras.main.shake(420, 0.014);
    audio.explodeBig();
    audio.gameOver();
    audio.stopMusic();
    this.over = true;
    this.laserG.clear();

    const best = this.readBest();
    const isRecord = this.score > best;
    if (isRecord) this.writeBest(this.score);
    this.time.delayedCall(1200, () => {
      this.scene.start('GameOver', { score: this.score, best: Math.max(best, this.score), isRecord });
    });
  }

  private shieldFlash(): void {
    const ring = this.add
      .image(this.player.x, this.player.y, 'ring')
      .setScale(1.2)
      .setTint(0xffffff)
      .setAlpha(0.9)
      .setDepth(12)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: ring,
      scale: 2.2,
      alpha: 0,
      duration: 300,
      onComplete: () => ring.destroy(),
    });
  }

  private updateShieldRing(): void {
    const on = this.player.alive && this.player.shield > 0;
    if (on) {
      this.shieldRing.setAlpha(0.55 + Math.sin(this.time.now / 260) * 0.2);
    } else {
      this.shieldRing.setAlpha(0);
    }
  }

  // ================================================================ pickups
  private maybeDrop(e: Enemy): void {
    const roll = Math.random();
    const drop = (kind: 'cube' | 'shield'): void => this.spawnPickup(e.x, e.y, kind);
    switch (e.kind) {
      case 'fighter':
        if (roll < 0.09) drop('cube');
        break;
      case 'striper':
        if (roll < 0.32) drop(Math.random() < 0.6 ? 'cube' : 'shield');
        break;
      case 'gunship':
        if (roll < 0.55) drop(Math.random() < 0.5 ? 'cube' : 'shield');
        break;
      case 'carrier':
        drop('shield');
        break;
      case 'capital':
        this.spawnPickup(e.x - 40, e.y, 'cube');
        this.spawnPickup(e.x + 40, e.y, 'cube');
        this.spawnPickup(e.x, e.y + 30, 'shield');
        break;
      case 'rock':
        if (roll < 0.07) drop('cube');
        break;
    }
  }

  private spawnPickup(x: number, y: number, kind: 'cube' | 'shield'): void {
    const k = this.pickups.create(Phaser.Math.Clamp(x, 30, this.W - 30), y, kind === 'cube' ? 'cube' : 'shield') as Phaser.Physics.Arcade.Image;
    k.setDepth(7);
    (k.body as Phaser.Physics.Arcade.Body).setSize(24, 24, true);
    (k.body as Phaser.Physics.Arcade.Body).setVelocity(Phaser.Math.Between(-30, 30), 135);
    if (kind === 'cube') {
      this.tweens.add({ targets: k, angle: 180, duration: 900, yoyo: true, repeat: -1 });
    } else {
      this.tweens.add({ targets: k, scale: 1.25, duration: 400, yoyo: true, repeat: -1 });
    }
  }

  private updatePickups(dt: number): void {
    const list = this.pickups.getChildren() as Phaser.Physics.Arcade.Image[];
    for (let i = list.length - 1; i >= 0; i--) {
      const k = list[i];
      if (!k.active) continue;
      if (k.y > this.H + 60 || k.y < -80) {
        this.tweens.killTweensOf(k);
        this.pickups.remove(k, true, true);
      }
    }
    void dt;
  }

  private onPickup(k: Phaser.Physics.Arcade.Image): void {
    if (!k.active || this.over) return;
    const isCube = k.texture.key === 'cube';
    this.tweens.killTweensOf(k);
    this.pickups.remove(k, true, true);
    this.sparkFx.explode(8, k.x, k.y);
    const p = this.player;
    if (isCube) {
      p.laserCharge = Math.min(100, p.laserCharge + 25);
      if (p.laserCharge >= 100) audio.laserReady();
      p.cubes++;
      if (p.cubes % 2 === 0 && p.weaponLvl < 4) {
        p.weaponLvl++;
        this.popup('POWER UP', '#58d858', p.x, p.y - 60);
      }
      this.popup('LASER +', '#58d858', k.x, k.y);
      audio.pickup();
    } else {
      p.shield = 3;
      this.popup('SHIELD UP', '#3ae2ea', k.x, k.y);
      audio.shieldUp();
    }
  }

  // ================================================================ bullets cleanup
  private updateBullets(_dt: number): void {
    const pb = this.pBullets.getChildren() as Phaser.Physics.Arcade.Image[];
    for (const b of pb) {
      if (b.active && (b.y < -50 || b.x < -40 || b.x > this.W + 40)) b.disableBody(true, true);
    }
    const eb = this.eBullets.getChildren() as Phaser.Physics.Arcade.Image[];
    for (const b of eb) {
      if (b.active && (b.y > this.H + 50 || b.y < -60 || b.x < -40 || b.x > this.W + 40)) b.disableBody(true, true);
    }
  }

  // ================================================================ score / ui
  private addScore(v: number, x: number, y: number): void {
    this.score += v;
    this.popup(String(v), '#ff8a2a', x, y);
  }

  private popup(text: string, color: string, x: number, y: number): void {
    const img = staticPixelText(this, x, y, text, 3, color, { outline: '#100404' });
    img.setDepth(40);
    this.tweens.add({
      targets: img,
      y: y - 52,
      alpha: 0,
      duration: 720,
      onComplete: () => img.destroy(),
    });
  }

  private showBanner(text: string, color: string): void {
    const img = staticPixelText(this, this.W / 2, this.H / 2 - 60, text, 8, color, {
      outline: '#0b1030',
      cacheKey: `banner_${text}_${color}`,
    });
    img.setDepth(50).setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: img, scale: 1, alpha: 1, duration: 240, ease: 'Back.Out' });
    this.tweens.add({ targets: img, alpha: 0, delay: 850, duration: 320, onComplete: () => img.destroy() });
  }

  private showWaveBanner(w: number): void {
    this.showBanner(`WAVE ${w}`, '#3a9ef5');
  }

  private syncHud(): void {
    const p = this.player;
    this.hud.setEnergy(p.energy / 100);
    this.hud.setLife(Math.max(0, p.life) / 100);
    this.hud.setLaser(p.laserCharge / 100, p.laserCharge >= 100 && this.laserT <= 0);
    if (this.score !== this.lastScoreShown) {
      this.lastScoreShown = this.score;
      this.hud.setScore(this.score);
    }
  }

  private openPause(): void {
    if (this.over || this.scene.isPaused('Pause')) return;
    audio.uiClick();
    audio.stopMusic();
    this.scene.launch('Pause');
    this.scene.pause();
  }

  restartFromPause(): void {
    audio.startMusic();
    this.scene.resume();
    this.scene.restart();
  }

  quitToTitle(): void {
    audio.stopMusic();
    this.scene.stop('Pause');
    this.scene.start('Title');
  }

  readBest(): number {
    try {
      return parseInt(localStorage.getItem('gs_best') ?? '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  writeBest(v: number): void {
    try {
      localStorage.setItem('gs_best', String(v));
    } catch {
      /* ignore */
    }
  }
}
