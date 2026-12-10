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
 // fake Web Bluetooth: records requestDevice options, returns the device queued in NEXT
 ev(`(()=>{
  const B=u=>'0000'+u+'-0000-1000-8000-00805f9b34fb';
  const mkChar=(uuid,props,onw)=>{const c={uuid,properties:props,log:[],_h:[],
    writeValueWithoutResponse:async function(b){c.log.push(new Uint8Array(b)); if(onw) onw(new Uint8Array(b),c);},
    writeValue:async function(b){c.log.push(new Uint8Array(b)); if(onw) onw(new Uint8Array(b),c);},
    addEventListener(n,f){c._h.push(f)}, async startNotifications(){}, emit(bytes){const dv=new DataView(new Uint8Array(bytes).buffer);c._h.forEach(f=>f({target:{value:dv}}))}};return c;};
  const mkDev=(name,svcs)=>{ const d={id:'d'+name,name,svcs,_l:[],gatt:{connected:false,async connect(){d.gatt.connected=true;return {getPrimaryServices:async()=>svcs.map(s=>({uuid:s.uuid,getCharacteristics:async()=>s.chars})),getPrimaryService:async u=>{const s=svcs.find(x=>x.uuid===u); if(!s) throw new Error('no svc'); return {getCharacteristic:async cu=>{const c=s.chars.find(x=>x.uuid===cu); if(!c) throw new Error('no char'); return c;}};}}},disconnect(){d.gatt.connected=false;d._l.forEach(f=>f())}},addEventListener(n,f){d._l.push(f)}}; return d; };
  const NBS='e7810a71-73ae-499d-8c15-faa9aef0c3f2', NBC='bef8d6c9-9c21-4c9e-b632-bd58c1009f9f';
  const D={};
  D.m02x=mkDev('M02X-AB12',[{uuid:B('ff00'),chars:[mkChar(B('ff02'),{writeWithoutResponse:true,write:true}),mkChar(B('ff03'),{notify:true})]}]);
  const mxN=mkChar(B('ae02'),{notify:true});
  D.cat=mkDev('MXW01',[{uuid:B('ae30'),chars:[mkChar(B('ae01'),{writeWithoutResponse:true}),mxN,mkChar(B('ae03'),{writeWithoutResponse:true})]}]);
  const gbN=mkChar(B('ae02'),{notify:true}); let rows=0;
  const gb01=mkChar(B('ae01'),{writeWithoutResponse:true,write:true},b=>{ if(b[2]===0xA2){rows++; if(rows===5){gbN.emit([0x51,0x78,0xAE,1,1,0,0x10,0,0xff]); setTimeout(()=>gbN.emit([0x51,0x78,0xAE,1,1,0,0x00,0,0xff]),120);} } });
  D.gb0x=mkDev('GB03-1234',[{uuid:B('ae30'),chars:[gb01,gbN]}]);
  D.m110=mkDev('M110-0042',[{uuid:B('ff00'),chars:[mkChar(B('ff02'),{writeWithoutResponse:true,write:true})]}]);
  const NBR={0xC1:0xC2,0x21:0x31,0x23:0x33,0x01:0x02,0x03:0x04,0x13:0x14,0x15:0x16,0xE3:0xE4,0xA3:0xB3,0xF3:0xF4,0x20:0x30,0x86:0xD3,0xA5:0xB5,0x40:0x48}; const nbc=mkChar(NBC,{writeWithoutResponse:true,write:true,notify:true},(b,c)=>{ if(b[0]===3) b=b.subarray(1); if(b[0]!==0x55||b[2]===0x85||b[2]===0x84||b[2]===0x83) return; const cmd=b[2]; let data=[1]; if(cmd===0xA3) data=[0,1,100,100]; if(cmd===0x40) data=[0x09,0x00]; if(cmd===0xC1) data=[1]; const o=[0x55,0x55,NBR[cmd]||cmd+1,data.length,...data]; let x=(cmd+1)^data.length; data.forEach(v=>x^=v); o.push(x,0xaa,0xaa); setTimeout(()=>c.emit(o),3); });
  D.niimbot=mkDev('D110-XYZ',[{uuid:NBS,chars:[nbc]}]);
  D.escpos=mkDev('GOOJPRT-MTP',[{uuid:B('18f0'),chars:[mkChar(B('2af1'),{writeWithoutResponse:true,write:true})]}]);
  D.unknown=mkDev('Gizmo',[{uuid:B('1234'),chars:[mkChar(B('5678'),{write:true})]}]);
  D.noname=mkDev('',[{uuid:B('18f0'),chars:[mkChar(B('2af1'),{writeWithoutResponse:true})]}]);
  window.D=D; window.REQ=[]; window.NEXT=null;
  Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>{REQ.push(o); return NEXT;},getDevices:async()=>[]},configurable:true});
 })()`);
 const conn=async k=>{ ev(`if(dev&&dev.gatt.connected) disconnect(); NEXT=D.${k}`); ev(`connect()`); await wait(150); };
 const done=async()=>{ for(let i=0;i<400 && ev('isPrintingSessionActive');i++) await wait(50); };
 // 1. picker filtered by default
 await conn('m02x');
 T('filtered picker',()=>{const o=ev('REQ[REQ.length-1]'); if(o.acceptAllDevices) throw new Error('not filtered'); const np=o.filters.filter(f=>f.namePrefix).map(f=>f.namePrefix); const sv=o.filters.filter(f=>f.services).map(f=>f.services[0]);
   for(const need of ['M02','MXW01','GB0','M110','D110','GOOJPRT']) if(!np.includes(need)) throw new Error('missing '+need);
   if(!sv.some(s=>s.startsWith('0000ae30'))) throw new Error('no ae30 filter'); if(!o.optionalServices.length) throw new Error('no optionalServices');
   return np.length+' name prefixes, '+sv.length+' service filters'});
 T('m02x detected',()=>{const v=ev(`$('printerModel').value`); if(v!=='m02x') throw new Error(v); return v+' ready='+ev(`modelReady('m02x')`)});
 // 2. ALL chip
 ev(`$('bleAll').checked=true`); await conn('cat');
 T('ALL = acceptAllDevices',()=>{const o=ev('REQ[REQ.length-1]'); if(!o.acceptAllDevices||o.filters) throw new Error(JSON.stringify(o).slice(0,80)); return 'ok'});
 ev(`$('bleAll').checked=false`);
 T('MXW01 detected as cat',()=>{const v=ev(`$('printerModel').value`); if(v!=='cat') throw new Error(v); return v});
 // 3. each new driver: detect + print test pattern
 const sig={gb0x:[0x51,0x78],m110:[0x1B,0x4E],niimbot:[0x03,0x55],escpos:[0x1B,0x40]};   /* V1.7.7: Niimbot opens with the 03-prefixed connect packet (NiimBlueLib) */
 const charOf={gb0x:`D.gb0x.svcs[0].chars[0]`,m110:`D.m110.svcs[0].chars[0]`,niimbot:`D.niimbot.svcs[0].chars[0]`,escpos:`D.escpos.svcs[0].chars[0]`};
 for(const k of ['gb0x','m110','niimbot','escpos']){
   await conn(k);
   T(k+' detected',()=>{const v=ev(`$('printerModel').value`); if(v!==k) throw new Error('got '+v); return 'print enabled='+!ev(`$('btnTest').disabled`)});
   ev(`$('btnTest').click()`); await wait(50); await done();
   T(k+' print bytes',()=>{const n=ev(`${charOf[k]}.log.length`), b=ev(`Array.from(${charOf[k]}.log[0]||[])`); if(!n) throw new Error('nothing written'); if(b[0]!==sig[k][0]||b[1]!==sig[k][1]) throw new Error('first bytes '+b.slice(0,4)); const tot=ev(`${charOf[k]}.log.reduce((a,x)=>a+x.length,0)`); return n+' writes, '+tot+' B, starts '+b.slice(0,2).map(x=>x.toString(16)).join(' ')});
 }
 T('gb0x flow control seen',()=>{ if(!ev(`logEl.textContent.includes('flow control: PAUSE')`)) throw new Error('no pause logged'); return 'ok'});
 T('niimbot D110 → task D110, 96 px',()=>{ const m=ev(`logEl.textContent.match(/Niimbot print start: Niimbot D110, task (\\w+), (\\d+) ×/)`); if(!m||m[1]!=='D110'||m[2]!=='96') throw new Error(String(m)); return m[0]});
 // 4. dry run sends nothing
 const before=ev(`${charOf.escpos}.log.length`);
 ev(`$('bleDry').checked=true`); ev(`$('btnTest').click()`); await wait(50); await done();
 T('dry run sends nothing',()=>{const after=ev(`${charOf.escpos}.log.length`); if(after!==before) throw new Error((after-before)+' writes'); if(!ev(`logEl.textContent.includes('DRY total')`)) throw new Error('no DRY total'); return 'ok'});
 ev(`$('bleDry').checked=false`);
 // 5. manual override keeps the connection
 ev(`$('printerModel').value='m02x'; $('printerModel').dispatchEvent(new Event('change'))`); await wait(50);
 T('override keeps connection',()=>{ if(!ev('dev.gatt.connected')) throw new Error('disconnected'); return 'connected, m02x ready='+ev(`modelReady('m02x')`)+' (expect false: no ff02)'});
 // 6. unknown device keeps the current model and says so
 ev(`$('printerModel').value='cat'`); await conn('unknown');
 T('unknown not guessed',()=>{const v=ev(`$('printerModel').value`); if(v!=='cat') throw new Error(v); if(!ev(`logEl.textContent.includes('not recognised')`)) throw new Error('no message'); return 'kept '+v});
 await conn('noname');
 T('unnamed 18f0 -> escpos',()=>ev(`$('printerModel').value`));
 // 7. M02X and MXW01 paths untouched: print through them
 await conn('m02x'); ev(`$('btnTest').click()`); await wait(50); await done();
 T('m02x still prints',()=>{const n=ev(`D.m02x.svcs[0].chars[0].log.length`); if(!n) throw new Error('none'); return n+' writes'});
 process.exit(0);
},400);
