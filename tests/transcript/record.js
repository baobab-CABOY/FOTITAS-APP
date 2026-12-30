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
  w.eval(fs.readFileSync(require('path').join(__dirname,'..','..','vendor','timini','catalog.js'),'utf8'));   /* the page loads it with <script src>; jsdom does not */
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
/* id = file name · dev = fake device name (picks the model row, as on a real phone) · force = set the driver by hand when
   the name alone would pick another one (e.g. GB03 has a TiMini recipe, so detection says "tiny") · svc = fake GATT layout */
const PRINTERS=[
 {id:'m02x',     dev:'M02X',        model:'m02x',     svc:'ff00',  note:'Phomemo M02X (owner-verified printer)'},
 {id:'c9',       dev:'MXW01',       model:'cat',      svc:'c9',    note:'JEPEErbz C9 / MXW01 cat (owner-verified printer)'},
 {id:'m110',     dev:'M110',        model:'m110',     svc:'ff00',  note:'Phomemo M110 (unverified driver)'},
 {id:'b1',       dev:'B1-H000001',  model:'niimbot',  svc:'nb',    note:'Niimbot B1 (unverified driver)'},
 {id:'gb0x',     dev:'GB03',        model:'gb0x',     svc:'ae30',  force:true, note:'Cat GB03, plain GB0x driver (unverified)'},
 {id:'tiny',     dev:'GB03',        model:'tiny',     svc:'ae30',  note:'Cat GB03, TiMini recipe (unverified)'},
 {id:'v5c',      dev:'YTB01',       model:'v5c',      svc:'ae30',  note:'Cat YTB01 / V5C (unverified)'},
 {id:'escpos',   dev:'MTP-II',      model:'escpos',   svc:'18f0',  note:'Generic ESC/POS 58 mm (unverified)'},
 {id:'phomemo',  dev:'P2',          model:'phomemo',  svc:'ff00',  note:'Phomemo P2 (unverified)'},
 {id:'dq',       dev:'D30',         model:'dq',       svc:'ff00',  note:'Phomemo D30 labels (unverified)'},
 {id:'peripage', dev:'PeriPage A6', model:'peripage', svc:'ff00',  note:'PeriPage A6 (unverified)'},
 {id:'luck',     dev:'LuckP_D1',    model:'luck',     svc:'ff00',  note:'LuckJingle D1 (unverified)'},
 {id:'paperang', dev:'Paperang',    model:'paperang', svc:'ppg',   note:'Paperang (unverified)'},
 {id:'tspl',     dev:'RONGTA',      model:'tspl',     svc:'ff00',  note:'Rongta TSPL labels (unverified)'},
 {id:'cat2',     dev:'JXM800',      model:'cat2',     svc:'ae30',  note:'V2 driver: cat A4, ESC * columns (unverified)'},
 {id:'luck2',    dev:'LuckP_A41_1', model:'luck2',    svc:'ff00',  note:'V2 driver: Luck A4 (unverified)'},
 {id:'phomemo2', dev:'M110',        model:'phomemo2', svc:'ff00',  force:true, note:'V2 driver: Phomemo M110, Print Master bytes (unverified)'},
 {id:'marklife2',dev:'P15_AB12',    model:'marklife2',svc:'ff00',  note:'V2 driver: Marklife P15 (unverified)'},
 {id:'phtape',   dev:'P12_AB12',    model:'phtape',   svc:'ff00',  note:'V2 driver: Phomemo P12 tape (unverified)'},
 {id:'escpos2',  dev:'POS-58',      model:'escpos2',  svc:'18f0',  force:true, note:'V2 driver: receipt printer 58 mm (unverified)'},
 {id:'aiyin2',   dev:'PD-A4_1',     model:'aiyin2',   svc:'ff00',  note:'V2 driver: PD-A4 roll (unverified)'},
 {id:'label2',   dev:'RP425_1',     model:'label2',   svc:'ff00',  force:true, note:'V2 driver: Rongta RP425 in ZPL (unverified)'},
 {id:'detonger', dev:'DETONG',      model:'detonger', svc:'ff00',  note:'V2 driver: Detonger labels (unverified)'},
 {id:'tspl2',    dev:'CT221D-3LNO', model:'tspl2',    svc:'18f0',  note:'V2 driver: Clabel CT221D, TSPL on a roll (unverified)'},
 {id:'custom',   dev:'MTP-II',      model:'custom',   svc:'18f0',  force:true, profile:'escpos', note:'Printer profile (★) from the built-in ESC/POS template (unverified)'},
];
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean);
/* Pictures, fake printer answers and the transcript format are shared with the new engine (task 2.2):
   tests/fixtures/pictures.mjs, src/engine/transport/responders.js, src/engine/transcript.js */

