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
/* t31: the print settings every printer shares, wide photos on the M221, zoom and crop on labels (src/app/tune.js). Simulation only: NOT proof on paper. */
setTimeout(async ()=>{
 const ev=c=>w.eval(c); let fails=0;
 const T=(n,f)=>{try{const r=f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(300);
 ev(`(()=>{
  const B=u=>u.length===4?'0000'+u+'-0000-1000-8000-00805f9b34fb':u;
  window.WLOG=[];
  const mkChar=(uuid,props,onw)=>{const c={uuid:B(uuid),properties:props,_h:[],
    writeValueWithoutResponse:async function(b){const a=new Uint8Array(b); WLOG.push(Array.from(a)); if(onw) onw(a,c);},
    writeValue:async function(b){const a=new Uint8Array(b); WLOG.push(Array.from(a)); if(onw) onw(a,c);},
    addEventListener(n,f){c._h.push(f)}, async startNotifications(){}, emit(bytes){const dv=new DataView(new Uint8Array(bytes).buffer);c._h.forEach(f=>f({target:{value:dv}}))}};return c;};
  const mkDev=(name,svcs)=>{ const d={id:'d'+name+Math.random(),name,svcs,_l:[],gatt:{connected:false,async connect(){d.gatt.connected=true;return {getPrimaryServices:async()=>svcs.map(s=>({uuid:B(s.uuid),getCharacteristics:async()=>s.chars})),getPrimaryService:async u=>{const s=svcs.find(x=>B(x.uuid)===u); if(!s) throw new Error('no svc'); return {getCharacteristic:async cu=>{const c=s.chars.find(x=>x.uuid===cu); if(!c) throw new Error('no char'); return c;}};}}},disconnect(){d.gatt.connected=false;d._l.forEach(f=>f())}},addEventListener(n,f){d._l.push(f)}}; return d; };
  const NBS='e7810a71-73ae-499d-8c15-faa9aef0c3f2', NBC='bef8d6c9-9c21-4c9e-b632-bd58c1009f9f';
  const NBR={0xC1:0xC2,0x21:0x31,0x23:0x33,0x01:0x02,0x03:0x04,0x13:0x14,0x15:0x16,0xE3:0xE4,0xA3:0xB3,0xF3:0xF4,0x20:0x30,0x86:0xD3,0xA5:0xB5};
  const hx=s=>s.split(' ').map(x=>parseInt(x,16));
  window.mkNiim=(name,dump)=>{ const ch=mkChar(NBC,{writeWithoutResponse:true,notify:true},(b,c)=>{ if(b[0]===3) b=b.subarray(1); const cmd=b[2]; if(cmd===0x85||cmd===0x84||cmd===0x83) return;
      let o; if(cmd===0xC1) o=hx(dump.c); else if(cmd===0xA5&&dump.s) o=hx(dump.s); else if(cmd===0x40) o=hx(dump.id); else if(cmd===0x1A) o=hx(dump.rf||'55 55 1b 01 00 1a aa aa'); else if(cmd===0x59) o=hx(dump.pi||'55 55 69 04 00 23 00 23 6d aa aa'); else { let data=[1]; if(cmd===0xA3) data=[0,1,100,100]; o=[0x55,0x55,NBR[cmd],data.length,...data]; let x=NBR[cmd]^data.length; data.forEach(v=>x^=v); o.push(x,0xaa,0xaa); }
      setTimeout(()=>c.emit(o),2); });
    return mkDev(name,[{uuid:NBS,chars:[ch]}]); };
  window.DUMP={B1:{c:'55 55 c2 01 03 c0 aa aa',s:'55 55 b5 10 30 30 03 20 00 c8 00 00 00 0f 01 02 04 01 98 00 df aa aa',id:'55 55 48 02 10 00 5a aa aa',rf:'55 55 1b 27 88 1d 7e 4f d9 97 00 00 08 31 30 32 36 32 32 36 30 10 50 5a 31 47 32 32 31 33 32 32 30 30 34 32 30 35 01 14 00 99 01 3d aa aa'},
    B21PRO:{c:'55 55 c2 01 03 c0 aa aa',s:'55 55 b5 10 30 30 07 d0 00 64 00 00 00 0f 01 03 02 03 f5 00 ef aa aa',id:'55 55 48 02 03 11 58 aa aa',pi:'55 55 69 12 00 46 03 0b 01 00 3c 02 94 01 d8 01 90 00 00 00 00 00 d6 aa aa'},
    D110:{c:'55 55 c2 01 02 c1 aa aa',id:'55 55 48 02 09 00 43 aa aa'}};
  window.mkFF=(name,notify)=>mkDev(name,[{uuid:'ff00',chars:[mkChar('ff01',{notify:true}),mkChar('ff02',{writeWithoutResponse:true,write:true}),mkChar('ff03',{notify:true})]}]);
  window.mkAE=(name,ae03)=>mkDev(name,[{uuid:'ae30',chars:[mkChar('ae01',{writeWithoutResponse:true}),mkChar('ae02',{notify:true}),...(ae03?[mkChar('ae03',{writeWithoutResponse:true})]:[])]}]);
  window.mkDev=mkDev; window.mkChar=mkChar;
  window.mkPaperang=name=>mkDev(name,[{uuid:'49535343-fe7d-4ae5-8fa9-9fafd205e455',chars:[mkChar('49535343-6daa-4d02-abf6-19569aca69fe',{writeWithoutResponse:true,write:true})]}]);
  window.NEXT=null;
  Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>NEXT,getDevices:async()=>[]},configurable:true});
 })()`);
 const conn=async expr=>{ ev(`if(dev&&dev.gatt.connected) disconnect(); nbState.info=null; NEXT=${expr}`); ev(`connect()`); await wait(250); };
 const done=async()=>{ for(let i=0;i<1600 && ev('isPrintingSessionActive');i++) await wait(50); };
 const printTest=async()=>{ ev(`WLOG.length=0; heat.pct=0`); ev(`$('btnTest').click()`); await wait(50); await done(); await wait(50); return JSON.parse(ev('JSON.stringify(WLOG)')); };
 const cat=ws=>[].concat(...ws); let ws;
 const find=(a,p)=>{ const r=[]; for(let i=0;i+p.length<=a.length;i++){ let ok=true; for(let j=0;j<p.length;j++) if(a[i+j]!==p[j]){ok=false;break;} if(ok) r.push(i);} return r; };
 ev(`$('heatSafe').checked=true; $('poll').checked=false`);
 const ok=(c,m)=>{ if(!c) throw new Error(m||'false'); };
 /* the raster as sent: size, first and last inked column */
 const job=async()=>{ ev(`WLOG.length=0; heat.pct=0; logEl.textContent=''; doPrint(last,false)`); await done(); await wait(50); const a=cat(JSON.parse(ev('JSON.stringify(WLOG)'))), i=find(a,[0x1D,0x76,0x30,0])[0]; ok(i!==undefined,'no raster '+ev('logEl.textContent').slice(-300));
  const rb=a[i+4]+256*a[i+5], h=a[i+6]+256*a[i+7]; let lo=1e9,hi=-1; for(let y=0;y<h;y++) for(let x=0;x<rb*8;x++) if(a[i+8+y*rb+(x>>3)]>>(7-(x&7))&1){ if(x<lo) lo=x; if(x>hi) hi=x; } return {W:rb*8,h,lo,hi,ink:hi-lo+1,a}; };
 const photo=()=>{ ev(`(()=>{ const c=document.createElement('canvas'); c.width=900; c.height=300; const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,900,300); src={el:c,w:900,h:300}; rot=0; draw(); })()`); };
 const show=j=>j.W+' dots, ink '+j.lo+'–'+j.hi+', '+j.h+' rows';
 const is=(j,W,lo,ink,h)=>{ ok(j.W===W&&j.lo===lo&&j.ink===ink&&(!h||j.h===h),show(j)+' (want '+[W,lo,ink,h]+')'); return show(j); };

 const set=(k,v)=>ev(`$('tune_${k}').value=${v}; $('tune_${k}').dispatchEvent(new Event('input'))`), reset=()=>ev(`$('tuneReset').click()`), txt=k=>ev(`$('tune_${k}').parentNode.querySelector('b').textContent`), hid=k=>ev(`$('tune_${k}').parentNode.hidden`);
 let j;
 /* 1 · M221 */
 await conn(`mkFF('Q218E35M0690033')`); photo(); j=await job();
 T('M221, 58 mm roll: photo 52 mm wide, in the middle of the head',()=>is(j,576,80,416,139));
 T('the Roll still keeps the 384-dot picture',()=>ok(ev('last.w')===384));
 T('the slider says so',()=>ok(/1 mm .* 52 mm/.test(txt('side')),txt('side')));
 set('side',0); j=await job(); T('no margins: 54 mm, never wider than the roll',()=>is(j,576,72,432));
 set('side',1); set('dx',1.5); j=await job(); T('moved 1.5 mm to the right',()=>is(j,576,96,408));
 set('dx',10); j=await job(); T('moved 10 mm: narrower, nothing beside the paper (28 mm from the middle)',()=>{ ok(j.hi<288+28*8,show(j)); return show(j); }); set('dx',1.5);
 ev(`$('rot180').checked=true`); j=await job(); T('turned 180°: the driver turns the page, so sent mirrored',()=>is(j,576,96,408)); ev(`$('rot180').checked=false`);
 set('dx',0); set('top',5); set('after',10); j=await job(); T('5 mm before, 10 mm after = 120 more rows',()=>is(j,576,80,416,139+120));
 reset(); j=await job(); T('Back to normal',()=>is(j,576,80,416,139));
 ev(`window.__k=last; last={mono:last.mono.slice(),w:384,h:last.h}; last.mono[200]^=1`); j=await job(); T('a picture that is not the one on screen stays 48 mm',()=>is(j,576,96,384,128)); ev('last=__k');
 ev(`$('caption').value='HELLO'; draw()`); j=await job(); T('frame and caption grow too',()=>{ ok(j.ink===416&&j.h>139,show(j)); return show(j); }); ev(`$('caption').value=''; draw()`);
 ev(`src.bypass=true; draw()`); j=await job(); T('Shader Lab dots are never stretched: 48 mm',()=>is(j,576,96,384)); ev('src.bypass=false; draw()');
 ev(`LBL.rollW=80; paperApply(null)`); await wait(30); j=await job(); T('80 mm roll: 1 mm inside the 72 mm head, nothing cut',()=>is(j,576,8,560));
 await conn(`mkFF('M221')`); T('another printer starts on its own 58 mm roll',()=>ok(ev('LBL.rollW')===58,ev('LBL.rollW')));
 await conn(`mkFF('Q218E35M0690033')`); T('… and this one remembers 80 mm',()=>ok(ev('LBL.rollW')===80,ev('LBL.rollW')));
 ev(`(()=>{ LBL.rollW=58; paperApply(paperById('40x30')); })()`); await wait(30); set('cool',0); j=await job(); T('labels: in the middle, as before',()=>{ ok(j.W===576&&Math.abs((j.lo+j.hi)/2-287.5)<=1&&j.ink<=384&&j.h===240,show(j)); return show(j); });
 T('labels: margins and cool-off are offered (V1.9.9), the rest is above',()=>ok(['dx','after','side','top'].every(hid)&&['lside','ltop','cool'].every(k=>!hid(k))));
 await conn(`mkFF('M110')`); ev('LBL.rollW=80; paperApply(null)'); await wait(30); await conn(`mkFF('Q218E35M0690033')`); ev(`document.querySelector('#printerNote [data-paper="roll"]').click()`); await wait(30); photo(); j=await job();
 T('label here, 80 mm on another printer, back to the roll here: still 58 mm',()=>is(j,576,80,416));

 /* 2 · the same settings on the other printers, nothing changed at the defaults */
 await conn(`mkFF('M110')`); ev('LBL.rollW=58; paperApply(null)'); await wait(30); photo(); j=await job(); T('M110 at the defaults: 384 dots, untouched',()=>is(j,384,0,384,128));
 set('side',4); set('after',10); j=await job(); T('M110: 4 mm margins, 10 mm more after',()=>is(j,384,32,320,107+80));
 await conn(`mkFF('Q218E35M0690033')`); T('each printer has its own settings',()=>ok(txt('after')==='+0 mm'&&/^1 mm/.test(txt('side')),txt('after')+' '+txt('side')));
 await conn(`mkFF('M110')`); T('… and keeps them',()=>ok(txt('after')==='+10 mm'&&/^4 mm/.test(txt('side')))); reset();
 /* what every driver is handed: record at the door of each one */
 const seen=async()=>{ ev(`window.__s=[]; window.__cd=curDriver()`); const id=ev(`$('printerModel').value`); ev(`(()=>{ const o=id=>id==='m02x'?phomemoDriver:id==='cat'?catDriver:REG[id]; const d=o(${JSON.stringify(id)}); window.__d=d; window.__o=d.printBitmap; d.printBitmap=async(m,w,h)=>{ __s.push({m,w,h}); }; heat.pct=0; doPrint(last,false); })()`); await done(); ev('__d.printBitmap=__o');
  return JSON.parse(ev(`(()=>{ const s=__s[0]; if(!s) return '{}'; let lo=1e9,hi=-1,t=-1,b=-1; for(let y=0;y<s.h;y++) for(let x=0;x<s.w;x++) if(s.m[y*s.w+x]){ if(x<lo) lo=x; if(x>hi) hi=x; if(t<0) t=y; b=y; } return JSON.stringify({w:s.w,h:s.h,lo,ink:hi-lo+1,t,end:s.h-1-b,same:s.m===last.mono}); })()`)); };
 for(const [n,mk] of [['M02X','mkFF'],['GB03-1','mkAE'],['MXW01','mkAE',true],['PeriPage_59E2_BLE','mkFF'],['R22_61FF','mkFF'],['M02 Pro','mkFF'],['LuckP_D1','mkFF']]){
  await conn(`${mk}('${n}',${n==='MXW01'})`); ev('paperApply(null)'); await wait(30); photo(); const d=ev(`$('printerModel').value`), a=await seen(); set('side',3); set('dx',2); set('top',2); set('after',8); const b=await seen(); reset();
  T(n+' ('+d+'): defaults untouched, settings obeyed',()=>{ ok(a.same===true,'defaults changed the picture'); ok(b.w===384&&b.ink===336&&b.lo===40&&b.t===16&&b.end===64,JSON.stringify(b)); }); }
 await conn(`mkFF('D30')`); ev('paperApply(null)'); T('narrow head: margins hidden, spaces kept',()=>ok(hid('side')&&hid('dx')&&!hid('after')));

 /* 3 · cool-off */
 await conn(`mkFF('M110')`); photo(); set('cool',2); await job(); let t0=Date.now(); await job(); T('cool-off: the next print waits',()=>{ const s=(Date.now()-t0)/1000; ok(s>=1.9,s+' s'); });
 set('cool',60); ev(`WLOG.length=0; doPrint(last,false)`); await wait(400); t0=Date.now(); ev('streamAbort=true'); await done(); T('Stop ends the wait, nothing is sent',()=>{ ok(Date.now()-t0<1500); ok(ev('WLOG.length')===0,ev('WLOG.length')+' writes'); }); ev('streamAbort=false');
 ev(`WLOG.length=0; doPrint(last,false)`); await wait(300); await conn(`mkFF('PeriPage_59E2_BLE')`); await done(); T('another printer connected during the cool-off: the waiting print is dropped',()=>ok(ev('WLOG.length')===0&&/nothing was sent/.test(ev('logEl.textContent')),ev('WLOG.length')+' writes'));
 await conn(`mkFF('M110')`); reset();

 /* 4 · labels: zoom and crop work like on a roll, on every label printer */
 for(const n of ['R22_61FF','M110']){ await conn(`mkFF('${n}')`); photo(); ev(`LBL.zoom=1.7; paperApply(paperById('50x30'))`); await wait(40);
  const zoom=async v=>{ ev(`$('zoomSlider').value=${v}; $('zoomSlider').dispatchEvent(new Event('input'))`); await wait(80); }, z=()=>JSON.parse(ev(`JSON.stringify([currentZoom,LBL.zoom,cropRect().w])`));
  await zoom(150); T(n+' label, no frame: zoom scales the picture on the label',()=>ok(z()[0]===100&&z()[1]===1.5,z().join()));
  ev(`$('frame').value='simple'; $('frame').dispatchEvent(new Event('change')); draw()`); await wait(120); const edge=()=>ev(`(()=>{ let lo=1e9,hi=-1; for(let i=0;i<last.mono.length;i++) if(last.mono[i]){ const x=i%384; lo=Math.min(lo,x); hi=Math.max(hi,x); } return lo+'-'+hi; })()`), e0=edge(), c0=z()[2];
  await zoom(200); T(n+' label with a frame: zoom moves into the photo, the frame stays',()=>{ ok(z()[0]===200&&z()[2]<c0*.6,z().join()); ok(edge()===e0,edge()+' was '+e0); });
  ev(`$('frame').value='none'; $('frame').dispatchEvent(new Event('change')); draw()`); await wait(150);
  ev('canvasMode=true; canvasW=.5; canvasH=.5; applyZoom(); draw()'); ev('canvasMode=false; applyZoom(); draw()'); await wait(80); await zoom(180); T(n+' label with a crop: the crop is kept, one zoom only',()=>{ ok(ev('canvasW')===.5&&z()[0]===180,z().join()); });
  ev(`document.querySelector('#ppZoom [data-z="fill"]').click()`); await wait(80); T(n+' "Fill the label" drops the crop and fills',()=>ok(ev('canvasW')===1&&z()[0]===100&&z()[1]>1,z().join())); }
 /* 5 · owner, 2026-12-23: the arrow sticker that kept coming back, and the cropped live photo */
 ev('paperApply(null)'); photo(); ev(`window.__el=src.el; ['stkX','lblText','opticFreq'].forEach(id=>['input','change'].forEach(k=>$(id).dispatchEvent(new Event(k))))`);
 T('a background event on a closed sticker control leaves the photo alone',()=>ok(ev('src.el===__el')));
 ev(`(()=>{ const c=document.createElement('canvas'); c.width=384; c.height=200; src={el:c,w:384,h:200,mod:'zine'}; window.__el=c; draw(); updateZineLivePreview(); })()`); T('a restored sticker is not rebuilt as an arrow',()=>ok(ev('src.el===__el')));
 ev(`Object.defineProperty(vid,'videoWidth',{value:1280,configurable:true}); Object.defineProperty(vid,'videoHeight',{value:960,configurable:true}); vidWrap.hidden=false; Object.defineProperty(vidWrap,'clientWidth',{value:1174,configurable:true}); Object.defineProperty(vidWrap,'clientHeight',{value:342,configurable:true})`);
 T('the live photo is the whole camera picture',()=>{ const r=ev(`(()=>{ const g=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(){ return new Proxy({},{get:()=>()=>{}}); }; try{ const c=grabFrameCanvas(false); return c.width+'x'+c.height; } finally { HTMLCanvasElement.prototype.getContext=g; } })()`); ok(r==='1280x960',r); });
 console.log(fails?'t31: '+fails+' FAILED':'t31: all passed'); process.exit(fails?1:0);
},50);
