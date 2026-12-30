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
/* t36: TSPL V2 (Clabel CT221D, Beeprt BY-480BT), YHK, M832, and the memory of a driver picked by hand. The Bluetooth channels are copied from the owner's logs of 2026-12-30.
   The fake printers read every command and rebuild the picture. Simulation only: NOT proof on paper. */
setTimeout(async ()=>{
 const ev=c=>w.eval(c); let fails=0;
 const T=(n,f)=>{try{const r=f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const ok=(c,m)=>{ if(!c) throw new Error(m||'false'); }, wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(300);
 const full=u=>u.length===4?'0000'+u+'-0000-1000-8000-00805f9b34fb':u, I='49535343-', ISSC=[I+'fe7d-4ae5-8fa9-9fafd205e455',[I+'1e4d-4bd9-ba61-23c647249616','n'],[I+'8841-43f4-a8d4-ecbe34729bb3','w']], IN=I+'1e4d-4bd9-ba61-23c647249616';
 const CLABEL=[ISSC,['18f0',['2af0','n'],['2af1','w']]], BEEPRT=[['fee7',['fec7','w'],['fec8','n']],['fff0',['fff1','n'],['fff2','w']],[...ISSC,[I+'6daa-4d02-abf6-19569aca69fe','w'],[I+'aca3-481c-91ec-d85e28a60318','w']]], FF=[['ff00',['ff01','n'],['ff02','w'],['ff03','n']]];
 function printer(name,svc,got){ const P={all:[],used:new Set(),bad:[]}, cs={};
  const mk=(u,p)=>{ const c={uuid:full(u),properties:{write:p==='w',writeWithoutResponse:p==='w',notify:p==='n'},_h:[],addEventListener(n,f){c._h.push(f)},async startNotifications(){},emit(b){ const dv=new w.DataView(new w.Uint8Array(b).buffer); c._h.forEach(f=>f({target:{value:dv}})); }};
   c.writeValue=c.writeValueWithoutResponse=async v=>{ const b=Array.from(new Uint8Array(v)); P.used.add(u); P.all.push(...b); if(got) try{ got(b,(ch,x)=>setTimeout(()=>cs[ch].emit(x),1),P); }catch(e){ P.bad.push(e.message); } }; return cs[u]=c; };
  const list=svc.map(([s,...c])=>{ const chars=c.map(x=>mk(...x)); return {uuid:full(s),getCharacteristics:async()=>chars,getCharacteristic:async u=>chars.find(x=>x.uuid===u)}; });
  const d={id:name+Math.random(),name,_l:[],gatt:{connected:false,async connect(){ d.gatt.connected=true; return {getPrimaryServices:async()=>list,getPrimaryService:async u=>list.find(x=>x.uuid===u)}; },disconnect(){ d.gatt.connected=false; d._l.forEach(f=>f()); }},addEventListener(n,f){ d._l.push(f); }}; P.dev=d; return P; }
 ev(`Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>{window.__req=o;return __next},getDevices:async()=>[]},configurable:true}); $('poll').checked=false; $('heatSafe').checked=true`);
 const drv=()=>ev(`$('printerModel').value`), log=()=>ev('logEl.textContent');
 const conn=async(P,keep)=>{ ev(`if(dev&&dev.gatt.connected) disconnect(); ${keep?'':"localStorage.removeItem('fotitasDriverFor'); localStorage.removeItem('fotitasTune');"} curModel=null`); w.__next=P.dev; ev('connect()'); await wait(250); return P; };
 const pick=async id=>{ ev(`$('printerModel').value='${id}'; $('printerModel').dispatchEvent(new Event('change'))`); await wait(30); };
 const idle=async()=>{ for(let i=0;i<3000&&ev('isPrintingSessionActive');i++) await wait(20); await wait(40); };
 const print=async(P,x='last')=>{ P.all.length=0; ev(`heat.pct=0; logEl.textContent=''; doPrint(${x},true)`); await idle(); const f=/Print failed: ([^\n]{0,160})/.exec(log()); if(f) throw new Error(f[1]); return P; };
 const photo=(W=900,H=300)=>ev(`(()=>{ const c=document.createElement('canvas'); c.width=${W}; c.height=${H}; const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,${W},${H}); src={el:c,w:${W},h:${H}}; rot=0; draw(); })()`);
 const paper=s=>{ ev(s.startsWith('roll')?`LBL.rollW=${s.slice(4)}; paperApply(null)`:`LBL.zoom=8; LBL.bleed=0; paperApply(paperById('${s}'))`); ev('draw()'); };
 /* read a TSPL stream: commands in order, pictures with their dots */
 const read=(a,one=true)=>{ /* one: a 1 bit is black, as on both owner printers (photos 2026-12-30) */ const cmds=[], pics=[]; for(let i=0;i<a.length;){ let e=a.indexOf(10,i); if(String.fromCharCode(...a.slice(i,i+7))==='BITMAP '){ let k=i, n=0; while(n<5) if(a[k++]===44) n++; const [x,y,rb,h]=String.fromCharCode(...a.slice(i+7,k)).split(',').map(Number), d=a.slice(k,k+rb*h); ok(d.length===rb*h,'picture cut short'); let lo=1e9,hi=-1; for(let r=0;r<h;r++) for(let c=0;c<rb;c++) if(d[r*rb+c]!==(one?0:255)) for(let b=0;b<8;b++) if((d[r*rb+c]>>(7-b)&1)===(one?1:0)){ lo=Math.min(lo,c*8+b); hi=Math.max(hi,c*8+b); } pics.push({W:rb*8,h,lo,hi,d}); cmds.push('BITMAP'); i=k+rb*h; continue; }
   if(e<0) e=a.length; const t=Buffer.from(a.slice(i,e)).toString('latin1').trim(); if(t) cmds.push(t); i=e+1; } return {cmds,pics}; };
 const has=(j,c)=>ok(j.cmds.includes(c),'no "'+c+'" in '+j.cmds.join(' | ')), no=(j,re)=>ok(!j.cmds.some(c=>re.test(c)),'unexpected: '+j.cmds.join(' | '));

 /* ---- Clabel ---- */
 let P=await conn(printer('CT221D-3LNO',CLABEL)), j;
 T('CT221D: found by its name, on the list, right channel next',()=>{ ok(drv()==='tspl2',drv()); ok(/CT221D/.test(ev('curModel.label'))); ok(w.__req.filters.some(f=>f.namePrefix&&'CT221D-3LNO'.startsWith(f.namePrefix)),'not offered by the Bluetooth list'); });
 photo(); paper('40x30'); await print(P); const mine=P.all.slice(); j=read(mine);
 T('CT221D, 40 × 30 label: one picture, printer finds the gap',()=>{ ok([...P.used].join()===ISSC[2][0],'channel '+[...P.used]); has(j,'SIZE 48 mm,30 mm'); has(j,'GAP 2 mm,0 mm'); no(j,/BACKFEED|TEAR/); ok(j.pics.length===1&&j.pics[0].W===384&&j.pics[0].h===240&&j.pics[0].lo===32&&j.pics[0].hi===351,[j.pics[0].lo,j.pics[0].hi].join()); ok(j.cmds[j.cmds.length-1]==='PRINT 1,1'); });
 await pick('tspl'); paper('40x30'); await print(P); const old=read(P.all,false);
 T('… the same picture and order as the older driver, but 1 = black, on a page as wide as the head',()=>{ const a=old.pics[0].d, b=j.pics[0].d; for(let y=0;y<240;y++) for(let x=0;x<40;x++) if((a[y*40+x]^255)!==b[y*48+4+x]) throw new Error('row '+y); const n=x=>x.cmds.map(c=>c.replace(/(\d)\.0\b/g,'$1').replace('SIZE 48','SIZE 40')).join('|'); ok(n(old)===n(j),n(old)+'  <>  '+n(j)); });
 /* the Clabel on a roll is in receipt mode: words came out when it got TSPL (owner, 2026-12-30) */
 const raster=a=>{ const o={rows:0,bits:[],feed:null,W:0}; let i=0; while(i<a.length){ if(a[i]===0x1B&&a[i+1]===0x40) i+=2; else if(a[i]===0x1D&&a[i+1]===0x76){ const rb=a[i+4]|a[i+5]<<8, n=a[i+6]|a[i+7]<<8, d=a.slice(i+8,i+8+rb*n); ok(d.length===rb*n,'block cut short'); o.W=rb*8; o.rows+=n; o.bits.push(...d); i+=8+rb*n; } else if(a[i]===0x1B&&a[i+1]===0x4A){ o.feed=a[i+2]; i+=3; } else throw new Error('not ESC/POS at '+i+': '+a[i]); } return o; };
 P=await conn(printer('CT221D-3LNO',CLABEL)); T('CT221D explains its two modes',()=>ok(/two modes/.test(ev(`$('printerNote').textContent`)),ev(`$('printerNote').textContent`))); paper('roll58'); photo(); await print(P);
 T('CT221D on a roll: receipt language, no TSPL words, black is black',()=>{ const o=raster(P.all); ok(o.W===384&&o.rows===ev('last.h')&&o.feed===64,[o.W,o.rows,o.feed].join()); ok(o.bits.every(b=>b===255)); });
 P.all.length=0; ev(`window.__long={mono:new Uint8Array(384*2000).fill(1),w:384,h:2000,isTest:true}; heat.pct=0; doPrint(__long,true)`); await wait(300); ev('masterStop()'); await wait(700); T('Stop in receipt mode: whole blocks only, then the feed',()=>{ const o=raster(P.all); ok(o.rows<2000&&o.feed===64,o.rows+' '+o.feed); }); await idle();
 ev(`$('tune_receipt').checked=false; $('tune_receipt').dispatchEvent(new Event('change'))`); await print(P); j=read(P.all);
 T('CT221D, roll in label mode (switch off): TSPL, no gap search, paper pulled back 10 mm first',()=>{ has(j,'GAP 0 mm,0 mm'); has(j,'BACKFEED 80'); ok(j.cmds.indexOf('BACKFEED 80')===j.cmds.indexOf('PRINT 1,1')-1); ok(j.pics[0].W===384); no(j,/TEAR/); return j.cmds.join(' · '); });
 T('the slider is offered on a roll and starts at 0',()=>ok(!ev(`$('tune_pull').parentNode.hidden`)&&ev(`$('tune_pull').value`)==='0'));
 ev(`$('tune_pull').value=-10; $('tune_pull').dispatchEvent(new Event('input'))`); await print(P); j=read(P.all); T('slider at -10: nothing is pulled back',()=>no(j,/BACKFEED/));

 /* ---- Beeprt ---- */
 P=await conn(printer('BY-480BT_9902-LE',BEEPRT)); T('BY-480BT: found by its name, on the list',()=>{ ok(drv()==='tspl2',drv()); ok(ev('curModel.w')===864); ok(w.__req.filters.some(f=>f.namePrefix&&'BY-480BT_9902-LE'.startsWith(f.namePrefix))); });
 T('BY-480BT asks which roll is in it',()=>ok(ev(`[...document.querySelectorAll('#printerNote [data-paper]')].filter(b=>/^roll/.test(b.dataset.paper)).length`)===4));
 for(const [mm,W,ink] of [[50,400,368],[58,464,432],[80,640,608],[107,856,824]]){ paper('roll'+mm); photo(); await print(P); const q=read(P.all); T('BY-480BT, '+mm+' mm roll: the photo is '+ink/8+' mm wide',()=>{ has(q,'SIZE '+mm+' mm,'+(+(q.pics[0].h/8).toFixed(1))+' mm'); const p=q.pics[0]; ok(p.W===W&&p.hi-p.lo+1===ink&&Math.abs(p.lo+p.hi-(W-1))<=1,[p.W,p.lo,p.hi].join()); ok([...P.used].join()===ISSC[2][0],'channel'); }); }
 paper('100x150'); photo(800,1200); T('100 × 150 on screen: a small copy with the same shape',()=>{ ok(ev('last.w')===384&&ev('last.h')===576,ev(`last.w+'x'+last.h`)); }); await print(P); j=read(P.all);
 T('BY-480BT, 100 × 150 label: the whole label is used',()=>{ has(j,'SIZE 100 mm,150 mm'); has(j,'GAP 3 mm,0 mm'); const p={W:j.pics[0].W,h:j.pics.reduce((n,q)=>n+q.h,0),lo:Math.min(...j.pics.map(q=>q.lo)),hi:Math.max(...j.pics.map(q=>q.hi))}; ok(p.W===800&&p.h===1200&&p.lo<8&&p.hi>791,[p.W,p.h,p.lo,p.hi].join()); no(j,/BACKFEED/); ok(/drawn again from the photo/.test(log())); });
 paper('40x30'); photo(); await print(P); j=read(P.all); T('BY-480BT, 40 × 30 label: as on the others',()=>{ has(j,'SIZE 40 mm,30 mm'); ok(j.pics[0].W===320&&j.pics[0].h===240); });
 paper('roll107'); photo(300,600); P.all.length=0; ev(`heat.pct=0; doPrint(last,true)`); for(let i=0;i<2000&&P.all.length<4000;i++) await wait(2); ev('masterStop()'); for(let i=0;i<2000;i++){ await wait(20); if(String.fromCharCode(...P.all.slice(-7))==='\r\nCLS\r\n'&&P.all.length>4000) break; } T('Stop: the picture is closed and thrown away, not printed',()=>{ const q=read(P.all); no(q,/^PRINT/); ok(q.cmds[q.cmds.length-1]==='CLS'&&q.cmds.filter(c=>c==='CLS').length===2,q.cmds.join(' | ')); }); await idle();
 await print(P); j=read(P.all); T('the next print is whole, in bands',()=>{ has(j,'PRINT 1,1'); ok(j.pics.length>1&&j.pics.slice(0,-1).every(p=>p.h===512)&&j.cmds.length===8+j.pics.length+1,j.cmds.join(' | ')); return j.pics.length+' bands'; });
 ev(`window.__m={mono:new Uint8Array(384*2600).fill(1),w:384,h:2600,isTest:true}`); P=await conn(printer('CT221D-3LNO',CLABEL)); ev(`$('tune_receipt').checked=false; $('tune_receipt').dispatchEvent(new Event('change'))`); paper('roll58'); await print(P,'__m'); j=read(P.all); T('a very long picture: pieces without a tear-off between them',()=>{ ok(j.cmds.filter(c=>c==='PRINT 1,1').length===2&&j.pics.reduce((n,p)=>n+p.h,0)===2600&&j.cmds.filter(c=>/BACKFEED/.test(c)).length===1&&j.cmds.filter(c=>/^SET TEAR/.test(c)).join()==='SET TEAR OFF,SET TEAR ON',j.cmds.join(' | ')); });

 /* ---- found by the review of PR 66 ---- */
 ev(`$('tune_cool').value=0; $('tune_cool').dispatchEvent(new Event('input'))`); T('moving one slider saves only that one',()=>ok(!/pull/.test(ev(`localStorage.getItem('fotitasTune')`)),ev(`localStorage.getItem('fotitasTune')`)));
 P.all.length=0; for(let k=0;k<3;k++){ ev(`heat.pct=0; doPrint(__m,true)`); await wait(400); ev('masterStop()'); await wait(5000); } T('Stop three times: the paper is never pulled back',()=>{ const q=read(P.all); no(q,/BACKFEED|^PRINT/); ok(q.cmds.filter(c=>c==='CLS').length===6,q.cmds.join(' | ')); });
 P=await conn(printer('BY-480BT_9902-LE',BEEPRT)); paper('roll107'); photo(900,900); P.all.length=0; ev(`heat.pct=0; doPrint(last,true)`); await wait(500); ev('masterStop()'); await wait(30); ev(`heat.pct=0; doPrint(last,true)`); await idle(); await wait(500); j=read(P.all); T('Stop, then Print at once: the second page is still as wide as the roll',()=>{ ok(j.cmds.filter(c=>c.startsWith('SIZE')).length===2&&j.cmds.filter(c=>/^SIZE 107 mm/.test(c)).length===2,j.cmds.join(' | ')); ok(j.cmds.slice(-2).join()==='BACKFEED 80,PRINT 1,1'); });
 const ink=q=>{ let n=0,t=0; q.pics.forEach(p=>p.d.forEach(b=>{ t++; if(b===255) n++; })); return n/t; };
 paper('100x150'); photo(800,1200); ev(`window.__job=last; (()=>{ const c=document.createElement('canvas'); c.width=800; c.height=1200; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,800,1200); src={el:c,w:800,h:1200}; draw(); })()`); await print(P,'__job'); j=read(P.all); T('a page printed while another photo is loaded (Zine Maker): the page, not the photo',()=>{ ok(ink(j)>.9,ink(j)); has(j,'SIZE 100 mm,150 mm'); });
 P.all.length=0; ev(`$('lpTest').click()`); await wait(100); await idle(); j=read(P.all); T('alignment test on a wide label: real size, frame on the edge',()=>{ has(j,'SIZE 100 mm,150 mm'); ok(j.pics[0].W===800&&Math.min(...j.pics.map(p=>p.lo))===0&&Math.max(...j.pics.map(p=>p.hi))===799); });

 /* ---- owner photos and logs of 2026-12-30, second round ---- */
 P=await conn(printer('BY-480BT_9902-LE',BEEPRT)); paper('roll58');
 ev(`(()=>{ const c=document.createElement('canvas'); c.width=900; c.height=600; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,900,600); x.fillStyle='#000'; x.fillRect(0,0,900,40); x.fillRect(0,560,900,40); x.fillRect(0,0,40,600); x.fillRect(860,0,40,600); src={el:c,w:900,h:600}; draw(); })()`); await print(P); const withD=read(P.all);
 T('a white picture with a black border: white inside, white paper around it',()=>{ ok(ink(withD)<.25,ink(withD)); const p=withD.pics[0], rb=p.W>>3; ok(p.d[0]===0&&p.d[rb-1]===0,'the edge of the paper is black'); });
 const box=q=>{ const p=q.pics[0]; return [p.lo,p.hi,p.h].join(); }, mode0=ev(`$('mode').value`), keep=box(withD);
 ev(`$('btnTest')`); const off=ev(`(()=>{ const b=document.querySelector('#presetBar [data-look="off"]'); if(b){ b.click(); return 'look'; } return ''; })()`); await wait(300); ev('draw()'); T('dither off really is the colour path',()=>ok(off&&ev('!!last.color'))); await print(P); T('dither on or off: the same size on paper',()=>{ const a=box(read(P.all)).split(','), b=keep.split(','); ok(a[0]===b[0]&&a[1]===b[1]&&Math.abs(a[2]-b[2])<=2,a+' / '+b); });
 paper('40x30'); await print(P); j=read(P.all); T('dither off on a label: still one label',()=>{ has(j,'SIZE 40 mm,30 mm'); ok(j.pics[0].h===240); });
 ev(`document.querySelector('#presetBar [data-look]:not([data-look="off"])').click()`); await wait(200); paper('roll58');
 ev(`window.__r={mono:last.mono.slice().map((v,i)=>i%7?v:1-v),w:384,h:last.h}`); await print(P,'__r'); T('an older picture from the Roll has that width too',()=>{ const a=read(P.all).pics[0]; ok(a.hi-a.lo+1>=426,[a.lo,a.hi].join()); });

 /* every printer its own settings, starting at 0 */
 const pos=()=>ev(`[$('labelNudgeX').value,$('labelNudgeY').value,LBL.bleed,LBL.orient].join()`), slide=(id,v)=>ev(`$('${id}').value=${v}; $('${id}').dispatchEvent(new Event('input',{bubbles:true}))`), wipe=()=>ev(`['fotitasLabelPos','fotitasSetups','fotitasTune','fotitasLighter'].forEach(k=>localStorage.removeItem(k))`);
 wipe(); P=await conn(printer('CT221D-3LNO',CLABEL)); paper('40x30'); T('a new printer starts at 0',()=>ok(pos()==='0,0,0,P',pos()));
 slide('lpNx',3); slide('lpNy',-2); await wait(30); photo(); await print(P); j=read(P.all); T('moving works on the Clabel and nothing is cut at the old label edge',()=>ok(j.pics[0].lo===56&&j.pics[0].hi===375,[j.pics[0].lo,j.pics[0].hi].join()));
 await conn(printer('BY-480BT_9902-LE',BEEPRT),true); T('the next printer does not get them',()=>ok(pos()==='0,0,0,P',pos())); await conn(P,true); T('… and the first one has them back',()=>ok(pos()==='3,-2,0,P',pos()));
 /* setups */
 paper('40x30'); slide('tune_cool',5); w.prompt=()=>'Clabel 40x30'; ev(`$('setupAdd').click()`); T('a setup is saved, also for the account',()=>{ const s=ev(`JSON.stringify(acctSettings().setups)`); ok(/Clabel 40x30/.test(s)&&/"nx":3/.test(s)&&/"cool":5/.test(s),s); });
 ev(`$('tuneReset').click()`); T('Back to normal: all at 0, and it is the first thing in the tab',()=>{ ok(pos()==='0,0,0,P'&&ev(`$('tune_cool').value`)==='0',pos()); ok(ev(`$('tuneTop').querySelector('button').id`)==='tuneReset'); ok(ev(`!!($('tuneTop').compareDocumentPosition($('lpLabelOnly'))&4)&&!!($('tuneTop').compareDocumentPosition($('tuneBox'))&4)`)); });
 ev(`$('tuneReset').click()`); T('the same button undoes it',()=>ok(pos()==='3,-2,0,P'&&ev(`$('tune_cool').value`)==='5',pos()));
 const P2=await conn(printer('BY-480BT_9902-LE',BEEPRT),true); paper('roll58'); ev(`document.querySelector('[data-setup]').click()`); T('a setup of one printer on another: paper and settings',()=>ok(pos()==='3,-2,0,P'&&ev(`$('tune_cool').value`)==='5'&&ev('labelLock&&labelLock.wMm')===40,pos()));
 const cloud=ev(`JSON.stringify(acctSettings())`); wipe(); ev(`cloudApply(${cloud})`); T('another device gets them from the account',()=>ok(ev(`document.querySelectorAll('[data-setup]').length`)===1&&/BY-480BT/.test(ev(`localStorage.getItem('fotitasTune')`))));
 ev(`(()=>{ const a=JSON.parse(localStorage.getItem('fotitasSetups')); localStorage.setItem('fotitasSetups',JSON.stringify(a.map(x=>({id:x.id,gone:true,t:Date.now()+9})))); cloudApply(${cloud}); })()`); T('a deleted setup does not come back from the account',()=>ok(ev(`document.querySelectorAll('[data-setup]').length`)===0));
 ev(`cloudApply({setups:[{id:'x',t:9e15,n:'<img src=x onerror=window.__bad=1>',v:{tune:{side:'a',__proto__:1},paper:{w:9999,h:-1},pos:{nx:999}}}],printerTune:5,printerPos:'x'}); document.querySelector('[data-setup]').click()`); T('damaged settings from an account do no harm',()=>ok(!w.__bad&&pos()==='10,0,0,P',pos())); wipe();
 /* find the label, learn the gap */
 P=await conn(printer('CT221D-3LNO',CLABEL)); paper('40x30'); const A=['6','45']; w.prompt=()=>A.shift(); P.all.length=0; ev(`heat.pct=0; $('lpFind').click()`); await idle(); await wait(100); T('Find where my label lies: numbers 6 to 45 = 2 mm to the right',()=>{ const q=read(P.all); ok(q.pics[0].W===384&&q.pics[0].lo<16&&q.pics[0].hi>370,'ruler '+q.pics[0].lo+'-'+q.pics[0].hi); ok(ev(`$('labelNudgeX').value`)==='2',ev(`$('labelNudgeX').value`)); });
 P.all.length=0; ev(`$('lpLearn').click()`); await idle(); T('Learn the gap: size, gap, GAPDETECT, no picture',()=>{ const q=read(P.all); ok(q.cmds.join('|')==='SIZE 48 mm,30 mm|GAP 2 mm,0 mm|GAPDETECT',q.cmds.join('|')); });
 await print(P); T('… and the next print is a picture again',()=>has(read(P.all),'PRINT 1,1'));

 /* ---- memory ---- */
 P=await conn(printer('XQ-NOBODY-7',CLABEL)); T('unknown name: ESC/POS is still the guess',()=>ok(drv()==='escpos',drv())); await pick('tspl'); await conn(P,true); T('an older driver picked by hand is remembered (owner log: CT221D fell back to ESC/POS)',()=>ok(drv()==='tspl',drv()));
 P=await conn(printer('XQ-NOBODY-8',CLABEL)); ev(`wzLog('driver tspl: ok')`); await conn(P,true); T('"Text, clear" in Connect your own printer is remembered too',()=>ok(drv()==='tspl',drv()));
 P=await conn(printer('M110',FF)); await pick('escpos'); await conn(P,true); T('a printer known by name goes back to its own driver',()=>ok(drv()==='m110',drv()));

 /* ---- YHK: 11 KB of memory, no "wait" signal ---- */
 const yhk=(o={})=>{ const S={buf:[],rows:[],max:0,feed:0,dens:0,asked:0}; const eat=say=>{ for(;;){ const a=S.buf; if(!a.length) return; const h=(...x)=>x.every((v,i)=>a[i]===v);
    if(h(0x1B,0x40)) a.splice(0,2); else if(h(0x1D,0x49,0xF0)&&a.length>3) S.dens=a.splice(0,4)[3]; else if(h(0x1D,0x67,0x53)){ a.splice(0,3); say(IN,[...Buffer.from('err:'),o.err||0,46]); } else if(h(0x1E,0x47,3)){ a.splice(0,3); if(!o.mute&&!(o.lose&&++S.asked===o.lose)){ const t=[...Buffer.from('HV=V1.0A,SV=V1.01,VOLT=4122mv,DPI=384,')]; say(IN,t.slice(0,35)); say(IN,t.slice(35)); } }
    else if(h(0x1D,0x76,0x30,0)){ if(a.length<8) return; const n=(a[4]|a[5]<<8)*(a[6]|a[7]<<8); if(a.length<8+n) return; const d=a.splice(0,8+n).slice(8); S.rows.push(...d); S.t=Date.now()+(o.fast?0:n/48*2); return; } else if(a[0]===10){ a.shift(); S.feed++; } else if(a.length>8) throw new Error('unknown byte '+a[0]); else return; } };
   S.got=(b,say)=>{ ok(!o.fw||0); S.buf.push(...b); S.max=Math.max(S.max,S.buf.length); ok(S.buf.length<=11264,'the printer lost data: '+S.buf.length+' bytes waiting'); const go=()=>{ if(S.t&&Date.now()<S.t){ setTimeout(go,5); return; } try{ eat(say); }catch(e){ P.bad.push(e.message); } if(S.t&&S.buf.length&&Date.now()<S.t) setTimeout(go,5); }; if(!S.busy) go(); }; return S; };
 const YSVC=[['af30',['af01','n'],['af02','w']],ISSC]; ev(`window.__y=(()=>{ const m=new Uint8Array(384*730); for(let i=0;i<m.length;i++) m[i]=(i*i>>5)%7<2?1:0; return {mono:m,w:384,h:730,isTest:true}; })()`);
 { const S=yhk(); P=await conn(printer('YHK-3A5F',YSVC,S.got)); ev(`$('rot180').checked=false`); T('YHK: found by its name',()=>ok(drv()==='yhk',drv())); await print(P,'__y'); T('YHK: whole picture, never more than two pieces waiting',()=>{ ok(!P.bad.length,P.bad[0]); const want=Array.from(ev('regPack(__y.mono,384,0,730,false)')); ok(S.rows.length===want.length&&S.rows.every((v,i)=>v===want[i]),S.rows.length+' of '+want.length); ok(S.feed===4&&S.dens===20,S.feed+' '+S.dens); ok(/the printer answers/.test(log())); return 'at most '+S.max+' bytes waiting'; }); }
 { const S=yhk({lose:4}); P=await conn(printer('YHK-3A5F',YSVC,S.got)); await print(P,'__y'); T('YHK: one lost answer does not end the print',()=>{ ok(!P.bad.length,P.bad[0]); ok(S.rows.length===48*730&&S.feed===4,S.rows.length+' bytes'); }); }
 { const S=yhk({err:2}); P=await conn(printer('YHK-3A5F',YSVC,S.got)); let e=''; try{ await print(P,'__y'); }catch(x){ e=x.message; } T('YHK without paper: says so, sends no picture',()=>{ ok(/no paper/.test(e),e); ok(!S.rows.length); }); }
 { const S=yhk({mute:true,fast:true}); P=await conn(printer('YHK-3A5F',YSVC,S.got)); ev(`window.__y2={mono:new Uint8Array(384*200).fill(1),w:384,h:200,isTest:true}`); const t=Date.now(); await print(P,'__y2'); T('YHK that does not answer: slow, but whole',()=>{ ok(S.rows.length===9600&&Date.now()-t>3500,S.rows.length+' '+(Date.now()-t)); }); }

 /* ---- M832, names ---- */
 P=await conn(printer('M832-1',FF)); ev(`window.__z={mono:new Uint8Array(384*80).fill(1),w:384,h:80,isTest:true}`); paper('roll210'); await print(P,'__z'); T('M832: its own words, 2352 dots',()=>{ ok(drv()==='m832',drv()); const a=P.all; ok(a.slice(0,18).join()===[0x1F,0x11,0x0B,0x1F,0x11,2,2,0x1F,0x11,0x35,0,0x1D,0x76,0x30,0,38,1,118].join()||a.slice(0,17).join()===[0x1F,0x11,0x0B,0x1F,0x11,2,2,0x1F,0x11,0x35,0,0x1D,0x76,0x30,0,38,1].join(),a.slice(0,18).join()); ok(a.slice(-3).join()==='31,17,17'); });
 P=await conn(printer('M02X',FF)); T('an M02X never gets it',()=>ok(drv()==='m02x',drv()));
 for(const [n,s,want] of [['M100',FF,'m110'],['DOLEWA D5',[['ffe6',['ffe1','w'],['ffe2','n']]],'funny2'],['T02',FF,'m02x'],['M02S',FF,'phomemo'],['CT320D-1',CLABEL,'tspl2'],['BY-482BT_F2CE-LE',BEEPRT,'tspl2'],['PeriPage_59E2_BLE',FF,'peripage']]){ P=await conn(printer(n,s)); T(n+' → '+want,()=>{ ok(drv()===want,drv()); return ev('curModel&&curModel.label'); }); }
 T('nothing failed on the way',()=>ok(!/TypeError|ReferenceError/.test(log())));
 console.log(fails?fails+' FAILED':'t36 all good'); process.exit(fails?1:0);
},1500);
