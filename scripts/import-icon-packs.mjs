// Imports the curated TTRPG LEGACY icon packs into the remote icon store.
//
// Usage:
//   node scripts/import-icon-packs.mjs [--source C:\path\to\zips]
//
// The script reads the downloaded ZIP packs, writes optimised 192x192 PNGs to
// supabase/seed/item-icons, and generates the catalogue migration and manifest.
// It is a development tool; the committed seed and migration are what the app
// and Supabase actually use.

import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import AdmZip from 'adm-zip';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const seedRoot = join(root, 'supabase', 'seed', 'item-icons');
const migrationPath = join(root, 'supabase', 'migrations', '20261210140000_icon_catalog_expand.sql');
const manifestPath = join(seedRoot, 'manifest.json');
const credit = 'Ddant1100 — TTRPG LEGACY';

const sourceArgIndex = process.argv.indexOf('--source');
const sourceDir = sourceArgIndex >= 0 ? resolve(process.argv[sourceArgIndex + 1]) : 'C:\\Users\\max\\Downloads';

const plans = [
  {
    id: 'legacy-runes',
    folder: 'runes',
    label: 'Runen & Symbole',
    version: 2,
    sortOrder: 1,
    match: [/runes.*\.zip$/i],
    tags: ['runes', 'rune', 'symbols', 'zeichen'],
    group: (name) => (/viking_runes/i.test(name) ? 'runes' : /coins/i.test(name) ? 'coins' : 'symbols'),
  },
  {
    id: 'legacy-weapons-extra',
    folder: 'weapons-extra',
    label: 'Weitere Waffen',
    version: 3,
    sortOrder: 2,
    match: [/too_many_weapon.*\.zip$/i],
    tags: ['weapons', 'weapon', 'waffe'],
    group: () => 'weaponsExtra',
  },
  {
    id: 'legacy-swords',
    folder: 'legacy-swords',
    label: 'Schwerter',
    version: 1,
    sortOrder: 3,
    match: [/legacy_swords_1\.0\.zip$/i],
    tags: ['swords', 'sword', 'schwert'],
    group: () => 'swords',
  },
  {
    id: 'legacy-axes',
    folder: 'legacy-axes',
    label: 'Äxte',
    version: 1,
    sortOrder: 4,
    match: [/legacy_axes_1\.0\.zip$/i],
    tags: ['axes', 'axe', 'axt'],
    group: () => 'axes',
  },
  {
    id: 'legacy-bows',
    folder: 'legacy-bows',
    label: 'Bögen',
    version: 1,
    sortOrder: 5,
    match: [/legacy_bows_1\.0\.zip$/i],
    tags: ['bows', 'bow', 'bogen'],
    group: () => 'bows',
  },
  {
    id: 'legacy-maces',
    folder: 'legacy-maces',
    label: 'Streitkolben',
    version: 1,
    sortOrder: 6,
    match: [/maces_and_clubs.*\.zip$/i],
    tags: ['maces', 'mace', 'streitkolben'],
    group: () => 'maces',
  },
  {
    id: 'legacy-staves',
    folder: 'legacy-staves',
    label: 'Stäbe & Zepter',
    version: 1,
    sortOrder: 7,
    match: [/magic_staff.*\.zip$/i],
    tags: ['staves', 'staff', 'stab', 'zepter'],
    group: () => 'staves',
  },
  {
    id: 'legacy-shields',
    folder: 'legacy-shields',
    label: 'Schilde',
    version: 1,
    sortOrder: 8,
    match: [/shield_1\.0\.zip$/i],
    tags: ['shields', 'shield', 'schild'],
    group: () => 'shields',
  },
  {
    id: 'legacy-tools',
    folder: 'legacy-tools',
    label: 'Werkzeug & Handwerk',
    version: 1,
    sortOrder: 9,
    match: [/tools&craft.*\.zip$/i],
    tags: ['tools', 'tool', 'werkzeug', 'handwerk'],
    group: () => 'tools',
  },
  {
    id: 'legacy-potions',
    folder: 'legacy-potions',
    label: 'Tränke',
    version: 1,
    sortOrder: 10,
    match: [/potions_1\.0\.zip$/i],
    tags: ['potions', 'potion', 'trank'],
    group: () => 'potions',
    select: (entry) => /(^|[\\/])Neutral[\\/]/i.test(entry),
  },
  {
    id: 'legacy-foods',
    folder: 'legacy-foods',
    label: 'Nahrung',
    version: 1,
    sortOrder: 11,
    match: [/legacy_foods_1\.0\.zip$/i],
    tags: ['foods', 'food', 'nahrung'],
    group: () => 'foods',
  },
  {
    id: 'legacy-ingredients',
    folder: 'legacy-ingredients',
    label: 'Zutaten',
    version: 1,
    sortOrder: 12,
    match: [/foods&ingredients.*\.zip$/i],
    tags: ['ingredients', 'ingredient', 'zutat', 'nahrung'],
    group: () => 'foods',
  },
  {
    id: 'legacy-books',
    folder: 'legacy-books',
    label: 'Bücher & Karten',
    version: 1,
    sortOrder: 13,
    match: [/book_and_papers.*\.zip$/i],
    tags: ['books', 'book', 'buch', 'karte', 'papier'],
    group: () => 'books',
  },
  {
    id: 'legacy-gems',
    folder: 'legacy-gems',
    label: 'Edelsteine',
    version: 1,
    sortOrder: 14,
    match: [/gemstones_1\.1\.zip$/i],
    tags: ['gems', 'gem', 'edelstein'],
    group: () => 'gems',
  },
  {
    id: 'legacy-gemstones-ores',
    folder: 'legacy-gemstones-ores',
    label: 'Edelsteine & Erze',
    version: 1,
    sortOrder: 15,
    match: [/gemstone&ores.*\.zip$/i],
    tags: ['gems', 'ores', 'gem', 'ore', 'erz', 'edelstein'],
    group: (name) => (/^ore_/i.test(name) ? 'ores' : 'gems'),
  },
  {
    id: 'legacy-treasures',
    folder: 'legacy-treasures',
    label: 'Schätze & Loot',
    version: 1,
    sortOrder: 16,
    match: [/treasures_1\.0\.zip$/i, /treasures&loots.*\.zip$/i],
    tags: ['treasures', 'treasure', 'loot', 'schatz', 'beute'],
    group: () => 'treasures',
  },
  {
    id: 'legacy-rings',
    folder: 'legacy-rings',
    label: 'Ringe',
    version: 1,
    sortOrder: 17,
    match: [/rings_1\.0\.zip$/i],
    tags: ['rings', 'ring'],
    group: () => 'rings',
    select: (entry) => /_ring_base_\d+\.png$/i.test(entry),
  },
];

