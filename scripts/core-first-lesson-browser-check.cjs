const assert = require('node:assert/strict');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const vm = require('node:vm');
const { chromium } = require(process.env.ISM_PLAYWRIGHT_MODULE || 'playwright');

let serve;
vm.runInNewContext(fs.readFileSync('supabase/functions/ism-course-content/index.ts', 'utf8'), {
  URL, Response, Deno: { serve: handler => { serve = handler; } },
});

async function moduleData(id) {
  return serve(new Request('https://example.test/?module=' + id)).json();
}

async function main() {
  const html = fs.readFileSync('index.html', 'utf8');
  const counts = JSON.parse(html.match(/COUNTS=(\{[^}]+\})/)[1].replace(/(\d+):/g, '"$1":'));
  for (let module = 1; module <= 6; module++) {
    const { data } = await moduleData(module);
    assert.deepEqual(data.lessons.map(lesson => lesson.id),
      Array.from({ length: counts[module] }, (_, index) => module + '.' + (index + 1)));
  }
  console.log('IDs confirmados nos 51 registros dos módulos 1–6 versionados localmente.');

  const server = spawn(process.execPath, ['scripts/serve-static.mjs', '--dist'], {
    env: { ...process.env, PORT: '4178' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  let browser;
  try {
    await new Promise((resolve, reject) => {
      server.stdout.once('data', resolve);
      server.once('error', reject);
      server.once('exit', code => reject(new Error('Servidor encerrou: ' + code)));
    });
    browser = await chromium.launch({ executablePath: process.env.ISM_CHROMIUM_PATH });
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
      let unavailable = true;
      let failedRequests = 0;
      const errors = [];
      page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.route('**/ism-course-content-v2?module=*', async route => {
        const id = Number(new URL(route.request().url()).searchParams.get('module'));
        if (unavailable) {
          failedRequests++;
          return route.fulfill({ status: 503, json: { ok: false } });
        }
        await route.fulfill({ json: await moduleData(id) });
      });
      await page.goto('http://127.0.0.1:4178/');
      const start = page.getByText('Começar primeira aula', { exact: true }).first();
      await start.press('Enter');
      await page.getByRole('alert').filter({ hasText: 'O servidor de lições está indisponível' }).waitFor();
      assert.equal(failedRequests, 2);
      assert(errors.some(message => message.includes('Falha ao abrir lição 1.1') && message.includes('HTTP 503')));
      await page.getByRole('button', { name: 'Voltar ao curso' }).press('Enter');
      await page.locator('#journey.on').waitFor();
      await page.goto('http://127.0.0.1:4178/index.html#lesson/1.1/0');
      await page.getByRole('button', { name: 'Tentar novamente' }).waitFor();
      unavailable = false;
      await page.getByRole('button', { name: 'Tentar novamente' }).press('Enter');
      await page.locator('#lessonBody h2').filter({ hasText: 'Professional Greetings & Introductions' }).waitFor();
      for (const screen of ['learn', 'listen', 'notice', 'practice']) {
        await page.locator('#lessonBody .lesson-next').press('Enter');
        await page.locator('#lessonBody .screen-' + screen).waitFor();
        assert((await page.locator('#lessonBody .lesson-screen').innerText()).trim().length > 50);
      }
      await page.goto('http://127.0.0.1:4178/index.html#lesson/2.1/0');
      await page.locator('#lessonBody h2').filter({ hasText: 'Common Meeting Types' }).waitFor();
      await page.close();
      console.log(width + ' px: abrir por teclado, erro, tentar novamente, etapas e outra lição.');
    }
  } finally {
    await browser?.close();
    server.kill();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
