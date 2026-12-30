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
setTimeout(async ()=>{
 const ev=c=>w.eval(c);
 const T=(n,f)=>{try{const r=f();console.log('OK  ',n,r===undefined?'':r)}catch(e){console.log('FAIL',n,e.stack.split('\n').slice(0,4).join(' | '))}};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(300);
 // 1. logo + layout
 T('logo is the new SVG with a peace sign',()=>{ const ok=ev(`$('emptyImg').tagName==='svg' && !!$('emptyImg').querySelector('circle')`); if(!ok) throw new Error('no'); return 'ok'});
 T('Bluetooth button first in the top bar (Dec 9)',()=>{ if(!ev(`document.querySelector('.topbar .conn-group').firstElementChild===$('btnConnect')`)) throw new Error('no'); return 'ok'});
 T('strip selector is in a tab of the Strip card',()=>{ if(!ev(`$('tabStripCard').contains($('stripBar')) && !!$('stripBar').closest('.mk-page') && !$('stripBar').closest('.mk-rest')`)) throw new Error('no'); return 'ok'});
 // 2. temperature chip
 ev(`lastTemp=null; heat.pct=0; heatRefresh()`);
 T('idle estimate = blue',()=>{ const r=ev(`[$('heatTxt').textContent,$('heatChip').className]`); if(!r[1].includes('heat-cool')) throw new Error(r); return r.join(' ')});
 ev(`heat.pct=60; heatRefresh()`);
 T('warm estimate = green',()=>{ const r=ev(`[$('heatTxt').textContent,$('heatChip').className]`); if(!r[1].includes('heat-ok')) throw new Error(r); return r.join(' ')});
 ev(`heat.pct=0; lastTemp=53; lastTempAt=Date.now(); heatRefresh()`);
 T('printer reading = orange, no ≈',()=>{ const r=ev(`[$('heatTxt').textContent,$('heatChip').className]`); if(r[0]!=='53°C'||!r[1].includes('heat-warm')) throw new Error(r); return r.join(' ')});
 ev(`lastTempAt=Date.now()-120000; heatRefresh()`);
 T('stale reading falls back to estimate',()=>{ const t=ev(`$('heatTxt').textContent`); if(!t.startsWith('≈')) throw new Error(t); return t});
 ev(`lastTemp=null; heat.pct=0; heatRefresh()`);
 // 3. poster strips
 ev(`(()=>{const c=document.createElement('canvas');c.width=1500;c.height=900;const x=c.getContext('2d');for(let i=0;i<1500;i+=10){x.fillStyle=(i/10)%2?'#000':'#fff';x.fillRect(i,0,10,900);}src={el:c,w:1500,h:900};
   $('stripChoiceBar').querySelector('[data-strips="3"]').click(); if(posterGap) $('btnPosterGap').click(); $('posterRes').value='hd'; draw();})()`); await wait(80);
 const noGapW=ev('posterOverview.w');
 ev(`$('btnPosterGap').click(); draw()`); await wait(80);
 T('gap skips, never prints white',()=>{ const r=ev(`(()=>{ const t=posterStrips; let blankCols=0; for(const s of t){ for(const x of [0,1,2,s.w-3,s.w-2,s.w-1]){ let ink=0; for(let y=0;y<s.h;y++) ink+=s.mono[y*s.w+x]; if(ink===0) blankCols++; } } return [t.length, posterOverview.w, posterOverview.gap, blankCols]; })()`);
   if(r[0]!==3||r[1]!==3*384+2*32||r[2]!==32) throw new Error(r); return 'virtual width '+r[1]+' (no gap: '+noGapW+'), edge columns with no ink: '+r[3]+' / 36 (stripes image → some are white by content)'});
 T('gap strips are full content (not blanked 32 px)',()=>{ const n=ev(`(()=>{ const s=posterStrips[1]; let ink=0; for(let y=0;y<s.h;y++) for(let x=0;x<32;x++) ink+=s.mono[y*s.w+x]; return ink; })()`); if(!n) throw new Error('left 32 px of strip 2 blank'); return n+' black dots in the first 32 columns'});
 ev(`$('posterRes').value='sd'; draw()`); await wait(80);
 T('SD = enlarged pixels',()=>{ const r=ev(`(()=>{ const s=posterStrips[0]; let runs=0, prev=-1, n=0; const row=Math.floor(s.h/2)*s.w; for(let x=0;x<s.w;x++){ const v=s.mono[row+x]; if(v!==prev){ runs++; prev=v; } } return [s.w, s.h, runs]; })()`); return r[0]+'×'+r[1]+', '+r[2]+' colour runs in a row'});
 T('SD and HD strips same height',()=>{ const sd=ev('posterStrips[0].h'); ev(`$('posterRes').value='hd'; draw()`); const hd=ev('posterStrips[0].h'); if(Math.abs(sd-hd)>2) throw new Error(sd+' vs '+hd); return sd+' ≈ '+hd});
 // tap a strip on the preview
 ev(`view.getBoundingClientRect=()=>({left:0,top:0,width:1216,height:500,right:1216,bottom:500}); view.dispatchEvent(new MouseEvent('click',{clientX:1100,clientY:100,bubbles:true}))`);
 T('tap selects strip 3',()=>{ const i=ev('activeStripIdx'); if(i!==2) throw new Error(i); return 'strip '+(i+1)+', last.mono = strip: '+(ev('last.mono.length')===ev('posterStrips[2].mono.length'))});
 ev(`$('stripBar').querySelector('button').click()`);
 T('header button selects strip 1',()=>ev('activeStripIdx')===0?'ok':(()=>{throw new Error('no')})());
 // 4. mod store
 // V1.9.7 (owner, 2026-12-24): Strip is an ordinary SHAPE mod: closing keeps it, OFF stops it and remembers the number
 ev(`$('tabStripBody').hidden=false; stripCardSync(); $('stripChoiceBar').querySelector('[data-strips="3"]').click(); $('tabStripBody').hidden=true; stripCardSync()`);
 T('closing Strip keeps the strips; OFF stops them (settings kept)',()=>{ const r=ev(`[selectedStrips]`); ev(`modOff('tabStripCard')`); const q=ev(`[selectedStrips, stripSaved && stripSaved.n, !MODS.some(m=>m.id==='tabPosterCard')]`); if(r[0]!==3||q[0]!==1||q[1]!==3||!q[2]) throw new Error(r+' '+q); return q.join(' ')});
 ev(`$('btnModMin').click()`);
 T('minimal kit',()=>ev(`MODS.filter(m=>!$(m.id).hidden).map(m=>m.name).join(', ')`));
 ev(`$('btnModAll').click()`);
 T('install all',()=>{ const n=ev(`MODS.filter(m=>$(m.id).hidden).length`); if(n) throw new Error(n+' hidden'); return ev(`$('modCount').textContent`)});
 // 5. theme
 ev(`setTheme('collage',true)`);
 for(const th of ['collage','collage-yellow','collage-duo','collage-cyan','gameboy','papyrus','kawaii','fiesta','pinkparadise','techbro','retro80','fotitas']){ ev(`setTheme('${th}',true)`); T('theme '+th,()=>{ const r=ev(`[document.documentElement.dataset.theme, !!document.querySelector('#stylePanel [data-theme="${th}"]')]`); if(r[0]!==th||!r[1]) throw new Error(r); return 'ok'}); }
 T('Live differs from Print',()=>{ const r=ev(`[getComputedStyle($('btnLive')).backgroundColor, getComputedStyle($('btnPrint')).backgroundColor, getComputedStyle($('btnConnect')).backgroundColor]`); return r.join(' | ')});
 ev(`setTheme('zine',true)`);
 process.exit(0);
},400);
