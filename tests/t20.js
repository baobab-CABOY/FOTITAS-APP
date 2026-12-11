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
/* t20 (V1.7.7): golden bytes for the two owner-working drivers (M02X, MXW01 / C9).
   Every byte written to every characteristic during a test print must stay identical to the bytes
   recorded from main be16db2 (tests/golden/t20.json). Run with GOLDEN=write to re-record (never do this
   to "fix" a failure: a difference means the working path changed). Simulation only. */
const crypto=require('crypto');
setTimeout(async ()=>{
 const ev=c=>w.eval(c); let fails=0;
 const T=(n,f)=>{try{const r=f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(300);
 ev(`(()=>{
  const B=u=>'0000'+u+'-0000-1000-8000-00805f9b34fb';
  window.WLOG=[];
  const mkChar=(uuid,props,onw)=>{const c={uuid,properties:props,_h:[],
    writeValueWithoutResponse:async function(b){WLOG.push([uuid.slice(4,8),'n',Array.from(new Uint8Array(b))]); if(onw) onw(new Uint8Array(b),c);},
    writeValue:async function(b){WLOG.push([uuid.slice(4,8),'r',Array.from(new Uint8Array(b))]); if(onw) onw(new Uint8Array(b),c);},
    addEventListener(n,f){c._h.push(f)}, async startNotifications(){}, emit(bytes){const dv=new DataView(new Uint8Array(bytes).buffer);c._h.forEach(f=>f({target:{value:dv}}))}};return c;};
  const mkDev=(name,svcs)=>{ const d={id:'d'+name,name,svcs,_l:[],gatt:{connected:false,async connect(){d.gatt.connected=true;return {getPrimaryServices:async()=>svcs.map(s=>({uuid:s.uuid,getCharacteristics:async()=>s.chars})),getPrimaryService:async u=>{const s=svcs.find(x=>x.uuid===u); if(!s) throw new Error('no svc'); return {getCharacteristic:async cu=>{const c=s.chars.find(x=>x.uuid===cu); if(!c) throw new Error('no char'); return c;}};}}},disconnect(){d.gatt.connected=false;d._l.forEach(f=>f())}},addEventListener(n,f){d._l.push(f)}}; return d; };
  const D={};
  D.m02x=mkDev('M02X',[{uuid:B('ff00'),chars:[mkChar(B('ff01'),{notify:true}),mkChar(B('ff02'),{writeWithoutResponse:true,write:true}),mkChar(B('ff03'),{notify:true})]}]);
  const mxN=mkChar(B('ae02'),{notify:true});
  const reply=(cmd,pl)=>{ const o=[0x22,0x21,cmd,0,pl.length,0,...pl,0,0xff]; setTimeout(()=>mxN.emit(o),2); };
  const a01=mkChar(B('ae01'),{writeWithoutResponse:true},b=>{ if(b[0]!==0x22) return;
    if(b[2]===0xA1) reply(0xA1,[0,0,0,80,30,0,0,0]);   /* state 0, battery 80, temp 30, flag 0 */
    if(b[2]===0xA9) reply(0xA9,[0]);
    if(b[2]===0xAD) reply(0xAA,[0]); });
  D.cat=mkDev('MXW01',[{uuid:B('ae30'),chars:[a01,mxN,mkChar(B('ae03'),{writeWithoutResponse:true})]}]);
  /* not owner-tested, but their bytes must not change either (only new code paths were added for them) */
  D.gb0x=mkDev('GB03-1234',[{uuid:B('ae30'),chars:[mkChar(B('ae01'),{writeWithoutResponse:true,write:true}),mkChar(B('ae02'),{notify:true})]}]);
  D.escpos=mkDev('GOOJPRT-MTP',[{uuid:B('18f0'),chars:[mkChar(B('2af1'),{writeWithoutResponse:true,write:true})]}]);
  window.D=D; window.NEXT=null;
  Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>NEXT,getDevices:async()=>[]},configurable:true});
 })()`);
 const conn=async k=>{ ev(`if(dev&&dev.gatt.connected) disconnect(); NEXT=D.${k}`); ev(`connect()`); await wait(200); };
 const done=async()=>{ for(let i=0;i<1200 && ev('isPrintingSessionActive');i++) await wait(50); };
 const runs={};
 for(const [k,heat] of [['m02x',true],['m02x',false],['cat',true],['cat',false],['gb0x',true],['escpos',true]]){
   await conn(k);
   ev(`$('heatSafe').checked=${heat}; $('poll').checked=false`);
   ev(`WLOG.length=0; heat.pct=0`);
   ev(`$('btnTest').click()`); await wait(50); await done(); await wait(100);
   const log=ev(`JSON.stringify(WLOG.filter(x=>x[2].length))`);
   runs[k+(heat?'-heatsafe':'-fast')]={writes:JSON.parse(log).length, sha:crypto.createHash('sha256').update(log).digest('hex'), model:ev(`$('printerModel').value`)};
 }
 const gpath=__dirname+'/golden/t20.json';
 if(process.env.GOLDEN==='write'){ fs.mkdirSync(__dirname+'/golden',{recursive:true}); fs.writeFileSync(gpath, JSON.stringify(runs,null,1)); console.log('golden written', runs); process.exit(0); }
 const g=JSON.parse(fs.readFileSync(gpath,'utf8'));
 for(const k of Object.keys(g)) T(k+' bytes unchanged',()=>{ const r=runs[k]; if(!r) throw new Error('missing run'); if(r.model!==g[k].model) throw new Error('detected '+r.model+' not '+g[k].model); if(r.sha!==g[k].sha||r.writes!==g[k].writes) throw new Error('DIFFERENT: '+r.writes+' writes vs '+g[k].writes); return r.writes+' writes, sha '+r.sha.slice(0,12); });
 console.log(fails?'t20: '+fails+' FAILED':'t20: all passed'); process.exit(fails?1:0);
},50);
