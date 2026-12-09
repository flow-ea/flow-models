// Builds index.json, the list of models that Flow offers to import straight from this repository.
// `npm run index` writes it, and `npm run validate` fails if it is out of date.
//
// Each model's title is its README's first heading, and its summary the README's first paragraph.
import { parse } from 'yaml';
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const INDEX_FILE = 'index.json';
export const SUMMARY_MAX = 200;

/** The title and the first paragraph of a README, or null for what is missing. */
export function readmeParts(text) {
  const lines = text.split(/\r?\n/);
  const heading = lines.findIndex((l) => /^# \S/.test(l));
  const title = heading === -1 ? null : lines[heading].slice(2).trim();
  const paragraph = [];
  for (const line of lines.slice(heading + 1)) {
    if (line.trim() === '') { if (paragraph.length) break; continue; }
    if (/^(#|\||-|\*|>|```|\d+\.)/.test(line.trim())) { if (paragraph.length) break; continue; }
    paragraph.push(line.trim());
  }
  return { title, summary: paragraph.length ? paragraph.join(' ') : null };
}

/** Every model folder that has one model file and a README, in name order. Problems are left to validate.mjs. */
export function buildIndex() {
  const models = [];
  const dirs = readdirSync('models', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const name of dirs) {
    const files = ['model.yaml', 'model.json'].filter((f) => existsSync(join('models', name, f)));
    if (files.length !== 1 || !existsSync(join('models', name, 'README.md'))) continue;
    let doc;
    try { doc = parse(readFileSync(join('models', name, files[0]), 'utf8')); } catch { continue; }
    const { title, summary } = readmeParts(readFileSync(join('models', name, 'README.md'), 'utf8'));
    models.push({
      name,
      title: title ?? name,
      summary: summary ?? '',
      file: `models/${name}/${files[0]}`,
      format: files[0].endsWith('.json') ? 'json' : 'yaml',
      readme: `models/${name}/README.md`,
      schemaVersion: doc?.schemaVersion ?? null,
      objectTypes: doc?.objectTypes?.length ?? 0,
      relationshipTypes: doc?.relationshipTypes?.length ?? 0,
      diagramTypes: doc?.diagramTypes?.length ?? 0,
    });
  }
  return { indexVersion: 1, models };
}

export const indexText = () => `${JSON.stringify(buildIndex(), null, 2)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(INDEX_FILE, indexText());
  console.log(`${INDEX_FILE}: ${buildIndex().models.length} models`);
}
