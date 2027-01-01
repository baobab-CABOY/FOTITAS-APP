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
 // 1. tab layout
 T('tab order',()=>{ const ids=[...ev(`document.querySelectorAll('.tab-card:not(.sub-tab)')`)].map(e=>e.id); const want=['tabLookCard','tabFrameCard','tabStripCard','tabPanoCard','tabDexpCard','tabZineCard','tabOpticCard','tabBookletCard','tabCollageCard','tabPixelCard','tabWeirdCard','tabStereoCard','tabStickerSheetCard','tabReceiptCard','tabSmearCard','tabSketchCard','tabHaikuCard','tabDoodleCard','tabBlendCard','tabPrinterWizCard','tabColoringGenCard','tabJournalGenCard','tabReflectGenCard','tabBadgeGenCard','tabBingoGenCard','tabCalendarGenCard','tabPostcardGenCard','tabSongGenCard','tabJigsawGenCard','tabMemoryGenCard','tabShaderGenCard','tabTinyGenCard','tabMirrorCard','tabSelfoCard','tabKidCard','tabBannerCard','tabUsefulCard','tabPaperCard','tabFontCard','tabSkinCard','tabStoryCard','tabMaskCard','tabVideoCard','tabUserModCard','tabModCard','tabAutotestCard','tabTestprintsCard','tabThermocolorCard'];   /* V1.9.0: First print removed (owner 2026-12-15) */ if(ids.join()!==want.join()) throw new Error(ids.join()); return ids.length+' tabs'});
 T('photomaton nested in capture',()=>{ if(!ev(`$('btnLive').closest('.card').contains($('tabBoothCard'))`)) throw new Error('no'); return 'ok'});
 T('strip has its own tab',()=>{ if(!ev(`$('tabStripBody').contains($('tabPosterCard'))`)) throw new Error('no'); return 'ok'});
 T('labels',()=>{ const t=ev(`[...document.querySelectorAll('.chev')].map(e=>e.textContent).join('|')`); for(const k of ['Mural','Endless','Stereoscopic 3D','Receipts','Haiku','Decoupage']) if(!t.includes(k)) throw new Error(k); if(/Fresco|Weird/.test(t)) throw new Error(t); return t});
 // nested toggle opens sub-tab only
 ev(`document.querySelector('[data-target=tabLookBody]').click(); document.querySelector('[data-target=tabStripBody]').click()`);
 T('Look / Frame / Strip are separate tabs',()=>{ if(ev(`$('tabStripBody').hidden`)) throw new Error('strip hidden'); if(!ev(`$('tabLookBody').hidden`)) throw new Error('Dec 8: only one of Look / Frame / Strip open at a time'); ev(`document.querySelector('[data-target=tabStripBody]').click()`); return 'ok'});
 // 2. zine defaults to optical
 T('sticker starts on Icons; Optical is its own card',()=>{ if(ev(`activeZineSubTab`)!=='p3Sticker'||ev(`stkMode`)!=='icons'||!ev(`$('p3Type').hidden`)||!ev(`$('tabOpticBody').contains($('p3Optic'))`)) throw new Error('bad'); return ev(`$('p3Tabs').querySelector('button').textContent`)});
 // 3. Off look keeps frame, caption, contrast
 ev(`(()=>{const c=document.createElement('canvas');c.width=800;c.height=600;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,800,0);g.addColorStop(0,'#c33');g.addColorStop(1,'#39c');x.fillStyle=g;x.fillRect(0,0,800,600);window.PH=c;src={el:c,w:800,h:600};draw();})()`);
 await wait(50);
 ev(`applyLook('off'); $('frame').value='none'; $('caption').value=''; draw()`); await wait(50);
 const h0=ev('last.color.height'), px0=ev(`Array.from(last.color.getContext('2d').getImageData(10,10,1,1).data)`);
 ev(`$('frame').value='polaroid'; $('caption').value='hello'; $('ct').value=60; draw()`); await wait(50);
 T('off + frame/caption',()=>{ const h1=ev('last.color.height'); if(!(h1>h0)) throw new Error(h0+' -> '+h1); const tl=Array.from(ev(`last.color.getContext('2d').getImageData(2,2,1,1).data`)); if(tl[0]>60) throw new Error('no black frame edge '+tl); return h0+' → '+h1+' px tall'});
 ev(`$('frame').value='none'; $('caption').value=''; draw()`); await wait(50);
 T('off + contrast',()=>{ const p=Array.from(ev(`last.color.getContext('2d').getImageData(10,10,1,1).data`)); if(p.join()===px0.join()) throw new Error('unchanged '+p); return px0.slice(0,3)+' → '+p.slice(0,3)});
 ev(`$('ct').value=0; applyLook('portrait'); draw()`);
 // 4. stickers
 ev(`$('p3Tabs').querySelector('[data-tab=p3Sticker]').click()`); await wait(30);
 T('sticker icons listed',()=>ev(`$('stkIcons').children.length`));
 T('three icon sets of 32',()=>{ const r=ev(`['useful','cute','words'].map(k=>STK_SETS[k].length)`); if(r.join()!=='32,32,32') throw new Error(r); return r.join(' ')});
 const kinds=['sticker','sheet','todo','lined','dots','cal','ticket','tag'];
 for(const k of kinds){ ev(`stkOvr=${k==='sticker'?'null':`{kind:'${k}',frame:'none',text:'',n:${k==='sheet'?3:6}}`}`); const r0=ev(`(()=>{const c=buildStickerCanvas();stkOvr=null;return [c.width,c.height]})()`);   /* Dec 9: Useful kinds live in the USEFUL mod (stkOvr) */
   T('kind '+k,()=>{ if(r0[0]!==384||r0[1]<80) throw new Error(r0); return r0.join('×')}); }
 const icons=ev(`Object.keys(STK_ICONS).filter(k=>!/^(p_|k_|my_|brdDots|brdLaurel)/.test(k))`);   /* emoji packs need an emoji font; brdDots/brdLaurel draw blank in @napi-rs/canvas only (checked in Chromium: 738 / 1947 px) */
 for(const k of icons){ T('icon '+k,()=>{ ev(`stkIcon='${k}'; stkMode='icons'; stkOvr=null; $('stkUsePhoto').checked=false`); const c=ev(`buildStickerCanvas()`); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]<100) n++; if(n<200) throw new Error('ink '+n); return n+' black px'}); }
 for(const f of ['none','line','double','rounded','dashed','scallop','dots','hearts','stars','cats','film','stamp']){ T('frame '+f,()=>{ ev(`stkOvr={kind:'todo',frame:'${f}',text:'',n:6}`); const c=ev('(()=>{const c=buildStickerCanvas();stkOvr=null;return c})()'); return c.width+'×'+c.height }); }
 // sticker on photo
 ev(`src={el:PH,w:800,h:600}; stkBase=null; stkKeepBase=false; stkMode='icons'; stkOvr=null; $('stkUsePhoto').checked=true; stkIcon='cateyes'; updateZineLivePreview(true)`)   /* V1.8.3: forced = as if Sticker is open */; await wait(20);
 T('sticker on photo',()=>{ const r=ev('[src.w,src.h,!!stkBase]'); if(r[1]!==288||!r[2]) throw new Error(r); return r.join(' ')});
 ev(`$('stkUsePhoto').checked=false`);
 // 5. mural SD/HD
 ev(`panoFrames=[]; const big=document.createElement('canvas'); big.width=4000; big.height=3000; big.getContext('2d').fillRect(0,0,10,10); window.BIG=big; $('panoRes').value='sd'; addPanoCanvas(big)`); await wait(50);
 T('mural SD frame size',()=>{ const r=ev('[panoFrames[0].width,panoFrames[0].height]'); if(Math.max(...r)!==1280) throw new Error(r); return r.join('×')});
 ev(`$('panoRes').value='hd'; addPanoCanvas(BIG)`); await wait(50);
 T('mural HD frame size',()=>{ const r=ev('[panoFrames[1].width,panoFrames[1].height]'); if(Math.max(...r)!==4000) throw new Error(r); return r.join('×')});
 ev(`$('panoRes').value='sd'; $('panoRes').dispatchEvent(new Event('change'))`); await wait(50);
 T('switch to SD shrinks',()=>{ const r=ev('panoFrames.map(f=>Math.max(f.width,f.height))'); if(r.some(v=>v>1280)) throw new Error(r); return r.join(',')});
 // 6. heat chip
 ev(`lastTemp=37; heat.pct=42; heatRefresh()`);
 T('heat chip shows estimate only',()=>{ const t=ev(`$('heatTxt').textContent`); if(!/^≈\d+°C$/.test(t)) throw new Error(t); return t+' (no fresh printer reading → estimate)'});
 // 7. detection with short / uppercase UUIDs (CoreBluetooth style)
 ev(`(()=>{ const mk=(u,p)=>({uuid:u,properties:p,addEventListener(){},async startNotifications(){},async writeValueWithoutResponse(){},async writeValue(){}});
   const svc={uuid:'AE30',chars:[mk('AE01',{writeWithoutResponse:true}),mk('AE02',{notify:true}),mk('AE03',{writeWithoutResponse:true})]};
   const d={id:'c9',name:'C9',_l:[],gatt:{connected:false,async connect(){d.gatt.connected=true;return {getPrimaryServices:async()=>[{uuid:svc.uuid,getCharacteristics:async()=>svc.chars}],getPrimaryService:async()=>{throw new Error('x')}}},disconnect(){}},addEventListener(n,f){d._l.push(f)}};
   Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>d,getDevices:async()=>[]},configurable:true});
   $('printerModel').value='m02x'; connect(); })()`); await wait(150);
 T('short UUIDs → MXW01',()=>{ const v=ev(`$('printerModel').value`); if(v!=='cat') throw new Error(v); return v+', ready '+ev(`modelReady('cat')`)});
 process.exit(0);
},400);
