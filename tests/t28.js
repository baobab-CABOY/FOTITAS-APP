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
/* t28 (V1.9.2): Rongta R22 / R22A driver and the shared sender (src/printers/). The fake printer is strict and has its own parser. Simulation only: NOT proof that a printer works. */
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

 /* names: nothing the app knew before moves, except the Nelko that was read as a Phomemo P2 */
 { const names=JSON.parse(ev(`JSON.stringify([...new Set([].concat(...PRINTER_MODELS.filter(m=>m.drv!=='none'&&!V2.DRV[m.drv]).map(m=>m.names), ...PRINTERS.map(p=>p.names)))])`)); const P=await conn(printer('x',FF,sink)), moved=[];
  for(const n of names) for(const q of ['','_1A2B']){ P.dev.name=n+q; if(!ev(`(()=>{const a=V2.oldDetect(), known=modelMatches(dev.name).some(m=>m.drv===a); return a===detectModel()||!known})()`)) moved.push(n+q);   /* a guess from the services may move, a table match never */ } T('no known name is detected differently',()=>{ ok(!moved.length,moved.slice(0,5).join(' ; ')); return names.length*2+' names'; }); }
 for(const n of ['R22','R22_61FF','R22A','R22A_1']){ await conn(printer(n,FF,sink)); T(n+' → rongta',()=>ok(drv()==='rongta',drv())); }
 for(const n of ['P21','P21_AB12','P22']){ const P=await conn(printer(n,FF,sink)); T(n+' (Nelko): not a Phomemo P2; its own driver when that is in the build',()=>ok(ev(`detectModel()`)===(ev(`!!V2.DRV.label2`)?'label2':null),ev(`String(detectModel())`))); }
 for(const n of ['P2','P2S_12']){ await conn(printer(n,FF,sink)); T(n+' stays Phomemo P2',()=>ok(drv()==='phomemo',drv())); }
 for(const n of ['M02X','M02','M110']){ const P=await conn(printer(n,FF,sink)); const was=drv(); T(n+' keeps its driver',()=>ok(was===(n==='M110'?'m110':'m02x'),was)); }
 { const P=await conn(printer('M02X',FF,sink),'rongta'); start(m,240); await done(); T('rongta is refused on an M02X',()=>{ ok(!P.n,P.n+' writes'); ok(/refused/.test(log())); }); }
 { ev(`$('bleDry').checked=true`); const P=await conn(printer('R22_1',FF,sink)); start(m,240); await done(); T('dry run sends nothing',()=>{ clean(P); ok(!P.n,P.n+' writes'); }); ev(`$('bleDry').checked=false`); }

 /* Rongta R22: a strict fake with its own parser. Checks every checksum and the handshake, unpacks the picture from the tree it received, splits its answers in 20-byte pieces */
 { const ISSC='49535343-fe7d-4ae5-8fa9-9fafd205e455', IW='49535343-8841-43f4-a8d4-ecbe34729bb3', IN='49535343-1e4d-4bd9-ba61-23c647249616', R22=[['ff00',['ff01','n'],['ff02','w'],['ff03','n']],[ISSC,[IN,'n'],[IW,'w']]], SER='R22-FAKE-01';
  const crc=b=>zlib.crc32(Buffer.from(b),0x76953521), le=n=>[n&255,n>>8], frame=(h,a,b,d)=>{ const body=[h,a,b,...le(d.length),...d], c=crc(body); return [0xA3,0x1E,0x1C,0,...le(body.length),...body,c&255,c>>>8&255,c>>>16&255,c>>>24]; };
  const fake=(S,o={})=>(c,b,say)=>{ S.chars.add(c); if(c==='ff02') say('ff03',[1,1]); if(o.mute||(o.only&&c!==o.only)) return; const out=c==='ff02'?'ff01':IN;
   const tell=f=>{ for(let i=0;i<f.length;i+=20) say(out,f.slice(i,i+20)); }, st=v=>frame(0x21,1,0x13,[1,2,0,...le(v)]);
   S.buf.push(...b); while(S.buf.length>=6){ const a=S.buf; ok(a[0]===0xA3&&a[1]===0x1E&&a[2]===0x1C&&a[3]===0,'frame start'); const n=a[4]|a[5]<<8; ok(n+10<=2050,'packet too large'); if(a.length<n+10) return;
    const f=a.splice(0,n+10), body=f.slice(6,6+n), d=body.slice(5); ok((f[6+n]|f[7+n]<<8|f[8+n]<<16|f[9+n]<<24)>>>0===crc(body),'checksum'); ok(d.length===(body[3]|body[4]<<8),'length'); const k=body[1]<<8|body[2]; S.cmd.push(k);
    ok(body[0]===(k===0x50D?0x10:0x11),'type of '+k.toString(16));
    if(k===0x101) tell(frame(0x21,1,1,[1,1,0,23,2,1,0,0,3,2,0,...le(2050)])); if(k===0x106) tell(frame(0x21,1,6,[...Buffer.from(SER)]));
    if(k===0x102){ const want=crypto.createHash('md5').update(SER+'D932A43C3084B1D3').digest('hex').slice(8,24); ok(Buffer.from(d).toString()===want,'proof'); S.hand=true; tell(frame(0x21,1,2,[])); }
    if(k===0x104) tell(frame(0x21,1,4,[1,1,0,2,2,1,0,3,3,1,0,203,4,2,0,...le(384)])); if(k===0x504){ ok(d.length===3&&d[0]===3&&d[1]===8&&d[2]<16,'density'); S.dens=d[2]; }
    if(k===0x113){ if(S.ended&&S.idle++>1) S.left=S.left===undefined?2:S.left-1; const v=o.fault||(S.left>0?128:0); if(v&128) S.printed=1; tell(st(v)); }
    if(k===0x50B){ ok(S.hand,'picture before the handshake'); S.jobs++; S.rows=[]; S.idle=0; S.left=undefined; S.ended=false; }
    if(k===0x50E){ const m=d.length/4, v=i=>d[i*2]|d[i*2+1]<<8, pre=[], mid=[]; for(let i=0;i<m;i++){ pre.push(v(i)); mid.push(v(m+i)); } let p=0; const build=(a,z)=>{ const x=pre[p++], i=mid.indexOf(x,a); ok(i>=a&&i<z,'tree'); return i===a&&z===a+1?{x}:{l:build(a,i),r:build(i+1,z)}; }; S.tree=build(0,m); ok(p===m,'tree size'); S.no=0; }
    if(k===0x50D){ ok((d[0]|d[1]<<8)===S.no++,'packet number'); ok((d[2]|d[3]<<8)===d.length-4,'packet size'); ok(d[4]===0x11&&(d[5]|d[6]<<8)===48,'row width'); const q=d.slice(12), bits=q.length*8-d[11]; let t=S.tree, r=0; for(let i=0;i<bits;i++){ t=q[i>>3]&(128>>(i&7))?t.r:t.l; if(t.x!==undefined){ S.rows.push(t.x); r++; t=S.tree; } } ok(t===S.tree&&r%48===0,'packet does not end on a row'); }
    if(k===0x50C) S.ended=true; } };
  const S0=()=>({buf:[],cmd:[],chars:new Set(),rows:[],jobs:0,idle:0});
  { const S=S0(), P=await conn(printer('R22_61FF',R22,fake(S))); start(m,240); await done(); T('rongta R22: handshake, whole picture, waits until printed',()=>{ ok(drv()==='rongta',drv()); clean(P); same(S.rows,fit(m,240,384)); ok(S.jobs===1&&S.ended&&S.printed===1&&S.dens===8); ok(/says it printed/.test(log()),'end'); ok(P.max<=180); });
    S.cmd.length=0; start(photo(480),480); await done(); T('rongta R22: second print, no second handshake, new dots',()=>{ clean(P); same(S.rows,fit(photo(480),480,384)); ok(S.jobs===2&&!S.cmd.includes(0x102)); }); }
  { const S=S0(), P=await conn(printer('R22A',R22,fake(S,{only:IW}))); const all=pic(240,()=>true); start(all,240); await done(); T('rongta R22: silent FF00 → the other channel; all black',()=>{ clean(P); same(S.rows,fit(all,240,384)); ok(/serial channel/.test(log())); }); }
  { const S=S0(), P=await conn(printer('R22_61FF',R22,fake(S,{mute:true}))); start(m,240); await done(); T('rongta R22: no answer = clear error, no picture sent',()=>{ ok(/did not answer/.test(log())); ok(!S.jobs&&P.n<10,P.n+' writes'); }); }
  { const S=S0(), P=await conn(printer('R22_61FF',R22,fake(S,{fault:2}))); start(m,240); await done(); T('rongta R22: no paper stops before the picture',()=>{ ok(/no paper/.test(log())); ok(!S.jobs); }); }
  { const S=S0(), P=await conn(printer('R22_61FF',R22,fake(S))); start(photo(700),700); for(let i=0;i<900&&S.rows.length<4800;i++) await wait(5); const at=S.rows.length; ev('masterStop()'); await done(); await wait(300); T('rongta R22: Stop closes the picture between two packets',()=>{ ok(!P.bad.length,P.bad[0]); ok(S.ended&&!S.buf.length,'left open'); ok(at<700*48&&S.rows.length-at<48*40,(S.rows.length-at)/48+' rows after Stop'); });
    start(m,240); await done(); T('rongta R22: the next print after Stop is whole',()=>{ clean(P); same(S.rows,fit(m,240,384)); }); }
  T('rongta R22: bytes as compared with the reference (2026-12-23)',()=>{ const d=new w.Uint8Array(48*64).map((_,i)=>(i*i>>3)&255), h=crypto.createHash('sha1').update(Buffer.from(V.cat(V.rongta.image(d,48,2050)))).digest('hex'); ok(h==='219ea64fd7bc8ddff58d49b083acfdc5b0b8672b',h); }); }

 console.log(fails?'t28: '+fails+' FAILED':'t28: all passed'); process.exit(fails?1:0);
},50);
