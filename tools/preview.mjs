// Builds one HTML file that loads Phaser from a CDN, for sharing a playable preview.
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const out = await esbuild.build({ entryPoints: ['src/main.ts'], bundle: true, minify: true, format: 'iife', write: false,
  define: { __PREVIEW__: 'true' }, external: ['firebase/*', '../net/firebase-signal'], plugins: [{ name: 'phaser-global', setup(b) {
    b.onResolve({ filter: /^phaser$/ }, () => ({ path: 'phaser', namespace: 'g' }));
    b.onLoad({ filter: /.*/, namespace: 'g' }, () => ({ contents: 'module.exports = window.Phaser' }));
  } }] });
const js = out.outputFiles[0].text;
const html = readFileSync('index.html', 'utf8').replace('<script type="module" src="/src/main.ts"></script>',
  () => `<script src="https://cdnjs.cloudflare.com/ajax/libs/phaser/3.90.0/phaser.min.js"></script><script>${js}</script>`);
mkdirSync('dist-preview', { recursive: true });
writeFileSync('dist-preview/blockfire.html', html);
