# GALAXY STRIKER — Pixel Space Shooter

A vertical browser shoot-'em-up with pixel-art visuals, built with **TypeScript + Phaser 3.90**:
a red enemy fleet, an orange player fighter, a pixel-font ENERGY/LIFE/LASER/SCORE HUD,
a carrier mini-boss, and a PAUSED/BACK overlay.

## How to play

**Online:** open **https://tomywinata.github.io/Space-Game/** (GitHub Pages, entry point `index.html`).

**Offline:** open **`spacegame.html`** from the repo root in any browser — a single file
with the whole game + Phaser embedded, no internet, no server required.

| Action | Control |
| --- | --- |
| Move | **Drag** (mouse/touch) or arrow keys / WASD |
| Shoot | Automatic (consumes ENERGY; regenerates when you stop) |
| Big laser | Collect green cubes until the LASER bar is full, then press **SPACE** or tap the LASER label |
| Pause | ❚❚ button at the top center, or **P** / **ESC** |

## Features

- 5 enemy types: small fighters, shooting stripers, heavy gunships, **carrier formations** (bar + 6 diving fighters), and the **capital ship** mini-boss with an HP bar
- Asteroids, green cube pickups (laser charge + 4-level weapon power-up), shield badges (3 hits)
- Energy regen, invulnerability blink, particle explosions + screen shake, score popups, WAVE banners
- Multicolor parallax starfield + nebula; every sprite is drawn procedurally (pixel maps → canvas textures)
- Synthesized chiptune SFX & music via WebAudio (no assets), mute persisted in localStorage
- High score saved in localStorage; responsive (FIT scale) for mobile & desktop

## Source layout

```
├── spacegame.html    — built single-file game, ready to play
├── src/
│   ├── main.ts       — entry point, Phaser config (720×1280, FIT, pixelArt)
│   ├── game.ts       — gameplay scene: player, enemies, spawner, laser, collisions
│   ├── title.ts      — title screen
│   ├── pause.ts      — PAUSED/BACK/RESTART/SOUND/TITLE overlay
│   ├── gameover.ts   — game over screen + retry
│   ├── hud.ts        — ENERGY/LIFE/LASER/SCORE HUD
│   ├── textures.ts   — pixel-art generator (palette + pixel maps → textures)
│   ├── font.ts       — 5×7 bitmap font → canvas texture (PixelLabel)
│   ├── audio.ts      — WebAudio SFX & music
│   └── starfield.ts  — parallax stars + nebula
├── package.json      — deps: phaser 3.90; dev: typescript
├── tsconfig.json     — strict mode
└── build-html.mjs    — inlines the JS bundle into one HTML file
```

## Building from source

Requires [Bun](https://bun.sh) (or Node + any bundler):

```bash
bun install          # install phaser + typescript
bun run build        # = typecheck (tsc --noEmit) + bundle (bun build) + build:html
```

Output: `spacegame.html` in the repo root (redirect output elsewhere with the `SG_OUT` env var).
Without Bun: `npx tsc --noEmit` for type checking, then bundle `src/main.ts` with
esbuild/rollup and wrap it with `build-html.mjs`.
