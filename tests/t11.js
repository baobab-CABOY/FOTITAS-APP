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
 ev(`window.mk=(W,H,seed,col)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#000');g.addColorStop(1,'#fff');x.fillStyle=col||g;x.fillRect(0,0,W,H);x.fillStyle='#000';x.font=(H/5)+'px sans-serif';x.fillText('ABC'+(seed||''),W*0.4,H*0.6);return c}`);
 await wait(300);
 // fake bluetooth: 3 devices (2x M02X, 1x Cat)
 ev(`(()=>{
  const mkChar=(uuid,props,log)=>{const l=[];return {uuid,properties:props,log:l,_h:[],
    writeValueWithoutResponse:async function(b){l.push({t:performance.now(),b:new Uint8Array(b)});},
    writeValue:async function(b){l.push({t:performance.now(),b:new Uint8Array(b)}); if(this.onw) this.onw(new Uint8Array(b));},
    addEventListener(n,f){this._h.push(f)}, async startNotifications(){}, emit(bytes){const dv=new DataView(new Uint8Array(bytes).buffer);this._h.forEach(f=>f({target:{value:dv}}))}};};
  const mkSvc=(uuid,chars)=>({uuid,getCharacteristics:async()=>chars});
  const pk=(cmd,pl)=>{const o=new Uint8Array(8+pl.length);o.set([0x22,0x21,cmd,0,pl.length&255,pl.length>>8]);o.set(pl,6);o[6+pl.length]=0;o[7+pl.length]=0xff;return o};
  window.FAKES=[];
  const mkDev=(i,name,kind)=>{ let svcs,ch={};
    if(kind==='m02x'){ ch.ff02=mkChar('0000ff02-0000-1000-8000-00805f9b34fb',{writeWithoutResponse:true,write:true}); svcs=[mkSvc('0000ff00-0000-1000-8000-00805f9b34fb',[ch.ff02])]; }
    else { ch.ae01=mkChar('0000ae01-0000-1000-8000-00805f9b34fb',{writeWithoutResponse:true,write:true}); ch.ae02=mkChar('0000ae02-0000-1000-8000-00805f9b34fb',{notify:true}); ch.ae03=mkChar('0000ae03-0000-1000-8000-00805f9b34fb',{writeWithoutResponse:true,write:true});
      ch.ae01.writeValueWithoutResponse=async function(b){this.log.push({t:performance.now(),b:new Uint8Array(b)}); const cmd=b[2]; if(cmd===0xA9) setTimeout(()=>ch.ae02.emit(pk(0xA9,[0,0,0,0,0,0,0,0])),5); if(cmd===0xAD) setTimeout(()=>ch.ae02.emit(pk(0xAA,[0,0])),5);};
      svcs=[mkSvc('0000ae30-0000-1000-8000-00805f9b34fb',[ch.ae01,ch.ae02,ch.ae03])]; }
    const d={id:'dev'+i,name,ch,kind,_l:[],gatt:{connected:false,async connect(){d.gatt.connected=true;return {getPrimaryServices:async()=>svcs}},disconnect(){d.gatt.connected=false;d._l.forEach(f=>f())}},addEventListener(n,f){d._l.push(f)}};
    FAKES.push(d); return d; };
  const q=[mkDev(1,'M02X-AAA','m02x'),mkDev(2,'Phomemo T02','m02x'),mkDev(3,'MXW01-9','cat')];
  Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>q.shift()},configurable:true});
 })()`);
 T('multi tab',()=>ev(`'rows='+[1,2,3,4,5].every(i=>$('mxBtn'+i))+' dot='+!!$('dotMulti')+' modes='+[...$('mxMode').options].map(o=>o.value).join('|')`));
 ev(`document.querySelector('[data-target=tabMultiBody]').click()`);
 for(const i of [1,2,3]){ ev(`$('mxBtn${i}').click()`); await wait(150); }
 T('connected',()=>ev(`$('mxCount').textContent+' | '+[1,2,3].map(i=>$('mxStat'+i).textContent).join(' | ')`));
 // an image 384x300 on stage
 ev(`src={el:mk(384,300,'x'),w:384,h:300};rot=0;draw()`); await wait(400);
 T('plan bands',()=>{ev(`__multi.plan(true)`);return ev(`$('mxPlan').textContent+' canvases='+document.querySelectorAll('#mxPrev canvas').length+' last='+last.w+'x'+last.h`)});
 ev(`__multi.run(false)`); await wait(200);
 T('running flag',()=>ev(`__multi.MX.running`));
 await wait(9000);
 T('finished',()=>ev(`'running='+__multi.MX.running+' | '+[1,2,3].map(i=>$('mxStat'+i).textContent).join(' | ')`));
 // verify bytes
 const info=ev(`JSON.stringify(FAKES.map(d=>{const L=(d.kind==='m02x'?d.ch.ff02:d.ch.ae03).log; const all=L.map(x=>Array.from(x.b)); return {name:d.name,n:L.length,first:L[0]&&L[0].t,last:L[L.length-1]&&L[L.length-1].t,bytes:all.reduce((a,b)=>a+b.length,0),ctl:d.kind==='cat'?d.ch.ae01.log.map(x=>x.b[2]).join(','):''}}))`);
 console.log('OK   per-device',info);
 // parse M02X: concat, find GS v 0 blocks, compare to expected band
 const parsed=ev(`(()=>{
  const out=[]; const bands=__multi.pieces(false); const exp=bands.list;
  FAKES.filter(d=>d.kind==='m02x').forEach((d,k)=>{ const bytes=[].concat(...d.ch.ff02.log.map(x=>Array.from(x.b))); let p=9, rows=0, ok=true; const piece=exp[k]; const m=piece.mono;
    while(p<bytes.length-15){ if(!(bytes[p]===0x1d&&bytes[p+1]===0x76)){ ok=false; break;} const r=bytes[p+6]|(bytes[p+7]<<8); p+=8;
      for(let y=0;y<r;y++){ const sy=rows+y; if(sy>=piece.h){ p+=48; continue; } for(let x=0;x<384;x++){ const bit=(bytes[p+(x>>3)]>>(7-(x&7)))&1; if(bit!==m[sy*384+x]){ ok=false; } } p+=48; }
      rows+=r; }
    out.push(d.name+': header='+bytes.slice(0,9).join(',')+' rows(incl feed)='+rows+' expected h='+piece.h+' pixelsMatch='+ok+' footer='+bytes.slice(-15).join(',')); });
  return out.join(' || ')})()`);
 console.log('OK   m02x parse',parsed);
 T('pieces assigned',()=>ev(`(()=>{const p=__multi.pieces(false);return p.list.map(x=>x.h).join('+')+' of '+last.h})()`));
 // concurrency: overlapping time windows
 const win=JSON.parse(info); T('concurrent',()=>String(win[0].first<win[1].last&&win[1].first<win[0].last&&win[0].first<win[2].last)+' m02x#1 '+Math.round(win[0].last-win[0].first)+'ms, #2 '+Math.round(win[1].last-win[1].first)+'ms');
 // copies + test pattern + stop
 ev(`$('mxMode').value='copies'`); ev(`FAKES.forEach(d=>{(d.kind==='m02x'?d.ch.ff02:d.ch.ae03).log.length=0; if(d.ch.ae01) d.ch.ae01.log.length=0})`);
 ev(`__multi.run(true)`); await wait(300); ev(`$('btnMxStop').click()`); await wait(1500);
 T('stop all',()=>ev(`'running='+__multi.MX.running+' abort='+__multi.MX.abort+' | '+[1,2,3].map(i=>$('mxStat'+i).textContent).join(' | ')`));
 // poster mode without strips -> error
 ev(`$('mxMode').value='poster'`); T('poster needs strips',()=>ev(`__multi.pieces(false).err`));
 // poster with 3 strips
 ev(`document.querySelector('[data-strips="3"]')&&document.querySelector('[data-strips="3"]').click()`); await wait(500);
 T('poster 3 strips',()=>ev(`(()=>{const p=__multi.pieces(false);return p.err||('pieces='+p.list.length+' printers='+p.use.length+' w='+p.list[0].w)})()`));
 // disconnect all
 ev(`$('btnMxDisc').click()`); await wait(200); T('disconnect all',()=>ev(`$('mxCount').textContent`));
 const errs=ev(`[...document.querySelectorAll('#log div, #log p')].map(e=>e.textContent).filter(t=>/failed|NOT ready/i.test(t)).join(' | ')`);
 T('errors',()=>errs||'none');
 process.exit()},1500);
