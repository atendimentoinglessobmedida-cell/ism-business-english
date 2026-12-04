/* Simulates an installed PWA (previous release) receiving this release: progress must survive and the new content must load.
   Usage: node scripts/pwa-update-simulation.cjs <old-dist> <new-dist> */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.ISM_PLAYWRIGHT_MODULE||'playwright');
const [oldDist,newDist]=process.argv.slice(2).map(p=>path.resolve(p));let current=oldDist;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.avif':'image/avif','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(current,p);if(!f.startsWith(current)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(res)});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});const ctx=await browser.newContext({serviceWorkers:'allow'});const page=await ctx.newPage();
 await page.goto(origin+'/index.html');await page.evaluate(()=>navigator.serviceWorker.register('sw.js'));
 await page.waitForFunction(()=>navigator.serviceWorker.controller||navigator.serviceWorker.ready.then(()=>true));await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const before=await page.evaluate(async()=>({keys:await caches.keys(),search:!!document.querySelector('script[src^="lesson-search.js"]')}));console.log('installed release caches:',before.keys.join(', '),'| has search script:',before.search);
 await page.evaluate(()=>{state.xp=321;state.lessons['1.1']='mastered';state.lessons['1.2']='mastered';state.lessonStars['1.1']=3;persistState()}); // write progress through the app itself
 current=newDist; // the new release is now published on the same origin
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();const w=r.installing||r.waiting;if(w&&w.state!=='activated'){await new Promise(res=>{const done=()=>{if(w.state==='installed'||w.state==='activated')res()};w.addEventListener('statechange',done);done()});}const waiting=r.waiting;if(waiting)waiting.postMessage({type:'SKIP_WAITING'});});
 await page.waitForFunction(async()=>(await caches.keys()).some(k=>k==='ism-business-v107'),null,{timeout:20000});
 await page.reload();await page.waitForSelector('#lessonSearchInput',{state:'attached',timeout:20000});
 const after=await page.evaluate(async()=>({keys:await caches.keys(),state:JSON.parse(localStorage.getItem('ismbe:v9')),cachedSearch:!!(await caches.match('lesson-search.js'))||!!(await caches.match(new URL('lesson-search.js',location.href)))}));
 assert.ok(after.keys.includes('ism-business-v107'),'new cache');assert.ok(!after.keys.includes('ism-business-v106'),'old cache removed');
 assert.equal(after.state.xp,321);assert.equal(after.state.lessons['1.2'],'mastered');assert.ok(after.cachedSearch,'search script precached');
 await page.goto(origin+'/index.html#lesson/1.6/learn');await page.reload();await page.waitForSelector('.vx-card');assert.equal(await page.$$eval('.vx-card',n=>n.length),9);
 console.log('PWA update simulation passed: caches',after.keys.join(', '),'| progress xp',after.state.xp,'| lesson 1.6 shows 9 enriched cards after update');
 await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
