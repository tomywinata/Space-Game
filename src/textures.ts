/**
 * textures.ts — procedural pixel-art sprite generation (canvas textures).
 * All art is code-drawn from pixel maps so the game ships zero external assets.
 * Palette follows the reference: red enemy fleet, orange player fighter, cyan plasma.
 */

export const PAL: Record<string, string> = {
  W: '#f2f4f8', // white
  w: '#b9bfcc', // light gray
  k: '#6a7286', // gray
  K: '#232735', // dark navy
  C: '#3ae2ea', // cyan
  c: '#0e8ea0', // deep cyan
  Y: '#ffd23e', // yellow
  O: '#ff8a2a', // orange
  o: '#c25a12', // burnt orange
  R: '#e83a4e', // red
  r: '#8e1f2c', // dark red
  D: '#5a1220', // deep red
  M: '#7c2434', // maroon
  m: '#4e161f', // dark maroon
  G: '#58d858', // green
  g: '#1e7a34', // dark green
  B: '#3a6ef0', // blue
  b: '#1c3a9e', // dark blue
  P: '#6e3a9e', // purple
  p: '#3f2058', // dark purple
  S: '#d9dee9', // silver
  s: '#8a90a2', // shadow silver
  n: '#a2602c', // brown
  N: '#6a3a12', // dark brown
  T: '#d8a05a', // tan highlight
};

export interface PixelMap {
  key: string;
  rows: string[];
}

export const MAPS: Record<string, string[]> = {
  // ---- player fighter (points up): solid swept delta-wing, cyan canopy,
  //      yellow spine + wing stripes, white wingtip flashes, twin nozzles ----
  player: [
    '.........O.........',
    '........OYO........',
    '........OYO........',
    '.......OCWCO.......',
    '.......OCWCO.......',
    '......OOYYYOO......',
    '.....OOOOYOOOO.....',
    '....OOOOOYOOOOO....',
    '...OOOOOOYOOOOOO...',
    '..OOOOOOOYOOOOOOO..',
    '.OWOOOOOOYOOOOOOWO.',
    '.OWOOYOOOYOOOYOOWO.',
    '.OOOOOYOOYOOYOOOOO.',
    '..OOOOOOOYOOOOOOO..',
    '....OOOOoYoOOOO....',
    '.....OOooYooOO.....',
    '......orrRrro......',
    '.......rrRrr.......',
  ],
  // ---- small red fighter (points down, arrowhead, silver core) ----
  fighter: [
    'RR.......RR',
    'RRRR...RRRR',
    'RRRRRRRRRRR',
    'RRRRWsWRRRR',
    'RRRRWsWRRRR',
    '.RRRRrRRRR.',
    '.RRRRrRRRR.',
    '..RRRrRRR..',
    '..RRRRRRR..',
    '...RRRRR...',
    '....RRR....',
    '.....R.....',
  ],
  // ---- medium striped gunner (nose down, orange stripes, cyan-eyed cockpit) ----
  striper: [
    'RRR.........RRR',
    'RRRR.......RRRR',
    'RRRRRRRRRRRRRRR',
    '.RRRRRRRRRRRRR.',
    '.RRoRRRRRRRoRR.',
    '.RRoRRsCsRRoRR.',
    '.RRoRRsWsRRoRR.',
    '.RRoRRsCsRRoRR.',
    '.RRoRRRRRRRoRR.',
    '.RRRoRRRRRoRRR.',
    '..RRRoRRoRRR...',
    '...RRRRRRRRR...',
    '....RRRRRRR....',
    '.....RRRRR.....',
    '......rRr......',
    '.......r.......',
  ],
  // ---- heavy wide gunship (maroon, red pods, cockpit) ----
  gunship: [
    'MMMMMMMMMMMMMMMMMMM',
    'MmMMMMMMMMMMMMMMMmM',
    'MMrrMMMMMMMMMMMrrMM',
    'MMRRRRMMMMMMMRRRRMM',
    'MMRRRRMMsCsMMRRRRMM',
    'MMRRRRMMsWsMMRRRRMM',
    'MMRRRRMMsCsMMRRRRMM',
    'MMRRRRMMMMMMMRRRRMM',
    '.MMRRMMMMMMMMMRRMM.',
    '..MMRRMMMMMMMRRMM..',
    '...MMRRMMMMMRRMM...',
    '....mRRmRRRmRRm....',
  ],
  // ---- capital ship / mini-boss (huge dark red, silver cockpit eye, cyan trims) ----
  capital: [
    '.....rrrrrrrrrrrrr.....',
    '....rrRRRRRRRRRRRrr....',
    '...rrRRRRRRRRRRRRRrr...',
    '..rRRRDDRRRDDDRRRRRr...',
    '..rRRRDDRRRDDDRRRRRr...',
    '.rRRRRDDRRRDDDRRRRRRr..',
    '.rRRRRDDDRRRDDDRRRRRRr.',
    'rRRRRRRRRRRRRRRRRRRRRRr',
    'rRRRRRDDRRRDDDRRRRRRRRr',
    'rcRRRRDDRRRDDDRRRRRRRcr',
    'rcRRRRRDDRRRDDRRRRRRRcr',
    'rRRRRRRRRRRRRRRRRRRRRRR',
    'rRRRSSSSSSSSSSSSSRRRRRR',
    'rRRRSsssssssssssRRRRRRR',
    'rRRRSsCCCCCCCCCCSRRRRRR',
    'rRRRSsCCWWWWWWCCSRRRRRR',
    'rRRRSsCCWwWWwWCCSRRRRRR',
    'rRRRSsCCWWWWWWCCSRRRRRR',
    'rRRRSsCCCCCCCCCCSRRRRRR',
    'rRRRSsssssssssssRRRRRRR',
    'rRRRSSSSSSSSSSSSSRRRRRR',
    'rRRRRRDDRRRDDDRRRRRRRRr',
    '.rRRRRDDRRRDDDRRRRRRRr.',
    '.rRRRRDDRRRDDDRRRRRRr..',
    '..rRRRDDRRRDDDRRRRRr...',
    '..rRRRDDRRRDDDRRRRRr...',
    '...rrRRRRRRRRRRRRRrr...',
    '....rrRRRRRRRRRRRrr....',
    '.....rrDDDDDDDDDrr.....',
    '......RR..RRR..RR......',
    '......R...RRR...R......',
    '......c...ccc...c......',
  ],
  // ---- asteroid variants ----
  rock0: [
    '...nnnnnn....',
    '..nTTnnnnn...',
    '.nTTnnnnnnnn.',
    'nTTnnNNnnnnnn',
    'nTnnNNnnnnKnn',
    'nnnnNNnnnKnnn',
    'nnnnnnnnnKnnn',
    'nnKnnnnNNnnnn',
    '.nKKnnnNNnnn.',
    '.nnnnNNnnnnn.',
    '..nnnnnnnnn..',
    '....nnnnn....',
  ],
  rock1: [
    '....nnnnn....',
    '..nTTnnnnn...',
    '.nTTnnnnnnn..',
    'nTnnnnnKKnnnn',
    'nTnnnKKKKnnnn',
    'nnnnnnKKnnnnn',
    'nnKnnnnnnnnnn',
    'nKKnnnnnnnnn.',
    '.nnnnnnNNnnn.',
    '..nnnnNNnnn..',
    '...nnnnnnn...',
    '.....nnnn....',
  ],
  // ---- pickups ----
  cube: [
    'gGGGGGGg',
    'GWWggggG',
    'GWgggggG',
    'GggggggG',
    'GggggggG',
    'GggggggG',
    'GggggggG',
    'gGGGGGGg',
  ],
  shield: [
    '...GGGGG...',
    '..GGgggGG..',
    '.GGgWWWggG.',
    'GGgWWWWWgGG',
    'GGgWWWWWgGG',
    '.GGgWWWggG.',
    '..GGgWggG..',
    '...GgggG...',
    '....GGG....',
    '.....G.....',
    '...........',
  ],
  // ---- bullets ----
  pbolt: ['.W.', 'WCW', 'WCW', 'WCW', 'WCW', '.C.', '.c.'],
  ebolt: ['.W.', 'WRW', 'WRW', 'WRW', '.R.', '.r.'],
  // ---- fx ----
  px: ['.WW.', 'WWWW', 'WWWW', '.WW.'],
  star: ['.W.', 'WWW', '.W.'],
};

