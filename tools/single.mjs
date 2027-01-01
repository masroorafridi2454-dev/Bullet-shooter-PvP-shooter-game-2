// The whole game, including Firebase, in one index.html: easy to upload to GitHub from a phone.
import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const out = await esbuild.build({ entryPoints: ['src/main.ts'], bundle: true, minify: true, format: 'iife', write: false, define: { 'process.env.NODE_ENV': '"production"' } });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = readFileSync('index.html', 'utf8').replace('<script type="module" src="/src/main.ts"></script>', () => `<script>${js}</script>`);
mkdirSync('dist-single', { recursive: true });
writeFileSync('dist-single/index.html', html);
// Installable app files, flat so they are easy to upload.
for (const f of ['manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png']) writeFileSync(`dist-single/${f}`, readFileSync(`pwa/${f}`));
