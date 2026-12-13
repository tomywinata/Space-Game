/**
 * build-html.mjs — assembles the single self-contained HTML file:
 * inlines the bundled JS (game + Phaser) into a static page. No external requests.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const bundlePath = new URL('./dist/game.bundle.js', import.meta.url).pathname;
// output default: ./spacegame.html next to this script; override with SG_OUT env var
const outPath = process.env.SG_OUT ?? new URL('./spacegame.html', import.meta.url).pathname;

let js = readFileSync(bundlePath, 'utf8');
// prevent premature </script> termination inside the bundle
js = js.replace(/<\/script/gi, '<\\/script');

const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="theme-color" content="#04050c">
<title>GALAXY STRIKER — Pixel Space Shooter</title>
<style>
  html, body {
    margin: 0; padding: 0; height: 100%;
    background: #04050c; overflow: hidden;
    touch-action: none; -webkit-user-select: none; user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  #app { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
  #app canvas { touch-action: none; image-rendering: pixelated; }
  #boot {
    position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
    color: #3a9ef5; font-family: 'Courier New', monospace; font-size: 18px; letter-spacing: 2px;
  }
</style>
</head>
<body>
<div id="app"><div id="boot">LOADING...</div></div>
<noscript><p style="color:#f2f4f8;text-align:center;font-family:monospace">Game ini membutuhkan JavaScript.</p></noscript>
<script>
${js}
</script>
</body>
</html>
`;

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, html);
console.log(`OK: ${outPath} (${(html.length / 1024 / 1024).toFixed(2)} MB)`);
