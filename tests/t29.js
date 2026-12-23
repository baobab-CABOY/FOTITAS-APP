const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const nc=require('@napi-rs/canvas');
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('ERR',e.message,(e.detail&&e.detail.stack||'').split('\n').slice(0,4).join('|')));
const fakeVid=nc.createCanvas(640,480);
const d=new JSDOM(require('./inline.js')(process.argv[2]),{runScripts:'dangerously',virtualConsole:vc,pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
  w.ImageData=nc.ImageData; w.eval(fs.readFileSync(require('path').join(__dirname,'..','vendor','timini','catalog.js'),'utf8')); w.TextEncoder=TextEncoder;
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
/* t25: PeriPage driver (src/app/peripage.js) against a strict fake printer. The fake parses every byte, counts flow-control
/* t29 (V1.9.3): every printer asks what paper is in it (src/app/paper.js). Simulation only: NOT proof that a printer works. */
const zlib=require('zlib'), crypto=require('crypto');
setTimeout(async ()=>{
 const ev=c=>w.eval(c), V=w.V2; let fails=0;
 const T=(n,f)=>{try{const r=f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const ok=(c,m)=>{ if(!c) throw new Error(m||'false'); }, wait=ms=>new Promise(r=>setTimeout(r,ms)), sum=a=>a.reduce((x,y)=>x+y,0);
 await wait(300);

 /* ---- 2 · fake printers ---- */
 const full=u=>u.length===4?'0000'+u+'-0000-1000-8000-00805f9b34fb':u, W=[];
 /* svc = [[service, [char, 'w' | 'n' | 'wn'], …], …]; got(char, bytes, say) = the printer */
 function printer(name,svc,got,o={}){ const P={n:0,all:[],bad:[],max:0}, cs={};
  const mk=(u,p)=>{ const c={uuid:full(u),properties:{write:p.includes('w'),writeWithoutResponse:p.includes('w'),notify:p.includes('n')},_h:[],addEventListener(n,f){c._h.push(f)},async startNotifications(){ if(P.ready) P.ready(u); },emit(b){ const dv=new w.DataView(new w.Uint8Array(b).buffer); c._h.forEach(f=>f({target:{value:dv}})); }};
   c.writeValue=c.writeValueWithoutResponse=async v=>{ const b=Array.from(new Uint8Array(v)); if(b.length>(o.cap||512)) throw new Error('Invalid Attribute Value Length'); P.n++; P.max=Math.max(P.max,b.length); P.all.push(...b); try{ got(u,b,(ch,x)=>setTimeout(()=>cs[ch].emit(x),2),P); }catch(e){ P.bad.push(e.message); } }; return cs[u]=c; };
  const list=svc.map(([s,...c])=>{ const chars=c.map(x=>mk(...x)); return {uuid:full(s),getCharacteristics:async()=>chars,getCharacteristic:async u=>chars.find(x=>x.uuid===u)}; });
  const d={id:name+Math.random(),name,_l:[],gatt:{connected:false,async connect(){ d.gatt.connected=true; return {getPrimaryServices:async()=>list,getPrimaryService:async u=>{ const s=list.find(x=>x.uuid===u); if(!s) throw new Error('no service'); return s; }}; },disconnect(){ d.gatt.connected=false; d._l.forEach(f=>f()); }},addEventListener(n,f){ d._l.push(f); }}; P.dev=d; return P; }
 ev(`Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>{window.__req=o;return __next},getDevices:async()=>[]},configurable:true}); $('poll').checked=false; $('heatSafe').checked=true`);
 const FF=[['ff00',['ff01','n'],['ff02','w'],['ff03','n']]], AE=[['ae30',['ae01','w'],['ae02','n']]], AE3=[['ae30',['ae01','w'],['ae02','n'],['ae03','w']]], F18=[['18f0',['2af1','w'],['2af0','n']]], E7=[['e7810a71-73ae-499d-8c15-faa9aef0c3f2',['bef8d6c9-9c21-4c9e-b632-bd58c1009f9f','wn']]];
 const sink=()=>{}, drv=()=>ev(`$('printerModel').value`), log=()=>ev(`logEl.textContent`);
 async function conn(P,pick,model){ ev(`if(dev&&dev.gatt.connected) disconnect(); localStorage.removeItem('fotitasDriverFor'); $('printerModel').value='m02x'; curModel=null`); w.__next=P.dev; ev(`connect()`); await wait(180);
  if(pick){ ev(`$('printerModel').value=${JSON.stringify(pick)}; $('printerModel').dispatchEvent(new Event('change'))`); await wait(30); }
  if(model!==undefined){ ev(`(()=>{const s=$('printerVariant'); s.value=${JSON.stringify(pick+'_')}+${model}; s.dispatchEvent(new Event('change'))})()`); await wait(20); } return P; }
 const pic=(h,f)=>{ const m=new w.Uint8Array(384*h); for(let y=0;y<h;y++) for(let x=0;x<384;x++) m[y*384+x]=f(x,y)?1:0; return m; }, photo=h=>pic(h,(x,y)=>((x*7+y*13+(x*y>>4))%11)<3);
 const start=(m,h)=>{ w.__m=m; ev(`heat.pct=0; logEl.textContent=''`); ev(`doPrint({mono:__m,w:384,h:${h},isTest:true},true)`); }, done=async()=>{ for(let i=0;i<1200&&ev('isPrintingSessionActive');i++) await wait(20); await wait(60); };
 const clean=P=>{ ok(!P.bad.length,P.bad.slice(0,3).join(' | ')); const f=/Print failed: ([^\n]{0,160})/.exec(log()); ok(!f,f&&f[1]); };
 const fit=(m,h,W,dpi)=>{ w.__m=m; return ev(`(()=>{const f=fitHead(__m,384,${h},{w:${W},dpi:${dpi||203}});return regPack(f.m,f.w,0,f.h,false)})()`); };   /* what must arrive */
 const same=(a,b,m)=>{ ok(a.length===b.length,(m||'')+' '+a.length+' bytes, expected '+b.length); for(let i=0;i<a.length;i++) if(a[i]!==b[i]) throw new Error((m||'')+' picture differs at byte '+i); };
 const raster=all=>{ const out=[]; let rb=0; for(let i=0;i<all.length-8;) if(all[i]===0x1D&&all[i+1]===0x76&&all[i+2]===0x30){ rb=all[i+4]|all[i+5]<<8; const n=rb*(all[i+6]|all[i+7]<<8); ok(i+8+n<=all.length,'picture cut short'); out.push(...all.slice(i+8,i+8+n)); i+=8+n; } else i++; return {out,rb}; };
 const m=photo(240), m3=photo(320);

 const chips=()=>JSON.parse(ev(`JSON.stringify([...document.querySelectorAll('#printerNote [data-paper]')].map(b=>b.dataset.paper))`)), shown=()=>!ev(`$('printerNote').hidden`), tap=async v=>{ if(!chips().length) ev('askPaper()'); ev(`document.querySelector('#printerNote [data-paper="${v}"]').click()`); await wait(40); }, lock=()=>ev(`labelLock?labelLock.wMm+'x'+labelLock.hMm:'roll'`), marked=()=>ev(`(document.querySelector('#printerNote [style*="outline"]')||{dataset:{}}).dataset.paper||''`);
 const real=async h=>{ w.__m=photo(h); ev(`heat.pct=0; logEl.textContent=''; doPrint({mono:__m,w:384,h:${h}},true)`); await done(); }, rows=P=>raster(P.all).out.length/48;

 /* 1 · every kind of printer asks */
 const ISSC=[['49535343-fe7d-4ae5-8fa9-9fafd205e455',['49535343-8841-43f4-a8d4-ecbe34729bb3','w'],['49535343-1e4d-4bd9-ba61-23c647249616','n']]];
 for(const [n,s] of [['M02X',FF],['T02',FF],['MXW01',AE3],['GB03',AE],['SC03h',AE],['M110',FF],['D30',FF],['PeriPage_59E2_BLE',FF],['P2S',FF],['MTP-2',F18],['LuckP_D1',FF],['Paperang_P1',FF],['RP420',FF],['R22_61FF',FF],['P21',FF],['P15_1234',FF],['Nobody knows',FF],['Nobody knows 2',ISSC]]){
  await conn(printer(n,s,sink)); T('asks for the paper: '+n+' ('+drv()+')',()=>{ const c=chips(); ok(shown(),'question hidden'); ok(c.includes('roll')&&c.includes('custom')&&c.length>=5,c.join()); }); }
 { const P=await conn(printer('M110',FF,sink)); T('label printer: sizes first; roll printer: roll first',()=>ok(chips()[0]!=='roll')); await conn(printer('M02X',FF,sink)); T('… and the roll first on an M02X',()=>ok(chips()[0]==='roll')); }

 /* 2 · the choice does something on a roll printer, and its commands stay the same */
 ev(`localStorage.clear(); setLabelLock(null)`);
 { const P=await conn(printer('M02X',FF,sink)); await real(500); const before=P.all.slice(); T('M02X, nothing chosen: prints the whole picture',()=>{ clean(P); ok(lock()==='roll'); ok(rows(P)>=500,rows(P)); });
  P.all.length=0; await tap('40x30'); await real(500); T('M02X, 40×30 chosen: one label high, same commands around it',()=>{ clean(P); const r=rows(P); ok(r>=240&&r<=240+(raster(before).out.length/48-500),r+' rows'); const strip=a=>{ const o=[]; for(let i=0;i<a.length;) if(a[i]===0x1D&&a[i+1]===0x76&&a[i+2]===0x30){ i+=8+(a[i+4]|a[i+5]<<8)*(a[i+6]|a[i+7]<<8); } else o.push(a[i++]); return o.join(); }; ok(strip(before)===strip(P.all),'commands changed'); ok(ev('labelMedia()')==='continuous'); });
  P.all.length=0; ev('askPaper()'); await tap('roll'); await real(500); T('back to the roll: exactly the first bytes',()=>ok(P.all.join()===before.join())); }

 /* 3 · each printer keeps its own paper */
 ev(`localStorage.clear(); setLabelLock(null)`);
 { await conn(printer('R22_61FF',FF,sink)); await tap('50x30'); T('R22: 50×30 with the gap sensor',()=>ok(lock()==='50x30'&&ev('labelMedia()')==='gap'));
  await conn(printer('M02X',FF,sink)); T('M02X after it: roll, not the R22 label',()=>{ ok(lock()==='roll',lock()); ok(shown()); });
  await conn(printer('R22_61FF',FF,sink)); T('R22 again: 50×30 is back and marked',()=>{ ok(lock()==='50x30',lock()); ok(marked()==='50x30',marked()); ok(shown()); });
  await conn(printer('PeriPage_59E2_BLE',FF,sink)); await tap('50x50:round'); T('PeriPage: round label, no gap command',()=>{ ok(lock()==='50x50'&&ev('LBL.shape')==='round'); ok(ev('labelMedia()')==='continuous'); });
  await conn(printer('M110',FF,sink)); await tap('roll'); await conn(printer('PeriPage_59E2_BLE',FF,sink)); T('PeriPage again: round label is back',()=>ok(lock()==='50x50'&&ev('LBL.shape')==='round',lock()));
  await conn(printer('M110',FF,sink)); T('M110 again: roll',()=>ok(lock()==='roll'&&marked()==='roll',lock()+' '+marked())); }
 const off=()=>ev(`if(dev&&dev.gatt.connected) disconnect()`), wipe=()=>{ off(); ev(`setLabelLock(null); $('labelMedia').value='auto'; localStorage.clear()`); }, pickOff=async(id)=>{ ev(`paperApply(paperById('${id}'))`); await wait(30); };
 { wipe(); ev(`localStorage.setItem('fotitasPaper:M110','40x30')`); await conn(printer('M110',FF,sink)); T('a choice from before V1.9.3 still counts',()=>ok(lock()==='40x30',lock())); }
 { wipe(); ev(`localStorage.setItem('fotitasPaper:M110','40x30'); localStorage.setItem('fotitasPaperBefore','{"w":50,"h":80,"s":"rect","sen":"mark"}')`); await conn(printer('M02X',FF,sink)); T('update, roll printer first: roll',()=>ok(lock()==='roll')); await conn(printer('M110',FF,sink)); T('update: the newer 50×80 with black mark wins over the old button',()=>ok(lock()==='50x80'&&ev('labelMedia()')==='mark',lock()+' '+ev('labelMedia()')));
  await conn(printer('R22_61FF',FF,sink)); T('… and does not go to a second printer',()=>ok(lock()==='roll',lock())); }
 { wipe(); await conn(printer('M110',FF,sink)); await tap('40x30'); off(); await wait(20); await pickOff('50x80'); await conn(printer('M110',FF,sink)); T('chosen without a printer: stays when it connects',()=>ok(lock()==='50x80',lock())); await conn(printer('M02X',FF,sink)); T('… for that printer only',()=>ok(lock()==='roll',lock())); await conn(printer('M110',FF,sink)); T('… and is remembered',()=>ok(lock()==='50x80',lock()));
  off(); await wait(20); ev(`$('labelNudgeX').value=1; $('labelNudgeX').dispatchEvent(new Event('input'))`); await wait(30); await conn(printer('M02X',FF,sink)); T('moving a slider without a printer is not a paper choice',()=>ok(lock()==='roll',lock())); }
 { wipe(); await conn(printer('M02X',FF,sink)); await tap('40x30'); await conn(printer('M110',FF,sink)); T('a new label printer does not start on the M02X label',()=>ok(lock()==='roll'&&marked()==='',lock()+marked()));
  await tap('40x30'); ev(`$('labelMedia').value='mark'; $('labelMedia').dispatchEvent(new Event('change'))`); await wait(30); await conn(printer('M02X',FF,sink)); await conn(printer('M110',FF,sink)); T('black mark set in Advanced is remembered',()=>ok(ev('labelMedia()')==='mark',ev('labelMedia()'))); }

 /* 4 · Stop before a compressed picture, and a broken connection in the middle of one */
 { wipe(); const noise=pic(1600,()=>Math.random()<.5), heads=a=>{ let n=0; for(let i=0;i<a.length-1;i++) if(a[i]===0x1F&&a[i+1]===0x10) n++; return n; }, credit=(c,b,say)=>{ if(c==='ff02') say('ff03',[1,1]); };
  { let hit=0; const P=await conn(printer('S2_1234',FF,(c,b,say)=>{ credit(c,b,say); if(!hit++) ev('streamAbort=true'); })); start(noise,1600); await done(); T('Stop in the first bytes: the compressed picture never starts',()=>{ ok(drv()==='marklife2',drv()); ok(P.all.length<80,P.all.length+' bytes sent after Stop'); }); }
  { const P=await conn(printer('S2_1234',FF,(c,b,say)=>{ credit(c,b,say); })); const ch=ev(`REG.marklife2.find()`), w0=ch.writeValueWithoutResponse; let n=0; ch.writeValue=ch.writeValueWithoutResponse=async v=>{ if(++n>20&&n<32) throw new Error('GATT operation failed'); return w0(v); }; start(noise,1600); await done(); T('error in the middle: the picture is not sent twice',()=>{ ok(/Print failed/.test(log()),'no error seen'); ok(heads(P.all.slice(0,60))===1); ok(P.all.length<6000,P.all.length+' bytes'); }); } }
 { ev(`localStorage.clear(); localStorage.setItem('fotitasLabelPrefs',JSON.stringify({media:'gap',size:'50x30'})); disconnect(); setLabelLock(null); $('printerModel').value='m02x'; restoreLabelPrefs()`); T('opening the app: a saved label does not cut roll pictures before a printer is there',()=>ok(!ev('labelOn()')&&lock()==='50x30')); }
 { wipe(); ev(`localStorage.setItem('fotitasPaperSet:M02X','{"w":9999,"h":-1}')`); await conn(printer('M02X',FF,sink)); T('damaged memory is ignored',()=>ok(lock()==='roll'&&shown())); }
 { await conn(printer('M02X',FF,sink)); await tap('custom'); await wait(150); T('Custom… opens the size fields',()=>ok(!ev(`$('lpCustom').hidden`)&&lock()==='roll')); ev(`$('lpW').value=40; $('lpH').value=30; $('lpPaper').value='custom'; $('lpPaper').dispatchEvent(new Event('change'))`); T('… and they stay open at 40×30',()=>ok(!ev(`$('lpCustom').hidden`))); ev(`$('lpW').value=33; $('lpH').value=44; $('lpH').dispatchEvent(new Event('change'))`); await wait(40); T('custom size is used and remembered',()=>ok(lock()==='33x44'&&ev('labelOn()'),lock()));
  await conn(printer('MXW01',AE3,sink)); await conn(printer('M02X',FF,sink)); T('… and back on the next visit',()=>ok(lock()==='33x44'&&marked()==='custom',lock()+' '+marked())); }

 console.log(fails?'t29: '+fails+' FAILED':'t29: all passed'); process.exit(fails?1:0);
},50);
