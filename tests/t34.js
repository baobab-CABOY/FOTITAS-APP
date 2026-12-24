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
/* t34: one undo (src/app/undo.js): the very last action, also inside a mod, quick taps, and no mod that runs again by itself. */
setTimeout(async ()=>{
 const ev=c=>w.eval(c); let fails=0; const wait=ms=>new Promise(r=>setTimeout(r,ms)); w.scrollTo=()=>{};
 const T=async(n,f)=>{try{const r=await f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const ok=(c,m)=>{ if(!c) throw new Error(m||'not true'); }, click=q=>w.document.querySelector(q).click(), un=()=>click('#btnUndo'), re=()=>click('#btnRedo');
 const set=(id,v)=>ev(`(()=>{const e=$('${id}');e.value='${v}';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
 await wait(400);
 ev(`window.Tk=(n)=>{ const c=document.createElement('canvas'); c.width=300; c.height=400; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,300,400); x.fillStyle='#000'; x.fillRect(20*n,40,90,90); return c; }; { const c=Tk(1); src={el:c,w:300,h:400}; draw(); }`); await wait(800);
 const sum="[...MF.mask.getContext('2d').getImageData(0,0,MF.w,MF.h).data].reduce((a,b)=>a+b,0)";
 await T('a quick undo takes back the LAST change, not the one before', async ()=>{ set('br','20'); await wait(600); set('br','45'); un(); ok(ev("$('br').value")==='20', ev("$('br').value")); await wait(600); re(); ok(ev("$('br').value")==='45'); await wait(600); });
 await T('two quick undos go back two', async ()=>{ un(); un(); ok(ev("$('br').value")==='0', ev("$('br').value")); await wait(700); ok(ev("$('br').value")==='0'); re(); re(); await wait(700); ok(ev("$('br').value")==='45'); });
 await T('Mask & Fawn: undo takes back the mask, and the mod does not put it back', async ()=>{ click('#tabMaskCard > .tab-toggle'); await wait(500); click('#mfAll'); await wait(700); const full=ev(sum), pic=ev('(window.__a=src)&&src.mod'); ok(full>0&&pic==='maskfawn'); set('mfBg','black'); await wait(700); un(); await wait(800); ok(ev("$('mfBg').value")==='keep', ev("$('mfBg').value")); ok(ev('src===__a'),'other picture'); ok(ev(sum)===full,'mask lost'); un(); await wait(800); ok(!ev('MF.hasMask')&&!(ev('!!MF.mask')&&ev(sum)),'mask still there'); un(); await wait(800); ok(ev("!src.mod"),'mod came back'); });
 await T('Mask & Fawn: redo brings the mask back', async ()=>{ re(); await wait(700); re(); await wait(800); ok(ev('MF.hasMask')&&ev(sum)>0); ok(ev('src===__a')); un(); await wait(600); });
 await T('Pixel Art: strokes are steps of the same undo', async ()=>{ click('#tabPixelCard > .tab-toggle'); await wait(500); if(!ev('PX.on')) ev('pxPower(true)'); await wait(700); ev('undoPush()'); const a=ev('PX.d.join()'); ev("PX.d[5]=PX.d[5]?0:1; pxRender(); pxSync(); $('pxClear').dispatchEvent(new Event('pointerup',{bubbles:true}))"); await wait(700); ok(ev('PX.d.join()')!==a); un(); await wait(700); ok(ev('PX.d.join()')===a,'pixels'); ok(ev('PX.on')); re(); await wait(700); ok(ev('PX.d.join()')!==a); ev('pxPower(false)'); await wait(700); });
 await T('Mural: the last frame goes, the others stay', async ()=>{ ev('panoFrames=[]; addPanoCanvas(Tk(2))'); await wait(900); ev('undoPush(); addPanoCanvas(Tk(3))'); await wait(900); ev('undoPush()'); ok(ev('panoFrames.length')===2); un(); await wait(700); ok(ev('panoFrames.length')===1, ev('panoFrames.length')); re(); await wait(700); ok(ev('panoFrames.length')===2); });
 await T('Zine: text is taken back', async ()=>{ ev('undoPush()'); const k=()=>ev("z8State.get(()=>1).k"), a=k(); set('z8Text','HELLO'); await wait(600); ok(k()!==a); un(); await wait(700); ok(k()===a); re(); await wait(700); ok(/HELLO/.test(k())); });
 await T('turn, mirror and zoom are steps too', async ()=>{ click('#btnRot'); await wait(600); const r=ev('rot'); un(); await wait(700); ok(ev('rot')!==r); set('zoomSlider','220'); await wait(600); });
 await T('the list stays short', async ()=>{ for(let i=0;i<60;i++) ev(`$('ct').value=${i-30}; undoPush()`); ok(ev('UNDO.stack.length')<=40, ev('UNDO.stack.length')); ok(ev('UNDO.i===UNDO.stack.length-1')); });
 console.log(fails?('t34: '+fails+' FAILED'):'t34: all passed'); process.exit(fails?1:0);
},300);
