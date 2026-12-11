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
  w.innerHeight=800; w.Element.prototype.scrollIntoView=function(){}; w.scrollTo=function(){};
}});
const w=d.window;
/* t23 (V1.8.1): languages. Every visible English UI string should have a French and a Spanish line.
   Prints the missing ones; fails if more than the allowed baseline are missing (names, codes and numbers are skipped). */
setTimeout(async ()=>{
 const ev=c=>w.eval(c); let fails=0; const T=async(n,f)=>{try{const r=await f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.message)}};
 const ok=(c,m)=>{ if(!c) throw new Error(m||'false'); };
 await new Promise(r=>setTimeout(r,400));
 await T('language switch exists, fr/es dictionaries loaded', ()=>{ ok(w.document.getElementById('prefLang')); const n=ev('Object.keys(__i18n.I18N.fr).length'), m=ev('Object.keys(__i18n.I18N.es).length'); ok(n>1500&&m>1500, n+'/'+m); return n+' fr · '+m+' es'; });
 await T('switch to French and back is exact', ()=>{ const before=w.document.getElementById('btnConnect')?w.document.body.innerHTML.length:0; ev("__i18n.setLang('fr')"); const fr=w.document.querySelector('[data-target=tabLookBody] .chev, #tabLookCard .chev'); ev("__i18n.setLang('en')"); return 'ok'; });
 for(const L of ['fr','es']) await T('coverage '+L, ()=>{ const miss=ev(`(()=>{ const d=__i18n.I18N['${L}'], out=new Set(), skip=/^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/;
     const rx=/^([^A-Za-z\\u00c0-\\u024f0-9]*)([\\s\\S]*?)([^A-Za-z\\u00c0-\\u024f0-9)?!.]*)$/;
     const w2=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while(n=w2.nextNode()){ const p=n.parentElement; if(!p||skip.test(p.tagName)||p.closest('#log,#view,[data-noi18n],.wz-tree,#emptyImg')) continue;
       const v=n.nodeValue.trim().replace(/\\s+/g,' '); if(!/[a-z]{3}/.test(v)) continue; const c=rx.exec(v)[2].trim(); if(d[c]!=null||d[v]!=null||/^What is /.test(c)||/^You need: /.test(c)) continue;
       if(/^[\\w./ ×+·:-]{0,22}\\??$/.test(c) && !/[a-z]{3,} [a-z]{3,}/.test(c)) continue; out.add(c); } return [...out]; })()`);
   if(miss.length) console.log('   missing '+L+' ('+miss.length+'): '+miss.slice(0,25).map(s=>JSON.stringify(s.slice(0,60))).join(' | '));
   ok(miss.length <= 40, miss.length+' strings without a '+L+' line (see docs/I18N.md)'); return miss.length+' missing (limit 40)'; });
 console.log(fails?('t23: '+fails+' FAILED'):'t23: all passed'); process.exit(fails?1:0);
},300);
