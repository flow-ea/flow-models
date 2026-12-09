// Checks every model in models/ against schema/metamodel.schema.json, then the rules about names
// that the schema cannot express (see "Rules the schema cannot express" in the format's documentation).
// Flow checks more when a file is imported; this catches the common mistakes before review.
import Ajv from 'ajv';
import { parse } from 'yaml';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { INDEX_FILE, SUMMARY_MAX, indexText, readmeParts } from './index.mjs';

const schema = JSON.parse(readFileSync('schema/metamodel.schema.json', 'utf8'));
const check = new Ajv({ allErrors: true, strict: false }).compile(schema);
let failed = false;
const fail = (model, message) => { failed = true; console.error(`${model}: ${message}`); };

for (const dir of readdirSync('models', { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const model = dir.name;
  const files = ['model.yaml', 'model.json'].filter((f) => existsSync(join('models', model, f)));
  if (files.length !== 1) { fail(model, 'needs exactly one model.yaml or model.json'); continue; }
  if (!existsSync(join('models', model, 'README.md'))) fail(model, 'needs a README.md');
  else {
    // Flow lists models by the README's title and first paragraph, so both must be there and the summary short.
    const { title, summary } = readmeParts(readFileSync(join('models', model, 'README.md'), 'utf8'));
    if (!title) fail(model, 'README.md needs a "# Title" heading');
    if (!summary) fail(model, 'README.md needs a paragraph after its title, which Flow shows as the summary');
    else if (summary.length > SUMMARY_MAX) fail(model, `README.md's first paragraph is Flow's summary, and must be at most ${SUMMARY_MAX} characters (it is ${summary.length})`);
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(model)) fail(model, 'folder names are lower case words joined by hyphens');

  let doc;
  try { doc = parse(readFileSync(join('models', model, files[0]), 'utf8')); } catch (e) { fail(model, `cannot be read: ${e.message}`); continue; }
  if (!check(doc)) { for (const e of check.errors) fail(model, `${e.instancePath || '/'} ${e.message}`); continue; }

  const types = new Map();
  for (const t of doc.objectTypes ?? []) {
    if (types.has(t.name)) fail(model, `two object types are named "${t.name}"`);
    types.set(t.name, t);
  }
  const root = doc.root?.name;
  if (root && types.has(root)) fail(model, `the root's name "${root}" is also an object type's`);
  const isType = (n) => types.has(n);
  const isEnd = (n) => isType(n) || (root !== undefined && n === root);

  for (const t of types.values()) {
    if (t.parent && !isType(t.parent)) fail(model, `"${t.name}" has parent "${t.parent}", which is not defined`);
    for (const a of t.attributes ?? []) {
      if (a.targetType && !isType(a.targetType)) fail(model, `attribute "${t.name}.${a.name}" refers to "${a.targetType}", which is not defined`);
    }
    for (const end of ['provider', 'consumer']) {
      const n = t.connector?.[end];
      if (n && !(doc.relationshipTypes ?? []).some((r) => r.name === n)) fail(model, `connector "${t.name}" names ${end} "${n}", which is not a relationship type`);
    }
    const seen = new Set(), loop = [];
    for (let at = t; at?.parent; at = types.get(at.parent)) {
      if (seen.has(at.name)) { loop.push(at.name); break; }
      seen.add(at.name);
    }
    if (loop.length) fail(model, `the parents of "${t.name}" form a loop`);
  }

  const rels = new Set();
  for (const r of doc.relationshipTypes ?? []) {
    for (const end of ['source', 'target']) if (!isEnd(r[end])) fail(model, `relationship type "${r.name}" has ${end} "${r[end]}", which is not defined`);
    const key = `${r.name}\u0000${r.source}\u0000${r.target}`;
    if (rels.has(key)) fail(model, `two relationship types "${r.name}" join "${r.source}" to "${r.target}"`);
    rels.add(key);
  }

  const diagrams = new Set();
  for (const d of doc.diagramTypes ?? []) {
    if (diagrams.has(d.name)) fail(model, `two diagram types are named "${d.name}"`);
    diagrams.add(d.name);
    for (const n of d.objectTypes ?? []) if (!isType(n)) fail(model, `diagram type "${d.name}" includes "${n}", which is not defined`);
  }
  if (!failed) console.log(`${model}: ok`);
}
// Flow reads index.json to list the models, so it must match them.
if (!existsSync(INDEX_FILE) || readFileSync(INDEX_FILE, 'utf8') !== indexText()) {
  failed = true;
  console.error(`${INDEX_FILE} is out of date. Run npm run index and commit it`);
} else console.log(`${INDEX_FILE}: ok`);
process.exit(failed ? 1 : 0);
