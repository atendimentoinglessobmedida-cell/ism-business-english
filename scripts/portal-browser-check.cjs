const assert = require('node:assert/strict');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { chromium } = require(process.env.ISM_PLAYWRIGHT_MODULE || 'playwright');

const port = process.env.ISM_PORTAL_QA_PORT || '4189';
const portal = 'http://127.0.0.1:' + port + '/portal-ism.html';
const course = 'https://youngenglish.vercel.app/';
const courses = [
  'https://ism-business-english.vercel.app/',
  course,
  'https://ism-easy-english.equipesonar.chatgpt.site/',
  'https://ingles-sob-medida-viagem.equipesonar.chatgpt.site/',
];

async function verify(browser, width) {
  const context = await browser.newContext({ viewport: { width, height: 850 }, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    await page.route(course, route => route.fulfill({ body: 'Curso de teste' }));
    await page.goto(portal);

    const cards = page.locator('#cursos .course');
    assert.deepEqual(await cards.locator('a').evaluateAll(links => links.map(link => link.href)), courses);
    const resume = page.getByRole('link', { name: 'Continuar de onde parei' });
    assert.equal(await resume.count(), 0);
    const search = page.getByRole('searchbox', { name: 'Buscar curso' });
    await search.fill('aerópórtos');
    assert.equal(await cards.locator('visible=true').count(), 1);
    assert.equal(await cards.locator('visible=true').locator('a').getAttribute('href'), courses[3]);
    await search.fill('zxcv');
    assert.equal(await page.getByRole('status').textContent(), 'Nenhum curso encontrado.');
    await search.fill('');
    assert.equal(await cards.locator('visible=true').count(), 4);

    await cards.filter({ hasText: 'Young English' }).locator('a').press('Enter');
    await page.waitForURL(course);
    await page.goto(portal);
    assert.equal(await resume.getAttribute('href'), course);
    await page.evaluate(() => localStorage.setItem('ism-portal:last-course:v1', 'https://example.invalid/'));
    await page.reload();
    assert.equal(await resume.count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(failures, []);
    console.log(width + ' px: links, busca, teclado, retomada e rejeição de endereço desconhecido');
  } finally {
    await context.close();
  }
}

async function main() {
  const server = spawn(process.execPath, ['scripts/serve-static.mjs', '--dist'], {
    env: { ...process.env, PORT: port },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  let browser;
  try {
    await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(([code]) => { throw Error('Servidor encerrou com código ' + code); }),
    ]);
    browser = await chromium.launch({ executablePath: process.env.ISM_CHROMIUM_PATH });
    for (const width of [360, 390, 768]) await verify(browser, width);
  } finally {
    await browser?.close();
    server.kill();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
