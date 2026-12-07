/**
 * Smoke-tests the production PWA build: manifest, service worker, and an
 * offline reload of the app shell. Run `npm run test:pwa` (builds first).
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const root = resolve('www');
const port = 4300;
const base = `http://localhost:${port}`;
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url ?? '/', base).pathname);
  const file = normalize(join(root, pathname === '/' ? 'index.html' : pathname));
  if (!file.startsWith(root)) {
    response.writeHead(403).end();
    return;
  }

  try {
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    // SPA fallback for client-side routes.
    try {
      const body = await readFile(join(root, 'index.html'));
      response.writeHead(200, { 'content-type': mime['.html'] });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  }
});

await new Promise((resolveListen) => server.listen(port, resolveListen));

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
let failed = false;

function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` (${detail})` : ''}`);
  if (!ok) failed = true;
}

try {
  await page.goto(base, { waitUntil: 'networkidle' });

  const manifestHref = await page.getAttribute('link[rel="manifest"]', 'href');
  const manifest = await page.request.get(`${base}/${manifestHref}`);
  const manifestJson = await manifest.json();
  check('manifest is linked and served', manifest.ok() && manifestJson.name === 'TableTrack');
  check(
    'manifest has 192 and 512 icons',
    manifestJson.icons.some((icon) => icon.sizes === '192x192') &&
      manifestJson.icons.some((icon) => icon.sizes === '512x512'),
  );

  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    await navigator.serviceWorker.ready;
    return Boolean(await navigator.serviceWorker.getRegistration());
  });
  check('service worker registers', swReady);

  await page.reload({ waitUntil: 'networkidle' });
  const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
  check('page is controlled by the service worker', controlled);

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('ion-app', { timeout: 10_000 });
  const title = await page.title();
  const shell = await page.locator('app-root').evaluate((element) => element.childElementCount > 0);
  check('offline reload serves the app shell', title === 'TableTrack' && shell);

  await context.setOffline(false);
  const health = await page.request.get(`${base}/manifest.webmanifest`);
  check('network is restored', health.ok());
} catch (error) {
  failed = true;
  console.error(error);
} finally {
  await browser.close();
  server.close();
}

process.exit(failed ? 1 : 0);
