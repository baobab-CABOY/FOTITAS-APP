const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const nc=require('@napi-rs/canvas');
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('ERR',e.message,(e.detail&&e.detail.stack||'').split('\n').slice(0,4).join('|')));
const fakeVid=nc.createCanvas(640,480);
const d=new JSDOM(fs.readFileSync(process.argv[2],'utf8'),{runScripts:'dangerously',virtualConsole:vc,pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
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
 // V1.4.1 memory limit
 T('panel renamed Advanced & Debug',()=>{ const t=ev(`$('btnToggleConsole').textContent`); if(!t.includes('Advanced & Debug')) throw new Error(t); return 'ok'});
 T('3-way switch, Balanced by default',()=>{ const r=ev(`[document.querySelectorAll('#memModes button').length, memMode, document.querySelector('#memModes .active').dataset.mem, $('memWarn').hidden]`); if(r[0]!==3||r[1]!=='balanced'||r[2]!=='balanced'||!r[3]) throw new Error(r); return r.join(',')});
 T('meter shows used of 400 MB',()=>{ ev(`memRefresh()`); const t=ev(`$('memTxt').textContent`); if(!/of 400 MB/.test(t)) throw new Error(t); return t});
 ev(`document.querySelector('#memModes [data-mem="off"]').click()`);
 T('Off shows the stability warning and saves',()=>{ const r=ev(`[memMode, $('memWarn').hidden, localStorage.getItem('fotitaMemLimit'), /no limit/.test($('memTxt').textContent)]`); if(r[0]!=='off'||r[1]||r[2]!=='off'||!r[3]) throw new Error(r); return 'ok'});
 T('Off allows anything',()=>{ if(!ev(`memAllow(5e9,'test')`)) throw new Error('blocked'); return 'ok'});
 ev(`document.querySelector('#memModes [data-mem="safe"]').click()`);
 T('Safe = 200 MB, warning hidden',()=>{ const r=ev(`[memCap(), $('memWarn').hidden]`); if(r[0]!==200e6||!r[1]) throw new Error(r); return 'ok'});
 T('Safe refuses 300 MB',()=>{ if(ev(`memAllow(300e6,'test')`)) throw new Error('allowed'); const l=ev(`$('log').lastChild.textContent`); if(!/Memory limit \(Safe/.test(l)) throw new Error(l); return 'ok'});
 T('Safe allows 10 MB',()=>{ if(!ev(`memAllow(10e6,'test')`)) throw new Error('blocked'); return 'ok'});
 T('huge photo is shrunk to fit',()=>{ const r=ev(`memFitImage(8000,6000)`); if(!(r>0&&r<1)) throw new Error(r); return r.toFixed(3)});
 T('no room left: photo refused',()=>{ ev(`window.__f=document.createElement('canvas'); __f.width=7000; __f.height=7000; historyQueue.push({src:{el:__f,w:7000,h:7000}})`); const r=ev(`memFitImage(4000,3000)`); ev(`historyQueue.length=0`); if(r!==0) throw new Error(r); return 'ok'});
 T('Roll items and Mural frames are counted',()=>{ const a=ev(`memUsed()`); ev(`window.__c=document.createElement('canvas'); __c.width=4000; __c.height=3000; panoFrames.push(__c)`); const b=ev(`memUsed()`); ev(`panoFrames.pop(); historyQueue.push({src:{el:__c,w:4000,h:3000},thumb:null}); `); const c=ev(`memUsed()`); ev(`historyQueue.pop()`); if(b-a!==48e6||c-a!==48e6) throw new Error([a,b,c]); return 'ok'});
 T('Mural refuses a frame when memory is full',()=>{ ev(`window.__big=[]; for(let i=0;i<4;i++){ const c=document.createElement('canvas'); c.width=4000; c.height=3000; __big.push(c); historyQueue.push({src:{el:c,w:4000,h:3000}}); }`); const ok=ev(`addPanoCanvas(__c)`); ev(`historyQueue.length=0`); if(ok!==false) throw new Error(ok); return 'ok'});
 ev(`document.querySelector('#memModes [data-mem="balanced"]').click()`);
 T('back to Balanced',()=>{ const r=ev(`[memMode, localStorage.getItem('fotitaMemLimit')]`); if(r.join()!=='balanced,balanced') throw new Error(r); return 'ok'});
 process.exit(0);
},400);