function prettyLabel(name) {
  return name
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function safeName(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function findZip(files, matchers) {
  return files.find((file) => matchers.some((matcher) => matcher.test(file)));
}

async function main() {
  const files = (await readdir(sourceDir)).filter((file) => extname(file).toLowerCase() === '.zip');
  const manifest = { generatedAt: new Date().toISOString(), credit, packs: [] };

  await rm(seedRoot, { recursive: true, force: true });
  await mkdir(seedRoot, { recursive: true });

  for (const plan of plans) {
    const matched = files.filter((file) => plan.match.some((matcher) => matcher.test(file)));
    if (matched.length === 0) {
      throw new Error(`No ZIP found for ${plan.id} in ${sourceDir}`);
    }

    const folder = join(seedRoot, plan.folder);
    await mkdir(folder, { recursive: true });

    const entries = [];
    for (const file of matched) {
      const zip = new AdmZip(join(sourceDir, file));
      for (const entry of zip.getEntries()) {
        if (entry.isDirectory || !/\.png$/i.test(entry.entryName)) {
          continue;
        }
        if (plan.select && !plan.select(entry.entryName)) {
          continue;
        }
        entries.push({ entry, source: file });
      }
    }

    entries.sort((left, right) => left.entry.entryName.localeCompare(right.entry.entryName));
    const icons = [];
    const used = new Set();

    for (const { entry } of entries) {
      const base = entry.entryName.split(/[\\/]/).pop().replace(/\.png$/i, '');
      const name = safeName(base);
      if (!name || used.has(name)) {
        continue;
      }
      used.add(name);

      const buffer = await sharp(entry.getData())
        .resize(192, 192, {
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png({ compressionLevel: 9 })
        .toBuffer();

      await writeFile(join(folder, `${name}.png`), buffer);

      const group = plan.group(base);
      icons.push({
        id: `${plan.folder}/${name}`,
        group,
        label: prettyLabel(base),
        tags: [...plan.tags, group],
        storagePath: `${plan.folder}/${name}.png`,
      });
    }

    manifest.packs.push({
      id: plan.id,
      folder: plan.folder,
      label: plan.label,
      version: plan.version,
      sortOrder: plan.sortOrder,
      icons,
    });

    console.log(`${plan.id}: ${icons.length} icons`);
  }

  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  const lines = [];
  lines.push('-- Generated by scripts/import-icon-packs.mjs — do not edit by hand.');
  lines.push('-- Expands the remote catalogue to the curated TTRPG LEGACY packs.');
  lines.push('');

  for (const pack of manifest.packs) {
    lines.push(
      `insert into public.item_icon_packs (id, label, version, sort_order, is_default) values (${sqlString(pack.id)}, ${sqlString(pack.label)}, ${pack.version}, ${pack.sortOrder}, false) on conflict (id) do update set label = excluded.label, version = excluded.version, sort_order = excluded.sort_order, updated_at = now();`,
    );
  }

  lines.push('');

  for (const pack of manifest.packs) {
    for (let index = 0; index < pack.icons.length; index += 100) {
      const chunk = pack.icons.slice(index, index + 100);
      lines.push('insert into public.item_icons (id, pack_id, group_id, label, tags, storage_path, credit, sort_order) values');
      lines.push(
        chunk
          .map((icon, offset) => {
            const array = `ARRAY[${icon.tags.map((tag) => sqlString(tag)).join(', ')}]::text[]`;
            return `  (${sqlString(icon.id)}, ${sqlString(pack.id)}, ${sqlString(icon.group)}, ${sqlString(icon.label)}, ${array}, ${sqlString(icon.storagePath)}, ${sqlString(credit)}, ${index + offset})`;
          })
          .join(',\n'),
      );
      lines.push('on conflict (id) do update set pack_id = excluded.pack_id, group_id = excluded.group_id, label = excluded.label, tags = excluded.tags, storage_path = excluded.storage_path, credit = excluded.credit, sort_order = excluded.sort_order;');
      lines.push('');
    }
  }

  await writeFile(migrationPath, `${lines.join('\n').trimEnd()}\n`, 'utf8');

  const total = manifest.packs.reduce((sum, pack) => sum + pack.icons.length, 0);
  const credits = [
    '# Item icon credits',
    '',
    'The remote icons come from the **TTRPG LEGACY** asset packs by',
    '[Ddant1100](https://ddant1100.itch.io).',
    '',
    'Used with permission of the packs\' licence:',
    '',
    '- Editing and use in commercial or non-commercial projects is allowed.',
    '- Use in NFT projects or AI image-generator projects is not allowed.',
    '- Credit: **Ddant1100** — https://ddant1100.itch.io',
    '',
    `Curated set: ${total} icons in ${manifest.packs.length} packs. The source files were`,
    'downscaled to 192 × 192 px for the app. The maximum variant floods (ring and',
    'potion colours) were reduced to the base models and the neutral potion set.',
    'Do not redistribute the icon files separately from the project.',
    '',
    '| Pack | Icons |',
    '|---|---|',
    ...manifest.packs.map((pack) => `| ${pack.label} | ${pack.icons.length} |`),
    '',
  ];
  await writeFile(join(seedRoot, 'CREDITS.md'), credits.join('\n'), 'utf8');

  console.log(`\n${total} icons in ${manifest.packs.length} packs.`);
  console.log(`Seed: ${seedRoot}`);
  console.log(`Migration: ${migrationPath}`);
}

await main();
