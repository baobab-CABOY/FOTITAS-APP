const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const nc=require('@napi-rs/canvas');
const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('ERR',e.message,(e.detail&&e.detail.stack||'').split('\n').slice(0,4).join('|')));
const fakeVid=nc.createCanvas(640,480);
/* t32 (docs/ROLL-CLOUD-FIX.md part 1, src/library/sync.js): the Roll and the cloud lose nothing and double nothing.
   One fake phone storage + one fake cloud, the app started again and again on them. Not proof against the real server. */
const fidb=require('fake-indexeddb'), SB=require('./fake_supabase.js'), F=SB.__db, LS={}; let N=0;
F.users['bo@users.baobab-caboy.github.io']='u2';
function start(){
const d=new JSDOM(require('./inline.js')(process.argv[2]),{runScripts:'dangerously',virtualConsole:vc,pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
  w.ImageData=nc.ImageData; w.TextEncoder=TextEncoder;
  const proto=w.HTMLCanvasElement.prototype;const store=new WeakMap();w.__store=store;
  const gc0=function(){ if(!store.has(this)){ store.set(this,nc.createCanvas(this.width||300,this.height||150)); } let c=store.get(this); if(c.width!==this.width||c.height!==this.height){ const n=nc.createCanvas(this.width,this.height); store.set(this,n); c=n;} const x=c.getContext('2d'); x.canvas=this; return x; };
  proto.toDataURL=function(t,q){ const c=store.get(this); return c?c.toDataURL(t==='image/jpeg'?'image/jpeg':'image/png',q?Math.round(q*100):undefined):'data:,'; };
  proto.getContext=function(...a){ const x=gc0.apply(this,a); if(!x.__p){ x.__p=1; const di=x.drawImage.bind(x); x.drawImage=(img,...r)=>{ if(img&&img.tagName==='VIDEO'){ const g=fakeVid.getContext('2d'); g.fillStyle='#'+Math.floor(Math.random()*0xffffff).toString(16).padStart(6,'0'); g.fillRect(0,0,640,480); g.fillStyle='#fff'; g.fillRect(100,100,200,200); img=fakeVid; } else if(img&&img.tagName==='CANVAS'){ let c=store.get(img); if(!c){c=nc.createCanvas(img.width||1,img.height||1);store.set(img,c);} img=c; } return di(img,...r); }; } return x; };
  Object.defineProperty(w.HTMLElement.prototype,'clientWidth',{get(){return 340}});
  Object.defineProperty(w.HTMLVideoElement.prototype,'videoWidth',{get(){return 640}});
  Object.defineProperty(w.HTMLVideoElement.prototype,'videoHeight',{get(){return 480}});
  w.innerHeight=800; w.scrollTo=()=>{}; w.supabase=SB; w.indexedDB=fidb.indexedDB; w.IDBKeyRange=fidb.IDBKeyRange; w.structuredClone=structuredClone; w.Element.prototype.scrollIntoView=function(){};
  Object.entries(LS).forEach(([k,v])=>w.localStorage.setItem(k,v)); w.Blob=Blob; w.Response=Response;
  w.HTMLCanvasElement.prototype.toBlob=function(f,t){ const c=store.get(this)||nc.createCanvas(this.width||1,this.height||1); const jpg=t==='image/jpeg'; const type=t==='image/webp'||jpg?t:'image/png'; const b=new Blob([c.toBuffer(type)],{type}); setTimeout(()=>f(b),0); };
  /* pictures: decode data: URLs for real */
  w.Image=class{ constructor(){ return w.document.createElement('canvas'); } };
}});
 const w=d.window; w.eval(`loadImgEl=async u=>{ const c=document.createElement('canvas'); await __dec(u,c); return c; }`);
 w.__dec=async (u,c)=>{ const im=await nc.loadImage(Buffer.from(u.split(',')[1],'base64')); c.width=im.width; c.height=im.height; c.getContext('2d'); w.__store.get(c).getContext('2d').drawImage(im,0,0); };
 return w; }
