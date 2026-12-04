/* Instant search for the Core lessons shown in the Aulas tab.
   Reads the real lesson catalog through the app's own getModule(); no copy of the content is kept in the repository.
   Only the 98 Core lessons are indexed, so Premium content and access rules are never touched. */
(()=>{
'use strict';
const MODULES=12;
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[’']/g,"'").replace(/\s+/g,' ').trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let index=null,loading=null;

function fieldsOf(l,moduleTitle){
  const learn=Array.isArray(l.learn)?l.learn:[];
  const terms=[],examples=[];
  for(const x of learn){
    if(!Array.isArray(x))continue;
    terms.push(x[0],x[1],x[2]);
    if(Array.isArray(x[3]))for(const e of x[3])examples.push(e[0],e[1]);
  }
  return {
    id:norm(l.id),
    title:norm(l.title+' '+(l.pt||'')),
    module:norm(moduleTitle||''),
    terms:norm(terms.filter(Boolean).join(' | ')),
    body:norm([l.objective,l.context,...(l.notice||[]),l.speak,l.check,...examples].filter(Boolean).join(' | '))
  };
}

async function build(){
  if(index)return index;
  if(loading)return loading;
  loading=(async()=>{
    const out=[];
    for(let m=1;m<=MODULES;m++){
      let mod;
      try{mod=await getModule(m);}catch{continue;}
      const lessons=mod&&Array.isArray(mod.lessons)?mod.lessons:[];
      lessons.forEach((l,i)=>out.push({mid:m,index:i,id:l.id,title:l.title,pt:l.pt||'',learn:Array.isArray(l.learn)?l.learn:[],f:fieldsOf(l,(mod.title||'')+' '+(mod.pt||''))}));
    }
    index=out;return out;
  })();
  try{return await loading;}finally{loading=null;}
}

function score(entry,tokens){
  let total=0;
  for(const t of tokens){
    let s=0;const f=entry.f;
    if(f.id===t)s=100;
    else if(f.id.startsWith(t))s=60;
    if(f.title.includes(t))s=Math.max(s,50);
    if(f.terms.includes(t)){
      // abbreviations are short; reward a whole-word hit
      s=Math.max(s,new RegExp('(^|[^a-z0-9])'+t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z0-9]|$)').test(f.terms)?45:35);
    }
    if(f.module.includes(t))s=Math.max(s,20);
    if(f.body.includes(t))s=Math.max(s,10);
    if(!s)return 0;
    total+=s;
  }
  return total;
}

function snippet(entry,tokens){
  for(const x of entry.learn){
    if(!Array.isArray(x))continue;
    const hay=norm([x[0],x[1],x[2]].filter(Boolean).join(' '));
    if(tokens.some(t=>hay.includes(t)))return [x[0],x[2]||x[1]].filter(Boolean).join(' — ');
  }
  return '';
}

function search(q){
  const tokens=norm(q).split(' ').filter(Boolean);
  if(!tokens.length||!index)return [];
  return index.map(e=>({e,s:score(e,tokens)})).filter(r=>r.s>0).sort((a,b)=>b.s-a.s||a.e.mid-b.e.mid||a.e.index-b.e.index).slice(0,30).map(r=>({entry:r.e,tokens}));
}

function mount(){
  const panel=document.getElementById('journey');
  if(!panel||document.getElementById('lessonSearch'))return Boolean(document.getElementById('lessonSearch'));
  const box=document.createElement('section');
  box.id='lessonSearch';box.className='lesson-search';box.setAttribute('role','search');box.setAttribute('aria-label','Buscar aulas');
  box.innerHTML='<div class="ls-field"><svg class="ls-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>'+
    '<input id="lessonSearchInput" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Buscar aula, tema, palavra ou sigla (ex.: reunião, EOD)" aria-label="Buscar aulas por título, tema, vocabulário ou abreviação" aria-controls="lessonSearchResults">'+
    '<button type="button" class="ls-clear" id="lessonSearchClear" aria-label="Limpar busca" hidden>×</button></div>'+
    '<p class="ls-status" id="lessonSearchStatus" role="status" aria-live="polite"></p>'+
    '<div class="ls-results" id="lessonSearchResults"></div>';
  panel.prepend(box);
  const input=box.querySelector('input'),clear=box.querySelector('#lessonSearchClear'),status=box.querySelector('#lessonSearchStatus'),results=box.querySelector('#lessonSearchResults');

  function reset(){input.value='';clear.hidden=true;status.textContent='';results.innerHTML='';panel.classList.remove('journey-searching');}
  function render(){
    const q=input.value;clear.hidden=!q;
    if(!norm(q)){reset();return;}
    panel.classList.add('journey-searching');
    if(!index){status.textContent='Carregando aulas…';results.innerHTML='';return;}
    const found=search(q);
    if(!found.length){status.textContent='';results.innerHTML='<p class="ls-empty">Nenhuma aula encontrada para “'+esc(q.trim())+'”. Tente outra palavra, em português ou inglês.</p>';return;}
    status.textContent=found.length+(found.length===1?' aula encontrada':' aulas encontradas');
    results.innerHTML=found.map(({entry:e,tokens})=>{const sn=snippet(e,tokens);return '<button type="button" class="ls-item" data-mid="'+e.mid+'" data-index="'+e.index+'"><span class="ls-id">'+esc(e.id)+'</span><span class="ls-text"><b>'+esc(e.title)+'</b><small>'+esc(e.pt)+'</small>'+(sn?'<em>'+esc(sn)+'</em>':'')+'</span></button>';}).join('');
  }
  input.addEventListener('focus',()=>{build().then(()=>{if(norm(input.value))render();});});
  input.addEventListener('input',()=>{render();if(!index)build().then(render);});
  input.addEventListener('keydown',e=>{if(e.key==='Escape'){reset();input.blur();}else if(e.key==='Enter'){const first=results.querySelector('.ls-item');if(first){e.preventDefault();first.click();}}});
  clear.addEventListener('click',()=>{reset();input.focus();});
  results.addEventListener('click',async e=>{
    const b=e.target.closest('.ls-item');if(!b)return;
    const mid=+b.dataset.mid,i=+b.dataset.index;
    try{reset();if(typeof setNav==='function')setNav('journey');await openLesson(mid,i);}
    catch{if(typeof toastMsg==='function')toastMsg('Não foi possível abrir esta aula.');}
  });
  // The catalog is read only when the learner focuses the search field, so opening the course costs no extra requests.
  return true;
}

function start(){
  if(typeof getModule!=='function'||typeof openLesson!=='function')return;
  if(mount())return;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
window.ISMLessonSearch={norm,search,build,mount};
})();
