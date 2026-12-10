/**
 * Builds the submission PDF from docs/06-submission.md and a handout PDF from
 * docs/presentation.html. Run `npm run docs:pdf`.
 */
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const docsDir = resolve('docs');

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

function inline(value) {
  const code = [];
  let text = value.replace(/`([^`]+)`/g, (_, content) => {
    code.push(`<code>${escapeHtml(content)}</code>`);
    return `\u0000${code.length - 1}\u0000`;
  });

  text = escapeHtml(text);
  text = text.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (_, alt, src) => `<img src="${src}" alt="${alt}" />`,
  );
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  text = text.replace(/\u0000(\d+)\u0000/g, (_, index) => code[Number(index)]);
  return text;
}

function isBlockStart(line) {
  return (
    /^#{1,6}\s/.test(line) ||
    /^```/.test(line) ||
    /^---+$/.test(line) ||
    /^>\s/.test(line) ||
    /^[-*]\s/.test(line) ||
    /^\d+\.\s/.test(line) ||
    /^<img\b/.test(line) ||
    isTableStart(line)
  );
}

function isTableStart(line) {
  return /^\|.+\|\s*$/.test(line);
}

function isTableDivider(line) {
  return /^\|?[\s:|-]+\|?\s*$/.test(line) && /-/.test(line);
}

function splitRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const output = [];
  let index = 0;
  let firstH1 = true;
  let firstRule = false;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (line.startsWith('```')) {
      const language = line.slice(3).trim();
      const code = [];
      index += 1;
      while (index < lines.length && !lines[index].startsWith('```')) {
        code.push(lines[index]);
        index += 1;
      }
      index += 1;
      output.push(
        `<pre><code${language ? ` class="language-${language}"` : ''}>${escapeHtml(code.join('\n'))}</code></pre>`,
      );
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      const className = level === 1 && firstH1 ? ' class="cover-title"' : '';
      if (level === 1) firstH1 = false;
      output.push(`<h${level} id="${slug(text)}"${className}>${inline(text)}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^---+$/.test(line)) {
      output.push(firstRule ? '<hr class="cover-break" />' : '<hr />');
      firstRule = false;
      index += 1;
      continue;
    }

    if (line.startsWith('> ')) {
      const quote = [];
      while (index < lines.length && lines[index].startsWith('> ')) {
        quote.push(lines[index].slice(2));
        index += 1;
      }
      output.push(`<blockquote>${inline(quote.join(' '))}</blockquote>`);
      continue;
    }

    if (isTableStart(line) && isTableDivider(lines[index + 1] ?? '')) {
      const header = splitRow(line);
      index += 2;
      const rows = [];
      while (index < lines.length && isTableStart(lines[index])) {
        rows.push(splitRow(lines[index]));
        index += 1;
      }
      output.push('<table><thead><tr>');
      output.push(header.map((cell) => `<th>${inline(cell)}</th>`).join(''));
      output.push('</tr></thead><tbody>');
      for (const row of rows) {
        output.push('<tr>');
        output.push(row.map((cell) => `<td>${inline(cell)}</td>`).join(''));
        output.push('</tr>');
      }
      output.push('</tbody></table>');
      continue;
    }

    if (/^[-*]\s/.test(line)) {
      const items = [];
      while (index < lines.length && /^[-*]\s/.test(lines[index])) {
        let item = lines[index].replace(/^[-*]\s+/, '');
        index += 1;
        const continuation = [];
        while (
          index < lines.length &&
          lines[index].trim() &&
          !/^[-*]\s/.test(lines[index]) &&
          !/^\d+\.\s/.test(lines[index]) &&
          !isBlockStart(lines[index])
        ) {
          continuation.push(lines[index].trim());
          index += 1;
        }
        if (continuation.length) {
          item += ` ${continuation.join(' ')}`;
        }
        const check = item.match(/^\[([ x])\]\s+(.*)$/);
        if (check) {
          items.push(
            `<li><span class="check">${check[1] === 'x' ? '✓' : '○'}</span> ${inline(check[2])}</li>`,
          );
        } else {
          items.push(`<li>${inline(item)}</li>`);
        }
      }
      output.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s/.test(line)) {
      const items = [];
      while (index < lines.length && /^\d+\.\s/.test(lines[index])) {
        let item = lines[index].replace(/^\d+\.\s+/, '');
        index += 1;
        const continuation = [];
        while (
          index < lines.length &&
          lines[index].trim() &&
          !/^\d+\.\s/.test(lines[index]) &&
          !/^[-*]\s/.test(lines[index]) &&
          !isBlockStart(lines[index])
        ) {
          continuation.push(lines[index].trim());
          index += 1;
        }
        if (continuation.length) {
          item += ` ${continuation.join(' ')}`;
        }
        items.push(`<li>${inline(item)}</li>`);
      }
      output.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    if (/^<img\b/.test(line)) {
      output.push(`<div class="shot">${line}</div>`);
      index += 1;
      continue;
    }

    const paragraph = [];
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    output.push(`<p>${inline(paragraph.join(' '))}</p>`);
  }

  return output.join('\n');
}

const CSS = `
  @page { size: A4; margin: 20mm 18mm 18mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    margin: 0;
    color: #201c14;
    font-family: 'Segoe UI', Arial, sans-serif;
    font-size: 10.2pt;
    line-height: 1.48;
  }
  h1, h2, h3 { font-family: Georgia, 'Times New Roman', serif; color: #5d4512; break-after: avoid; }
  h1 { margin: 0 0 7mm; padding-bottom: 4mm; border-bottom: 2px solid #c9a24a; font-size: 27pt; line-height: 1.12; }
  h1.cover-title { font-size: 32pt; }
  h2 { margin: 9mm 0 3.5mm; padding-bottom: 1.5mm; border-bottom: 1px solid #ddceb0; font-size: 17pt; }
  h3 { margin: 6mm 0 2mm; font-size: 12.5pt; }
  p { margin: 0 0 3.2mm; }
  strong { color: #3e2f10; }
  a { color: #7a5a12; text-decoration: none; }
  ul, ol { margin: 0 0 4mm 5mm; padding-left: 5mm; }
  li { margin-bottom: 1.4mm; }
  li::marker { color: #a37b24; }
  code { padding: 0.3mm 1mm; border-radius: 1mm; background: #f2ecdf; font-family: Consolas, 'Courier New', monospace; font-size: 8.8pt; }
  pre { margin: 3mm 0 5mm; padding: 3mm 4mm; border-left: 3px solid #c9a24a; background: #f7f3ea; white-space: pre-wrap; font-size: 8.5pt; line-height: 1.4; }
  pre code { padding: 0; background: none; font-size: inherit; }
  table { width: 100%; margin: 3mm 0 6mm; border-collapse: collapse; font-size: 8.4pt; break-inside: auto; }
  th, td { padding: 1.6mm 2mm; border: 0.3mm solid #ddd4c1; vertical-align: top; text-align: left; }
  th { background: #f0e6d0; color: #4e3a0f; }
  tr { break-inside: avoid; }
  img { display: block; width: auto; max-width: 50mm; height: auto; margin: 2mm auto 5mm; border: 0.4mm solid #c9a24a; border-radius: 1.5mm; }
  .shot { text-align: center; break-inside: avoid; }
  hr { margin: 5mm 0; border: 0; border-top: 0.3mm solid #ddd4c1; }
  hr.cover-break { height: 0; margin: 0; border: 0; break-after: page; }
  blockquote { margin: 3mm 0 5mm; padding: 2mm 4mm; border-left: 3px solid #c9a24a; background: #faf7ef; color: #4e493e; }
  .check { color: #8a681a; font-weight: 700; }
  .cover-title { page-break-before: avoid; }
  h2 { page-break-after: avoid; }
  p, li { orphans: 3; widows: 3; }

  .cover {
    position: relative;
    min-height: 250mm;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    page-break-after: always;
  }
  .cover::before,
  .cover::after {
    content: '';
    position: absolute;
    border: 0.5mm solid rgba(201, 162, 74, 0.22);
    transform: rotate(45deg);
    pointer-events: none;
  }
  .cover::before { top: -55mm; right: -45mm; width: 135mm; height: 135mm; }
  .cover::after { top: -35mm; right: -25mm; width: 105mm; height: 105mm; border-color: rgba(201, 162, 74, 0.13); }
  .cover__header {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .cover__brand { display: flex; align-items: center; gap: 5mm; }
  .cover__monogram svg { display: block; width: 17mm; height: auto; }
  .cover__wordmark {
    color: #5d4512;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 11pt;
    letter-spacing: 0.28em;
    text-transform: uppercase;
  }
  .cover__module {
    color: #8a7a58;
    font-size: 8.5pt;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  .cover__main { position: relative; z-index: 1; margin-top: 58mm; }
  .cover__eyebrow {
    margin: 0 0 7mm;
    color: #a37b24;
    font-size: 9.5pt;
    font-weight: 700;
    letter-spacing: 0.28em;
    text-transform: uppercase;
  }
  .cover__title {
    margin: 0 0 6mm;
    padding: 0;
    border: 0;
    color: #211d16;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 50pt;
    line-height: 0.98;
  }
  .cover__subtitle {
    max-width: 135mm;
    margin: 0 0 10mm;
    color: #5d4512;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 17pt;
    line-height: 1.28;
  }
  .cover__lead {
    max-width: 108mm;
    margin: 0;
    color: #6f685b;
    font-size: 10.5pt;
    line-height: 1.55;
  }
  .cover__rule { width: 38mm; height: 1.2mm; margin: 0 0 8mm; background: #c9a24a; }
  .cover__footer {
    position: relative;
    z-index: 1;
    margin-top: auto;
    padding-top: 7mm;
    border-top: 0.3mm solid #d8c9a6;
  }
  .cover__meta {
    display: grid;
    grid-template-columns: 35mm 1fr;
    gap: 2.4mm 6mm;
    margin: 0;
    font-size: 9.2pt;
  }
  .cover__meta dt {
    color: #8a7a58;
    font-size: 7.6pt;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .cover__meta dd { margin: 0; color: #2a251b; }
`;

async function embedImages(html) {
  const sources = [...html.matchAll(/<img\b[^>]*src="([^"]+)"/g)].map((match) => match[1]);
  const unique = [...new Set(sources)];
  for (const source of unique) {
    if (source.startsWith('data:')) continue;
    const path = resolve(docsDir, source);
    const data = await readFile(path);
    const mime =
      extname(path).toLowerCase() === '.png'
        ? 'image/png'
        : extname(path).toLowerCase() === '.jpg' || extname(path).toLowerCase() === '.jpeg'
          ? 'image/jpeg'
          : 'application/octet-stream';
    html = html.replaceAll(source, `data:${mime};base64,${data.toString('base64')}`);
  }
  return html;
}

const markdown = (await readFile(resolve(docsDir, '06-submission.md'), 'utf8')).replace(/^\uFEFF/, '');
const contentStart = markdown.indexOf('\n---\n');
const contentMarkdown = contentStart >= 0 ? markdown.slice(contentStart + 5) : markdown;
const body = markdownToHtml(contentMarkdown);

const cover = `
<section class="cover">
  <header class="cover__header">
    <div class="cover__brand">
      <span class="cover__monogram" aria-hidden="true">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
          <defs>
            <linearGradient id="coverGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#f0d99a" />
              <stop offset="0.45" stop-color="#c9a24a" />
              <stop offset="1" stop-color="#86651f" />
            </linearGradient>
            <linearGradient id="coverGoldSoft" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stop-color="#86651f" />
              <stop offset="1" stop-color="#e6c87a" />
            </linearGradient>
          </defs>
          <g transform="rotate(45 512 512)">
            <rect x="235" y="235" width="554" height="554" rx="20" fill="none" stroke="url(#coverGold)" stroke-width="34" />
            <rect x="292" y="292" width="440" height="440" rx="12" fill="none" stroke="url(#coverGoldSoft)" stroke-opacity="0.55" stroke-width="9" />
          </g>
          <text x="512" y="694" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="466" font-weight="700" fill="url(#coverGold)">T</text>
        </svg>
      </span>
      <span class="cover__wordmark">TableTrack</span>
    </div>
    <span class="cover__module">ÜK 335 · Abschlussdokumentation</span>
  </header>

  <main class="cover__main">
    <p class="cover__eyebrow">Mobile Applikation mit Ionic</p>
    <p class="cover__title">TableTrack</p>
    <div class="cover__rule"></div>
    <p class="cover__subtitle">Charakter- und Gruppen-Tracker für Pen-and-Paper-Runden</p>
    <p class="cover__lead">
      HP, Inventar und gemeinsamer Spielstand — live zwischen den Geräten
      geteilt und offline weiter nutzbar.
    </p>
  </main>

  <footer class="cover__footer">
    <dl class="cover__meta">
      <dt>Autor</dt><dd>Maximilian Kenner</dd>
      <dt>Modul</dt><dd>ÜK 335 — Mobile Applikation mit dem Ionic-Framework realisieren</dd>
      <dt>Version / Stand</dt><dd>1.0.0 · 10.12.2026</dd>
      <dt>Repository</dt><dd>github.com/Maximilianus141/TableTracker</dd>
      <dt>Abgabe</dt><dd>PWA-Build · Android-Debug-APK · Dokumentation</dd>
    </dl>
  </footer>
</section>`;

const html = await embedImages(`<!doctype html>
<html lang="de"><head><meta charset="utf-8"><title>TableTrack — Abschlussdokumentation</title>
<style>${CSS}</style></head><body>${cover}${body}</body></html>`);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.pdf({
    path: resolve(docsDir, '06-submission.pdf'),
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate:
      '<div style="width:100%;padding:0 18mm;color:#8a7a58;font-family:Arial,sans-serif;font-size:8px;display:flex;justify-content:space-between;"><span>TableTrack — Abschlussdokumentation</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
    margin: { top: '20mm', bottom: '18mm', left: '18mm', right: '18mm' },
  });
  console.log('docs/06-submission.pdf');

  const deck = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await deck.goto(new URL(`file:///${resolve(docsDir, 'presentation.html').replaceAll('\\', '/')}`).href);
  await deck.addStyleTag({ content: '.nav { display: none !important; }' });
  await deck.evaluate(() => document.fonts.ready);

  const slideCount = await deck.locator('.slide').count();
  const screenshots = [];
  for (let index = 0; index < slideCount; index += 1) {
    await deck.evaluate((next) => window.show(next), index);
    await deck.waitForTimeout(320);
    screenshots.push((await deck.screenshot({ type: 'png' })).toString('base64'));
  }

  const deckHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: 338.67mm 190.5mm; margin: 0; }
    html, body { margin: 0; }
    img { display: block; width: 338.67mm; height: 190.5mm; object-fit: cover; break-after: page; }
    img:last-child { break-after: auto; }
  </style></head><body>${screenshots
    .map((image) => `<img src="data:image/png;base64,${image}" alt="" />`)
    .join('')}</body></html>`;

  const deckPdf = await browser.newPage();
  await deckPdf.setContent(deckHtml, { waitUntil: 'load' });
  await deckPdf.pdf({
    path: resolve(docsDir, '07-presentation.pdf'),
    width: '338.67mm',
    height: '190.5mm',
    printBackground: true,
    margin: { top: '0', right: '0', bottom: '0', left: '0' },
    preferCSSPageSize: true,
  });
  console.log('docs/07-presentation.pdf');
} finally {
  await browser.close();
}
