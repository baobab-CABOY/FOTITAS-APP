const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const nc=require('@napi-rs/canvas');
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('ERR',e.message,(e.detail&&e.detail.stack||'').split('\n').slice(0,4).join('|')));
const fakeVid=nc.createCanvas(640,480);
const d=new JSDOM(require('../inline.js')(process.argv[2]||require('path').join(__dirname,'..','..','index.html')),{runScripts:'dangerously',virtualConsole:vc,pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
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
/* Task 1.2 (docs/ARCHITECTURE-REVIEW.md §10): printer transcript recorder.
   Prints the test card through today's code to fake printers and writes EVERY byte sent to EVERY characteristic,
   in order, to tests/transcripts/<printer>-testcard.txt (one write per line: char, n = without response / r = with
   response, hex). Without TRANSCRIPTS=write it compares with the committed files and fails on any difference.
   A difference means what a real printer receives has changed: stop and hand back for an owner print (AGENTS.md).
   Never re-record to "fix" a failure. Simulation only: a transcript is not proof that a printer works.
   Usage: cd tests && npm run test:transcripts            (compare)
          cd tests && TRANSCRIPTS=write npm run test:transcripts   (re-record, only after an owner print) */
const path=require('path');
const DIR=path.join(__dirname,'..','transcripts');
const WRITE=process.env.TRANSCRIPTS==='write';
const PRINTERS=[
 {id:'m02x', dev:'M02X',          model:'m02x',    note:'Phomemo M02X (owner-verified printer)'},
 {id:'c9',   dev:'MXW01',         model:'cat',     note:'JEPEErbz C9 / MXW01 cat (owner-verified printer)'},
 {id:'m110', dev:'M110',          model:'m110',    note:'Phomemo M110 (unverified driver)'},
 {id:'b1',   dev:'B1-H000001',    model:'niimbot', note:'Niimbot B1 (unverified driver)'},
];
setTimeout(async ()=>{
 const ev=c=>w.eval(c); let fails=0;
 const T=(n,f)=>{try{const r=f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(300);
 ev(`(()=>{
  const B=u=>'0000'+u+'-0000-1000-8000-00805f9b34fb';
  const sh=u=>u.length===36&&u.endsWith('-0000-1000-8000-00805f9b34fb')?u.slice(4,8):u;
  window.WLOG=[];
  const mkChar=(uuid,props,onw)=>{const c={uuid,properties:props,_h:[],
    writeValueWithoutResponse:async function(b){WLOG.push([sh(uuid),'n',Array.from(new Uint8Array(b))]); if(onw) onw(new Uint8Array(b),c);},
    writeValue:async function(b){WLOG.push([sh(uuid),'r',Array.from(new Uint8Array(b))]); if(onw) onw(new Uint8Array(b),c);},
    addEventListener(n,f){c._h.push(f)}, async startNotifications(){}, emit(bytes){const dv=new DataView(new Uint8Array(bytes).buffer);c._h.forEach(f=>f({target:{value:dv}}))}};return c;};
  const mkDev=(name,svcs)=>{ const d={id:'d'+name,name,_l:[],gatt:{connected:false,async connect(){d.gatt.connected=true;return {getPrimaryServices:async()=>svcs.map(s=>({uuid:s.uuid,getCharacteristics:async()=>s.chars})),getPrimaryService:async u=>{const s=svcs.find(s=>s.uuid===u); if(!s) throw new Error('no service'); return {uuid:s.uuid,getCharacteristics:async()=>s.chars,getCharacteristic:async cu=>{const c=s.chars.find(c=>c.uuid===cu); if(!c) throw new Error('no char'); return c;}};}};},disconnect(){d.gatt.connected=false; d._l.forEach(f=>f());}},addEventListener(n,f){if(n==='gattserverdisconnected')d._l.push(f)}}; return d; };
  const D={};
  D.m02x=mkDev('M02X',[{uuid:B('ff00'),chars:[mkChar(B('ff01'),{notify:true}),mkChar(B('ff02'),{writeWithoutResponse:true,write:true}),mkChar(B('ff03'),{notify:true})]}]);
  D.m110=mkDev('M110',[{uuid:B('ff00'),chars:[mkChar(B('ff01'),{notify:true}),mkChar(B('ff02'),{writeWithoutResponse:true,write:true}),mkChar(B('ff03'),{notify:true})]}]);
  const mxN=mkChar(B('ae02'),{notify:true});
  const reply=(cmd,pl)=>{ const o=[0x22,0x21,cmd,0,pl.length,0,...pl,0,0xff]; setTimeout(()=>mxN.emit(o),2); };
  const a01=mkChar(B('ae01'),{writeWithoutResponse:true},b=>{ if(b[0]!==0x22) return;
    if(b[2]===0xA1) reply(0xA1,[0,0,0,80,30,0,0,0]);
    if(b[2]===0xA9) reply(0xA9,[0]);
    if(b[2]===0xAD) reply(0xAA,[0]); });
  D.c9=mkDev('MXW01',[{uuid:B('ae30'),chars:[a01,mxN,mkChar(B('ae03'),{writeWithoutResponse:true})]}]);
  /* Niimbot: answer every command packet (55 55 cmd len data chk AA AA) with the reply code from NB_RESP. Model id 0x40 → 4096
     (B1 in PRINTER_MODELS), no RFID tag, no label size, and status A3 says page 1 is printed, so nothing depends on timing. */
  let nbC=null; nbC=mkChar(NB_CHR,{writeWithoutResponse:true,write:true,notify:true},b=>{ if(b[0]!==0x55||b[1]!==0x55||b[2]===0x85) return;
    const cmd=b[2], rc=NB_RESP[cmd]; if(rc===undefined) return;
    const data=cmd===0x40?[0x10,0x00]:cmd===0xA3?[0,1,0,0]:cmd===0x1A||cmd===0x59?[0]:[1]; let k=rc^data.length; data.forEach(x=>k^=x);
    setTimeout(()=>nbC.emit([0x55,0x55,rc,data.length,...data,k,0xAA,0xAA]),2); });
  D.b1=mkDev('B1-H000001',[{uuid:NB_SVC,chars:[nbC]}]);
  window.D=D; window.NEXT=null;
  Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>NEXT,getDevices:async()=>[]},configurable:true});
 })()`);
 const conn=async k=>{ ev(`if(dev&&dev.gatt.connected) disconnect(); NEXT=D.${k}`); ev(`connect()`); await wait(300); };
 const done=async()=>{ for(let i=0;i<2400 && ev('isPrintingSessionActive');i++) await wait(50); };
 fs.mkdirSync(DIR,{recursive:true});
 for(const p of PRINTERS){
   await conn(p.id);
   ev(`$('heatSafe').checked=true; $('poll').checked=false; if($('bleDry')) $('bleDry').checked=false; heat.pct=0; WLOG.length=0`);
   const model=ev(`$('printerModel').value`);
   ev(`$('btnTest').click()`); await wait(50); await done(); await wait(150);
   const log=JSON.parse(ev(`JSON.stringify(WLOG.filter(x=>x[2].length))`));
   const bytes=log.reduce((a,x)=>a+x[2].length,0);
   const hex=a=>a.map(b=>b.toString(16).padStart(2,'0')).join('');
   const text='# FOTITAS printer transcript (task 1.2). Simulation of the test card, heat-safe on. NOT proof the printer works.\n'
     +'# printer: '+p.note+'\n# fake device name: '+p.dev+'\n# detected model: '+model+'\n# writes: '+log.length+' · bytes: '+bytes+'\n'
     +'# line = characteristic, n (write without response) or r (with response), bytes in hex\n'
     +log.map(x=>x[0]+' '+x[1]+' '+hex(x[2])).join('\n')+'\n';
   const file=path.join(DIR,p.id+'-testcard.txt');
   T(p.id+' detected as '+p.model,()=>{ if(model!==p.model) throw new Error('detected '+model); });
   T(p.id+' sent bytes',()=>{ if(!log.length) throw new Error('no writes recorded'); return log.length+' writes, '+bytes+' B'; });
   if(WRITE){ fs.writeFileSync(file,text); console.log('wrote',path.relative(process.cwd(),file)); continue; }
   T(p.id+' transcript unchanged',()=>{
     if(!fs.existsSync(file)) throw new Error('missing '+file+' (record with TRANSCRIPTS=write)');
     const old=fs.readFileSync(file,'utf8'); if(old===text) return;
     const a=old.split('\n'), b=text.split('\n'); let i=0; while(i<a.length&&a[i]===b[i]) i++;
     throw new Error('differs at line '+(i+1)+': was "'+(a[i]||'').slice(0,80)+'" now "'+(b[i]||'').slice(0,80)+'". What the printer receives changed: needs an owner print.');
   });
 }
 console.log(fails?'transcripts: '+fails+' FAILED':'transcripts: all passed'); process.exit(fails?1:0);
},50);
