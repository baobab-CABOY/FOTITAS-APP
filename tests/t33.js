const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const nc=require('@napi-rs/canvas');
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('ERR',e.message,(e.detail&&e.detail.stack||'').split('\n').slice(0,4).join('|')));
const fakeVid=nc.createCanvas(640,480);
const d=new JSDOM(require('./inline.js')(process.argv[2]),{runScripts:'dangerously',virtualConsole:vc,pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
  w.ImageData=nc.ImageData; w.TextEncoder=TextEncoder;
  const proto=w.HTMLCanvasElement.prototype;const store=new WeakMap();w.__store=store;
  const gc0=function(){ if(!store.has(this)){ store.set(this,nc.createCanvas(this.width||300,this.height||150)); } let c=store.get(this); if(c.width!==this.width||c.height!==this.height){ const n=nc.createCanvas(this.width,this.height); store.set(this,n); c=n;} const x=c.getContext('2d'); x.canvas=this; return x; };
  proto.toDataURL=function(t,q){ const c=store.get(this); return c?c.toDataURL(t==='image/jpeg'?'image/jpeg':'image/png',q?Math.round(q*100):undefined):'data:,'; };
  proto.getContext=function(...a){ const x=gc0.apply(this,a); if(!x.__p){ x.__p=1; const di=x.drawImage.bind(x); x.drawImage=(img,...r)=>{ if(img&&img.tagName==='VIDEO'){ const g=fakeVid.getContext('2d'); g.fillStyle='#'+Math.floor(Math.random()*0xffffff).toString(16).padStart(6,'0'); g.fillRect(0,0,640,480); g.fillStyle='#fff'; g.fillRect(100,100,200,200); img=fakeVid; } else if(img&&img.tagName==='CANVAS'){ let c=store.get(img); if(!c){c=nc.createCanvas(img.width||1,img.height||1);store.set(img,c);} img=c; } return di(img,...r); }; } return x; };
  Object.defineProperty(w.HTMLElement.prototype,'clientWidth',{get(){return 340}});
  Object.defineProperty(w.HTMLVideoElement.prototype,'videoWidth',{get(){return 640}});
  Object.defineProperty(w.HTMLVideoElement.prototype,'videoHeight',{get(){return 480}});
  w.innerHeight=800; w.Element.prototype.scrollIntoView=function(){};
}});
const w=d.window;
/* t33: the three blocks (src/app/blocks.js): an open mod stays until ✕ and stays ON, one mod at a time, the Roll bar, a Roll picture into the main picture or the open mod. Placement itself is checked in a real browser, not here. */
setTimeout(async ()=>{
 const ev=c=>w.eval(c); let fails=0; const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const T=async(n,f)=>{try{const r=await f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const ok=(c,m)=>{ if(!c) throw new Error(m||'not true'); }, cls=c=>w.document.body.classList.contains(c), click=q=>w.document.querySelector(q).click();
 const asks=()=>[...w.document.querySelectorAll('#fotiAskBtns button')].map(b=>b.textContent), pick=re=>[...w.document.querySelectorAll('#fotiAskBtns button')].find(b=>re.test(b.textContent)).click();
 await wait(400); w.scrollTo=()=>{};
 ev(`window.mk=(n)=>{ const c=document.createElement('canvas'); c.width=300; c.height=400; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,300,400); x.fillStyle='#000'; x.fillRect(20*n,40,90,90); src={el:c,w:300,h:400}; rot=0; draw(); saveToHistory(last); }; mk(1); mk(2);`); await wait(300);
 await T('the Roll is a closed bar at the end of the page, with its count', ()=>{ ok(cls('blk')&&!cls('blk-rolled')); ok(ev("$('rollCard').parentElement===document.body")); ok(ev("$('blkRollN').textContent")==='2', ev("$('blkRollN').textContent")); ok(ev("$('blkRoll').getAttribute('aria-expanded')")==='false'); });
 await T('opening a mod locks it in the middle, with its name', async ()=>{ click('#tabMirrorCard > .tab-toggle'); await wait(150); ok(cls('blk-mod')); ok(/mirror/i.test(ev("$('blkName').textContent")), ev("$('blkName').textContent")); ok(!ev("$('blkHead').hidden")); });
 await T('loading or drawing a picture does not close it', async ()=>{ ev('mk(3)'); await wait(200); ok(cls('blk-mod')&&ev("$('tabMirrorCard').classList.contains('open')")); });
 await T('✕ closes the mod but leaves it ON', async ()=>{ const on=ev("MOD_ON.tabMirrorCard()"); ok(on,'mirror was not on'); click('#blkX'); await wait(150); ok(!cls('blk-mod')&&ev("$('blkHead').hidden")); ok(ev("MOD_ON.tabMirrorCard()"),'switched off'); });
 await T('the ON button switches it off and closes it', async ()=>{ click('#tabMirrorCard > .tab-toggle'); await wait(100); click('#blkOn'); await wait(150); ok(!cls('blk-mod')); ok(!ev("MOD_ON.tabMirrorCard()")); });
 await T('one mod at a time, also between Look and the mods', async ()=>{ click('#tabLookCard > .tab-toggle'); await wait(80); click('#tabPanoCard > .tab-toggle'); await wait(120); const o=[...w.document.querySelectorAll('.tab-card.open')].map(c=>c.id).filter(i=>/Look|Pano|Mirror/.test(i)); ok(o.join()==='tabPanoCard', o.join()); });
 await T('a Roll picture goes into the open mod (Mural)', async ()=>{ click('#blkRoll'); ok(cls('blk-rolled')); const n=ev('panoFrames.length'); click('#histList .hitem canvas'); const a=asks(); ok(a.length===3&&/main picture/i.test(a[0])&&/mural/i.test(a[1]), a.join('|')); pick(/mural/i); await wait(200); ok(ev('panoFrames.length')===n+1, ev('panoFrames.length')); ok(cls('blk-mod')); });
 await T('Double exposure offers A and B, and B is filled', async ()=>{ click('#tabDexpCard > .tab-toggle'); await wait(150); click('#histList .hitem canvas'); ok(asks().length===4, asks().join('|')); pick(/ B$/); await wait(200); ok(ev('!!dexpB')); });
 await T('no mod open: a tap goes to the main picture', async ()=>{ click('#blkX'); await wait(120); ev("src=null;last=null;$('fotiAsk').hidden=true"); click('#histList .hitem canvas'); await wait(300); ok(ev("$('fotiAsk').hidden")||/Load|roll/i.test(asks().join()), asks().join('|')); if(!ev("$('fotiAsk').hidden")){ pick(/without/i); await wait(300); } ok(ev('!!src'),'nothing loaded'); });
 await T('a filtered Roll gives the picture that was tapped', async ()=>{ ev("rollFilter='all'; renderHistory()"); const n=ev('historyQueue.length'); ok(w.document.querySelectorAll('#histList .hitem').length>=n); ev("window.__got=null; const _k=rollItemCanvas; rollItemCanvas=it=>{__got=it; return _k(it)}"); click('#tabPanoCard > .tab-toggle'); await wait(100); w.document.querySelectorAll('#histList .hitem canvas')[1].click(); pick(/mural/i); ok(ev('__got===historyQueue[1]')); click('#blkX'); await wait(100); });
 await T('the Roll bar closes again; "My roll" links open it', ()=>{ click('#blkRoll'); ok(!cls('blk-rolled')); ev("chalGo('roll')"); ok(cls('blk-rolled')); ev('rollShow(false)'); });
 await T('the tour gets the normal page back', async ()=>{ w.document.body.classList.add('tour-lock'); await wait(80); ok(!cls('blk')); w.document.body.classList.remove('tour-lock'); await wait(80); ok(cls('blk')); });
 await T('French and Spanish', ()=>{ for(const [L,re] of [['fr',/image principale/],['es',/imagen principal/]]){ ok(re.test(ev(`__i18n.I18N.${L}['To main picture']`)),L); } });
 console.log(fails?('t33: '+fails+' FAILED'):'t33: all passed'); process.exit(fails?1:0);
},300);
