/**
 * audio.ts — fully synthesized retro SFX + music loop (WebAudio, no assets).
 * Unlocks on first user gesture (browser autoplay policy).
 */

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private nextNoteTime = 0;
  private step = 0;
  muted = false;

  static readonly STORAGE_KEY = 'gs_muted';

  constructor() {
    try {
      this.muted = localStorage.getItem(AudioEngine.STORAGE_KEY) === '1';
    } catch {
      /* storage unavailable */
    }
  }

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    // pre-render noise buffer
    const len = this.ctx.sampleRate * 1;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.9;
    try {
      localStorage.setItem(AudioEngine.STORAGE_KEY, m ? '1' : '0');
    } catch {
      /* ignore */
    }
  }

  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    dur: number,
    vol: number,
    when = 0,
    dest?: AudioNode,
  ): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest ?? this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, fStart: number, fEnd: number, when = 0): void {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const t = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(fStart, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  shoot(): void {
    this.tone('square', 880, 320, 0.07, 0.05);
  }
  enemyShoot(): void {
    this.tone('sawtooth', 300, 140, 0.1, 0.035);
  }
  hitEnemy(): void {
    this.tone('square', 200, 90, 0.05, 0.04);
  }
  explodeSmall(): void {
    this.noise(0.28, 0.22, 1800, 120);
    this.tone('sine', 220, 40, 0.22, 0.18);
  }
  explodeBig(): void {
    this.noise(0.6, 0.32, 2400, 60);
    this.tone('sine', 160, 30, 0.5, 0.3);
    this.tone('sawtooth', 90, 24, 0.45, 0.12, 0.03);
  }
  playerHit(): void {
    this.tone('square', 140, 60, 0.18, 0.2);
    this.noise(0.18, 0.18, 900, 100);
  }
  pickup(): void {
    this.tone('square', 660, 660, 0.07, 0.07);
    this.tone('square', 990, 990, 0.12, 0.07, 0.07);
  }
  shieldUp(): void {
    this.tone('sine', 440, 880, 0.2, 0.09);
    this.tone('sine', 660, 1320, 0.25, 0.07, 0.08);
  }
  laserReady(): void {
    this.tone('square', 520, 780, 0.1, 0.06);
    this.tone('square', 780, 1040, 0.14, 0.06, 0.09);
  }
  laserFire(): void {
    if (!this.ctx || !this.master) return;
    this.tone('sawtooth', 110, 96, 1.7, 0.16);
    this.tone('square', 220, 200, 1.7, 0.07);
    this.noise(1.6, 0.1, 2600, 900);
  }
  gameOver(): void {
    this.tone('square', 392, 392, 0.22, 0.12);
    this.tone('square', 311, 311, 0.22, 0.12, 0.24);
    this.tone('square', 233, 233, 0.4, 0.12, 0.48);
    this.noise(0.8, 0.2, 1200, 60, 0.1);
  }
  uiClick(): void {
    this.tone('square', 700, 500, 0.05, 0.05);
  }

  // ---- music: driving 8-step bass + hats, lookahead-scheduled ----
  private static readonly BASS = [55, 55, 65.4, 55, 49, 49, 58.3, 65.4]; // A1 C2 G1 Bb1-ish
  private static readonly LEAD = [440, 0, 523.3, 0, 392, 0, 466.2, 523.3];

  startMusic(): void {
    if (!this.ctx || this.musicTimer !== null) return;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.step = 0;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 60);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleMusic(): void {
    if (!this.ctx || !this.musicGain) return;
    const spb = 60 / 138 / 2; // eighth notes at 138 bpm
    while (this.nextNoteTime < this.ctx.currentTime + 0.18) {
      const s = this.step % 8;
      const when = this.nextNoteTime - this.ctx.currentTime;
      // bass
      this.tone('square', AudioEngine.BASS[s], AudioEngine.BASS[s], spb * 0.9, 0.5, Math.max(0, when), this.musicGain);
      // hats on off-beats
      if (s % 2 === 1) {
        const t = this.ctx.currentTime + Math.max(0, when);
        if (this.noiseBuf) {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const f = this.ctx.createBiquadFilter();
          f.type = 'highpass';
          f.frequency.value = 6000;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.12, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
          src.connect(f).connect(g).connect(this.musicGain);
          src.start(t);
          src.stop(t + 0.06);
        }
      }
      // sparse lead arp every other bar
      if (this.step % 16 >= 8) {
        const lead = AudioEngine.LEAD[s];
        if (lead > 0) this.tone('triangle', lead, lead, spb * 0.6, 0.16, Math.max(0, when), this.musicGain);
      }
      this.nextNoteTime += spb;
      this.step++;
    }
  }
}

/** shared singleton */
export const audio = new AudioEngine();
