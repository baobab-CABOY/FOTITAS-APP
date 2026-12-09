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
 await wait(400);
 const sv=(n)=>{ const du=ev(`(()=>{const c=src&&src.el; return c&&c.toDataURL? c.toDataURL('image/png'):null})()`); if(du){require('fs').mkdirSync('/tmp/bo2',{recursive:true});require('fs').writeFileSync('/tmp/bo2/'+n+'.png',Buffer.from(du.split(',')[1],'base64'));} return du?'saved':'nosrc'; };
 const click=id=>ev(`$('${id}').click()`);
 const photo=()=>{ev(`src={el:mk(800,600,'x'),w:800,h:600};rot=0;draw()`)};
 T('photomaton tab',()=>ev(`(()=>{const b=$('tabBoothBody');return ['btnScan','btnBooth','scanSecs','scanDir','boothCount','boothDelay','stTheme','btnStLib'].map(i=>b.contains($(i))).join()+' dot='+!!$('dotBooth')+' capture-has-scan='+$('btnLive').closest('.card').contains($('btnScan'))+' modes='+[...$('boothCount').options].map(o=>o.value).join('|')+' betaStrip='+!!document.querySelector('[data-bm=strip]')})()`));
 T('open photomaton',()=>{ if(ev(`!!document.getElementById('btnBoothMenu')`)){ ev(`document.getElementById('btnBoothMenu').click()`); return ev(`!document.getElementById('boothPanel').hidden`); } ev(`document.querySelector('[data-target=tabBoothBody]').click()`); return ev(`!document.getElementById('tabBoothBody').hidden`)});
 // dblclick reset
 T('dblclick slider',()=>{ev(`$('br').value=35;$('br').dispatchEvent(new Event('input',{bubbles:true}))`);ev(`$('br').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))`);return 'br='+ev(`$('br').value+' label='+$('brv').textContent`)});
 T('dblclick select',()=>{ev(`$('boothDelay').value='3'`);ev(`$('boothDelay').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))`);return 'boothDelay='+ev(`$('boothDelay').value`)});
 T('dblclick zoom',()=>{ev(`$('zoomSlider').value=250;$('zoomSlider').dispatchEvent(new Event('input',{bubbles:true}))`);const z1=ev('currentZoom');ev(`$('zoomSlider').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))`);return z1+' -> '+ev('currentZoom')});
 // ascii live
 const openBeta=m=>ev(`(()=>{const map={ascii:'tabAsciiBody',sketch:'tabSketchBody',haiku:'tabHaikuBody',receipt:'tabReceiptBody'};const id=map['${m}'];if(document.getElementById(id)){if(document.getElementById(id).hidden)document.querySelector('[data-target='+id+']').click();}else{if($('tabBetaBody').hidden)document.querySelector('[data-target=tabBetaBody]').click();$('betaMod').value='${m}';$('betaMod').dispatchEvent(new Event('change'))}})()`);
 photo(); await wait(200);
 const hash=()=>ev(`(()=>{let h=0;for(let i=0;i<last.mono.length;i+=7)h=(h*31+last.mono[i])|0;return last.w+'x'+last.h+' #'+h})()`);
 if(ev(`!!document.getElementById('asciiSet')`)){
 ev(`applyLook('ascii')`); await wait(300);   /* Dec 9: ASCII is a Look now (the mod is gone) */
 let h1; T('ascii look on',()=>{h1=hash();return ev(`$('mode').value`)+' '+h1});
 ev(`$('zoomSlider').value=300;$('zoomSlider').dispatchEvent(new Event('input',{bubbles:true}))`); await wait(300);
 let h2; T('ascii rebuilds on zoom',()=>{h2=hash();if(h1===h2) throw new Error('same');return h2});
 ev(`$('asciiSet').value='blocks';$('asciiSet').dispatchEvent(new Event('change'))`); await wait(300);
 T('ascii letter set changes it',()=>{const h3=hash();if(h3===h2) throw new Error('same');return h3});
 ev(`$('asciiSize').value='2';$('asciiSize').dispatchEvent(new Event('input'))`); await wait(300);
 T('ascii tiny cells = fine dither',()=>hash());
 T('ascii mod removed',()=>{ if(ev(`!!document.getElementById('tabAsciiCard')||!!document.getElementById('tabMorphCard')`)) throw new Error('still there'); return 'ok'});
 ev(`$('asciiSet').value='classic';$('asciiSize').value='8';$('zoomSlider').value=100;$('zoomSlider').dispatchEvent(new Event('input',{bubbles:true}));applyLook('portrait')`); await wait(200);
 }
 // smear
 const fr=`Array.from({length:40},(_,i)=>{const c=mk(320,240,''+i,'#ddd');const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(10+i*6,80,50,90);return c})`;
 ev(`__beta.SM.frames=${fr}`);
 for(const m of ['strobe','trailsD','trailsL','finish','melt','wave']){ ev(`$('ssMode').value='${m}';$('ssMode').dispatchEvent(new Event('change'))`); await wait(150); T('smear '+m,()=>sv('smear_'+m)+' '+ev('src.w+"x"+src.h')+' '+ev(`$('betaMsg').textContent`)); }
 // haiku
 T('haiku data',()=>ev(`(()=>{const H=__beta.HK50;const bad=H.filter(h=>!h.l||h.l.length<2||h.l.length>3||!h.by||!['spring','summer','autumn','winter'].includes(h.s));return 'n='+H.length+' bad='+bad.length+' authors='+[...new Set(H.map(h=>h.by))].join()})()`));
 photo(); await wait(100);
 openBeta('haiku'); await wait(400);
 const hkv=`(document.getElementById('hkL1')?$('hkL1').value+$('hkL2').value:'')+$('betaMsg').textContent`; 
 T('haiku auto',()=>sv('haiku1')+' '+ev('src.w+"x"+src.h')+' | '+ev(hkv)+' stampLayout='+ev(`[...$('hkShape').options].some(o=>o.value==='stamp')`));
 const m1=ev(hkv); click('btnHkNew'); await wait(400); T('haiku new differs',()=>{const m2=ev(hkv);if(m1===m2) throw new Error('same');return m2});
 if(ev(`!!document.getElementById('hkSeason')`)){ ev(`$('hkSeason').value='winter';$('hkSeason').dispatchEvent(new Event('change'))`); await wait(400); T('haiku winter',()=>ev(`$('betaMsg').textContent`)+' season='+ev(`__beta.B.hk.s`)); } else { ev(`$('hkL1').value='my own line';$('hkL1').dispatchEvent(new Event('input'))`); await wait(400); T('haiku own words',()=>sv('haiku_own')+' '+ev('src.w+"x"+src.h')); }
 ev(`$('hkShape').value='rect';$('hkShape').dispatchEvent(new Event('change'))`); await wait(300); T('haiku rect',()=>sv('haiku_rect'));
 ev(`$('hkShape').value='none';$('hkShape').dispatchEvent(new Event('change'))`); await wait(300); T('haiku none',()=>sv('haiku_none')+' '+ev('src.w+"x"+src.h'));
 // booth themed strip with fake camera
 ev(`Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}],getVideoTracks:()=>[{getSettings:()=>({})}]})},configurable:true});HTMLMediaElement.prototype.play=async function(){};`);
 ev(`src=null;$('boothCount').value='strip3';$('boothDelay').value='1';$('stTheme').value='hearts'`);
 ev(`runPhotoBooth()`); await wait(6500);
 T("booth log",()=>ev(`[...document.querySelectorAll("#log div, #log p")].slice(-6).map(e=>e.textContent).join(" | ")`)); T("booth themed strip",()=>sv('booth_strip')+' mod='+ev('src&&src.mod')+' '+ev('src&&src.w+"x"+src.h')+' dot='+ev(`$('dotBooth').classList.contains('on')`));
 const errs=ev(`[...document.querySelectorAll('#log div, #log p')].map(e=>e.textContent).filter(t=>/failed|error/i.test(t)).join(' | ')`);
 T('no errors in log',()=>errs||'none');
 process.exit()},1500);
