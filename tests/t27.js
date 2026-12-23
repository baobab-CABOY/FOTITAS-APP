const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const nc=require('@napi-rs/canvas');
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('ERR',e.message,(e.detail&&e.detail.stack||'').split('\n').slice(0,4).join('|')));
const fakeVid=nc.createCanvas(640,480);
const d=new JSDOM(require('./inline.js')(process.argv[2]),{runScripts:'dangerously',virtualConsole:vc,pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
  w.ImageData=nc.ImageData; w.eval(fs.readFileSync(require('path').join(__dirname,'..','vendor','timini','catalog.js'),'utf8')); w.TextEncoder=TextEncoder;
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
/* t27: the V2 printer drivers (src/printers/). Part 1 compares the TiMini families with bytes made by TiMini's own code. Part 2 prints to strict fake
   printers written here from the protocol notes: they check every length and checksum, and rebuild the picture. Simulation only: NOT proof that a printer works. */
const zlib=require('zlib'), crypto=require('crypto');
setTimeout(async ()=>{
 const ev=c=>w.eval(c), V=w.V2; let fails=0;
 const T=(n,f)=>{try{const r=f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const ok=(c,m)=>{ if(!c) throw new Error(m||'false'); }, wait=ms=>new Promise(r=>setTimeout(r,ms)), sum=a=>a.reduce((x,y)=>x+y,0);
 await wait(300);

 /* ---- 1 · golden bytes ---- */
 const G=JSON.parse(fs.readFileSync(__dirname+'/fixtures/timini_v2_golden.json'));
 T('TiMini families: same bytes as TiMini Print itself',()=>{ const real=V.zlib10, bad=[]; V.zlib10=d=>V.cat(V.txt('ZLIB'),d); let n=0;
  for(const c of G.cases){ const r0=V.timini.recipe(c.model), r=c.f==='phomemo_esc'?{f:c.f,v:c.v}:r0, m=new w.Uint8Array(c.w*c.h);
   for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++) m[y*c.w+x]=(y===0?x<10:y===1?x%2===0:y===2?0:y%3?(x*7+y*13)%11<4:Math.floor(x/40)%2===0)?1:0;
   const b=Buffer.from(V.cat(V.timini.build(r,{m,w:c.w,h:c.h,first:true,last:true},c.level,c.media).filter(s=>s.d&&!s.q).map(s=>s.d))); n++;
   if(crypto.createHash('sha1').update(b).digest('hex')!==c.sha) bad.push(c.model+' '+c.media+' '+c.level); }
  V.zlib10=real; ok(!bad.length,bad.length+' differ: '+bad.slice(0,4)); ok(n>150,n+' cases'); return n+' jobs'; });

 /* ---- compressors ---- */
 function unlzma(z){ ok(z[0]===0x5D&&z[2]===0x20,'lzma header'); const size=z[5]|z[6]<<8|z[7]<<16, out=[]; let p=14, code=0, range=0xFFFFFFFF; for(let i=0;i<4;i++) code=(code*256+z[p++])>>>0;
  const bit=(t,i)=>{ const b=(range>>>11)*t[i]; let r; if(code<b){ range=b; t[i]+=(2048-t[i])>>5; r=0; } else { range-=b; code-=b; t[i]-=t[i]>>5; r=1; } while(range<0x1000000){ range=(range*256)>>>0; code=(code*256+(z[p++]||0))>>>0; } return r; };
  const im=Array(4).fill(1024), lit=Array.from({length:8},()=>Array(768).fill(1024)); let last=0; while(out.length<size){ ok(!bit(im,out.length&3),'not a literal'); let m=1; while(m<256) m=m<<1|bit(lit[last>>5],m); last=m&255; out.push(last); } return out; }
 function unlzo(z){ let p=0, n; if(z[0]>17){ n=z[0]-17; p=1; } else { ok(z[0]===0,'lzo start'); p=1; n=18; while(z[p]===0){ n+=255; p++; } n+=z[p++]; } ok(z.length===p+n+3&&z[p+n]===0x11&&!z[p+n+1]&&!z[p+n+2],'lzo end'); return Array.from(z.slice(p,p+n)); }
 T('compressors give the data back',()=>{ for(const n of [1,3,238,239,300,2040,4096,20000]) for(const k of [0,1,2]){ const d=w.Uint8Array.from({length:n},(_,i)=>k===0?0:k===1?(i*i*31>>3)&255:(i%206<48?0:(i*7)&119)), q=Buffer.from(d);
   ok(!Buffer.compare(zlib.inflateSync(Buffer.from(V.zlib10(d)),{windowBits:10}),q),'zlib '+n+' '+k); ok(!Buffer.compare(Buffer.from(unlzma(V.lzmaLiterals(d))),q),'lzma '+n+' '+k); if(n<=4096) ok(!Buffer.compare(Buffer.from(unlzo(V.lzoLiterals(d))),q),'lzo '+n+' '+k); } });

 /* ---- 2 · fake printers ---- */
 const full=u=>u.length===4?'0000'+u+'-0000-1000-8000-00805f9b34fb':u, W=[];
 /* svc = [[service, [char, 'w' | 'n' | 'wn'], …], …]; got(char, bytes, say) = the printer */
 function printer(name,svc,got,o={}){ const P={n:0,all:[],bad:[],max:0}, cs={};
  const mk=(u,p)=>{ const c={uuid:full(u),properties:{write:p.includes('w'),writeWithoutResponse:p.includes('w'),notify:p.includes('n')},_h:[],addEventListener(n,f){c._h.push(f)},async startNotifications(){ if(P.ready) P.ready(u); },emit(b){ const dv=new w.DataView(new w.Uint8Array(b).buffer); c._h.forEach(f=>f({target:{value:dv}})); }};
   c.writeValue=c.writeValueWithoutResponse=async v=>{ const b=Array.from(new Uint8Array(v)); if(b.length>(o.cap||512)) throw new Error('Invalid Attribute Value Length'); P.n++; P.max=Math.max(P.max,b.length); P.all.push(...b); try{ got(u,b,(ch,x)=>setTimeout(()=>cs[ch].emit(x),2),P); }catch(e){ P.bad.push(e.message); } }; return cs[u]=c; };
  const list=svc.map(([s,...c])=>{ const chars=c.map(x=>mk(...x)); return {uuid:full(s),getCharacteristics:async()=>chars,getCharacteristic:async u=>chars.find(x=>x.uuid===u)}; });
  const d={id:name+Math.random(),name,_l:[],gatt:{connected:false,async connect(){ d.gatt.connected=true; return {getPrimaryServices:async()=>list,getPrimaryService:async u=>{ const s=list.find(x=>x.uuid===u); if(!s) throw new Error('no service'); return s; }}; },disconnect(){ d.gatt.connected=false; d._l.forEach(f=>f()); }},addEventListener(n,f){ d._l.push(f); }}; P.dev=d; return P; }
 ev(`Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>{window.__req=o;return __next},getDevices:async()=>[]},configurable:true}); $('poll').checked=false; $('heatSafe').checked=true`);
 const FF=[['ff00',['ff01','n'],['ff02','w'],['ff03','n']]], AE=[['ae30',['ae01','w'],['ae02','n']]], AE3=[['ae30',['ae01','w'],['ae02','n'],['ae03','w']]], F18=[['18f0',['2af1','w'],['2af0','n']]], E7=[['e7810a71-73ae-499d-8c15-faa9aef0c3f2',['bef8d6c9-9c21-4c9e-b632-bd58c1009f9f','wn']]];
 const sink=()=>{}, drv=()=>ev(`$('printerModel').value`), log=()=>ev(`logEl.textContent`);
 async function conn(P,pick,model){ ev(`if(dev&&dev.gatt.connected) disconnect(); localStorage.removeItem('fotitasDriverFor'); $('printerModel').value='m02x'; curModel=null`); w.__next=P.dev; ev(`connect()`); await wait(180);
  if(pick){ ev(`$('printerModel').value=${JSON.stringify(pick)}; $('printerModel').dispatchEvent(new Event('change'))`); await wait(30); }
  if(model!==undefined){ ev(`(()=>{const s=$('printerVariant'); s.value=${JSON.stringify(pick+'_')}+${model}; s.dispatchEvent(new Event('change'))})()`); await wait(20); } return P; }
 const pic=(h,f)=>{ const m=new w.Uint8Array(384*h); for(let y=0;y<h;y++) for(let x=0;x<384;x++) m[y*384+x]=f(x,y)?1:0; return m; }, photo=h=>pic(h,(x,y)=>((x*7+y*13+(x*y>>4))%11)<3);
 const start=(m,h)=>{ w.__m=m; ev(`heat.pct=0; logEl.textContent=''`); ev(`doPrint({mono:__m,w:384,h:${h},isTest:true},true)`); }, done=async()=>{ for(let i=0;i<1200&&ev('isPrintingSessionActive');i++) await wait(20); await wait(60); };
 const clean=P=>{ ok(!P.bad.length,P.bad.slice(0,3).join(' | ')); const f=/Print failed: ([^\n]{0,160})/.exec(log()); ok(!f,f&&f[1]); };
 const fit=(m,h,W,dpi)=>{ w.__m=m; return ev(`(()=>{const f=fitHead(__m,384,${h},{w:${W},dpi:${dpi||203}});return regPack(f.m,f.w,0,f.h,false)})()`); };   /* what must arrive */
 const same=(a,b,m)=>{ ok(a.length===b.length,(m||'')+' '+a.length+' bytes, expected '+b.length); for(let i=0;i<a.length;i++) if(a[i]!==b[i]) throw new Error((m||'')+' picture differs at byte '+i); };
 const raster=all=>{ const out=[]; let rb=0; for(let i=0;i<all.length-8;) if(all[i]===0x1D&&all[i+1]===0x76&&all[i+2]===0x30){ rb=all[i+4]|all[i+5]<<8; const n=rb*(all[i+6]|all[i+7]<<8); ok(i+8+n<=all.length,'picture cut short'); out.push(...all.slice(i+8,i+8+n)); i+=8+n; } else i++; return {out,rb}; };
 const m=photo(240), m3=photo(320);

 /* names: the older drivers keep their printers */
 const LAY={ff:FF,ae:AE,ae3:AE3,f18:F18,e7:E7}; let checked=0, moved=[];
 const names=ev(`JSON.stringify([...new Set([].concat(...PRINTER_MODELS.filter(m=>m.drv!=='none'&&!V2.DRV[m.drv]).map(m=>m.names), ...PRINTERS.map(p=>p.names)))])`);
 for(const k in LAY){ const P=printer('x',LAY[k],sink); await conn(P); for(const n of JSON.parse(names)) for(const suf of ['','_1A2B']){ P.dev.name=n+suf; const r=JSON.parse(ev(`(()=>{const a=V2.oldDetect(),x=curModel&&curModel.id; const b=detectModel(),y=curModel&&curModel.id; const by=printerByName(dev.name); return JSON.stringify([a&&(modelMatches(dev.name).some(m=>m.drv===a)||(by&&by.id===a))?a:null,x,b,y])})()`)); checked++; if(r[0]&&(r[0]!==r[2]||r[1]!==r[3])) moved.push(n+suf+' on '+k+': '+r.join()); } }
 T('no name known before is detected differently',()=>{ ok(!moved.length,moved.length+' moved: '+moved.slice(0,4).join(' ; ')); return checked+' name × service pairs'; });
 for(const [n,l,want] of [['P12_7F01',FF,'phtape'],['P15_AB12_BLE',FF,'marklife2'],['LX-D02',[['ffe6',['ffe1','w'],['ffe2','n']]],'funny2'],['JXM800',AE,'cat2'],['LuckP_A41',FF,'luck2'],['PM290C',FF,'label2'],['T0148B2507018663',[['0000e0ff-3c17-d293-8e48-14fe2e4da212',['ffe9','w'],['ffe1','n']]],'supvan'],['INSTAX-50196563(IOS)',[['70954782-2d83-473d-9e5f-81e1d02d5273',['70954783-2d83-473d-9e5f-81e1d02d5273','w'],['70954784-2d83-473d-9e5f-81e1d02d5273','n']]],'instax'],['FICHERO_5836',FF,'aiyin2'],['Letratag 2F3A',[['be3dd650-2b3d-42f1-99c1-f0f749dd0678',['be3dd651-2b3d-42f1-99c1-f0f749dd0678','w'],['be3dd652-2b3d-42f1-99c1-f0f749dd0678','n']]],'letratag'],['L1C-1234',[['abf0',['abf1','w'],['abf2','n']]],'makeid'],['DP30S-D20240123412',FF,'detonger'],['R22_61FF',FF,'rongta'],['R22A_61FF',FF,'rongta']]){ await conn(printer(n,l,sink)); T('new printer '+n+' → '+want,()=>ok(drv()===want,'detected '+drv())); }
 T('the list on screen offers the new names',()=>{ const f=w.__req.filters.map(x=>x.namePrefix).filter(Boolean); for(const n of ['LX-D','P12','P15','PD-A4','INSTAX','T0148','Letratag','PM290','LuckP_A41_7']) ok(f.some(x=>n.startsWith(x)),n); return f.length+' names'; });

 /* plain ESC/POS-type drivers: the picture inside must be the one we sent */
 for(const [id,mod,name,l,W2,dpi] of [['luck2',ev(`V2.DRV.luck2.models.findIndex(m=>m.r.enc==='luck_normal_raw'&&m.w===384)`),'PPA2L',FF,384],['escpos2',0,'POS-58',F18,384],['escpos2',1,'POS-80',F18,576],['aiyin2',0,'PD-A4_1',FF,1632],['aiyin2',1,'D11s_1',FF,96],['phtape',2,'D30',FF,96],['marklife2',0,'P15_1',FF,96]]){
  const P=await conn(printer(name,l,(c,b,say)=>{ if(b[0]===0x10&&b[1]===0xFF) say(l===FF?'ff01':'2af0',b[2]===0x40?[0]:[0x4F,0x4B]); }),id,mod); start(m,240); await done(); T(id+' '+mod+': picture arrives whole',()=>{ clean(P); const r=raster(P.all); ok(r.rb===W2>>3,'row '+r.rb); same(r.out,fit(m,240,W2,dpi)); return P.n+' writes'; }); }
 { const P=await conn(printer('M02 Pro',FF,sink),'phomemo2',1); start(m,240); await done(); T('phomemo2 M02 Pro: 576 dots, 4 blank rows on top',()=>{ clean(P); const r=raster(P.all); same(r.out.slice(4*72),fit(m,240,576,300)); }); }
 { const P=await conn(printer('X',FF,sink),'escpos2',4); start(m,240); await done(); T('escpos2 column mode: 24-dot bands rebuild the picture',()=>{ clean(P); const a=P.all, out=new Uint8Array(48*240); let y=0; for(let i=0;i<a.length;i++) if(a[i]===0x1B&&a[i+1]===0x2A&&a[i+2]===33){ for(let x=0;x<384;x++) for(let b=0;b<24;b++) if(a[i+5+x*3+(b>>3)]&(128>>(b&7))&&y+b<240) out[(y+b)*48+(x>>3)]|=128>>(x&7); i+=5+384*3; ok(a[i]===10,'line end'); y+=24; } same(out,fit(m,240,384)); }); }
 { const P=await conn(printer('P50S_1',FF,(c,b,say)=>{ say('ff03',[1,1]); }),'marklife2',3); start(m,240); await done(); T('marklife2 P50S: compressed picture, 1 KB window',()=>{ clean(P); const a=P.all, i=a.findIndex((v,k)=>v===0x1F&&a[k+1]===0x10&&a[k+2]===0&&a[k+3]===48), n=a[i+6]*2**24+(a[i+7]<<16)+(a[i+8]<<8)+a[i+9]; ok(i>0&&(a[i+4]<<8|a[i+5])===240,'header'); same(zlib.inflateSync(Buffer.from(a.slice(i+10,i+10+n)),{windowBits:10}),fit(m,240,384)); ok(a.slice(i+10+n).join().includes('31,192,1,1'),'job not closed'); }); }

 /* cat V5X with its conversation: first answer "busy" */
 { const S={rows:0,data:[],busy:1}; const P=await conn(printer('MXW01',AE3,(c,b,say,P)=>{ if(c==='ae03'){ S.data.push(...b); return; } if(b[2]===0xA9){ ok(!S.data.length,'request during a print'); S.rows=b[6]|b[7]<<8; say('ae02',[0x22,0x21,0xA9,0,1,0,S.busy,0,0xFF]); S.busy=0; } if(b[2]===0xAD) say('ae02',[0x22,0x21,0xAA,0,0]); }),'cat2',ev(`V2.DRV.cat2.models.findIndex(m=>m.r.f==='v5x')`)); start(m,240); await done();
  T('cat2 V5X: waits while busy, picture on the second channel',()=>{ clean(P); ok(S.rows===240); const rev=S.data.map(v=>{ let r=0; for(let i=0;i<8;i++) if(v&1<<i) r|=128>>i; return r; }); same(rev,fit(m,240,384)); }); }

 /* Paperang: checks the checksum with the key of a printer that met the official app before */
 { const SEED=0x33CE7A78, S={buf:[],pic:[],feed:0}; w.__s=SEED; const P=await conn(printer('Paperang_P2',FF,(c,b,say)=>{ S.buf.push(...b); while(S.buf.length>=10){ const a=S.buf, n=a[3]|a[4]<<8; ok(a[0]===2,'frame start'); if(a.length<n+10) break; const f=a.splice(0,n+10); ok(f[n+9]===3,'frame end'); w.__f=w.Uint8Array.from(f.slice(5,5+n)); const crc=ev('crc32s(__f,__s)>>>0'), good=(f[5+n]|f[6+n]<<8|f[7+n]<<16|f[8+n]<<24)>>>0===crc; if(!good){ ok(f[1]===0x19,'wrong key'); continue; } if(f[1]===0) S.pic.push(...f.slice(5,5+n)); if(f[1]===0x1A) S.feed=1; if(f[1]===0x19) say('ff01',[2,0x19,0,1,0,0,0,0,0,0,3]); } }),'paperang2',1); start(m,240); await done();
  T('paperang2: finds the key, picture arrives, paper fed',()=>{ clean(P); ok(/key found/.test(log())); same(S.pic,fit(m,240,576,300)); ok(S.feed); }); }

 /* Funny Print: checks our answer to its address, asks one packet again */
 { const MAC=[1,2,3,4,5,6], crc=(d)=>{ let c=0; for(const b of d){ c^=b<<8; for(let i=0;i<8;i++) c=c&0x8000?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF; } return c; }; const S={rnd:null,total:0,pk:{},ask:true,end:0,ok:0};
  const P=await conn(printer('LX-D02',[['ffe6',['ffe1','w'],['ffe2','n']]],(c,b,say)=>{ const N=x=>say('ffe2',x);
   if(b[0]===0x55){ ok(S.ok,'picture before the check'); ok(b.length===100,'packet '+b.length); const i=b[1]<<8|b[2]; if(i===20&&S.ask){ S.ask=false; N([0x5A,5,0,20]); return; } S.pk[i]=b.slice(3,99); if(i===S.total-1&&Object.keys(S.pk).length===S.total) N([0x5A,6,0,0]); return; }
   if(b[1]===1) N([0x5A,1,0,3,...MAC,0,0]); if(b[1]===0x0A){ S.rnd=b.slice(2); N([0x5A,0x0A,...S.rnd.map(r=>crc([r,...MAC])&255)]); } if(b[1]===0x0B){ S.ok=b.slice(2).every((v,i)=>v===crc([S.rnd[i],...MAC])>>8); N([0x5A,0x0B,S.ok?1:0]); }
   if(b[1]===4){ S.total=b[2]<<8|b[3]; if(b[4]) S.end++; N([0x5A,4,b[2],b[3],b[4]]); } })); ok(drv()==='funny2',drv()); start(m,240); await done();
  T('funny2: passes the check, repeats a lost packet, ends the job',()=>{ clean(P); ok(S.ok&&S.end===1); const out=[]; for(let i=0;i<S.total;i++) out.push(...S.pk[i]); same(out.slice(0,240*48),fit(m,240,384)); ok(S.total===150,S.total); }); }

 /* TSPL, ZPL, CPCL read back */
 { const P=await conn(printer('RP422_1',FF,sink),'label2',1); start(pic(240,(x,y)=>y<60||(y>150&&(x+y)%5===0)),240); await done(); T('label2 TSPL: tiles with ink rebuild the picture',()=>{ clean(P); const s=Buffer.from(P.all).toString('latin1'), out=new Uint8Array(104*240); let k=0; for(const x of s.matchAll(/BITMAP (\d+),(\d+),(\d+),(\d+),0,/g)){ const [X,Y,n,h]=x.slice(1).map(Number), o=x.index+x[0].length; for(let y=0;y<h;y++) for(let i=0;i<n;i++) out[(Y+y)*104+X/8+i]=P.all[o+y*n+i]^255; k++; } ok(k===3,k+' tiles'); ok(/SIZE 104 mm,30 mm\r\n/.test(s),s.slice(0,40)); ok(s.endsWith('PRINT 1,1\r\n')); same(out,fit(w.__m,240,832)); }); }
 { const P=await conn(printer('RP425_1',FF,sink),'label2',0); start(m,240); await done(); T('label2 ZPL: compressed graphic reads back',()=>{ clean(P); const s=Buffer.from(P.all).toString(), g=/\^GFA,(\d+),\1,104,([^^]*)\^FS/.exec(s); ok(g&&+g[1]===240*104,'graphic'); const out=[]; let row='', prev='', n=0; const push=()=>{ prev=row; out.push(...Buffer.from(row,'hex')); row=''; };
   for(const c of g[2]){ if(c===':'){ row=prev; push(); } else if(c===','||c==='!'){ row=row.padEnd(208,c===','?'0':'F'); push(); } else if(/[G-Y]/.test(c)) n+=c.charCodeAt(0)-70; else if(/[g-z]/.test(c)) n+=(c.charCodeAt(0)-102)*20; else { row+=c.repeat(n||1); n=0; if(row.length===208) push(); ok(row.length<208,'row too long'); } } same(out,fit(m,240,832)); ok(s.startsWith('^XA')&&/\^XZ\r\n$/.test(s)); return g[2].length+' characters for '+g[1]*2; }); }
 { const P=await conn(printer('RPP30-C860',FF,sink)); start(m,240); await done(); T('label2 CPCL (RPP30)',()=>{ ok(drv()==='label2',drv()); clean(P); const s=Buffer.from(P.all).toString(), g=/EG 72 240 0 0 ([0-9A-F]+)\r\n/.exec(s); ok(g); same(Buffer.from(g[1],'hex'),fit(m,240,576)); ok(s.endsWith('PRINT\r\n')); }); }
 { const S={head:null,pic:[],need:0,room:0}; const P=await conn(printer('PM290C',FF,(c,b,say)=>{ if(b[0]===0x1B){ say('ff01',[0]); return; } if(!S.head){ S.head=Buffer.from(b).toString('latin1'); const g=/BITMAP 0,0,48,(\d+),1,$/.exec(S.head); ok(g,'header must be one write'); S.need=48*g[1]; S.room=Math.min(6000,S.need+2); say('ff01',[0xF0,0,S.room>>8,S.room&255]); return; } S.room-=b.length; ok(S.room>=0,'more than allowed'); S.pic.push(...b); if(S.pic.length>=S.need) say('ff01',[0x63,0]); else if(S.room===0){ S.room=S.need-S.pic.length; say('ff01',[0xF0,0,S.room>>8,S.room&255]); } })); start(m,240); await done();
   T('label2 Polono PM290C: sends only what the printer allows',()=>{ clean(P); same(S.pic.map(v=>v^255),fit(m,240,384)); }); }

 /* Detonger */
 { const P=await conn(printer('DETONG',FF,sink),'detonger',0); const q=pic(240,(x,y)=>y>40&&y<90?0:y<41?x<100:(x*3+y)%7<2); start(q,240); await done(); T('detonger: rows, repeats and checksums',()=>{ clean(P); const a=P.all, out=[]; let i=0, end=0, rb=0; const L=()=>{ let v=a[i++]; if(v>=192) v=(v&63)<<8|a[i++]; return v; }; while(i<a.length){ ok(a[i]===0x1F,'start'); const s=++i, cmd=a[i++], n=L(), e=i+n; ok((~sum(a.slice(s,e))&255)===a[e],'checksum'); if(cmd===0x27) rb=L(); if(cmd===0x21){ const k=L()+1, off=L(), r=[...Array(off).fill(0),...a.slice(i,e)]; ok(r.length===rb,'row '+r.length); for(let y=0;y<k;y++) out.push(...r); } if(cmd===0x28) end=1; i=e+1; } ok(end); same(out,fit(q,240,384)); }); }

 /* MakeID: answers "wait" once */
 { const S={buf:[],pic:[],wait:1,left:[]}; const st=k=>{ const r=new Array(36).fill(0); r[0]=0x66; r[1]=36; r[4]=k; return r; }; const P=await conn(printer('L1C-1',[['abf0',['abf1','w'],['abf2','n']]],(c,b,say)=>{ S.buf.push(...b); const n=S.buf[1]|S.buf[2]<<8; if(S.buf.length<n) return; const f=S.buf.splice(0,n); ok((sum(f)&255)===0,'checksum'); if(f[3]===0x1B){ const d=f.slice(4,-1); ok((d[7]|d[8]<<8)===(S.h=S.h||(d[7]|d[8]<<8)),'height'); S.left.push(d[11]); const x=unlzo(d.slice(13)); ok(x.length===12*(d[9]|d[10]<<8),'block size'); S.pic.push(...x); say('abf2',st(S.wait?0x80:0)); return; } say('abf2',st(S.wait&&S.pic.length?(S.wait=0,0x80):0)); })); start(m3,320); await done();
   T('makeid L1-C: LZO blocks, waits for each answer',()=>{ ok(drv()==='makeid',drv()); clean(P); ok(S.left[S.left.length-1]===0); const x=S.pic.slice(); for(let i=0;i<x.length;i+=2) [x[i],x[i+1]]=[x[i+1],x[i]]; same(x,fit(m3,320,96)); return S.left.length+' blocks'; }); }

 /* LetraTag */
 { const S={h:null,body:[],idx:[]}; const U=n=>'be3dd65'+n+'-2b3d-42f1-99c1-f0f749dd0678'; const P=await conn(printer('Letratag 2F3A',[[U(0),[U(1),'w'],[U(2),'n']]],(c,b,say)=>{ if(!S.h){ ok(b.length===9&&(sum(b.slice(0,8))&255)===b[8],'header'); S.h=b[4]|b[5]<<8|b[6]<<16; return; } S.idx.push(b[0]); S.body.push(...b.slice(1)); if(S.body.length===S.h+2) say(U(2),[0x1B,0x52,0]); }));
   start(m3,320); await done(); T('letratag: numbered pieces, columns rebuild the picture',()=>{ ok(drv()==='letratag',drv()); clean(P); ok(S.body.length===S.h+2&&S.body[S.h]===0x12&&S.body[S.h+1]===0x34,'end mark'); ok(S.idx.every((v,i)=>v===(i>=27?i+1:i)),'numbers'); const i=S.body.findIndex((v,k)=>v===0x1B&&S.body[k+1]===0x44), wd=S.body[i+4]|S.body[i+5]<<8, d=S.body.slice(i+12), want=fit(m3,320,32), H=want.length/4; ok(wd===H+48,'length '+wd); for(let y=0;y<H;y++) for(let x=1;x<31;x++){ const q=31-x, on=d[y*4+3-(q>>3)]>>(7-(q&7))&1; ok(on===(want[y*4+(x>>3)]>>(7-(x&7))&1),'dot '+x+','+y); } }); }

 /* Supvan: a small state machine, three protocols */
 for(const [mod,name,svc,WW,size] of [[0,'T0148B1',['0000e0ff-3c17-d293-8e48-14fe2e4da212','ffe9','ffe1'],384,4096],[2,'T0010A1',['0000e0ff-3c17-d293-8e48-14fe2e4da212','ffe9','ffe1'],96,4000],[3,'T0195A1',['fee7','fec1','fec1'],96,4096]]){
   const S={buf:[],printing:0,want:0,z:[],cols:[],n:0}; const ns=svc[1]===svc[2]?[[svc[0],[svc[1],'wn']]]:[[svc[0],[svc[1],'w'],[svc[2],'n']]];
   const P=await conn(printer(name,ns,(c,b,say)=>{ S.buf.push(...b); for(;;){ if(S.buf.length<4) return; ok(S.buf[0]===0x7E&&S.buf[1]===0x5A,'frame'); const n=(S.buf[2]|S.buf[3]<<8)+4; if(S.buf.length<n) return; const f=S.buf.splice(0,n); ok((sum(f.slice(10))&0xFFFF)===(f[8]|f[9]<<8),'checksum');
     const say2=cmd=>{ const r=new Array(26).fill(0); r[0]=0x7E; r[1]=0x5A; r[2]=22; r[7]=cmd; r[16]=S.printing?0x40:0; say(svc[2],r); };
     if(f[5]===2){ ok(S.printing,'data before start'); ok(f[10]===S.z.length&&f[11]===S.want,'frame number'); S.z.push(f.slice(12)); if(mod) say2(0xBB); continue; }
     if(f[7]===0x13) S.printing=1; if(f[7]===0x5C){ S.want=f[14]; S.z=[]; } if(f[7]===0x14) S.stopped=1;
     if(f[7]===0x10){ ok(S.z.length===S.want,'missing frames'); const raw=unlzma([].concat(...S.z)); ok(raw.length%size===0,'buffer size '+raw.length); for(let o=0;o<raw.length;o+=size){ const x=raw.slice(o,o+size), k=x[4]|x[5]<<8, bp=x[6], len=k*bp+14; let s=sum(x.slice(2,14)); for(let j=1;j<=Math.floor(len/256);j++) s+=x[j*256-1]; ok((s&0xFFFF)===(x[0]|x[1]<<8),'buffer checksum'); ok(!!(x[2]&2)===!S.n,'first flag'); S.n++; for(let i=0;i<k;i++) S.cols.push(x.slice(14+i*bp,14+i*bp+bp)); if(x[2]&8) S.printing=0; } }
     say2(f[7]); } })); start(m,240); await done();
   T('supvan '+name+': status checks, LZMA buffers rebuild the picture',()=>{ ok(drv()==='supvan',drv()); clean(P); const want=fit(m,240,WW), rb=WW>>3; ok(S.cols.length===want.length/rb,S.cols.length+' columns'); S.cols.forEach((col,y)=>{ for(let x=0;x<WW;x++) ok((col[(WW-1-x)>>3]>>((WW-1-x)&7)&1)===(want[y*rb+(x>>3)]>>(7-(x&7))&1),'dot '+x+','+y); }); return S.n+' buffers'; }); }

 /* Instax */
 { const U=n=>'7095478'+n+'-2d83-473d-9e5f-81e1d02d5273', S={buf:[],len:0,jpg:[],i:0,print:0}; const P=await conn(printer('INSTAX-1',[[U(2),[U(3),'w'],[U(4),'n']]],(c,b,say)=>{ S.buf.push(...b); if(S.buf.length<4) return; const n=S.buf[2]<<8|S.buf[3]; if(S.buf.length<n) return; const f=S.buf.splice(0,n); ok(f[0]===0x41&&f[1]===0x62&&(sum(f)&255)===255,'frame'); const op=f[4]<<8|f[5]; let r=[0]; if(op===2) r=f[6]?[0,2,5]:[0,0,600>>8,600&255,800>>8,800&255]; if(op===0x1000) S.len=f[10]*2**24+(f[11]<<16)+(f[12]<<8)+f[13]; if(op===0x1001){ ok((f[8]<<8|f[9])===S.i++,'number'); S.jpg.push(...f.slice(10,-1)); } if(op===0x1080) S.print++; const x=[0x61,0x42,0,r.length+7,f[4],f[5],...r]; say(U(4),[...x,255-(sum(x)&255)]); })); start(m,240); await done();
   T('instax: a JPEG of 600 × 800 arrives, one print command',()=>{ ok(drv()==='instax',drv()); clean(P); ok(S.print===1); const j=S.jpg.slice(0,S.len); ok(j[0]===0xFF&&j[1]===0xD8&&j[j.length-2]===0xFF&&j[j.length-1]===0xD9,'not a JPEG'); ok(S.jpg.length%900===0); return S.len+' bytes'; }); }

 /* Classic Bluetooth through Web Serial: the same bytes, the same queue */
 { const S={out:[],closed:0}; let push; const port={async open(){},async close(){ S.closed++; },writable:{getWriter:()=>({ready:Promise.resolve(),write:async b=>{ S.out.push(...b); },releaseLock(){}})},readable:{getReader:()=>({read:()=>new Promise(r=>{ push=v=>r({value:w.Uint8Array.from(v),done:false}); S.stop=()=>r({done:true}); }),cancel:async()=>S.stop(),releaseLock(){}})}};
   const d=w.FOTITAS_SPP.wrap(port,'Classic P-touch'); ev(`if(dev&&dev.gatt.connected) disconnect()`); w.__d=d; ev(`attachDevice(__d)`); await wait(150); ev(`$('printerModel').value='ptouch'; $('printerModel').dispatchEvent(new Event('change'))`); await wait(30); start(m,240); await done();
   T('Classic Bluetooth: P-touch raster lines reach the port',()=>{ const f=/Print failed: ([^\n]{0,120})/.exec(log()); ok(!f,f&&f[1]); const a=S.out; ok(a.slice(0,100).every(v=>!v)&&a[100]===0x1B&&a[a.length-1]===0x1A,'frame'); let i=a.findIndex((v,k)=>k>100&&v===0x4D&&a[k+1]===2)+2, out=[]; while(a[i]!==0x1A){ if(a[i]===0x5A){ out.push(...Array(8).fill(0)); i++; continue; } ok(a[i]===0x47&&a[i+1]===17&&a[i+3]===15,'line at '+i); out.push(...a.slice(i+8,i+16)); i+=20; } same(out,fit(m,240,64,180)); });
   ev(`disconnect()`); await wait(50); T('Classic Bluetooth: disconnect closes the port',()=>ok(S.closed===1&&!d.gatt.connected)); }

 /* Rongta R22: a strict fake with its own parser. Checks every checksum and the handshake, unpacks the picture from the tree it received, splits its answers in 20-byte pieces */
 { const ISSC='49535343-fe7d-4ae5-8fa9-9fafd205e455', IW='49535343-8841-43f4-a8d4-ecbe34729bb3', IN='49535343-1e4d-4bd9-ba61-23c647249616', R22=[['ff00',['ff01','n'],['ff02','w'],['ff03','n']],[ISSC,[IN,'n'],[IW,'w']]], SER='R22-FAKE-01';
  const crc=b=>zlib.crc32(Buffer.from(b),0x76953521), le=n=>[n&255,n>>8], frame=(h,a,b,d)=>{ const body=[h,a,b,...le(d.length),...d], c=crc(body); return [0xA3,0x1E,0x1C,0,...le(body.length),...body,c&255,c>>>8&255,c>>>16&255,c>>>24]; };
  const fake=(S,o={})=>(c,b,say)=>{ S.chars.add(c); if(c==='ff02') say('ff03',[1,1]); if(o.mute||(o.only&&c!==o.only)) return; const out=c==='ff02'?'ff01':IN;
   const tell=f=>{ for(let i=0;i<f.length;i+=20) say(out,f.slice(i,i+20)); }, st=v=>frame(0x21,1,0x13,[1,2,0,...le(v)]);
   S.buf.push(...b); while(S.buf.length>=6){ const a=S.buf; ok(a[0]===0xA3&&a[1]===0x1E&&a[2]===0x1C&&a[3]===0,'frame start'); const n=a[4]|a[5]<<8; ok(n+10<=2050,'packet too large'); if(a.length<n+10) return;
    const f=a.splice(0,n+10), body=f.slice(6,6+n), d=body.slice(5); ok((f[6+n]|f[7+n]<<8|f[8+n]<<16|f[9+n]<<24)>>>0===crc(body),'checksum'); ok(d.length===(body[3]|body[4]<<8),'length'); const k=body[1]<<8|body[2]; S.cmd.push(k);
    ok(body[0]===(k===0x50D?0x10:0x11),'type of '+k.toString(16));
    if(k===0x101) tell(frame(0x21,1,1,[1,1,0,23,2,1,0,0,3,2,0,...le(2050)])); if(k===0x106) tell(frame(0x21,1,6,[...Buffer.from(SER)]));
    if(k===0x102){ const want=crypto.createHash('md5').update(SER+'D932A43C3084B1D3').digest('hex').slice(8,24); ok(Buffer.from(d).toString()===want,'proof'); S.hand=true; tell(frame(0x21,1,2,[])); }
    if(k===0x104) tell(frame(0x21,1,4,[1,1,0,2,2,1,0,3,3,1,0,203,4,2,0,...le(384)])); if(k===0x504){ ok(d.length===3&&d[0]===3&&d[1]===8&&d[2]<16,'density'); S.dens=d[2]; }
    if(k===0x113){ if(S.ended&&S.idle++>1) S.left=S.left===undefined?2:S.left-1; const v=o.fault||(S.left>0?128:0); if(v&128) S.printed=1; tell(st(v)); }
    if(k===0x50B){ ok(S.hand,'picture before the handshake'); S.jobs++; S.rows=[]; S.idle=0; S.left=undefined; S.ended=false; }
    if(k===0x50E){ const m=d.length/4, v=i=>d[i*2]|d[i*2+1]<<8, pre=[], mid=[]; for(let i=0;i<m;i++){ pre.push(v(i)); mid.push(v(m+i)); } let p=0; const build=(a,z)=>{ const x=pre[p++], i=mid.indexOf(x,a); ok(i>=a&&i<z,'tree'); return i===a&&z===a+1?{x}:{l:build(a,i),r:build(i+1,z)}; }; S.tree=build(0,m); ok(p===m,'tree size'); S.no=0; }
    if(k===0x50D){ ok((d[0]|d[1]<<8)===S.no++,'packet number'); ok((d[2]|d[3]<<8)===d.length-4,'packet size'); ok(d[4]===0x11&&(d[5]|d[6]<<8)===48,'row width'); const q=d.slice(12), bits=q.length*8-d[11]; let t=S.tree, r=0; for(let i=0;i<bits;i++){ t=q[i>>3]&(128>>(i&7))?t.r:t.l; if(t.x!==undefined){ S.rows.push(t.x); r++; t=S.tree; } } ok(t===S.tree&&r%48===0,'packet does not end on a row'); }
    if(k===0x50C) S.ended=true; } };
  const S0=()=>({buf:[],cmd:[],chars:new Set(),rows:[],jobs:0,idle:0});
  { const S=S0(), P=await conn(printer('R22_61FF',R22,fake(S))); start(m,240); await done(); T('rongta R22: handshake, whole picture, waits until printed',()=>{ ok(drv()==='rongta',drv()); clean(P); same(S.rows,fit(m,240,384)); ok(S.jobs===1&&S.ended&&S.printed===1&&S.dens===8); ok(/says it printed/.test(log()),'end'); ok(P.max<=180); });
    S.cmd.length=0; start(photo(480),480); await done(); T('rongta R22: second print, no second handshake, new dots',()=>{ clean(P); same(S.rows,fit(photo(480),480,384)); ok(S.jobs===2&&!S.cmd.includes(0x102)); }); }
  { const S=S0(), P=await conn(printer('R22A',R22,fake(S,{only:IW}))); const all=pic(240,()=>true); start(all,240); await done(); T('rongta R22: silent FF00 → the other channel; all black',()=>{ clean(P); same(S.rows,fit(all,240,384)); ok(/serial channel/.test(log())); }); }
  { const S=S0(), P=await conn(printer('R22_61FF',R22,fake(S,{mute:true}))); start(m,240); await done(); T('rongta R22: no answer = clear error, no picture sent',()=>{ ok(/did not answer/.test(log())); ok(!S.jobs&&P.n<10,P.n+' writes'); }); }
  { const S=S0(), P=await conn(printer('R22_61FF',R22,fake(S,{fault:2}))); start(m,240); await done(); T('rongta R22: no paper stops before the picture',()=>{ ok(/no paper/.test(log())); ok(!S.jobs); }); }
  { const S=S0(), P=await conn(printer('R22_61FF',R22,fake(S))); start(photo(700),700); for(let i=0;i<900&&S.rows.length<4800;i++) await wait(5); const at=S.rows.length; ev('masterStop()'); await done(); await wait(300); T('rongta R22: Stop closes the picture between two packets',()=>{ ok(!P.bad.length,P.bad[0]); ok(S.ended&&!S.buf.length,'left open'); ok(at<700*48&&S.rows.length-at<48*40,(S.rows.length-at)/48+' rows after Stop'); });
    start(m,240); await done(); T('rongta R22: the next print after Stop is whole',()=>{ clean(P); same(S.rows,fit(m,240,384)); }); }
  T('rongta R22: bytes as compared with the reference (2026-12-23)',()=>{ const d=new w.Uint8Array(48*64).map((_,i)=>(i*i>>3)&255), h=crypto.createHash('sha1').update(Buffer.from(V.cat(V.rongta.image(d,48,2050)))).digest('hex'); ok(h==='219ea64fd7bc8ddff58d49b083acfdc5b0b8672b',h); }); }

 /* Niimbot V2 only changes the task */
 T('niimbot2 leaves the first driver as it was',()=>{ const a=ev(`nbTask(MODEL_BY_ID.nb_b1,0)`); ok(a==='B1',a); ok(ev(`REG.niimbot2.find===REG.niimbot2.find && !!REG.niimbot2.printBitmap`)); });

 /* ---- 3 · safety ---- */
 { const P=await conn(printer('POS-58',F18,sink),'escpos2',0); const big=photo(900); start(big,900); for(let i=0;i<300&&P.all.length<6000;i++) await wait(5); ev('masterStop()'); const at=P.all.length; await wait(400); T('Stop ends the job within one block',()=>{ ok(P.all.length-at<48*128+200,(P.all.length-at)+' bytes after Stop'); raster(P.all); });
   P.all=[]; start(m,240); await done(); T('the next print after Stop is whole',()=>{ clean(P); same(raster(P.all).out,fit(m,240,384)); }); }
 { const P=await conn(printer('PPA2L',FF,sink),'luck2',ev(`V2.DRV.luck2.models.findIndex(m=>m.r.enc==='luck_normal_raw'&&m.w===384)`)); const big=photo(700); start(big,700); for(let i=0;i<600&&P.all.length<9000;i++) await wait(20); ev('masterStop()'); for(let i=0;i<1500;i++){ await wait(20); if(P.all.slice(-4).join()==='16,255,241,69') break; } T('Stop inside one big block: white rows, then the end command',()=>{ ok(P.all.slice(-4).join()==='16,255,241,69','end command missing'); const r=raster(P.all).out; ok(r.length%48===0&&r.slice(-4800).every(v=>!v),'not white'); }); }
 { const P=await conn(printer('POS-58',F18,sink,{cap:20}),'escpos2',0); start(m,240); await done(); T('phone that refuses writes over 20 bytes',()=>{ clean(P); ok(P.max<=20); same(raster(P.all).out,fit(m,240,384)); }); }
 for(const id of ['phomemo2','luck2','label2','marklife2']){ const P=await conn(printer('M02X',FF,sink),id); start(m,240); await done(); T(id+' is refused on an M02X',()=>{ ok(!P.n,P.n+' writes'); ok(/refused/.test(log())); }); }
 { ev(`$('bleDry').checked=true`); const P=await conn(printer('T0148B1',[['ff00',['ff01','n'],['ff02','w']]],sink)); let bad=[]; for(const id of Object.keys(V.DRV)){ if(id==='niimbot2') continue; ev(`$('printerModel').value='${id}'; curModel=null; fillVariant(); REG['${id}'].__f=REG['${id}'].find; V2.DRV['${id}'].pairs.push(['ff00','ff02','ff01'])`); start(photo(64),64); await done(); ev(`V2.DRV['${id}'].pairs.pop()`); if(P.n||/Print failed/.test(log())) bad.push(id+' '+(/Print failed[^\n]{0,90}/.exec(log())||[P.n])[0]); } ev(`$('bleDry').checked=false`); T('dry run: every driver runs to its end and writes nothing',()=>ok(!bad.length,bad.join(' ; '))); }
 { const P=printer('B1-X',E7.concat(FF),sink); await conn(P); ev(`$('printerModel').value='luck2'; $('printerModel').dispatchEvent(new Event('change'))`); await wait(30); ev(`disconnect()`); await wait(30); w.__next=P.dev; ev(`connect()`); await wait(200); T('a V2 driver picked by hand is remembered for that printer',()=>ok(drv()==='luck2',drv())); ev(`$('printerModel').value='niimbot'; $('printerModel').dispatchEvent(new Event('change'))`); await wait(30); T('picking the older one forgets it',()=>ok(!ev(`localStorage.getItem('fotitasDriverFor')`).includes('B1-X'))); }
 { const P=await conn(printer('POS-58',F18,sink),'escpos2',0); ev(`window.__hw=heatWait; window.__w=0; heatWait=async t=>{ __w++; heat.pct=t; }`); start(pic(1800,()=>true),1800); await done(); ev('heatWait=__hw'); T('long black print: the heat guard pauses',()=>{ clean(P); ok(ev('__w')>=1); return ev('__w')+' pauses'; }); }
 console.log(fails?'t27: '+fails+' FAILED':'t27: all passed'); process.exit(fails?1:0);
},50);