const wait=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0;
const T=async (n,f)=>{try{const r=await f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.stack.split('\n').slice(0,3).join(' | '))}};
const ok=(c,m)=>{ if(!c) throw new Error(m||'false'); };
const until=async (f,ms=9000)=>{ for(let i=0;i<ms/50;i++){ if(f()) return true; await wait(50); } return false; };
const names=u=>Object.keys(F.files).filter(k=>k.startsWith(u+'/')), stems=u=>new Set(names(u).map(k=>k.replace(/(\.src)?\.[a-z]+$/,'')));
(async()=>{
 const USERS={ana:{id:'u1',email:'ana@users.baobab-caboy.github.io',user_metadata:{username:'ana'}},bo:{id:'u2',email:'bo@users.baobab-caboy.github.io',user_metadata:{username:'bo'}}};
 const open=async()=>{ const w=start(); await wait(700); w.eval(`$('fotiAsk').hidden=true`); return w; };
 const signIn=async (w,who)=>{ F.session={user:USERS[who]}; w.__u=USERS[who]; await w.eval(`cloudStart(__u,'${who}',true)`); await wait(60); };
 const shot=(w,n,extra)=>w.eval(`(()=>{ const c=document.createElement('canvas'); c.width=300; c.height=200; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,300,200); x.fillStyle='#000'; x.fillRect(${n}*7%200,20,40+${n},90); src={el:c,w:300,h:200}; rot=0; mirror=false; sidewaysBanner=false; draw(); saveToHistory(last,false); return historyQueue[0].cid; })()`);
 const Q=(w,e)=>w.eval(e), all=w=>Q(w,`historyQueue.every(i=>i.cloud)`), close=async w=>{ await Q(w,'acctSyncRoll()'); for(let i=0;i<w.localStorage.length;i++){ const k=w.localStorage.key(i); LS[k]=w.localStorage.getItem(k); } w.eval(`ACCT.user=null; CLOUD.user=null; historyQueue.length=0`); w.close(); };
 const disk=async(w,who)=>w.eval(`idb('roll','readonly',s=>s.index('byName').getAll('cloud:${USERS[who].id}'))`);

 F.noMeta=true;   /* the database before v201_roll.sql: one picture = 3 files. With the table: tests/roll_page.py and cloud_life.py */
 let w=await open(); await signIn(w,'ana'); const id=shot(w,1);
 await T('1 picture = 3 files, named after its fixed id',async()=>{ ok(await until(()=>all(w)),'not uploaded: '+Q(w,`logEl.textContent`).slice(-300)); ok(names('u1').length===3,names('u1').join()); ok(names('u1').every(n=>n.startsWith('u1/'+id))); });
 await T('the print look is the real one, not the thumbnail',()=>{ const p=F.blobs[names('u1').find(n=>/[^c]\.png$/.test(n))]; return p.arrayBuffer().then(b=>nc.loadImage(Buffer.from(b))).then(im=>{ ok(im.width===384,im.width); }); });
 for(let k=0;k<3;k++){ await close(w); w=await open(); await signIn(w,'ana'); await wait(2600); }
 await T('3 restarts: still 3 files, still marked as in the cloud',()=>{ ok(Q(w,'historyQueue.length')===1,Q(w,'historyQueue.length')); ok(names('u1').length===3,names('u1').length); ok(all(w)); });

 F.failAfter=F.uploads+1; const id2=shot(w,2); await until(()=>names('u1').length===4); await wait(300);
 await T('upload cut after file 1: not marked as saved',()=>{ ok(names('u1').length===4,names('u1').length); ok(!Q(w,'historyQueue[0].cloud')); });
 await close(w); F.failAfter=Infinity; w=await open(); await signIn(w,'ana'); await until(()=>all(w));
 await T('… after a restart it goes on: 3 files, one name',()=>{ ok(all(w)); ok(names('u1').filter(n=>n.includes(id2)).length===3); ok(stems('u1').size===2,[...stems('u1')].join()); });

 /* an older version's Roll: no cid, no cloud mark; its copies are in the cloud under time names */
 const up=F.uploads; for(const [n,twin] of [[3,true],[4,false]]){ shot(w,n); await until(()=>all(w)); const p=Q(w,'historyQueue[0].cloud').replace(/\.png$/,'');
  for(const e of ['.png','.src.webp','.json']){ const nn='u1/old'+n+e; F.files[nn]=F.files[p+e]; F.blobs[nn]=F.blobs[p+e]; delete F.files[p+e]; delete F.blobs[p+e]; }
  if(!twin){ const b=Buffer.from(await F.blobs['u1/old4.src.webp'].arrayBuffer()); b[b.length-5]^=1; F.blobs['u1/old4.src.webp']=new Blob([b],{type:'image/webp'}); } }
 await Q(w,`(async()=>{ await acctSyncRoll(); const rows=await idb('roll','readonly',s=>s.getAll()); for(const o of rows.sort((a,b)=>b.t-a.t).slice(0,2)){ delete o.cid; delete o.cloud; await idb('roll','readwrite',s=>s.put(o)); } })()`);
 w.eval(`ACCT.user=null; historyQueue.length=0`); const before=F.uploads; await close(w); w=await open(); await signIn(w,'ana'); await until(()=>all(w),12000);
 await T('older picture with its copy in the cloud: linked, nothing sent',()=>{ const c=Q(w,'historyQueue.map(i=>i.cloud).join()'); ok(/old3\.png/.test(c),c); });
 await T('same sizes, other bytes: never linked, uploaded under its own name',()=>{ const c=Q(w,'historyQueue.map(i=>i.cloud).join()'); ok(!/old4/.test(c),c); ok(F.uploads-before===3,F.uploads-before+' uploads'); });

 /* signed out, two pictures, sign in to a known account */
 await Q(w,'acctSignOut()'); await Q(w,'cloudSignOut()'); await wait(50); shot(w,11); shot(w,12); const had=names('u1').length;
 await signIn(w,'ana'); await wait(1500);
 await T('2 signed-out pictures are still there, and it asks',()=>{ ok(Q(w,'historyQueue.length')===6,Q(w,'historyQueue.length')); ok(!Q(w,`$('fotiAsk').hidden`)); ok(/: 2/.test(Q(w,`$('fotiAskT').textContent`))); });
 await wait(2500); await T('… nothing is sent before the answer',()=>ok(names('u1').length===had,names('u1').length+' / '+had));
 Q(w,`$('fotiAsk').hidden=true`); await close(w); w=await open(); await signIn(w,'ana'); await wait(2500);
 await T('… question closed: both still on the phone after a restart, not in the cloud',()=>{ ok(Q(w,'historyQueue.length')===6); ok(Q(w,'historyQueue.filter(i=>i.local).length')===2); ok(names('u1').length===had); });
 await T('… sending one by hand works',async()=>{ await Q(w,'rollToCloud(historyQueue.find(i=>i.local))'); ok(names('u1').length===had+3,names('u1').length); });
 await Q(w,'acctSignOut()'); await Q(w,'cloudSignOut()'); await wait(50); shot(w,13); await signIn(w,'bo'); await wait(500);
 await T('first sign-in on this phone asks too; "Add" sends it',async()=>{ ok(!Q(w,`$('fotiAsk').hidden`)); ok(names('u2').length===0); Q(w,`$('fotiAskBtns').firstChild.click()`); ok(await until(()=>names('u2').length===3),names('u2').length); });
 await T('accounts never mix',()=>{ ok(Q(w,'historyQueue.length')===1); });

 /* cloud full */
 F.limit=10*1024*1024; Q(w,'ROLLV.used=ROLLV.limit'); shot(w,21); await wait(1500);
 await T('cloud full: the picture is in the Roll and says so',()=>{ ok(Q(w,'historyQueue.length')===2); Q(w,'rollShow(true)'); ok(Q(w,`document.querySelectorAll('#histList .hitem.off .rp-off').length`)===1); ok(/full/.test(Q(w,`$('rpNote').textContent`))); Q(w,'rollShow(false)'); ok(names('u2').length===3); });
 await close(w); w=await open(); await signIn(w,'bo'); await wait(300);
 await T('… and still there after a restart',()=>ok(Q(w,'historyQueue.length')===2));
 F.limit=0; Q(w,'AUTOC.full=false; autoCloudRun()'); await until(()=>all(w)); await T('… sent when there is room again',()=>ok(names('u2').length===6,names('u2').length));

 /* offline: the account is remembered, the cloud does not answer */
 for(let i=0;i<12;i++) shot(w,30+i); await until(()=>all(w),40000); await close(w); w=await open(); await Q(w,`acctGet('cloud:u2').then(acctLoad)`); await wait(200); Q(w,'CLOUD.user=null'); shot(w,60); await Q(w,'acctSyncRoll()');
 await T('signed in but offline, 14 pictures + 1 new: none is cut to 10',async()=>{ ok(Q(w,'historyQueue.length')===15,Q(w,'historyQueue.length')); ok((await disk(w,'bo')).length===15); });

 /* saving while a save runs */
 await T('a picture made during a save is saved too',async()=>{ const p=Q(w,'acctSyncRoll()'); shot(w,61); await Q(w,'acctSyncRoll()'); await p; ok((await disk(w,'bo')).length===16,(await disk(w,'bo')).length); });
 await T('signing out during a save deletes nothing',async()=>{ shot(w,62); const p=Q(w,'acctSyncRoll()'); Q(w,'ACCT.user=null; ACCT.saved=new Set(); historyQueue.length=0'); await p; ok((await disk(w,'bo')).length>=16); });
 /* .fotitas file */
 await Q(w,`acctGet('cloud:u2').then(acctLoad)`); await wait(200);
 await T('importing its own export adds no doubles',async()=>{ const n=Q(w,'historyQueue.length'); w.__f={name:'x.fotitas',text:async()=>'{"magic":"FOTITAS-ROLL","version":1,"items":['+(await Q(w,`(async()=>{const o=[];for(const i of historyQueue.slice(0,3)) o.push(JSON.stringify(await serializeItem(i)));return o.join()})()`))+']}'}; await Q(w,'importRollFile(__f)'); ok(Q(w,'historyQueue.length')===n,Q(w,'historyQueue.length')+' / '+n); });
 /* ---- found by the independent review ---- */
 F.failAfter=Infinity; await close(w); F.files={}; F.blobs={}; w=await open(); await signIn(w,'ana'); await until(()=>Q(w,'historyQueue.every(i=>!i.cloud)')); Q(w,'historyQueue.length=0'); await Q(w,'acctSyncRoll()');
 for(let i=0;i<30;i++) shot(w,100+i); await Q(w,'acctSyncRoll()');
 const own=async n=>'{"magic":"FOTITAS-ROLL","version":1,"items":['+(await Q(w,`(async()=>{const o=[];for(const i of historyQueue) o.push(JSON.stringify(await serializeItem(i)));return o.join()})()`))+']}';
 await T('30 pictures, export, import: 30 left, on screen and on disk',async()=>{ w.__f={name:'x.fotitas',text:own}; await Q(w,'importRollFile(__f)'); await Q(w,'acctSyncRoll()'); ok(Q(w,'historyQueue.length')===30,Q(w,'historyQueue.length')); ok((await disk(w,'ana')).length===30,(await disk(w,'ana')).length); });
 F.limit=10*1024*1024; for(let i=0;i<14;i++){ shot(w,140+i); await Q(w,'acctSyncRoll()'); }
 const onDisk=await disk(w,'ana'), nd=onDisk.length;
 await T('cloud full, 44 pictures: about 40 on screen, none lost',async()=>{ const q=Q(w,'historyQueue.length'); ok(q>=30&&q<=41,q); const have=new Set(onDisk.map(o=>o.cid).concat(names('u1').map(n=>n.slice(3,39)))); ok(have.size===44,have.size); });
 await close(w); w=await open(); await signIn(w,'ana'); await wait(500); await T('… and all that is on the disk is back at the next start',()=>ok(Q(w,'historyQueue.length')===nd,Q(w,'historyQueue.length')+' / '+nd));
 shot(w,160); await Q(w,'acctSyncRoll()'); Q(w,'rollClear()'); await Q(w,'acctSyncRoll()'); await T('"Delete the whole roll" also empties the disk',async()=>ok((await disk(w,'ana')).length===0,(await disk(w,'ana')).length));
 F.limit=0; F.files={}; F.blobs={}; Q(w,'AUTOC.full=false'); shot(w,170); await until(()=>all(w)); const pp=Q(w,'historyQueue[0].cloud');
 await Q(w,`cloudRemove(${JSON.stringify(pp)})`); await wait(2600); await T('deleted from the cloud: all 3 files gone, no ☁✓, not sent again by itself',()=>{ ok(names('u1').length===0,names('u1').join()); ok(!Q(w,'historyQueue[0].cloud')); Q(w,'rollShow(true)'); ok(Q(w,`!!document.querySelector('#histList .hitem.off')`)); Q(w,'rollShow(false)'); });
 shot(w,171); await until(()=>Q(w,'historyQueue[0].cloud')); await Q(w,'acctSyncRoll()'); names('u1').forEach(n=>{ delete F.files[n]; delete F.blobs[n]; }); F.files['u1/other.png']=5; await close(w); w=await open(); await signIn(w,'ana'); await until(()=>!Q(w,'historyQueue[0].cloud'));
 await T('deleted on another device: the ☁✓ goes away at the next start',()=>{ ok(!Q(w,'historyQueue[0].cloud')); ok(names('u1').length===1); });
 F.uploadError='The related resource does not exist'; shot(w,172); await wait(1800); await T('a refused upload is not a success',()=>{ ok(!Q(w,'historyQueue[0].cloud')); ok(Q(w,'historyQueue[0].tries')>=1); }); F.uploadError='';
 await close(w); w=await open(); F.session={user:USERS.bo}; w.__b=USERS.bo; const nAna=(await disk(w,'ana')).length;
 await Q(w,`(async()=>{ const p=acctGet('cloud:u1').then(acctLoad); await new Promise(r=>setTimeout(r,2)); const q=cloudStart(__b,'bo',true); await Promise.allSettled([p,q]); })()`); await wait(3500);
 await T('account switched while a Roll was loading: the two never mix',async()=>{ const b=await disk(w,'bo'), a=await disk(w,'ana'); ok(a.length===nAna&&nAna>=3,a.length+'/'+nAna); const ids=new Set(a.map(o=>o.cid)); ok(!Q(w,'historyQueue.map(i=>i.cid).join()').split(',').some(c=>ids.has(c)),'ana on screen'); ok(!b.some(o=>ids.has(o.cid)),'ana in bo'); ok(!names('u2').some(n=>[...ids].some(c=>n.includes(c))),'ana in the cloud of bo'); });
 await T('a mark from another account is not a ☁✓',async()=>{ const o=Object.assign({},(await disk(w,'ana'))[0],{cloud:'u1/zz.png',label:'other'}); delete o.cid; w.__f={name:'x',text:async()=>JSON.stringify({magic:'FOTITAS-ROLL',version:1,items:[o]})}; await Q(w,'importRollFile(__f)'); ok(!Q(w,`historyQueue.some(i=>String(i.cloud).startsWith('u1/'))`)); });
 /* ---- second review ---- */
 await Q(w,'acctSignOut()'); await Q(w,'cloudSignOut()'); await wait(50); Q(w,'historyQueue.length=0'); F.files={}; F.blobs={}; F.limit=10*1024*1024; await signIn(w,'ana'); await wait(300); Q(w,'rollClear()'); await Q(w,'acctSyncRoll()');
 for(let i=0;i<45;i++){ shot(w,200+i); if(i>28) await Q(w,'acctSyncRoll()'); }
 await T('45 not uploaded: all on the disk',async()=>ok((await disk(w,'ana')).length===45,(await disk(w,'ana')).length));
 await T('deleting the shown ones one by one never touches the hidden ones',async()=>{ const n=Q(w,'historyQueue.length'); for(let i=0;i<n;i++) Q(w,'historyQueue.splice(0,1); renderHistory()'); await Q(w,'acctSyncRoll()'); ok((await disk(w,'ana')).length===45-n&&n<45,(await disk(w,'ana')).length+' left, '+n+' shown'); });
 await T('deleting an account leaves nothing of it on the phone',async()=>{ await Q(w,`rollWipe('cloud:u1')`); ok((await disk(w,'ana')).length===0); });
 F.limit=0; await close(w); w=await open(); await signIn(w,'ana'); shot(w,300); await until(()=>all(w)); await Q(w,'acctSyncRoll()'); await close(w);
 const keepF=F.files, keepB=F.blobs; F.files={}; F.blobs={}; F.expired=true;   /* an expired sign-in: an empty list, and the count is refused */
 w=await open(); await signIn(w,'ana'); const l0=F.lists||0; await wait(5000);
 await T('an empty cloud list is not trusted: the ☁✓ stays, nothing is sent again, no endless loop',()=>{ ok(Q(w,'!!historyQueue[0].cloud')&&!Q(w,'historyQueue[0].local')); ok(names('u1').length===0); ok((F.lists||0)-l0<=2,(F.lists||0)-l0+' lists'); });
 F.expired=false; F.files=keepF; F.blobs=keepB; const src=names('u1').find(n=>/src/.test(n)); delete F.files[src]; delete F.blobs[src]; await close(w); w=await open(); await signIn(w,'ana'); await until(()=>names('u1').length===3);
 await T('photo file missing in the cloud: sent again under the same name',()=>{ ok(names('u1').length===3&&names('u1').includes(src),names('u1').join()); });
 await Q(w,'acctSignOut()'); await Q(w,'cloudSignOut()'); await wait(50); shot(w,310); const n1=names('u1').length; Q(w,`window.__idb=idb; idb=(s,m,f)=>s==='roll'&&m==='readonly'?Promise.reject(new Error('read error')):__idb(s,m,f)`); await signIn(w,'ana').catch(()=>{}); await wait(2500); Q(w,'idb=__idb');
 await T('phone read error at sign-in: the signed-out picture is not sent without asking',()=>{ ok(Q(w,'historyQueue.some(i=>i.local)')); ok(names('u1').length===n1,names('u1').length); });
 console.log(fails?'t32: '+fails+' FAILED':'t32: all passed'); process.exit(fails?1:0);
})().catch(e=>{ console.log('FAIL t32 stopped',e.stack); process.exit(1); });
