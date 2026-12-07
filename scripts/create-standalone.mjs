import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(scriptDir, '../dist');
const htmlPath = path.join(distDir, 'index.html');
let html = await readFile(htmlPath, 'utf8');

const assetPath = (url) => path.join(distDir, decodeURIComponent(url.replace(/^\.\//, '')));

const stylesheetTags = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/gi)];
for (const [tag] of stylesheetTags) {
  const href = tag.match(/\bhref="([^"]+)"/i)?.[1];
  if (!href) throw new Error(`Stylesheet link has no href: ${tag}`);
  const css = (await readFile(assetPath(href), 'utf8')).replace(/<\/style/gi, '<\\/style');
  html = html.replace(tag, () => `<style>${css}</style>`);
}

const scriptTags = [...html.matchAll(/<script\b[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/gi)];
if (scriptTags.length !== 1) throw new Error(`Expected one bundled game script, found ${scriptTags.length}`);
const [scriptTag, scriptUrl] = scriptTags[0];
let javascript = await readFile(assetPath(scriptUrl), 'utf8');
for (const asset of ['hero-sheet.svg', 'forest-flora.svg', 'temple-floor.svg']) {
  const svg = await readFile(assetPath(`assets/${asset}`), 'utf8');
  const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  javascript = javascript.replaceAll(`assets/${asset}`, dataUri);
}
javascript = javascript.replace(/<\/script/gi, '<\\/script');
html = html.replace(scriptTag, () => `<script type="module">${javascript}</script>`);
html = html.replace(/<link\b[^>]*rel="modulepreload"[^>]*>/gi, '');

const standalonePath = path.join(distDir, 'forest-temple.html');
await writeFile(standalonePath, html, 'utf8');
console.log(`Created ${standalonePath}`);
