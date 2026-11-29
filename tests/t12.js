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
 ev(`window.mk=(W,H)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#000');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,W,H);x.fillStyle='#000';x.font=(H/5)+'px sans-serif';x.fillText('ABC',W*0.4,H*0.6);return c}`);
 await wait(300);
 ev(`(()=>{
  const B=u=>'0000'+u+'-0000-1000-8000-00805f9b34fb';
  const mkChar=(uuid,props,onw)=>{const c={uuid,properties:props,log:[],_h:[],
    writeValueWithoutResponse:async function(b){c.log.push(new Uint8Array(b)); if(onw) onw(new Uint8Array(b),c);},
    writeValue:async function(b){c.log.push(new Uint8Array(b)); if(onw) onw(new Uint8Array(b),c);},
    addEventListener(n,f){c._h.push(f)}, async startNotifications(){}, emit(bytes){const dv=new DataView(new Uint8Array(bytes).buffer);c._h.forEach(f=>f({target:{value:dv}}))}};return c;};
  window.FAKES=[]; window.mkChar=mkChar; window.B=B;
  const NBS='e7810a71-73ae-499d-8c15-faa9aef0c3f2', NBC='bef8d6c9-9c21-4c9e-b632-bd58c1009f9f';
  const mkDev=(name,svcs,kind)=>{ const d={id:'d'+FAKES.length,name,kind,svcs,_l:[],gatt:{connected:false,async connect(){d.gatt.connected=true;return {getPrimaryServices:async()=>svcs.map(s=>({uuid:s.uuid,getCharacteristics:async()=>s.chars}))}},disconnect(){d.gatt.connected=false;d._l.forEach(f=>f())}},addEventListener(n,f){d._l.push(f)}}; FAKES.push(d); return d; };
  window.mkDev=mkDev;
  // GB03: ae30 with ae01 + ae02 (notify). pauses flow once after 5 rows to test flow control
  const gbN=mkChar(B('ae02'),{notify:true}); let rowsSeen=0;
  const gb01=mkChar(B('ae01'),{writeWithoutResponse:true,write:true},(b)=>{ if(b[2]===0xA2){rowsSeen++; if(rowsSeen===5){ const p=new Uint8Array([0x51,0x78,0xAE,1,1,0,0x10,0,0xff]); gbN.emit(p); setTimeout(()=>gbN.emit(new Uint8Array([0x51,0x78,0xAE,1,1,0,0x00,0,0xff])),120);} } });
  const gb=mkDev('GB03-1234',[{uuid:B('ae30'),chars:[gb01,gbN]}],'gb');
  // Niimbot D110: replies to every command with a packet (cmd+1); A3 status progress 100/100
  const nbc=mkChar(NBC,{writeWithoutResponse:true,write:true,notify:true},(b,c)=>{ if(b[0]!==0x55||b[2]===0x85) return; const cmd=b[2]; let data=[1]; if(cmd===0xA3) data=[0,1,100,100]; const o=[0x55,0x55,cmd+1,data.length,...data]; let x=(cmd+1)^data.length; data.forEach(v=>x^=v); o.push(x,0xaa,0xaa); setTimeout(()=>c.emit(o),3); });
  const nb=mkDev('D110-XYZ',[{uuid:NBS,chars:[nbc]}],'nb');
  // ESC/POS receipt printer
  const es=mkDev('GOOJPRT-MTP',[{uuid:B('18f0'),chars:[mkChar(B('2af1'),{writeWithoutResponse:true,write:true})]}],'es');
  // Fichero (stub) and unknown
  const fi=mkDev('Fichero D11s',[{uuid:B('ff00'),chars:[mkChar(B('ff01'),{write:true})]}],'fi');
  const un=mkDev('Gizmo',[{uuid:B('1234'),chars:[mkChar(B('5678'),{write:true})]}],'un');
  window.Q=[gb,nb,es,fi,un];
  Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>Q.shift()},configurable:true});
 })()`);
 ev(`document.querySelector('[data-target=tabMultiBody]').click()`);
 T('drivers',()=>ev(`__multi.ORDER.map(d=>d.id).join(',')+' | selectOpts='+[...$('mxModel1').options].length`));
 // sanity: our CRC against the two values quoted from memory in public notes (lattice 0xa1/0x11, quality 0x9e)
 T('crc sanity',()=>ev(`'lat_start='+__multi.crc8p7([0xaa,0x55,0x17,0x38,0x44,0x5f,0x5f,0x5f,0x44,0x38,0x2c]).toString(16)+' lat_end='+__multi.crc8p7([0xaa,0x55,0x17,0,0,0,0,0,0,0,0x17]).toString(16)+' quality32='+__multi.crc8p7([0x32]).toString(16)`));
 T('niimbot packet',()=>ev(`Array.from(__multi.nbPkt(0x03,[1])).map(x=>x.toString(16)).join(' ')`));
 for(const i of [1,2,3,4,5]){ ev(`$('mxBtn${i}').click()`); await wait(200); }
 T('detect',()=>ev(`[1,2,3,4,5].map(i=>$('mxStat'+i).textContent).join('\\n      ')`));
 T('chosen',()=>ev(`__multi.S.map(s=>s.drv?s.drv.id:'-').join(',')+' ready='+__multi.S.map(s=>(s.drv&&!s.drv.stub&&s.ctx)?1:0).join('')`));
 ev(`src={el:mk(384,240),w:384,h:240};rot=0;draw()`); await wait(400);
 // use only ready ones: untick fichero(4) and unknown(5)
 ev(`$('mxUse4').checked=false;$('mxUse5').checked=false;$('mxMode').value='copies';$('feed').value=24`);
 // dry run first: nothing must be written
 ev(`$('mxDry').checked=true`); ev(`__multi.run(false)`); await wait(2500);
 T('dry run wrote nothing',()=>ev(`'writes='+FAKES.map(d=>d.svcs.flatMap(s=>s.chars).reduce((a,c)=>a+c.log.length,0)).join(',')+' running='+__multi.MX.running+' | '+[1,2,3].map(i=>$('mxStat'+i).textContent).join(' | ')`));
 T('dry log',()=>ev(`[...document.querySelectorAll('#log div, #log p')].map(e=>e.textContent).filter(t=>/DRY total/.test(t)).join(' || ')`));
 ev(`$('mxDry').checked=false`);
 ev(`__multi.run(false)`); await wait(14000);
 T('real run finished',()=>ev(`'running='+__multi.MX.running+' | '+[1,2,3].map(i=>$('mxStat'+i).textContent).join(' | ')`));
 // GB03 bytes
 T('gb0x bytes',()=>ev(`(()=>{const L=FAKES[0].svcs[0].chars[0].log; const cmds=L.map(b=>b[2]); const seq=[]; cmds.forEach(c=>{ if(seq[seq.length-1]!==c) seq.push(c)}); const a2=L.filter(b=>b[2]===0xA2); const first=a2[0];
   // verify pixel LSB-first against mono row 0
   const m=last.mono; let ok=true; for(let x=0;x<384;x++){ const bit=(first[6+(x>>3)]>>(x&7))&1; if(bit!==m[x]) ok=false; }
   return 'seq='+seq.map(c=>c.toString(16)).join(',')+' rows='+a2.length+' (240+24 feed) len='+first.length+' pixelsLSB='+ok+' crcOk='+L.every(b=>b[b.length-2]===__multi.crc8p7(b.subarray(6,b.length-2)))})()`));
 // Niimbot bytes
 T('niimbot bytes',()=>ev(`(()=>{const L=FAKES[1].svcs[0].chars[0].log; const cmds=[]; L.forEach(b=>{ if(b[0]===0x55&&cmds[cmds.length-1]!==b[2]) cmds.push(b[2]); }); const rows=L.filter(b=>b[2]===0x85); const dim=L.find(b=>b[2]===0x13);
   const xorOk=L.every(b=>{let x=b[2]^b[3];for(let i=0;i<b[3];i++)x^=b[4+i];return b[4+b[3]]===x&&b[b.length-1]===0xaa&&b[b.length-2]===0xaa});
   return 'seq='+cmds.map(c=>c.toString(16)).join(',')+' rows='+rows.length+' rowLen='+rows[0].length+' dim='+Array.from(dim.subarray(4,8)).join('/')+' xorOk='+xorOk})()`));
 // ESC/POS bytes
 T('escpos bytes',()=>ev(`(()=>{const bytes=[].concat(...FAKES[2].svcs[0].chars[0].log.map(b=>Array.from(b))); const i=bytes.findIndex((v,k)=>v===0x1d&&bytes[k+1]===0x76&&bytes[k+2]===0x30); return 'init='+bytes.slice(0,2).join(',')+' raster@'+i+' hdr='+bytes.slice(i,i+8).join(',')+' total='+bytes.length+' tail='+bytes.slice(-3).join(',')})()`));
 // stub refuses; manual override works; override change re-binds
 T('stub not ready',()=>ev(`$('mxStat4').textContent`));
 ev(`$('mxModel5').value='escpos';$('mxModel5').dispatchEvent(new Event('change'))`); await wait(100);
 T('override to escpos on unknown',()=>ev(`'drv='+__multi.S[4].drv.id+' ctx='+(__multi.S[4].ctx?'yes':'no (chars missing)')+' | '+$('mxStat5').textContent`));
 // flow control seen?
 T('flow control logged',()=>ev(`[...document.querySelectorAll('#log div, #log p')].map(e=>e.textContent).filter(t=>/flow control/.test(t)).join(' || ')`));
 // width fitting
 T('fitWidth',()=>ev(`(()=>{const m=new Uint8Array(384*10).fill(1);const r=__multi.fitWidth(m,384,10,96);return r.w+'x'+r.h+' ones='+r.m.reduce((a,b)=>a+b,0)})()`));
 T('padWidth',()=>ev(`(()=>{const m=new Uint8Array(384*2).fill(1);const r=__multi.padWidth(m,384,2,576);return r.w+'x'+r.h+' left='+r.m[95]+r.m[96]+' right='+r.m[479]+r.m[480]})()`));
 const errs=ev(`[...document.querySelectorAll('#log div, #log p')].map(e=>e.textContent).filter(t=>/failed|rejected|no answer/i.test(t)).join(' | ')`);
 T('errors',()=>errs||'none');
 process.exit()},1500);
