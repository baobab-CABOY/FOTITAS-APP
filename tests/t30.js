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
/* t30: an unknown printer is asked about before M02X commands (src/app/unknown.js). Simulation only: NOT proof that a printer works. */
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

 let asked=0, answer=false; w.confirm=()=>{ throw new Error('no browser dialogs: unreliable in Bluefy'); };
 w.__seen=(t,p)=>{ asked++; w.__q=p; }; ev(`{ const a=fotiAsk; fotiAsk=function(t,p){ a.apply(this,arguments); if(/Unknown printer|M02X/.test(t+p)){ __seen(t,p); __tap(); } } }`);
 w.__tap=()=>{ if(answer!=='wait') setTimeout(()=>{ const b=w.document.querySelectorAll('#fotiAskBtns button'); b[answer?0:1].click(); },30); };
 const m=photo(120), hdr=a=>a[0]===0x1B&&a[1]===0x40, fresh=()=>ev(`localStorage.clear()`);
 const go=async()=>{ start(m,120); await done(); }, optic=async()=>{ ev(`logEl.textContent=''; $('opticLen')&&($('opticLen').value=3)`); };
 { fresh(); const P=await conn(printer('M02X',FF,sink)); await go(); T('M02X: never asked, prints',()=>{ ok(drv()==='m02x'); ok(asked===0,'asked '+asked); ok(hdr(P.all)&&P.all.length>5000); }); w.__m02x=P.all.slice(); }
 { asked=0; const P=await conn(printer('ZZ-Mystery',FF,sink)); T('unknown FF00 printer: still guessed as M02X',()=>ok(drv()==='m02x',drv())); T('connecting alone sends nothing and asks nothing',()=>ok(P.all.length===0&&asked===0));
   answer=false; await go(); T('No: asked once, not one byte sent, print ends',()=>{ ok(asked===1,'asked '+asked); ok(P.all.length===0,P.all.length+' bytes'); ok(!ev('isPrintingSessionActive')); ok(/nothing sent/.test(log())); });
   await go(); T('next print asks again',()=>ok(asked===2&&P.all.length===0,'asked '+asked));
   answer=true; await go(); T('Yes: same bytes as an M02X',()=>{ ok(asked===3); same(P.all,w.__m02x,'unknown'); });
   P.all.length=0; await go(); T('Yes is remembered in this session',()=>ok(asked===3&&P.all.length>5000));
   const Q=await conn(printer('ZZ-Mystery',FF,sink)); await go(); T('… and the next time it connects',()=>ok(asked===3&&Q.all.length>5000));
   const R=await conn(printer('ZZ-Other',FF,sink)); answer=false; await go(); T('… but not for another printer',()=>ok(asked===4&&R.all.length===0)); }
 { asked=0; answer=true; const P=await conn(printer('',FF,sink)); await go(); T('no name: asked, allowed, not stored',()=>{ ok(asked===1&&P.all.length>5000); ok(!JSON.parse(ev(`localStorage.getItem('fotitasM02xYes')`)).includes('')); }); const Q=await conn(printer('',FF,sink)); answer=false; await go(); T('no name: another one is asked again',()=>ok(asked===2&&Q.all.length===0)); }
 { asked=0; answer=false; const P=await conn(printer('ZZ-Strip',FF,sink)); ev(`logEl.textContent=''; opticLenCm=()=>3; printOpticContinuous()`); await wait(100); await done(); T('long Optical print: No sends nothing',()=>{ ok(asked===1,'asked '+asked); ok(P.all.length===0,P.all.length+' bytes'); }); }
 { asked=0; ev(`localStorage.setItem('fotitasM02xYes','{broken')`); const P=await conn(printer('ZZ-Mystery2',FF,sink)); await go(); T('damaged memory: asks, does not crash',()=>ok(asked===1&&P.all.length===0)); }
 { asked=0; await conn(printer('MXW01',AE3,sink)); await go(); const P=await conn(printer('PeriPage_59E2_BLE',FF,sink)); await go(); T('other known printers: never asked',()=>ok(asked===0)); }

 { asked=0; answer='wait'; const P=await conn(printer('ZZ-Stop',FF,sink)); start(m,120); await wait(120); T('the question is on screen',()=>ok(!ev(`$('fotiAsk').hidden`))); ev('masterStop()'); await wait(400); T('Stop closes the question, nothing sent',()=>{ ok(ev(`$('fotiAsk').hidden`)); ok(P.all.length===0); ok(!ev('isPrintingSessionActive')); });
   start(m,120); await wait(120); ev(`$('fotiAsk').hidden=true`); await done(); T('closing the question = No',()=>ok(P.all.length===0&&!ev('isPrintingSessionActive'))); }
 { asked=0; answer=true; const P=await conn(printer('ZZ-Kid',FF,sink)); ev(`SO.on=true`); await go(); ev(`SO.on=false`); T('Selfomaton / Kid mode: no question to a guest, nothing sent',()=>ok(asked===0&&P.all.length===0)); await go(); T('… the host is asked afterwards',()=>ok(asked===1&&P.all.length>5000)); }
 { asked=0; answer=false; const P=await conn(printer('ZZ-Wizard',FF,sink)); const r=await w.eval(`wzPrint('m02x',false)`); T('Connect your own printer: No is not a test result',()=>ok(r===false&&asked===1&&P.all.length===0,r+' '+asked)); answer=true; const r2=await w.eval(`wzPrint('m02x',false)`); T('… Yes is',()=>ok(r2===true&&P.all.length>1000)); }
 { asked=0; answer=false; const P=await conn(printer('ZZ-Story',FF,sink)); ev(`SS.printing=true; SS.stop=false`); await go(); T('Short story: No ends the series',()=>ok(ev('SS.stop')===true&&P.all.length===0)); ev(`SS.printing=false; SS.stop=false`); }
 T('French and Spanish are there',()=>{ for(const l of ['fr','es']) ok(w.FOTITAS_I18N[l][w.__q],l); });

 console.log(fails?'t30: '+fails+' FAILED':'t30: all passed'); process.exit(fails?1:0);
},50);
