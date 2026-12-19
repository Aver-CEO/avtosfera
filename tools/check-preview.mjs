// node tools/check-preview.mjs проверяет только временные копии страниц.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avtosfera-preview-'));
const pages = ['index.html', 'privacy.html', 'consent.html', '404.html'];
const source = fs.readFileSync(path.join(root, 'data.js'), 'utf8');
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
const run = changes => {
  fs.writeFileSync(path.join(dir, 'data.js'), source + '\nObject.assign(window.SITE,' + JSON.stringify(changes) + ');');
  return spawnSync(process.execPath, ['tools/sync.mjs'], { cwd: dir, encoding: 'utf8' });
};

try {
  for (const f of [...pages, 'tools/sync.mjs', 'js/render.js', 'robots.txt']) {
    const target = path.join(dir, f);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(root, f), target);
  }
  // Непубликуемые маркеры, не реквизиты клиента.
  const markers = { owner: 'TEST<OWNER>', inn: 'TEST_INN', operatorAddress: 'TEST&ADDRESS', email: 'test@example.invalid' };
  const initial = [...pages, 'robots.txt'].map(read);
  for (const field of [...Object.keys(markers), 'site', 'hours']) {
    const result = run({ ...markers, preview: false, [field]: '   ' });
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes(field));
    assert.deepEqual([...pages, 'robots.txt'].map(read), initial);
    assert.ok(!fs.existsSync(path.join(dir, 'sitemap.xml')));
  }
  for (const bad of [{ preview: null }, { site: 'https://example.invalid/"' }, { phone: { tel: 'invalid' } }]) {
    assert.notEqual(run(bad).status, 0);
    assert.deepEqual([...pages, 'robots.txt'].map(read), initial);
  }
  assert.equal(run({ ...markers, preview: true }).status, 0);
  for (const f of pages.slice(0, 3)) {
    const html = read(f);
    for (const value of ['TEST&lt;OWNER&gt;', 'TEST_INN', 'TEST&amp;ADDRESS', markers.email]) assert.ok(html.includes(value), f);
    assert.ok(!html.includes('TEST<OWNER>') && !html.includes('ОГРНИП'));
    assert.ok(html.includes('name="robots" content="noindex"'));
    if (f !== 'index.html') assert.ok(html.includes('Проект документа'));
  }
  console.log('PASS: проверка режима, реквизитов и экранирования');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