/** on-screen pixel size (upscale factor) per sprite */
export const PSIZES: Record<string, number> = {
  player: 4,
  fighter: 4,
  striper: 4,
  gunship: 4,
  capital: 7,
  rock0: 4,
  rock1: 4,
  cube: 4,
  shield: 4,
  pbolt: 3,
  ebolt: 3,
  px: 1,
  star: 1,
};

/** helper: rendered size of a map (pixel size applied) */
export function mapSize(key: string): { w: number; h: number } {
  const rows = MAPS[key];
  const p = PSIZES[key] ?? 4;
  return { w: Math.max(...rows.map((r) => r.length)) * p, h: rows.length * p };
}

/** build every sprite texture from its pixel map; warns if a row length mismatches (auto-padded) */
export function buildTextures(scene: Phaser.Scene): void {
  for (const [key, rows] of Object.entries(MAPS)) {
    const p = PSIZES[key] ?? 4;
    const w = Math.max(...rows.map((r) => r.length)) * p;
    const h = rows.length * p;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, w, h);
    if (!tex) continue;
    const ctx = tex.getContext();
    rows.forEach((row, y) => {
      if (row.length !== Math.max(...rows.map((r) => r.length))) {
        console.warn(`[textures] map "${key}" row ${y} len ${row.length} != max (padded)`);
      }
      for (let x = 0; x < row.length; x++) {
        const ch = row[x] ?? '.';
        if (ch === '.' || !PAL[ch]) continue;
        ctx.fillStyle = PAL[ch];
        ctx.fillRect(x * p, y * p, p, p);
      }
    });
    tex.refresh();
  }

  // radial glow (explosions / nebulae / engine) — white, tinted at runtime
  if (!scene.textures.exists('glow')) {
    const size = 64;
    const tex = scene.textures.createCanvas('glow', size, size)!;
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }

  // hollow ring (shockwaves, shield pickup pulse)
  if (!scene.textures.exists('ring')) {
    const size = 72;
    const tex = scene.textures.createCanvas('ring', size, size)!;
    const ctx = tex.getContext();
    ctx.strokeStyle = 'rgba(255,255,255,1)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
    ctx.stroke();
    tex.refresh();
  }

  // carrier formation bar: 192x20 segmented red girder (drawn at final scale)
  if (!scene.textures.exists('carrier')) {
    const w = 192;
    const h = 20;
    const tex = scene.textures.createCanvas('carrier', w, h)!;
    const ctx = tex.getContext();
    ctx.fillStyle = PAL.r;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = PAL.R;
    ctx.fillRect(0, 4, w, 8);
    ctx.fillStyle = PAL.D;
    for (let x = 16; x < w; x += 32) ctx.fillRect(x, 0, 6, h);
    ctx.fillStyle = PAL.S;
    for (let x = 28; x < w; x += 32) ctx.fillRect(x, 8, 4, 4);
    tex.refresh();
  }
}
