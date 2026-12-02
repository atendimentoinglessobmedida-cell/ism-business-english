import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const sources = ['ism-course-content', 'ism-phase3-content', 'ism-phase4-content'];
function readHandler(name, fetch) {
  const source = fs.readFileSync(new URL('../supabase/functions/' + name + '/index.ts', import.meta.url), 'utf8');
  let handle;
  vm.runInNewContext(source, { URL, Response, fetch, Deno: { serve: callback => { handle = callback; } } });
  return handle;
}

export async function coreCatalog() {
  const handlers = new Map(sources.map(name => [name, readHandler(name)]));
  const v2 = readHandler('ism-course-content-v2', url => {
    const request = new Request(url);
    const name = new URL(url).pathname.split('/').at(-1);
    assert(handlers.has(name), 'Unexpected upstream function: ' + name);
    return handlers.get(name)(request);
  });
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const counts = JSON.parse(html.match(/COUNTS=(\{[^}]+\})/)[1].replace(/(\d+):/g, '"$1":'));
  const catalog = [];
  for (const [id, count] of Object.entries(counts)) {
    const response = await v2(new Request('https://example.test/?module=' + id));
    assert.equal(response.status, 200, 'Module ' + id);
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
    const payload = await response.json();
    assert.equal(payload.ok, true);
    assert.equal(String(payload.data.id), id);
    assert.deepEqual(payload.data.lessons.map(lesson => lesson.id),
      Array.from({ length: count }, (_, index) => id + '.' + (index + 1)));
    assert(payload.data.lessons.every(lesson => lesson.title && lesson.objective && lesson.context));
    catalog.push(payload);
  }
  assert.equal(catalog.length, 12);
  assert.equal(catalog.reduce((sum, entry) => sum + entry.data.lessons.length, 0), 98);
  return catalog;
}

export async function writeCoreCatalog(output) {
  const catalog = await coreCatalog();
  const directory = path.join(output, 'assets', 'core-catalog');
  fs.mkdirSync(directory, { recursive: true });
  for (const entry of catalog) {
    fs.writeFileSync(path.join(directory, entry.data.id + '.json'),
      JSON.stringify({ ...entry, source: 'contingency' }) + '\n');
  }
}
