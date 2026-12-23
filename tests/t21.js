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
/* t21 (V1.7.7): new / fixed printer drivers in simulation. Fake printers only: this proves the bytes match the cited
   upstream sources and the detection rules, NOT that any printer prints. Niimbot replies for C1 / A5 / 40 are copied
   from real printer captures in MultiMote/niimbluelib src/test/dumps.ts (B1_V5_22, B21_PRO_V3_09, D110_V13_14). */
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
 const model=()=>ev(`$('printerModel').value+' / '+(curModel?curModel.id:'-')`);
 ev(`$('heatSafe').checked=true; $('poll').checked=false`);

 // 1. detection table (name + services → driver / model)
 const cases=[["mkFF('M02X')",'m02x / ph_m02x'],["mkAE('MXW01',true)",'cat / cat_mxw01'],["mkAE('Q15-ABC',true)",'cat / cat_mxw01'],["mkAE('GB03-1',false)",'gb0x / cat_gb'],
   ["mkAE('LY10-77',false)",'gb0x / cat_ly10'],["mkAE('YTB01',false)",'v5c / cat_v5c'],["mkFF('Q199E1234')",'m110 / ph_m110'],["mkFF('M110')",'m110 / ph_m110'],["mkFF('M220-1')",'m110 / ph_m220'],["mkFF('Q218E35M0690033')",'m110 / ph_m221'],["mkFF('Q299X')",'m110 / ph_q_any'],
   ["mkFF('M02 Pro')",'phomemo / ph_m02pro'],["mkFF('P2S_12')",'phomemo / ph_p2'],["mkFF('M04S')",'phomemo / ph_m04'],["mkFF('D30')",'dq / ph_dq'],["mkFF('D110')",'dq / ph_dq'],
   ["mkNiim('D110-AB',DUMP.D110)",'niimbot / nb_d110'],["mkNiim('B1-G123',DUMP.B1)",'niimbot / nb_b1'],["mkFF('PeriPage+8B91_BLE')",'peripage / pp_a6p'],["mkFF('PeriPage_A6')",'peripage / pp_a6'],
   ["mkFF('LuckP_D1')",'luck / luck'],["mkFF('P50')",'luck / ml_p50'],["mkPaperang('Paperang')",'paperang / paperang'],["mkFF('Zzz-unknown')",'m02x / ph_m02x']];
 for(const [d,want] of cases){ await conn(d); T('detect '+d.replace(/mk\\w+\\(|\\)|,DUMP\\.\\w+|,true|,false/g,''),()=>{ const g=model(); if(g!==want) throw new Error(g+' (want '+want+')'); return g; }); }
 /* owner log 2026-12-23: an M221 (BLE name Q218E35M0690033) got a 384-dot picture at the edge of its 576-dot head */
 const m221=async(n,pre)=>{ await conn(`mkFF('Q218E35M0690033')`); if(pre) ev(pre); await wait(50); ws=await printTest(); const a=cat(ws), i=find(a,[0x1D,0x76,0x30,0])[0];
  T(n,()=>{ if(i===undefined) throw new Error('no raster'); const rb=a[i+4]+256*a[i+5], rows=a[i+6]+256*a[i+7]; if(rb!==72) throw new Error(rb+' bytes a row, want 72');
   let ink=0; for(let y=0;y<rows;y++) for(let x=0;x<72;x++){ const v=a[i+8+y*72+x]; if(v){ if(x<10||x>=59) throw new Error('ink outside the 48 mm in the middle, byte '+x); ink++; } } if(!ink) throw new Error('blank'); return rb*8+' dots, '+rows+' rows'; }); };
 await m221('M221 found by its Q218 name: full 576-dot rows, picture near the middle (exact place: t30)');
 await m221('Printer doctor answer {m110, ph_m221} gives the same',`curModel=MODEL_BY_ID.ph_q_any; fillVariant(true); $('pdAnswer').value='{"fotitas_fix":1,"driver":"m110","variant":"ph_m221"}'; $('pdApply').click()`);
 await conn("mkAE('P15',false)");
 T('Marklife P15 without a channel any driver can use = known, no driver, print + test disabled',()=>{ if(!ev(`logEl.textContent.includes('Known printer: Marklife')`)) throw new Error('no message'); if(!ev(`$('btnTest').disabled`)) throw new Error('test print still enabled'); return model(); });
 await conn("mkFF('P15')");
 T('Marklife P15 = its V2 driver (2026-12-23), test print possible',()=>{ if(!model().startsWith('marklife2')) throw new Error(model()); if(ev(`$('btnTest').disabled`)) throw new Error('test print disabled'); return model(); });
 ev(`$('printerModel').value='m02x'; $('printerModel').dispatchEvent(new Event('change'))`); await wait(50);
 T('picking a driver by hand re-enables printing',()=>{ if(ev(`$('btnTest').disabled`)) throw new Error('still disabled'); return model(); });

 await conn("mkNiim('P1S-77',DUMP.B1)"); T('Niimbot P1S not blocked by the Marklife P1S row',()=>{ const g=model(); if(!g.startsWith('niimbot')) throw new Error(g); return g; });
 await conn("mkFF('P1S')"); T('FF00 P1S (Marklife) blocked everywhere',()=>{ if(!ev(`$('btnTest').disabled`)) throw new Error('enabled'); if(ev(`modelReady($('printerModel').value)`)) throw new Error('modelReady true'); return model(); });
 await conn("mkFF('PPG_P21+_X')"); T('PeriPage P21+ = own (packed) model',()=>{ const g=model(); if(g!=='peripage / pp_p21p') throw new Error(g); return g; });
 await conn("mkFF('PPG_A6_HD')"); T('PeriPage A6 HD = 300 dpi model',()=>{ const g=model(); if(g!=='peripage / pp_hd') throw new Error(g); return g; });
 await conn("mkDev('M02X',[{uuid:'ff00',chars:[mkChar('ff02',{writeWithoutResponse:true})]},{uuid:'ae30',chars:[mkChar('ae01',{writeWithoutResponse:true}),mkChar('ae03',{writeWithoutResponse:true})]}])");
 T('M02X with AE30+AE03 still m02x (as main)',()=>{ const g=model(); if(!g.startsWith('m02x')) throw new Error(g); return g; });
 await conn("mkFF('M02X')"); ev(`$('printerModel').value='m110'; $('printerModel').dispatchEvent(new Event('change'))`); await wait(50); ws=await printTest();
 T('M110 driver refused on an M02X',()=>{ if(ws.length) throw new Error(ws.length+' writes'); if(!ev(`logEl.textContent.includes('refused: this printer')`)) throw new Error('no message'); return 'ok'; });
 // 2. M110: ONE raster block, media byte, end bytes (OpenTLP phomemo-m110 + vivier order)
 await conn("mkFF('M110-1')"); ws=await printTest(); let a=cat(ws);
 T('M110 auto paper, no label size → continuous (0B), ONE block, speed 3, density 1',()=>{ if(find(a,[0x1F,0x11,0x0B]).length!==1) throw new Error('not continuous'); if(find(a,[0x1D,0x76,0x30,0x00]).length!==1) throw new Error('blocks '+find(a,[0x1D,0x76,0x30,0x00]).length); if(find(a,[0x1B,0x4E,0x0D,0x03]).length!==1) throw new Error('speed'); if(find(a,[0x1B,0x4E,0x04,0x01]).length!==1) throw new Error('density'); return 'ok'; });
 ws=await (async()=>{ ev(`WLOG.length=0; heat.pct=0; window.__long=(()=>{const h=2500,m=new Uint8Array(384*h); for(let i=0;i<m.length;i+=7) m[i]=1; return {mono:m,w:384,h};})()`); ev(`doPrint(__long)`); await wait(50); await done(); return JSON.parse(ev('JSON.stringify(WLOG)')); })(); a=cat(ws);
 T('M110 2500-row image → 3 blocks of ≤ 1200 rows (V1.8.3: owner log, 1360 rows refused), paced writes',()=>{ const k=find(a,[0x1D,0x76,0x30,0x00]); if(k.length!==3) throw new Error(k.length+' blocks'); const hs=k.map(i=>a[i+6]|(a[i+7]<<8)); if(hs.join()!=='1200,1200,100') throw new Error(hs.join()); return hs.join(' + '); });
 ev(`$('labelSize').value='40x30'; $('labelSize').dispatchEvent(new Event('change'))`); ws=await printTest(); a=cat(ws);
 T('label size 40x30 → labelFit = one label + 1 mm safe margin (384 × 240: never longer than the label, overshoot cut at both ends; ink only in the centre 336)',()=>ev(`(()=>{ const t=testPattern(), last=labelFit(t); if(!last||last.h!==240||!last.labelFit) throw new Error('last '+(last&&last.w)+'x'+(last&&last.h)); for(let y=0;y<248;y++) for(let x=0;x<24;x++) if(last.mono[y*384+x]||last.mono[y*384+383-x]) throw new Error('ink outside'); return 'ok'; })()`));
 T('M110 one GS v 0 block (test card printed as is since V1.8.2: 200 rows)',()=>{ const k=find(a,[0x1D,0x76,0x30,0x00]); if(k.length!==1) throw new Error(k.length+' blocks'); const i=k[0]; if(a[i+4]!==48||a[i+6]!==200) throw new Error('header '+a.slice(i,i+8)); return 'header '+a.slice(i,i+8).map(x=>x.toString(16)).join(' ')});
 T('M110 setup + end',()=>{ if(find(a,[0x1F,0x11,0x0A]).length!==1) throw new Error('media gap'); if(find(a,[0x1B,0x4E,0x0D,0x03]).length!==1) throw new Error('speed'); if(find(a,[0x1F,0xF0,0x05,0x00,0x1F,0xF0,0x03,0x00]).length!==1) throw new Error('end'); return 'ok'; });
 ev(`$('labelMedia').value='continuous'`); a=cat(await printTest()); ev(`$('labelMedia').value='auto'; $('labelSize').value='off'; $('labelSize').dispatchEvent(new Event('change'))`);
 T('V1.8.3: a label size always sends gap media (0A), even if continuous was picked',()=>{ if(find(a,[0x1F,0x11,0x0A]).length!==1||find(a,[0x1F,0x11,0x0B]).length) throw new Error('media'); return 'ok'; });

 // 3. Niimbot B1 with real-dump replies: task B1, 7-byte print start, 6-byte page size, whole valid packets
 await conn("mkNiim('B1-G123',DUMP.B1)"); ws=await printTest();
 T('B1 RFID roll read',()=>{ if(!ev(`logEl.textContent.includes('label roll 10262260 detected')`)) throw new Error('no'); return 'ok'; });
 T('B1 task + identify',()=>{ const m=ev(`logEl.textContent.match(/reports model id 4096 = Niimbot B1, protocol v(\\d)/)`); if(!m||m[1]!=='3') throw new Error(String(m)); if(!ev(`logEl.textContent.includes('task B1, 384 × 200')`)) throw new Error('task line'); return m[0]; });
 const pk=ws.map(x=>x[0]===3?x.slice(1):x);
 T('B1 every write is one whole packet with a valid checksum',()=>{ for(const p of pk){ if(p[0]!==0x55||p[1]!==0x55||p[p.length-1]!==0xAA||p[p.length-2]!==0xAA||p.length!==7+p[3]) throw new Error('bad '+p.slice(0,6)); let x=p[2]^p[3]; for(let i=4;i<4+p[3];i++) x^=p[i]; if(x!==p[4+p[3]]) throw new Error('checksum'); } return pk.length+' packets'; });
 T('B1 printStart7b = 00 01 00 00 00 00 00',()=>{ const p=pk.find(p=>p[2]===0x01); if(JSON.stringify(p.slice(4,4+p[3]))!==JSON.stringify([0,1,0,0,0,0,0])) throw new Error(p.slice(4,4+p[3])); return 'ok'; });
 T('B1 setPageSize6b = rows 200, cols 384, 1 copy',()=>{ const p=pk.find(p=>p[2]===0x13); if(JSON.stringify(p.slice(4,4+p[3]))!==JSON.stringify([0,200,1,128,0,1])) throw new Error(p.slice(4,4+p[3])); return 'ok'; });
 T('B1 order 21 23 01 03 13 rows E3 A3 F3',()=>{ const o=pk.map(p=>p[2]).filter(c=>![0x85,0x84,0x83,0xC1,0xA5,0x40,0x1A,0x59].includes(c)); const s=o.map(c=>c.toString(16)).join(' '); if(!/^21 23 1 3 13 e3 (a3 )+f3$/.test(s)) throw new Error(s); return s; });
 T('B1 rows: split pixel counts (NiimBlueLib "auto" with a 384 head)',()=>{ const r=pk.find(p=>p[2]===0x85); const row=r.slice(10,10+48); let c=[0,0,0]; row.forEach((v,i)=>{ for(let b=0;b<8;b++) if(v&(1<<b)) c[Math.floor(i/16)]++; }); if(JSON.stringify(r.slice(6,9))!==JSON.stringify(c)) throw new Error(r.slice(6,9)+' vs '+c); return 'counts '+c; });
 await conn("mkNiim('B21 PRO',DUMP.B21PRO)"); ws=await printTest();
 T('B21 Pro reports 40 × 60 mm labels → stage locked to one label, select disabled',()=>{ if(!ev(`labelLock&&labelLock.src==='printer'&&labelLock.wMm===40&&labelLock.hMm===60`)) throw new Error(ev('JSON.stringify(labelLock)')); if(!ev(`$('labelSize').disabled`)) throw new Error('not locked'); return ev(`$('labelLockInfo').textContent`); });
 T('B21 Pro (model 785, protocol 302 → v5) → task D110M_V4, printStart9b + pageSize13b',()=>{ if(!ev(`logEl.textContent.includes('task D110M_V4')`)) throw new Error('task'); const pk2=ws.map(x=>x[0]===3?x.slice(1):x); const s=pk2.find(p=>p[2]===0x01), z=pk2.find(p=>p[2]===0x13); if(s[3]!==9||z[3]!==13) throw new Error(s[3]+' '+z[3]); return 'ok'; });
 await conn("mkNiim('D110-AB',DUMP.D110)");
 T('printer lock released on a new printer without label info',()=>{ if(ev(`labelLock&&labelLock.src==='printer'`)) throw new Error('still locked'); return 'ok'; });
 T('no RFID tag → clear message',()=>{ if(!ev(`logEl.textContent.includes('no Niimbot label roll detected')`)) throw new Error('no'); return 'ok'; });
 ws=await printTest();
 T('D110 (connect result 2) → task D110, 96 px, 20 + 15 commands',()=>{ if(!ev(`logEl.textContent.includes('task D110, 96 ×')`)) throw new Error('task'); const o=ws.map(x=>x[0]===3?x[3]:x[2]); if(!o.includes(0x20)||!o.includes(0x15)) throw new Error('missing 20/15'); return 'ok'; });

 // 4. other new drivers: first bytes and sanity
 const first=async(d,sig,name,extra)=>{ await conn(d); const ws=await printTest(), a=cat(ws); T(name,()=>{ if(!ws.length) throw new Error('nothing written'); if(sig.some((v,i)=>a[i]!==v)) throw new Error('starts '+a.slice(0,8).map(x=>x.toString(16)).join(' ')); const e=extra?extra(a,ws):''; return ws.length+' writes'+(e?', '+e:''); }); };
 await first("mkAE('LY10-77',false)",[0x12,0x51,0x78],'LY10 prefixed 12 51 78',a=>{ if(find(a,[0x51,0x78]).length!==find(a,[0x12,0x51,0x78]).length) throw new Error('unprefixed packet'); return 'all prefixed'; });
 await first("mkAE('YTB01',false)",[0x56,0x88,0xAA],'YTB01 V5C 56 88');
 await first("mkFF('M02 Pro')",[0x1B,0x40,0x1F,0x11,0x02,0x04,0x1B,0x61,0x01],'M02 Pro = s04 init',a=>{ const k=find(a,[0x1D,0x76,0x30,0x00]); if(a[k[0]+4]!==72) throw new Error('width '+a[k[0]+4]); return k.length+' blocks of 72 B rows (576 dots)'; });
 await first("mkFF('P2S_12')",[0x1B,0x40,0x1F,0x11,0x02],'P2S = Photoboot init',a=>{ const k=find(a,[0x1D,0x76,0x30,0x00]); if(a[k[0]+4]!==69) throw new Error('width '+a[k[0]+4]); return 'rows 69 B (552 dots)'; });
 await first("mkFF('M04S')",[0x1F,0x11,0x02],'M04S = OpenTLP m04');
 await first("mkFF('M03')",[0x1B,0x40],'M03 = OpenTLP m-series',a=>{ const k=find(a,[0x1D,0x76,0x30,0x00]); if(a[k[0]+4]!==54) throw new Error('width'); return '432 dots'; });
 await first("mkFF('D30')",[0x1B,0x37,0x07],'D30 = OpenTLP dq',a=>{ const k=find(a,[0x1B,0x40,0x1D,0x76,0x30,0x00]); if(k.length!==1||a[k[0]+6]!==12) throw new Error('header'); return '96 dots'; });
 await first("mkFF('PeriPage+8B91_BLE')",[0x10,0xFF,0x20,0xF1,0x10,0xFF,0x10,0x00,0x01,0x10,0xFF,0xFE,0x01],'PeriPage A6+ = official app order',(a,ws)=>{ const rows=ws.filter(x=>x.length===72).length; if(rows<200) throw new Error(rows+' row writes'); return rows+' row writes of 72 B'; });
 await first("mkFF('LuckP_D1')",new Array(12).fill(0).concat([0x10,0xFF,0xF1,0x03]),'LuckP D1 = Photoboot luck lujiang');
 await first("mkPaperang('Paperang')",[0x02,25,0,1,0],'Paperang = Photoboot',a=>{ const c=ev(`(()=>{const p=ppgPkt(25,[85]);return Array.from(p).join(',')})()`); return 'packet '+c; });
 // 5. dry run on a new driver writes nothing
 ev(`$('bleDry').checked=true`); await conn("mkFF('M02 Pro')"); ws=await printTest(); ev(`$('bleDry').checked=false`);
 T('dry run (M02 Pro) writes nothing',()=>{ if(ws.length) throw new Error(ws.length+' writes'); return 'ok'; });
 // 6. fitHead rules
 T('fitHead: label centred on 384 → crop to 96 when outside is blank',()=>ev(`(()=>{const m=new Uint8Array(384*4); for(let y=0;y<4;y++) for(let x=150;x<230;x++) m[y*384+x]=1; const f=fitHead(m,384,4,{w:96,dpi:203}); if(f.w!==96||f.m.reduce((a,b)=>a+b,0)!==320) throw new Error('crop '+f.w); return 'cropped'; })()`));
 T('fitHead: ink outside → shrink, 300 dpi → resample + pad',()=>ev(`(()=>{const m=new Uint8Array(384*4).fill(1); const f=fitHead(m,384,4,{w:96,dpi:203}); if(f.w!==96||f.h!==1) throw new Error('shrink '+f.w+'x'+f.h); const g=fitHead(m,384,4,{w:576,dpi:300}); if(g.w!==576||g.h!==6) throw new Error('300dpi '+g.w+'x'+g.h); return 'ok'; })()`));
 // 6b. V1.7.9 owner defaults + notes
 T('heat defaults 500 k / 20 s, Looks cool pause 0, version in first log line',()=>{ if(ev(`$('heatBudget').value`)!=='500'||ev(`$('heatHalf').value`)!=='20') throw new Error(ev(`$('heatBudget').value+'/'+$('heatHalf').value`)); if(ev(`Object.values(LOOKS).some(l=>l.coolPause)`)) throw new Error('look cool pause'); { const h=require('./inline.js')(process.argv[2]), v=(/<title>[^<]*(V\d+\.\d+\.\d+ BETA)/.exec(h)||[])[1]; if(!v||!h.includes("log('FOTITAS "+v+" ready")) throw new Error('version'); } return 'ok'; });

 ev(`heat.pct=150; currentPrintJobId='jx'; streamAbort=false; heatWait(140,'jx'); `); await wait(100); ev(`heat.pct=0`); await wait(600);
 T('red heat note visible',()=>{ if(ev(`$('heatNote').hidden`)) throw new Error('hidden'); return ev(`$('heatNote').textContent`).slice(0,40); });
 // 7. M02X evidence + lab warning
 await conn("mkFF('M02X')");
 ev(`m02xNote(0x04,0x3a)`); T('M02X 1A 04 logged as battery? (log only)',()=>{ if(!ev(`logEl.textContent.includes('battery? 58 %')`)) throw new Error('no'); return 'ok'; });
 ev(`$('hexin').value='1f 11 20'; sendHex()`); T('lab refuses 1F 11 20 once',()=>{ if(ev(`WLOG.length`)!==0&&ev(`WLOG.some(x=>x[0]===0x1f&&x[2]===0x20)`)) throw new Error('sent'); if(!ev(`logEl.textContent.includes('STOP: 1F 11 20')`)) throw new Error('no warning'); return 'ok'; });
 console.log(fails?'t21: '+fails+' FAILED':'t21: all passed'); process.exit(fails?1:0);
},50);
