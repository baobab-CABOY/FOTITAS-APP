/* t26: the Bluetooth list (src/app/picker.js): every supported printer passes the filter by name; on iPhone also by advertised id, with a full list on the second try.
   Simulation only: what Bluefy really shows needs a phone. Runs itself twice, as Chrome and as Bluefy. */
const IOS=process.argv[3]==='ios';
if(!process.argv[3]){ const r=['chrome','ios'].map(x=>require('child_process').spawnSync('node',[__filename,process.argv[2],x],{stdio:'inherit'}).status); process.exit(r.some(Boolean)?1:0); }
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const nc=require('@napi-rs/canvas');
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('ERR',e.message,(e.detail&&e.detail.stack||'').split('\n').slice(0,4).join('|')));
const fakeVid=nc.createCanvas(640,480);
const d=new JSDOM(require('./inline.js')(process.argv[2]),{runScripts:'dangerously',virtualConsole:vc,pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
  if(IOS) Object.defineProperty(w.navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Bluefy/3.9',configurable:true});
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
 const ev=c=>w.eval(c); let fails=0; const tag=IOS?'iPhone: ':'Chrome: ';
 const T=(n,f)=>{try{const r=f();console.log('OK  ',tag+n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',tag+n,e.message)}};
 const ok=(c,m)=>{ if(!c) throw new Error(m||'false'); }, wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(300);
 ev(`window.REQ=[]; window.PICK=null; Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>{REQ.push(o); if(!PICK) throw new DOMException('cancelled','NotFoundError'); return PICK;},getDevices:async()=>[]},configurable:true})`);
 const f=ev('pickerFilters()'), np=f.filter(x=>x.namePrefix).map(x=>x.namePrefix), sv=f.filter(x=>x.services).map(x=>x.services[0]);
 const shown=n=>np.some(p=>n.startsWith(p));
 T('real printer names pass the name filter',()=>{ for(const n of ['PeriPage_59E2_BLE','PERIPAGE_235C_BLE','PeriPage+8B91_BLE','PPG_A6_HD_1','PPG_P21_F530','PPG_A40_1','M02X','T02','MXW01','GB03','SC03h-C1DB','YTB01','M110','M220','Q218E35M0690033','D110-A','B21 Pro','B1-H0001','P2S_12','Paperang','LuckP_D1','RONGTA','RT-D1','GOOJPRT']) ok(shown(n),n+' missing'); return np.length+' names'; });
 T('every model with a driver (names of 3+ letters) is findable',()=>{ const miss=ev(`PRINTER_MODELS.filter(m=>m.drv!=='none').flatMap(m=>m.names)`).filter(n=>n.length>=3&&!shown(n)); ok(!miss.length,Array.from(miss).slice(0,8).join()); });
 T('filters are valid: no empty name, full service ids, none twice',()=>{ ok(np.every(n=>n)&&new Set(np).size===np.length); ok(sv.every(s=>/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s)),sv.join()); ok(new Set(sv).size===sv.length); });
 T('PeriPage advertised id FEE7 is listed',()=>{ ok(sv.some(s=>s.startsWith('0000fee7'))); ok(sv.some(s=>s.startsWith('0000ffe0'))===IOS,'serial ids only on iPhone'); return sv.length+' ids'; });
 await ev('connect()'); await wait(50); await ev('connect()'); await wait(50); await ev('connect()'); await wait(50);
 T(IOS?'closed without a choice: next Connect shows everything, then short list again':'closing the list never switches to all devices',()=>{ const a=Array.from(ev('REQ.map(o=>!!o.acceptAllDevices)')).join(); ok(a===(IOS?'false,true,false':'false,false,false'),a); ok(ev('REQ.every(o=>o.optionalServices.length>5)')); if(IOS) ok(/Tap Connect again/.test(ev(`$('fotiToast').textContent`))); });
 console.log(fails?'t26: '+fails+' FAILED':'t26: all passed'); process.exit(fails?1:0);
},50);
