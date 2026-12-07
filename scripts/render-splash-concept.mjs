import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const svg = await readFile(resolve('docs/assets/splash-concept.svg'), 'utf8');
const targets = [
  { width: 2048, height: 2048, path: 'docs/assets/splash-concept.png' },
  { width: 1080, height: 1920, path: 'docs/assets/splash-concept-portrait.png' },
];

const browser = await chromium.launch();
try {
  for (const { width, height, path } of targets) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html><style>
      html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: #06070a; }
      svg { display: block; width: 100%; height: 100%; }
    </style>${svg}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path });
    await page.close();
    console.log(`${path} (${width}x${height})`);
  }
} finally {
  await browser.close();
}
