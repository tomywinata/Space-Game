# GALAXY STRIKER — Pixel Space Shooter

Game browser vertikal (shoot-'em-up) bergaya pixel-art, dibuat dengan **TypeScript + Phaser 3.90**.
Ini adalah rekreasi playable dari video referensi `spacegame.mp4`: armada merah,
pesawat player oranye, HUD ENERGY/LIFE/LASER/SCORE ber-font pixel, boss kapal induk,
serta overlay PAUSED/BACK.

## Cara main

**Online:** buka langsung **https://tomywinata.github.io/Space-Game/** (GitHub Pages, entry point `index.html`).

**Offline:** buka **`spacegame.html`** di root repo pada browser apa pun — file tunggal,
seluruh game + Phaser sudah tertanam di dalamnya, tanpa internet, tanpa server.

| Aksi | Kontrol |
| --- | --- |
| Gerak | **Drag** (mouse/sentuh) atau tombol panah / WASD |
| Menembak | Otomatis (menghabiskan ENERGY; regen saat berhenti) |
| Laser besar | Kumpulkan kubus hijau sampai bar LASER penuh, lalu tekan **SPASI** atau tap label LASER |
| Jeda | Tombol ❚❚ di tengah atas, atau **P** / **ESC** |

## Fitur

- 5 jenis musuh: fighter kecil, striper menembak, gunship berat, **carrier formation** (bar + 6 fighter yang menukik), dan **capital ship** mini-boss dengan HP bar
- Asteroid, pickup kubus hijau (charge laser + power up senjata 4 level), badge shield (3 hit)
- Energi regen, invulnerability blink, ledakan partikel + screen shake, popup skor, banner WAVE
- Starfield parallax multicolor + nebula, semua sprite digambar prosedural (pixel map → canvas texture)
- SFX & musik chiptune disintesis WebAudio (tanpa aset), mute tersimpan di localStorage
- High score tersimpan di localStorage; responsive (FIT scale) untuk ponsel & desktop

## Struktur source

```
├── spacegame.html    — hasil build, file tunggal siap main
├── src/
│   ├── main.ts       — entry point, config Phaser (720×1280, FIT, pixelArt)
│   ├── game.ts       — scene gameplay: player, musuh, spawner, laser, collision
│   ├── title.ts      — layar judul
│   ├── pause.ts      — overlay PAUSED/BACK/RESTART/SOUND/TITLE
│   ├── gameover.ts   — layar game over + retry
│   ├── hud.ts        — HUD ENERGY/LIFE/LASER/SCORE ala referensi
│   ├── textures.ts   — generator pixel-art (palette + pixel map → tekstur)
│   ├── font.ts       — bitmap font 5×7 → canvas texture (PixelLabel)
│   ├── audio.ts      — SFX & musik WebAudio
│   └── starfield.ts  — bintang parallax + nebula
├── package.json      — deps: phaser 3.90; dev: typescript
├── tsconfig.json     — strict mode
└── build-html.mjs    — menanam bundle JS ke satu file HTML
```

## Build dari source

Butuh [Bun](https://bun.sh) (atau Node + bundler lain):

```bash
bun install          # pasang phaser + typescript
bun run build        # = typecheck (tsc --noEmit) + bundle (bun build) + build:html
```

Hasil: `spacegame.html` di root repo (output lain bisa diarahkan lewat env var `SG_OUT`).
Tanpa Bun: `npx tsc --noEmit` untuk cek tipe, lalu bundle `src/main.ts` dengan
esbuild/rollup dan bungkus dengan `build-html.mjs`.
