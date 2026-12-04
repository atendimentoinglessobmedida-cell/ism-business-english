/* Browser check for the vocabulary cards (lesson 1.6 and siblings) and the lesson search bar. Run after `npm run build`. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.ISM_PLAYWRIGHT_MODULE||'playwright');
const dist=path.resolve(__dirname,'..','dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.avif':'image/avif','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(dist,p);if(!f.startsWith(dist)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
const results=[];const ok=(name)=>{results.push(name);console.log('ok -',name)};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/index.html';
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});
 for(const [label,vp] of [['mobile',{width:390,height:844}],['desktop',{width:1280,height:800}]]){
  const ctx=await browser.newContext({viewport:vp});const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.addInitScript(()=>{window.__spoken=[];const real=window.speechSynthesis;const fake={speak:u=>{window.__spoken.push(u.text)},cancel(){},getVoices:()=>[],addEventListener(){},removeEventListener(){},speaking:false,pending:false,paused:false};try{Object.defineProperty(window,'speechSynthesis',{value:fake,configurable:true})}catch{}});
  // ---- lesson 1.6 cards
  await page.goto(base+'#lesson/1.6/learn');await page.waitForSelector('.vx-card');
  const cards=await page.$$eval('.vx-card',n=>n.map(c=>({head:c.querySelector('.vx-head .en').innerText,pt:c.querySelector('.vx-head .pt').innerText,ex:c.querySelectorAll('.vx-examples li').length,audio:c.querySelectorAll('button.vx-audio').length,tr:[...c.querySelectorAll('.vx-examples .pt')].every(x=>x.innerText.trim().length>3)})));
  assert.equal(cards.length,9);
  for(const c of cards){assert.equal(c.ex,2,c.head);assert.equal(c.audio,3,c.head);assert.ok(c.tr,c.head);assert.ok(/—/.test(c.head),c.head);assert.ok(c.pt.length>2)}
  const fyi=cards.find(c=>c.head.startsWith('FYI'));assert.match(fyi.head,/For Your Information/);assert.equal(fyi.pt,'Para sua informação');
  const exTexts=await page.$$eval('.vx-card:nth-child(4) .vx-examples .en',n=>n.map(x=>x.innerText));assert.deepEqual(exTexts,['FYI, the meeting has been rescheduled.','FYI, the updated report is available on the shared drive.']);ok(label+': lesson 1.6 shows 9 cards with expansion, translation, 2 examples and 3 audio buttons each');
  await page.click('.vx-card:nth-child(4) .vx-examples li:nth-child(1) button.vx-audio');await page.click('.vx-card:nth-child(4) .vx-head button.vx-audio');
  await page.waitForTimeout(800);const spoken=await page.evaluate(()=>window.__spoken);
  assert.ok(spoken.some(t=>t.includes('FYI, the meeting has been rescheduled.')),'example audio: '+JSON.stringify(spoken));assert.ok(spoken.some(t=>t==='For Your Information'),'expression audio: '+JSON.stringify(spoken));ok(label+': audio buttons speak the expression and the example sentences');
  // translations toggle hides example translations
  const toggle=await page.$('button:has-text("Ocultar traduções")');if(toggle){await toggle.click();const vis=await page.$$eval('.vx-examples .pt',n=>n.filter(x=>x.offsetParent!==null).length);assert.equal(vis,0);ok(label+': translation toggle hides example translations')}
  // listen stage speaks a sentence, not the bare abbreviation
  const noOverflow=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);assert.ok(noOverflow,'horizontal overflow');ok(label+': no horizontal overflow');
  // other enriched lessons
  for(const [lid,term] of [['1.2','HR Manager'],['2.4','stakeholder'],['3.8','currently']]){await page.goto(base+'#lesson/'+lid+'/learn');await page.reload();await page.waitForSelector('.vx-card');const t=await page.$$eval('.vx-card .vx-term .en b',n=>n.map(x=>x.innerText));assert.ok(t.includes(term),lid);}
  ok(label+': lessons 1.2, 2.4 and 3.8 render enriched cards');
  // ---- search
  await page.goto(base+'#ism/aulas');await page.waitForSelector('#lessonSearchInput');
  const type=async q=>{await page.fill('#lessonSearchInput','');await page.fill('#lessonSearchInput',q);await page.waitForTimeout(250);return page.$$eval('.ls-item',n=>n.map(x=>x.dataset.mid+'.'+(+x.dataset.index+1)))};
  await page.focus('#lessonSearchInput');await page.waitForFunction(()=>window.ISMLessonSearch&&document.getElementById('lessonSearchInput'));
  let r=await type('EOD');assert.ok(r.includes('1.6'),'EOD '+r);ok(label+': search "EOD" finds 1.6 (abbreviation)');
  r=await type('eod');assert.ok(r.includes('1.6'));ok(label+': search is case-insensitive');
  r=await type('abreviacoes');assert.ok(r.includes('1.6'),'abreviacoes '+r);r=await type('abreviações');assert.ok(r.includes('1.6'));ok(label+': search works with or without accents (PT)');
  r=await type('end of day');assert.ok(r.includes('1.6'),'end of day '+r);ok(label+': search by English expression');
  r=await type('fim do expediente');assert.ok(r.includes('1.6'),'fim do expediente '+r);ok(label+': search by Portuguese translation');
  r=await type('reuniao');assert.ok(r.length>5,'reuniao '+r);ok(label+': search "reuniao" (no accent) returns many lessons');
  r=await type('1.6');assert.equal(r[0],'1.6');ok(label+': search by lesson number ranks it first');
  r=await type('stakeholder');assert.ok(r.includes('2.4'));ok(label+': search by vocabulary term');
  r=await type('xyzqwk');assert.equal(r.length,0);assert.match(await page.innerText('.ls-empty'),/Nenhuma aula encontrada/);ok(label+': no-results message');
  await page.click('#lessonSearchClear');assert.equal(await page.inputValue('#lessonSearchInput'),'');assert.equal(await page.$$eval('.ls-item',n=>n.length),0);assert.ok(await page.$eval('#journey',j=>!j.classList.contains('journey-searching')));ok(label+': clear button resets search and shows the course again');
  await type('FYI');await page.click('.ls-item[data-mid="1"][data-index="5"]');await page.waitForFunction(()=>/#lesson\/1\.6/.test(location.hash)&&document.getElementById('lessonBody')?.innerText.includes('Common Business Abbreviations'));ok(label+': clicking a result opens the lesson directly');
  assert.deepEqual(errors,[],'console errors: '+errors.join(' | '));ok(label+': no console errors');
  await ctx.close();
 }
 // ---- progress preservation: existing saved state survives load
 const ctx=await browser.newContext();const page=await ctx.newPage();
 await page.goto(base);await page.evaluate(()=>{localStorage.setItem('ismbe:v9',JSON.stringify({xp:123,lessons:{'1.1':'mastered'},lessonStars:{'1.1':3}}))});
 await page.goto(base+'#ism/aulas');await page.waitForSelector('#lessonSearchInput');await page.fill('#lessonSearchInput','EOD');await page.waitForTimeout(300);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('ismbe:v9')));assert.equal(saved.xp,123);assert.equal(saved.lessons['1.1'],'mastered');ok('progress saved before the update is preserved');
 await browser.close();server.close();console.log('\nAll '+results.length+' vocabulary/search browser checks passed.');
})().catch(e=>{console.error(e);process.exit(1)});
