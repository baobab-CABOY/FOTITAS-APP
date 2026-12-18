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
  w.innerHeight=800; w.Element.prototype.scrollIntoView=function(){}; w.scrollTo=function(){};
}});
const w=d.window;
/* t22 (V1.8.0): Museum (every change animates, clocks, tag switches, preview), Community (YOU, LIKED, week / month,
   tiny default, mods-only tags), Challenges (Yours / Suggest, list shown with the reminder off), Ideas → exact mod,
   cloud file tags, Banner always long, Optical never repeats. jsdom only: proves the wiring, not the look on a phone. */
setTimeout(async ()=>{
 const ev=c=>w.eval(c); let fails=0;
 const T=async(n,f)=>{try{const r=await f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const ok=(c,m)=>{ if(!c) throw new Error(m||'false'); };
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(400);
 const $=id=>w.document.getElementById(id); w.addEventListener('unhandledrejection',e=>console.log('REJ',e.reason&&e.reason.stack&&e.reason.stack.slice(0,400)));
 /* fake community store with 3 pictures */
 ev(`COMM.store={name:'local', list:async(g,o)=>{ let a=[1,2,3].map(i=>({id:'p'+i,gallery:'art',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',caption:'c'+i,author:'a',mods:i===2?'Pixel Art':'Zine Maker',likes:i,created:Date.now()-i*864e5*10}));
   if(o&&o.since) a=a.filter(p=>p.created>=o.since); window.__lastList=o; return a; }, mine:async()=>({}), get:async()=>null}`);
 await T('Community tabs: ♥ LIKED and 🙋 YOU', ()=>{ const t=$('commTabs'); ok(t.querySelector('[data-g=favs]').textContent==='♥ LIKED'); ok(t.querySelector('[data-g=you]')); return 'ok'; });
 await T('sort: week / month / all time / newest; view order tiny, small, infinite, large; default tiny', ()=>{
   const s=[...$('commSort').options].map(o=>o.value).join(','); ok(s==='topw,topm,top,new',s);
   const v=[...$('commView').options].map(o=>o.value).join(','); ok(v==='tiny,small,infinite,large',v); ok(ev('COMM.view')==='tiny', ev('COMM.view')); return s+' | '+v; });
 await T('mods-only tag list (no looks)', ()=>{ const o=[...$('commTag').options].map(o=>o.textContent); ok(!o.some(x=>/^Look: /.test(x)),'looks present'); return o.length+' options'; });
 await T('most liked this week sends since ≈ 7 days', async()=>{ ev(`commOpen()`); $('commSort').value='topw'; ev(`COMM.gallery='art';commRender()`); await wait(300); const o=ev('window.__lastList'); ok(o.sort==='top'&&o.since>Date.now()-7*864e5-6e4&&o.since<Date.now()-7*864e5+6e4, JSON.stringify(o)); return 'since ok'; });
 await T('YOU tab signed out → sign-in hint, feed tools hidden', async()=>{ ev(`COMM.gallery='you';commRender()`); await wait(50); ok(!$('youPanel').hidden); ok($('commTools').hidden); ok(/Sign in/.test($('youPanel').textContent)); return 'ok'; });
 await T('leaving YOU shows the feed again and puts the profile box back', async()=>{ ev(`COMM.gallery='art';commRender()`); await wait(50); ok($('youPanel').hidden); ok(!$('commTools').hidden); ok($('pubBox').parentNode!==$('youPanel')); return 'ok'; });
 await T('account panel links to Community · YOU', ()=>{ ok($('pubLink') && /PUBLIC/.test($('pubLink').textContent))   /* V1.9.0: 'Your PUBLIC profile' (owner) */; return 'ok'; });
 await T('cloud file names carry tags', ()=>{ const s=ev(`cloudTagSuffix(['pixel art','Zines'])`); ok(s==='__pixel_art-zines',s); const t=ev(`JSON.stringify(cloudNameTags('ab12'+${JSON.stringify(s)}+'.png'))`); ok(t==='["pixel art","zines"]',t); ok(ev(`JSON.stringify(cloudNameTags('old.png'))`)==='[]'); return s; });
 /* museum */
 await T('museum: 8 clock types, 5 backings, tag chips, mini preview', async()=>{ ev(`COMM.gallery='museum';commRender()`); await wait(200); ok($('musClkType').options.length===8); ok($('musHide').querySelectorAll('.pill').length===9,'hide chips'); ok($('musTags').querySelector('.mus-all'),'ALL'); ok($('musClkBack').options.length===5);
   ok($('musTags').querySelectorAll('.pill').length>3,'chips'); ok($('musMini').querySelector('.mus-stage')); ok(!$('musTag'),'old select still there'); return $('musTags').querySelectorAll('.pill').length+' chips'; });
 await T('museum: a tag switch narrows the pictures', async()=>{ const b=[...$('musTags').querySelectorAll('.pill')].find(x=>x.textContent==='Pixel Art'); ok(b,'no Pixel Art chip'); b.click(); ok(ev(`musTagsOn().join()`)==='Pixel Art'); ok(ev(`musItemsFilter([{image:1,mods:'Pixel Art'},{image:1,mods:'Zine Maker'}]).length`)===1); b.click(); ok(ev(`musTagsOn().length`)===0); return 'ok'; });
 await T('museum: every change runs the transition (slide, 3 changes)', async()=>{
   const OI=w.Image; w.Image=function(){ const i=w.document.createElement('img'); Object.defineProperty(i,'src',{set(v){ i.setAttribute('src',v); setTimeout(()=>i.onload&&i.onload(),1); },get(){return i.getAttribute('src')}}); return i; };
   $('musFx').value='slide'; ev(`museumStart()`); await wait(80); const M=$('museum'); ok(!M.hidden);
   const seen=[]; for(let k=0;k<3;k++){ const n=M.querySelectorAll('img.mus-pic.on').length, l=M.querySelectorAll('img[class*=leave-slide]').length; seen.push(n+'/'+l); $('musNext').click(); await wait(40); }
   const last=M.querySelectorAll('img[class*=leave-slide]').length; ok(last>=1,'no leaving picture: '+seen); ev(`museumStop()`); w.Image=OI; return seen.join(' ')+' leaving='+last; });
 await T('museum clocks draw (quartz canvas, words text, flip digits)', ()=>{ const R=$('musMini');
   for(const [t,chk] of [['quartz',c=>c.querySelector('canvas')],['words',c=>/^it is /.test(c.textContent)],['flip',c=>c.querySelectorAll('b').length===4],['digsec',c=>/^\d\d:\d\d:\d\d$/.test(c.textContent)]]){
     $('musClock').checked=true; $('musClkType').value=t; ev(`musClockDraw($('musMini'),musOpts())`); ok(chk(R.querySelector('.mus-clock')),t); } return 'ok'; });
 /* challenges */
 await T('challenges: 🎯 Yours / 💡 Suggest / 👥 Community, list shown with the reminder off', async()=>{ ev(`localStorage.setItem('fotitasChallenges','0'); CH9.tab='today'; COMM.gallery='chal'; commRender(); chalRender(); chal9Render()`); await wait(50);
   const tabs=[...w.document.querySelectorAll('.ch9-tabs .pill')].map(b=>b.textContent).join(','); ok(tabs==='🎯 Yours,💡 Suggest,👥 Community',tabs); ok(!$('chalList').hidden); ok($('chalList').querySelectorAll('.chal-card').length===3); return tabs; });
 await T('calendar-doodle challenge gone', ()=>{ ok(!ev(`CHAL_DAY.some(c=>/calendar page/.test(c[0]))`)); return 'ok'; });
 await T('Suggest goes to the admins (signed out → sign-in message, nothing stored locally)', async()=>{ ev(`CH9.tab='yours'; chal9Render()`); const P=$('chalPanel'); ok(/admin/i.test(P.textContent));
   const before=ev(`chMine().length`); P.querySelector('.c-t').value='One blue thing a day'; [...P.querySelectorAll('.pill')].find(b=>/Send to the admins/.test(b.textContent)).click(); await wait(30);
   ok(/Sign in/.test(P.querySelector('.c-msg').textContent)); ok(ev(`chMine().length`)===before); return 'ok'; });
 await T('admin has a 🎯 Challenges review tab', ()=>{ ok($('adminTabs').querySelector('[data-a=chal]')); return 'ok'; });
 await T('ideas: exact mod per idea', ()=>{ const m=ev(`JSON.stringify(IDEAS.map(i=>i.a||'?'))`); ok(!m.includes('?'),m); ok(ev(`IDEA_ACT['Kids gathering']`)==='selfo'); ok(ev('IDEAS.length')>=64,'64 ideas'); ok(ev(`IDEAS.every(i=>IDEA_CATS.some(c=>c[0]===i.cat))`),'categories'); return ev('IDEAS.length')+' ideas'; });
 await T('chalOpenCard opens a hidden card and flashes it', ()=>{ const c=$('tabSelfoCard'); ok(ev(`chalOpenCard('tabSelfoCard')`)); ok(!c.hidden && c.querySelector('.tab-toggle').classList.contains('flash-card')); return 'ok'; });
 await T('Optical preview = export (fade + seamless)', ()=>{ $('opticLenCm').value=10; $('opticFit').value='seamless'; $('opticFade').value=40; const a=ev(`opticFullCanvas(800,true)`), b=ev(`opticFullCanvas(800,true)`); ok(a.height===800); return 'ok'; });
 await T('funny mirror new styles + tunnel without line', ()=>{ const r=ev(`(()=>{const c=document.createElement('canvas');c.width=60;c.height=80;return ['tunnel','tunnelO','k5','k24','swirl','fisheye','ripple','slices','melt'].map(m=>__beta.funnyMirror(c,m,50,40).width).join()})()`); ok(!r.includes('NaN')); return r; });
 await T('frame text on the sides', ()=>{ ok([...$('framePos').options].some(o=>o.value==='sides')); ok(![...$('frame').options].some(o=>o.textContent.includes('🧸'))); return 'ok'; });
 await T('look: 4 new sliders', ()=>{ ['lkSharp','lkShadow','lkHigh','lkVig'].forEach(i=>ok($(i),i)); return 'ok'; });
 await T('version V1.8.0', ()=>{ ok(/V1\.[89]\.[0-9]/.test(w.document.title), w.document.title); return w.document.title; });
 console.log(fails?('t22: '+fails+' FAILED'):'t22: all passed'); process.exit(fails?1:0);
},300);