setTimeout(async ()=>{
 const ev=c=>w.eval(c); let fails=0;
 const T=(n,f)=>{try{const r=f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(300);
 const PIC=await import('../fixtures/pictures.mjs'), RESP=await import('../../src/engine/transport/responders.js'), TF=await import('../../src/engine/transcript.js');
 w.__R={mxw01:RESP.mxw01, niimbot:RESP.niimbot};
 ev(`(()=>{
  const B=u=>'0000'+u+'-0000-1000-8000-00805f9b34fb';
  const sh=u=>u.length===36&&u.endsWith('-0000-1000-8000-00805f9b34fb')?u.slice(4,8):u;
  window.WLOG=[];
  const mkChar=(uuid,props,onw)=>{const c={uuid,properties:props,_h:[],
    writeValueWithoutResponse:async function(b){WLOG.push([sh(uuid),'n',Array.from(new Uint8Array(b))]); if(onw) onw(new Uint8Array(b),c);},
    writeValue:async function(b){WLOG.push([sh(uuid),'r',Array.from(new Uint8Array(b))]); if(onw) onw(new Uint8Array(b),c);},
    addEventListener(n,f){c._h.push(f)}, async startNotifications(){}, emit(bytes){WLOG.push([sh(uuid),'N',Array.from(bytes)]); const dv=new DataView(new Uint8Array(bytes).buffer);c._h.forEach(f=>f({target:{value:dv}}))}};return c;};
  const mkDev=(name,svcs)=>{ const d={id:'d'+name,name,_l:[],gatt:{connected:false,async connect(){d.gatt.connected=true;return {getPrimaryServices:async()=>svcs.map(s=>({uuid:s.uuid,getCharacteristics:async()=>s.chars})),getPrimaryService:async u=>{const s=svcs.find(s=>s.uuid===u); if(!s) throw new Error('no service'); return {uuid:s.uuid,getCharacteristics:async()=>s.chars,getCharacteristic:async cu=>{const c=s.chars.find(c=>c.uuid===cu); if(!c) throw new Error('no char'); return c;}};}};},disconnect(){d.gatt.connected=false; d._l.forEach(f=>f());}},addEventListener(n,f){if(n==='gattserverdisconnected')d._l.push(f)}}; return d; };
  const D={}, CH={};
  const ff00=()=>[{uuid:B('ff00'),chars:[mkChar(B('ff01'),{notify:true}),mkChar(B('ff02'),{writeWithoutResponse:true,write:true}),mkChar(B('ff03'),{notify:true})]}];
  const ae30=()=>[{uuid:B('ae30'),chars:[mkChar(B('ae01'),{writeWithoutResponse:true,write:true}),mkChar(B('ae02'),{notify:true})]}];   /* no ae03: that pair is how the app tells an MXW01 apart */
  CH.ff00=ff00; CH.ae30=ae30;
  CH['18f0']=()=>[{uuid:B('18f0'),chars:[mkChar(B('2af1'),{writeWithoutResponse:true,write:true})]}];
  CH.ppg=()=>[{uuid:PAPERANG_SVC,chars:[mkChar(PAPERANG_CHR,{writeWithoutResponse:true,write:true}),mkChar('49535343-1e4d-4bd9-ba61-23c647249616',{notify:true})]}];
  const mxN=mkChar(B('ae02'),{notify:true});
  const a01=mkChar(B('ae01'),{writeWithoutResponse:true},b=>{ __R.mxw01(Array.from(b)).forEach(a=>setTimeout(()=>mxN.emit(a.data),2)); });
  CH.c9=()=>[{uuid:B('ae30'),chars:[a01,mxN,mkChar(B('ae03'),{writeWithoutResponse:true})]}];
  /* Niimbot answers on the characteristic the app wrote to */
  const nbAns=__R.niimbot(NB_CHR);
  let nbC=null; nbC=mkChar(NB_CHR,{writeWithoutResponse:true,write:true,notify:true},b=>{ nbAns(Array.from(b)).forEach(a=>setTimeout(()=>nbC.emit(a.data),2)); });
  CH.nb=()=>[{uuid:NB_SVC,chars:[nbC]}];
  window.mkFake=(name,svc)=>mkDev(name,CH[svc]());
  window.D=D; window.NEXT=null;
  Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>NEXT,getDevices:async()=>[]},configurable:true});
 })()`);
 const conn=async p=>{ ev(`localStorage.removeItem('fotitasPrinterProfile'); localStorage.removeItem(PL_KEY)`);
   if(p.profile) ev(`plSaveAll({tr:Object.assign({},PL_TEMPLATES[${JSON.stringify(p.profile)}])}); localStorage.setItem('fotitasPrinterProfile','tr')`);
   ev(`if(dev&&dev.gatt.connected) disconnect(); NEXT=mkFake(${JSON.stringify(p.dev)},${JSON.stringify(p.svc)})`); ev(`connect()`); await wait(300);
   if(p.profile) ev(`plApplyActive()`);
   if(p.force){ ev(`$('printerModel').value=${JSON.stringify(p.model)}; $('printerModel').dispatchEvent(new Event('change'))`); await wait(100); } };
 const done=async()=>{ for(let i=0;i<2400 && ev('isPrintingSessionActive');i++) await wait(50); };
 fs.mkdirSync(DIR,{recursive:true});
 const PH=PIC.photo();
 for(const p of PRINTERS.filter(p=>!ONLY.length||ONLY.includes(p.id))) for(const job of ['testcard','photo']){
   await conn(p);
   ev(`$('heatSafe').checked=true; $('poll').checked=false; if($('bleDry')) $('bleDry').checked=false; heat.pct=0; WLOG.length=0; logEl.textContent=''`);
   const model=ev(`$('printerModel').value`);
   if(job==='testcard') ev(`$('btnTest').click()`);
   else { w.__ph=PH; ev(`(()=>{const m=new Uint8Array(__ph.data.length); m.set(__ph.data); doPrint({mono:m,w:__ph.width,h:__ph.height,isTest:true},true);})()`); }
   await wait(50); await done(); await wait(150);
   const ent=JSON.parse(ev(`JSON.stringify(WLOG)`)).filter(x=>x[2].length).map(x=>x[1]==='N'?{t:'N',char:x[0],data:x[2]}:{t:'W',char:x[0],mode:x[1],data:x[2]});
   const log=ent.filter(e=>e.t==='W'), bytes=log.reduce((a,e)=>a+e.data.length,0);
   const plog=ev(`Array.from(logEl.children).map(e=>e.textContent).join('\\n')`);
   const text='# FOTITAS printer transcript (tasks 1.2 / 1.3). Simulation, heat-safe on. NOT proof the printer works.\n'
     +'# printer: '+p.note+'\n# job: '+(job==='testcard'?'test card':'photo (fixed 384 x 320 dithered picture, tests/fixtures/pictures.mjs)')+'\n'
     +'# fake device name: '+p.dev+'\n# driver: '+model+(p.force?' (set by hand)':'')+'\n# writes: '+log.length+' · bytes: '+bytes+'\n'
     +'# format: src/engine/transcript.js · W <char> <n|r> <length> <hex> = a write · N <char> <hex> = the fake printer answered\n'
     +TF.format(ent);
   const file=path.join(DIR,p.id+'-'+job+'.txt'), tag=p.id+' '+job;
   T(tag+' driver is '+p.model,()=>{ if(model!==p.model) throw new Error('detected '+model); });
   T(tag+' finished without a print error',()=>{ const bad=plog.split('\n').filter(l=>/Print failed|no reply|refused/i.test(l)); if(bad.length) throw new Error(bad.slice(0,2).join(' | ').slice(0,200)); if(!/finished & session unlocked/.test(plog)) throw new Error('print job never finished'); });
   T(tag+' sent bytes',()=>{ if(!log.length) throw new Error('no writes recorded'); return log.length+' writes, '+bytes+' B'; });
   if(WRITE){ fs.writeFileSync(file,text); console.log('wrote',path.relative(process.cwd(),file)); continue; }
   T(tag+' transcript unchanged',()=>{
     if(!fs.existsSync(file)) throw new Error('missing '+file+' (record with TRANSCRIPTS=write)');
     const old=fs.readFileSync(file,'utf8'); if(old===text) return;
     const a=old.split('\n'), b=text.split('\n'); let i=0; while(i<a.length&&a[i]===b[i]) i++;
     throw new Error('differs at line '+(i+1)+': was "'+(a[i]||'').slice(0,80)+'" now "'+(b[i]||'').slice(0,80)+'". What the printer receives changed: needs an owner print.');
   });
 }
 console.log(fails?'transcripts: '+fails+' FAILED':'transcripts: all passed'); process.exit(fails?1:0);
},50);
