// Imports the TTRPG LEGACY armor pack into the bundled base icon set.
//
// Usage:
//   node scripts/import-armor-icons.mjs [--source C:\path\to\ttrpg_legacy_armor_1.0.zip]

import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import AdmZip from 'adm-zip';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'src', 'assets', 'item-icons', 'armor');
const sourceIndex = process.argv.indexOf('--source');
const source =
  sourceIndex >= 0
    ? resolve(process.argv[sourceIndex + 1])
    : 'C:\\Users\\max\\Downloads\\ttrpg_legacy_armor_1.0.zip';

const zip = new AdmZip(source);
const icons = zip
  .getEntries()
  .filter((entry) => !entry.isDirectory && extname(entry.entryName).toLowerCase() === '.png');

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });

const written = [];

for (const entry of icons) {
  const base = entry.entryName.split(/[\\/]/).pop().replace(/\.png$/i, '');
  const name = base
    .toLowerCase()
    .replace(/^([a-z]+)gear_(\d+)$/, '$1_$2')
    .replace(/[^a-z0-9._-]+/g, '_');

  const buffer = await sharp(entry.getData())
    .resize(192, 192, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png({ compressionLevel: 9 })
    .toBuffer();

  await writeFile(join(target, `${name}.png`), buffer);
  written.push(name);
}

written.sort();
console.log(`Imported ${written.length} armor icons into ${target}`);
