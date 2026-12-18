import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'out');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(root);

test('no browser module imports escape the out/ web root', () => {
  for (const f of files.filter((x) => x.endsWith('.js'))) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?:import\s[^'"]*|import\()\s*['"](\.\.?\/[^'"]+)['"]/g)) {
      const target = resolve(dirname(f), m[1]);
      assert.ok(target.startsWith(root + '/') || target === root, `${f} imports ${m[1]} which is outside out/ and will not deploy`);
      assert.ok(existsSync(target), `${f} imports missing file ${m[1]}`);
    }
  }
});

test('every local src/href in HTML pages resolves to a deployed file', () => {
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    const html = readFileSync(f, 'utf8');
    for (const m of html.matchAll(/(?:src|href)="([^"#?][^"]*)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(m[1])) continue;
      const target = resolve(dirname(f), m[1]);
      const isPage = !/\.[a-z0-9]+$/i.test(m[1]);
      assert.ok(existsSync(target) || (isPage && existsSync(target + '.html')), `${f} links to missing ${m[1]}`);
    }
  }
});

test('every element selected by id in page scripts exists in the matching page', () => {
  const pairs = [['analyze.js', 'analyze.html'], ['void-companion.js', 'analyze.html'], ['cinema.js', 'cinema.html'], ['app.js', 'index.html']];
  for (const [js, html] of pairs) {
    const src = readFileSync(join(root, js), 'utf8');
    const page = readFileSync(join(root, html), 'utf8');
    const ids = new Set([...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    const used = new Set([...src.matchAll(/\$\('#([A-Za-z0-9_-]+)'\)|querySelector(?:All)?\('#([A-Za-z0-9_-]+)'\)|getElementById\('([A-Za-z0-9_-]+)'\)/g)].map((m) => m[1] || m[2] || m[3]));
    for (const id of used) assert.ok(ids.has(id), `${js} selects #${id} but ${html} has no such id`);
  }
});

test('the VOID model is deployed and stays web-sized', () => {
  const model = join(root, 'models', 'void.glb');
  assert.ok(existsSync(model), 'out/models/void.glb is missing');
  assert.ok(statSync(model).size < 2 * 1024 * 1024, 'VOID model is over 2 MB; re-run the glTF optimisation');
});

test('every page loads the shared motion module and the import map before the companion', () => {
  const analyze = readFileSync(join(root, 'analyze.html'), 'utf8');
  assert.ok(analyze.indexOf('importmap') < analyze.indexOf('void-companion.js'), 'import map must precede the companion script');
  for (const page of ['index.html', 'analyze.html', 'cinema.html']) {
    assert.ok(readFileSync(join(root, page), 'utf8').includes('motion.js'), `${page} does not load motion.js`);
  }
});
