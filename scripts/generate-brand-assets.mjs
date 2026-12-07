/**
 * Generates the TableTrack app icon, favicon, PWA icons and Android splash
 * screens from one SVG master. The splash pattern comes from
 * `docs/assets/splash-concept.svg`. Run `npm run assets:generate` after
 * changing the design.
 *
 * The script uses the Playwright Chromium install that is already part of the
 * dev dependencies, so no image tooling has to be installed.
 */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const splashSource = resolve(root, 'docs/assets/splash-concept.svg');
const splashBackground = await readFile(splashSource, 'utf8');

const GOLD_STOPS = `
  <stop offset="0" stop-color="#f0d99a"/>
  <stop offset="0.45" stop-color="#c9a24a"/>
  <stop offset="1" stop-color="#86651f"/>
`;

const emblem = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">${GOLD_STOPS}</linearGradient>
    <linearGradient id="goldSoft" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#86651f"/>
      <stop offset="1" stop-color="#e6c87a"/>
    </linearGradient>
  </defs>
  <g transform="rotate(45 512 512)">
    <rect x="235" y="235" width="554" height="554" rx="20"
      fill="none" stroke="url(#gold)" stroke-width="34"/>
    <rect x="292" y="292" width="440" height="440" rx="12"
      fill="none" stroke="url(#goldSoft)" stroke-opacity="0.55" stroke-width="9"/>
  </g>
  <text x="512" y="694" text-anchor="middle"
    font-family="Georgia, 'Times New Roman', serif" font-size="466" font-weight="700"
    fill="url(#gold)">T</text>
</svg>`;

const splashText = `
<div class="wordmark">TableTrack</div>
<div class="tagline">Charaktere &middot; Inventar &middot; W&uuml;rfel</div>`;

function iconPage({ round = false, transparent = false, scale = 0.84 }) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 100%; height: 100%; background: transparent; }
  .disc { position: absolute; inset: 0; display: grid; place-items: center;
    background: ${transparent ? 'transparent' : 'radial-gradient(circle at 50% 38%, #151a21 0%, #0a0c0f 68%, #07080b 100%)'};
    ${round ? 'border-radius: 50%;' : ''} }
  svg { width: ${scale * 100}%; height: ${scale * 100}%; display: block; }
</style></head><body><div class="disc">${emblem}</div></body></html>`;
}

function splashPage() {
  return `<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; }
  body { position: relative; display: grid; place-items: center;
    background: #06070a; font-family: Georgia, 'Times New Roman', serif; }
  .background { position: absolute; inset: 0; }
  .background svg { display: block; width: 100%; height: 100%; }
  .scrim { position: absolute; inset: 0;
    background: radial-gradient(circle at 50% 43%,
      rgba(6, 7, 10, 0.74) 0%, rgba(6, 7, 10, 0.4) 27%,
      rgba(6, 7, 10, 0) 56%); }
  .splash { position: relative; z-index: 1; display: flex; flex-direction: column;
    align-items: center; transform: translateY(-2vmin); }
  .emblem { width: 25vmin; height: 25vmin; }
  .wordmark { margin-top: 3.4vmin; padding-left: 0.32em; color: #d8b665;
    font-size: 4.4vmin; letter-spacing: 0.32em; text-transform: uppercase;
    text-shadow: 0 0 18px rgba(201, 162, 74, 0.25); }
  .tagline { margin-top: 1.6vmin; padding-left: 0.24em; color: #7f8792;
    font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
    font-size: 1.55vmin; font-weight: 600; letter-spacing: 0.24em;
    text-transform: uppercase; }
</style></head><body>
  <div class="background">${splashBackground}</div>
  <div class="scrim"></div>
  <div class="splash">
    <div class="emblem">${emblem}</div>
    ${splashText}
  </div>
</body></html>`;
}

async function render(page, html, width, height, path, { transparent = false } = {}) {
  const target = resolve(root, path);
  await mkdir(dirname(target), { recursive: true });
  await page.setViewportSize({ width, height });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: target, omitBackground: transparent });
  console.log(`${path} (${width}x${height})`);
}

const androidDensities = [
  { dir: 'mdpi', size: 48, foreground: 108 },
  { dir: 'hdpi', size: 72, foreground: 162 },
  { dir: 'xhdpi', size: 96, foreground: 216 },
  { dir: 'xxhdpi', size: 144, foreground: 324 },
  { dir: 'xxxhdpi', size: 192, foreground: 432 },
];

const splashSizes = {
  'drawable-port-mdpi': [320, 480],
  'drawable-port-hdpi': [480, 800],
  'drawable-port-xhdpi': [720, 1280],
  'drawable-port-xxhdpi': [960, 1600],
  'drawable-port-xxxhdpi': [1280, 1920],
  'drawable-land-mdpi': [480, 320],
  'drawable-land-hdpi': [800, 480],
  'drawable-land-xhdpi': [1280, 720],
  'drawable-land-xxhdpi': [1600, 960],
  'drawable-land-xxxhdpi': [1920, 1280],
  drawable: [480, 320],
};

// Keep the runtime splash assets in sync with the design source.
const brandingDir = resolve(root, 'src/assets/branding');
await mkdir(brandingDir, { recursive: true });
await copyFile(splashSource, resolve(brandingDir, 'splash-concept.svg'));
await writeFile(resolve(brandingDir, 'monogram.svg'), `${emblem}\n`);

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
const androidRes = 'android/app/src/main/res';

try {
  // Launcher icons (legacy + adaptive foreground).
  for (const { dir, size, foreground } of androidDensities) {
    await render(page, iconPage({ round: false }), size, size,
      `${androidRes}/mipmap-${dir}/ic_launcher.png`);
    await render(page, iconPage({ round: true }), size, size,
      `${androidRes}/mipmap-${dir}/ic_launcher_round.png`);
    await render(page, iconPage({ transparent: true, scale: 0.8 }), foreground, foreground,
      `${androidRes}/mipmap-${dir}/ic_launcher_foreground.png`, { transparent: true });
  }

  // Splash screens.
  for (const [dir, [width, height]] of Object.entries(splashSizes)) {
    await render(page, splashPage(), width, height, `${androidRes}/${dir}/splash.png`);
  }

  // Browser / PWA assets.
  await render(page, iconPage({ scale: 0.9 }), 64, 64, 'src/assets/icon/favicon.png');
  await render(page, iconPage({ scale: 0.9 }), 64, 64, 'public/favicon.png');
  await render(page, iconPage({ scale: 0.9 }), 180, 180, 'public/apple-touch-icon.png');
  await render(page, iconPage({ scale: 0.9 }), 192, 192, 'public/icons/icon-192.png');
  await render(page, iconPage({ scale: 0.9 }), 512, 512, 'public/icons/icon-512.png');
  await render(page, iconPage({ scale: 0.6 }), 192, 192, 'public/icons/maskable-192.png');
  await render(page, iconPage({ scale: 0.6 }), 512, 512, 'public/icons/maskable-512.png');
} finally {
  await browser.close();
}
