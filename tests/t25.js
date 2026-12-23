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
/* t25: PeriPage driver (src/app/peripage.js) against a strict fake printer. The fake parses every byte, counts flow-control
   credits, drops the link on writes it cannot take, and answers like the published captures. Simulation only: NOT proof that a real PeriPage prints. */
const zlib=require('zlib');
setTimeout(async ()=>{
 const ev=c=>w.eval(c); let fails=0;
 const T=(n,f)=>{try{const r=f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const ok=(c,m)=>{ if(!c) throw new Error(m||'false'); }, wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(300);
 const U=u=>'0000'+u+'-0000-1000-8000-00805f9b34fb';
 /* o: name, fw, grant = initial credits (0 = none), lost = the initial grant never arrives, silent = no notifications, cap = biggest write, fault = {at: raster bytes, code} */
 function printer(o){
   const P={jobs:0,open:false,rows:[],rb:0,feeds:[],dens:[],bad:[],buf:[],need:0,out:0,free:o.grant||4,sizes:[],raster:0,cur:null,t:[]};
   const ch=(u,props)=>({uuid:U(u),properties:props,_h:[],addEventListener(n,f){this._h.push(f)},async startNotifications(){ if(u==='ff03'&&!o.silent&&!o.lost){ this.emit([1,o.grant||4]); this.emit([2,100,0]); } },emit(b){ const dv=new w.DataView(new w.Uint8Array(b).buffer); this._h.forEach(f=>f({target:{value:dv}})); }});
   const n1=ch('ff01',{notify:true}), n3=ch('ff03',{notify:true}), wr=ch('ff02',{write:true,writeWithoutResponse:true});
   const say=b=>{ if(!o.silent) setTimeout(()=>n1.emit(b),3); };
   const row=b=>{ P.rows.push(...b); };
   const parse=()=>{ const b=P.buf; while(b.length){
     if(P.need){ const n=Math.min(P.need,b.length); const x=b.splice(0,n); P.cur.push(...x); P.need-=n; P.raster+=n; if(!P.need) P.end(P.cur);
       if(o.fault&&!P.faulted&&P.raster>=o.fault.at){ P.faulted=true; say([0xFF,o.fault.code]); } continue; }
     if(b[0]===0){ b.shift(); continue; }
     if(b[0]===0x10&&b[1]===0xFF){ if(b.length<4) return;
       if(b[2]===0xFE||b[2]===0xF1){ const e=b[3]===0x45; if(e!==P.open) P.bad.push(e?'end without start':'start inside a job'); P.open=!e; if(e){ P.jobs++; say([0x4F,0x4B,0xAA]); } b.splice(0,4); }
       else if(b[2]===0x10){ if(b.length<5) return; P.dens.push(b[4]); b.splice(0,5); say([0x4F,0x4B]); }
       else if(b[2]===0x20){ b.splice(0,4); if(o.fw) say([...Buffer.from(o.fw)]); }
       else { P.bad.push('10ff '+b[2].toString(16)); b.splice(0,4); } continue; }
     if(b[0]===0x1D&&b[1]===0x76){ if(b.length<8) return; const h=b.splice(0,8); if(!P.open) P.bad.push('raster outside a job'); P.rb=h[4]|h[5]<<8; P.need=P.rb*(h[6]|h[7]<<8); P.cur=[]; P.end=row; continue; }
     if(b[0]===0x1F&&b[1]===0){ if(b.length<10) return; const h=b.splice(0,10); P.rb=h[2]<<8|h[3]; const rows=h[4]<<8|h[5]; P.need=h[6]*2**24+(h[7]<<16)+(h[8]<<8)+h[9]; P.cur=[];
       P.end=x=>{ const raw=zlib.inflateSync(Buffer.from([0x78,0x9c,...x])); if(raw.length!==P.rb*rows) P.bad.push('inflated size'); row(raw); }; continue; }
     if(b[0]===0x1F&&b[1]===0xB2){ if(b.length<3) return; b.splice(0,3); continue; }
     if(b[0]===0x1B&&b[1]===0x4A){ if(b.length<3) return; P.feeds.push(b[2]); b.splice(0,3); continue; }
     if(b[0]===0x1D&&b[1]===0x0C){ P.feeds.push('label'); b.splice(0,2); continue; }
     if(b.length<2) return; P.bad.push('garbage '+b[0].toString(16)); b.shift(); } };
   wr.writeValueWithoutResponse=wr.writeValue=async v=>{ const b=Array.from(new Uint8Array(v)); if(b.length>(o.cap||100)) throw new Error('Invalid Attribute Value Length');
     P.sizes.push(b.length); P.t.push(Date.now()); if(!o.silent){ if(--P.free<0) P.bad.push('write without a credit'); setTimeout(()=>{ P.free++; n3.emit([1,1]); },6); } P.buf.push(...b); parse(); };
   const d={id:o.name+Math.random(),name:o.name,_l:[],gatt:{connected:false,async connect(){ d.gatt.connected=true; const s={uuid:U('ff00'),getCharacteristics:async()=>[n1,wr,n3]}; return {getPrimaryServices:async()=>[s],getPrimaryService:async()=>s}; },disconnect(){ d.gatt.connected=false; d._l.forEach(f=>f()); }},addEventListener(n,f){ d._l.push(f); }};
   P.dev=d; return P; }
 w.__next=null; ev(`Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>{window.__req=o;return __next},getDevices:async()=>[]},configurable:true}); $('poll').checked=false; $('heatSafe').checked=true`);
 const conn=async o=>{ const P=printer(o); ev(`if(dev&&dev.gatt.connected) disconnect()`); w.__next=P.dev; ev(`connect()`); await wait(250); return P; };
 const pic=(h,f)=>{ const m=new w.Uint8Array(384*h); for(let y=0;y<h;y++) for(let x=0;x<384;x++) m[y*384+x]=f(x,y)?1:0; return m; };
 const photo=h=>pic(h,(x,y)=>((x*7+y*13+(x*y>>4))%11)<3);
 const start=(m,h)=>{ w.__m=m; ev(`heat.pct=0; logEl.textContent=''`); ev(`doPrint({mono:__m,w:384,h:${h},isTest:true},true)`); };
 const done=async()=>{ for(let i=0;i<1200&&ev('isPrintingSessionActive');i++) await wait(25); await wait(80); };
 const log=()=>ev(`logEl.textContent`), pack=(m,h)=>{ const o=[]; for(let y=0;y<h;y++) for(let b=0;b<48;b++){ let v=0; for(let i=0;i<8;i++) if(m[y*384+b*8+i]) v|=128>>i; o.push(v); } return o; };
 const clean=P=>{ ok(!P.bad.length,P.bad.slice(0,3).join(' | ')); ok(!P.open,'job left open'); ok(!P.need,'printer still expects '+P.need+' bytes'); };
 let P,m=photo(600), want=pack(m,600).join();

 P=await conn({name:'PeriPage_1A2B_BLE',fw:'V1.36_203dpi'}); start(m,600); await done();
 T('A6: detected, every dot arrives, one closed job, feed 96',()=>{ ok(ev(`$('printerModel').value`)==='peripage'); clean(P); ok(P.rows.join()===want,'picture differs'); ok(P.jobs===1&&P.feeds.join()==='96',P.jobs+' '+P.feeds); ok(/job accepted/.test(log()),'no AA'); return P.sizes.length+' writes'; });
 start(m,600); await done(); T('A6: second print on the same connection',()=>{ clean(P); ok(P.jobs===2&&P.rows.length===2*600*48); });
 P=await conn({name:'PeriPage_1A2B_BLE',fw:'V1.36_203dpi',lost:true}); start(m,600); await done();
 T('A6: start-up credits lost by the browser',()=>{ clean(P); ok(P.rows.join()===want,'picture differs'); });
 P=await conn({name:'PERIPAGE_235C_BLE',silent:true}); start(m,600); await done();
 T('no notifications at all: fixed speed, never faster than 90 rows/s',()=>{ clean(P); ok(P.rows.join()===want,'picture differs'); const s=(P.t[P.t.length-1]-P.t[8])/1000, r=600/s; ok(r<92,Math.round(r)+' rows/s'); return Math.round(r)+' rows/s'; });
 T('picker lists every PeriPage name style',()=>{ const f=w.__req.filters.map(x=>x.namePrefix); ['PeriPage','PERIPAGE','Peripage','PPG'].forEach(n=>ok(f.includes(n),n)); });
 P=await conn({name:'PeriPage_1A2B_BLE',fw:'V1.36_203dpi',cap:20}); start(m,600); await done();
 T('phone that refuses writes over 20 bytes',()=>{ clean(P); ok(P.rows.join()===want,'picture differs'); ok(Math.max(...P.sizes)<=20); });
 for(const [name,fw] of [['PeriPage+064E_BLE','V2.11_304dpi'],['PeriPage_9F01_BLE','V1.12_304dpi']]){ P=await conn({name,fw}); start(m,600); await done();
  T('A6+ '+name+': 576 dots, right height',()=>{ clean(P); ok(P.rb===72,'row '+P.rb); const n=P.rows.length/72; ok(Math.abs(n-887)<2,n+' rows'); return n+' rows'; }); }
 P=await conn({name:'PPG_P21_F530',fw:'V1.26_203dpi'}); start(m,600); await done(); T('P21: density doubled',()=>{ clean(P); ok(P.dens.join()==='2',P.dens); ok(P.rows.join()===want); });
 P=await conn({name:'PPG_P21+_X',fw:'V1.0_304dpi'}); start(m,600); await done(); T('P21+: packed format unpacks to the picture',()=>{ clean(P); ok(P.rb===72&&Math.abs(P.rows.length/72-887)<2,P.rb+' '+P.rows.length/72); });
 P=await conn({name:'PPG_A40_1',fw:'V1.4.5_SD'}); start(m,600); await done(); T('A40: 1728 dots, picture in the middle',()=>{ clean(P); ok(P.rb===216); ok(P.rows.slice(84,132).join()===want.split(',').slice(0,48).join(),'not centred'); ok(P.rows.length===600*216); });
 P=await conn({name:'PPG_P10Pro_1'}); start(m,600); await done(); T('P10: 96 dots',()=>{ clean(P); ok(P.rb===12); });
 P=await conn({name:'PeriPage_1A2B_BLE',fw:'V1.36_203dpi'}); start(m,600); for(let i=0;i<200&&P.raster<4800;i++) await wait(10); ev('masterStop()'); await wait(50); start(m,600); await done(); for(let i=0;i<100&&P.jobs<2;i++) await wait(50);
 T('Stop closes the job with white rows; the next print is whole',()=>{ clean(P); ok(P.jobs===2,P.jobs+' jobs'); ok(P.rows.slice(-600*48).join()===want,'second picture differs'); const first=P.rows.length-600*48; ok(first===512*48,first/48+' rows'); ok(P.rows.slice(first-4800,first).every(x=>!x),'kept printing after Stop'); });
 for(const [code,txt] of [[1,'no paper'],[3,'too hot']]){ P=await conn({name:'PeriPage_1A2B_BLE',fw:'V1.36_203dpi',fault:{at:4800,code}}); start(m,600); await done();
  T('printer says '+txt+': stops, job closed, message shown',()=>{ clean(P); ok(new RegExp(txt).test(log()),'log'); ok(P.rows.slice(-4800).every(x=>!x),'kept printing'); ok(new RegExp(txt).test(ev(`$('info').textContent`)),ev(`$('info').textContent`)); }); }
 P=await conn({name:'PeriPage_1A2B_BLE',fw:'V1.36_203dpi'}); const hot=pic(1600,()=>true); ev(`window.__hw=heatWait; window.__waits=0; heatWait=async t=>{ __waits++; __open=false; heat.pct=t; }`); start(hot,1600); await done(); ev(`heatWait=__hw`);
 T('long black print: heat guard pauses only between closed jobs',()=>{ clean(P); ok(ev('__waits')>=1,'never paused'); ok(P.jobs===ev('__waits')+1,P.jobs+' jobs'); ok(P.rows.length===1600*48&&P.rows.every(x=>x===255)); return ev('__waits')+' pauses'; });
 ev(`$('bleDry').checked=true`); P=await conn({name:'PeriPage_1A2B_BLE'}); start(m,600); await done(); ev(`$('bleDry').checked=false`); T('dry run writes nothing',()=>ok(!P.sizes.length));
 console.log(fails?'t25: '+fails+' FAILED':'t25: all passed'); process.exit(fails?1:0);
},50);
