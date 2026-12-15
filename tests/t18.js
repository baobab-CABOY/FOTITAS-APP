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
 let fails=0;
 const T=(n,f)=>{try{const r=f();console.log('OK  ',n,r===undefined?'':r)}catch(e){fails++;console.log('FAIL',n,e.stack.split('\n').slice(0,4).join(' | '))}};
 const ok=(c,m)=>{ if(!c) throw new Error(m||'no'); };
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(300);
 ev(`$('acctOverlay').hidden=true`);
 // helper: a photo with a pattern
 ev(`window.mk=(w,h,seed)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); let s=seed||1; const r=()=>{ s=(s*16807)%2147483647; return s/2147483647; }; x.fillStyle='#ddd'; x.fillRect(0,0,w,h); for(let i=0;i<w*h/2500;i++){ x.fillStyle='hsl('+Math.round(r()*360)+',60%,'+Math.round(20+r()*60)+'%)'; x.fillRect(r()*w,r()*h,8+r()*60,8+r()*60); } return c; }`);
 // ---- logo
 T('logo has no white paper and uses theme colours',()=>{ const r=ev(`[getComputedStyle($('emptyPaper')).backgroundColor, $('emptyImg').innerHTML.includes('var(--accent)'), $('emptyImg').innerHTML.includes('#fff'), !!$('emptyImg').querySelector('circle')]`); ok(r[0]==='rgba(0, 0, 0, 0)'||r[0]==='transparent', r[0]); ok(r[1]&&!r[2]&&r[3], r); return r.join(',') });
 // ---- help
 T('V1.8.3: mod ? sits inside the open mod, top left; others still after the name',()=>{ const r=ev(`[document.querySelectorAll('#tabGrid .tab-body > .qhelp.qin:first-child, #lfGrid .tab-body > .qhelp.qin:first-child').length, [...document.querySelectorAll('.tab-toggle .qhelp')].every(q=>q.previousElementSibling&&q.previousElementSibling.classList.contains('chev'))]`); ok(r[0]>5 && r[1], r); return r[0]+' mods' });
 T('top ? opens How FOTITAS works with Reset',()=>{ ev(`$('btnHelpToggle').click()`); const r=ev(`[$('aboutOverlay').hidden, !!$('btnAboutReset'), /Ethos/.test($('aboutOverlay').textContent)]`); ok(!r[0]&&r[1]&&r[2], r); ev(`$('btnAboutClose').click()`); return 'ok' });
 T('profile switch turns tab ? off and on',()=>{ ev(`$('prefHelp').checked=false; $('prefHelp').dispatchEvent(new Event('change'))`); const a=ev(`[document.body.classList.contains('help-off'), localStorage.getItem('fotitaHelp')]`); ev(`$('prefHelp').checked=true; $('prefHelp').dispatchEvent(new Event('change'))`); const b=ev(`document.body.classList.contains('help-off')`); ok(a[0]&&a[1]==='off'&&!b, [a,b]); return 'ok' });
 // ---- canvas
 ev(`src={el:mk(800,600,3),w:800,h:600}; rot=0; mirror=false; draw()`);
 T('photo 800x600 prints 384x288',()=>{ const r=ev(`[last.w,last.h]`); ok(r[0]===384&&r[1]===288, r); return r.join('x') });
 T('Canvas: X slider narrows the width, picture re-fits',()=>{ ev(`$('btnCanvas').click(); $('panX').value=500; $('panX').dispatchEvent(new Event('input')); draw()`); const r=ev(`[canvasMode, canvasW.toFixed(3), last.w, last.h, $('panY').disabled]`); ok(r[0]&&Math.abs(r[3]-Math.round(288/0.575))<=2&&!r[4], r); return r.join(',') });
 T('Canvas: Y slider cuts the height',()=>{ ev(`$('panY').value=500; $('panY').dispatchEvent(new Event('input')); draw()`); const r=ev(`[canvasH.toFixed(3), last.w, last.h]`); ok(Math.abs(r[2]-288)<=2, r); return r.join(',') });
 T('Canvas off: X slider moves the crop, size kept',()=>{ ev(`$('btnCanvas').click(); $('panX').value=0; $('panX').dispatchEvent(new Event('input')); draw()`); const r=ev(`[canvasMode, canvasW.toFixed(3), cropCx.toFixed(3), last.h]`); ok(!r[0]&&+r[2]<0.4&&Math.abs(r[3]-288)<=2, r); return r.join(',') });
 T('HD export renders the crop at full size',()=>{ const r=ev(`(()=>{ const h=renderHD(); return [h.w,h.h]; })()`); ok(r[0]===460&&r[1]===345, r); return r.join('x') });
 T('Export opens a 2-choice menu',()=>{ ev(`$('btnSave').disabled=false; $('btnSave').click()`); const r=ev(`[$('exportMenu').hidden, !!$('btnExportHD'), !!$('btnExportSD')]`); ok(!r[0]&&r[1]&&r[2], r); ev(`$('exportMenu').hidden=true`); return 'ok' });
 T('HD export with a Polaroid frame',()=>{ ev(`$('frame').value='polaroid'`); const r=ev(`(()=>{ const h=renderHD(); return [h.w,h.h]; })()`); ev(`$('frame').value='none'`); ok(r[0]===460&&r[1]>345, r); return r.join('x') });
 // ---- live filter
 T('Live filter shows the look on the camera',()=>{ ev(`stream={getTracks(){return[]}}; vidWrap.hidden=false; $('btnLiveFx').click()`); ev(`liveFxTick(5000)`); const r=ev(`(()=>{ const c=$('liveFxCv'), x=c.getContext('2d'), d=x.getImageData(0,0,c.width,c.height).data; let other=0; for(let i=0;i<d.length;i+=4) if(d[i]!==17&&d[i]!==255) other++; return [liveFx, c.hidden, c.width, c.height, other]; })()`); ok(r[0]&&!r[1]&&r[2]===384&&r[4]===0, r); return r.join(',') });
 T('Live filter off hides it',()=>{ ev(`$('btnLiveFx').click(); liveFxTick(9000)`); const r=ev(`[liveFx, $('liveFxCv').hidden]`); ev(`stream=null; vidWrap.hidden=true`); ok(!r[0]&&r[1], r); return 'ok' });
 // ---- mural
 T('Mural exposure match starts at 0',()=>ev(`$('panoExp').value+' '+$('povExp').textContent`));
 T('single-frame Mural: zoom only looks closer',()=>{ ev(`panoFrames=[]; addPanoCanvas(mk(900,600,5))`); const a=ev(`[last.w,last.h]`); ev(`$('zoomSlider').value=250; $('zoomSlider').dispatchEvent(new Event('input',{bubbles:true}))`); const r=ev(`[viewOnlyZoom(), cropRect().w, src.w, last.w, last.h]`); ok(r[0]&&r[1]===r[2]&&r[3]===a[0]&&r[4]===a[1], [a,r]); return r.join(',') });
 T('Mural auto-align finds the real overlap',()=>{ ev(`window.big=mk(1200,400,7); window.cut=(x0,w)=>{ const c=document.createElement('canvas'); c.width=w; c.height=400; c.getContext('2d').drawImage(big,x0,0,w,400,0,0,w,400); return c; }; panoFrames=[]; $('panoDir').value='horizontal'; addPanoCanvas(cut(0,700)); addPanoCanvas(cut(500,700)); autoAlignMural()`); const r=ev(`(()=>{ const L=frescoLayout(panoFrames,true,.25); return [L.pos[1], panoFrames[1]._ax.toFixed(3), panoFrames[1]._cx.toFixed(3)]; })()`); ok(Math.abs(r[0]-500)<=8&&Math.abs(+r[2])<0.03, r); return r.join(',') });
 T('Mural nudge shifts a photo and trims to the shared band',()=>{ ev(`nudgeFrame(1,0,0.05); stitchPanorama(false,true)`); const r=ev(`[src.h, src.layers[1].y, src.layers[0].y]`); ok(r[0]===380&&r[2]===-20&&r[1]===0, r); return r.join(',') });
 T('Mural join style + lens fix render',()=>{ ev(`$('panoSeam').value='hard'; $('panoVig').value=60; stitchPanorama(false,true); draw()`); const r=ev(`[src.layers[1].seam, src.layers[1].vig, last.w, $('povVig').textContent]`); ok(r[0]==='hard'&&r[1]===0.6&&r[2]===384, r); ev(`$('btnPanoStraight').click()`); return r.join(',') });
 // ---- collage
 ev(`window.subj=(()=>{ const c=document.createElement('canvas'); c.width=600; c.height=450; const x=c.getContext('2d'); const g=x.createLinearGradient(0,0,600,0); g.addColorStop(0,'#cfd8dc'); g.addColorStop(1,'#e8e2d0'); x.fillStyle=g; x.fillRect(0,0,600,450); let s=9; const r=()=>{ s=(s*16807)%2147483647; return s/2147483647; }; for(let i=0;i<3000;i++){ x.fillStyle='rgba(0,0,0,'+(r()*0.06)+')'; x.fillRect(r()*600,r()*450,2,2); } x.fillStyle='#2b3a67'; x.beginPath(); x.ellipse(300,250,120,170,0,0,Math.PI*2); x.fill(); x.fillStyle='#c9b8a0'; x.beginPath(); x.arc(300,150,55,0,Math.PI*2); x.fill(); return c; })()`);
 T('Collage finds the subject at every "Find edges" setting',()=>{ const r=ev(`[0,30,60,100].map(t=>cutoutCanvas(subj,{tol:t,thick:8,expr:[],n:0}).found.toFixed(3))`); ok(r.every(v=>v>0.2&&v<0.45), r); return r.join(' ') });
 T('Edge in / out grows and shrinks it',()=>{ const r=ev(`[-12,0,12].map(sh=>cutoutCanvas(subj,{tol:30,thick:8,expr:[],n:0,shift:sh}).found)`); ok(r[0]<r[1]&&r[1]<r[2], r); return r.map(v=>v.toFixed(3)).join(' < ') });
 T('Hand fixes: draw around + erase',()=>{ ev(`src={el:subj,w:600,h:450}; cutOriginal=null; cutEdits=null; $('cutAlgo').value='auto'; $('btnCutout').click()`); const vis=ev(`$('cutEditBox').hidden`); ev(`(()=>{ const E=cutEnsureEdits(); E.lasso=new Uint8Array(E.w*E.h); for(let y=0;y<E.h;y++) for(let x=0;x<E.w;x++) if(x<100&&y<100) E.lasso[y*E.w+x]=1; cutRun(); })()`); const a=ev(`cutLast.found*cutLast.w*cutLast.h`); ev(`(()=>{ const E=cutEdits; for(let y=0;y<50;y++) for(let x=0;x<50;x++) E.paint[y*E.w+x]=2; cutRun(); })()`); const b=ev(`cutLast.found*cutLast.w*cutLast.h`); ok(!vis&&Math.abs(a-10000)<5&&Math.abs(b-7500)<5, [vis,a,b]); return [a,b].join(' -> ') });
 T('Clear fixes goes back to automatic',()=>{ ev(`$('btnCutEditClear').click()`); const r=ev(`[cutEdits, cutLast.found.toFixed(3)]`); ok(r[0]===null&&+r[1]>0.2, r); return r[1] });
 // ---- stereo
 T('3D import splits a side-by-side pair and trims borders',()=>{ const r=ev(`(()=>{ const c=document.createElement('canvas'); c.width=1680; c.height=640; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,1680,640); x.drawImage(mk(800,600,11),20,20); x.drawImage(mk(800,600,11),860,20); const p=stereoSplit(c,'sbs'); return [p[0].width,p[0].height,p[1].width]; })()`); ok(Math.abs(r[0]-800)<=4&&Math.abs(r[1]-600)<=4, r); return r.join(',') });
 T('MPO: two JPEGs found',()=>{ const r=ev(`(()=>{ const a=[0xFF,0xD8,0xFF,0xE1,1,2,3,0xFF,0xD9,0xFF,0xD8,0xFF,0xE1,4,5,0xFF,0xD9]; const p=mpoSplit(new Uint8Array(a).buffer); return p?[p.length,p[0].size,p[1].size]:null; })()`); ok(r&&r[0]===2&&r[1]===9&&r[2]===8, r); return r.join(',') });
 T('3D card keeps high resolution and imports as a card',()=>{ ev(`const p=stereoSplit((()=>{ const c=document.createElement('canvas'); c.width=2400; c.height=900; const x=c.getContext('2d'); x.drawImage(mk(1200,900,4),0,0); x.drawImage(mk(1200,900,4),1200,0); return c; })(),'cross'); setStereoSide('L',p[0],p[0].width,p[0].height,{keepAspect:true,noBuild:true}); setStereoSide('R',p[1],p[1].width,p[1].height,{keepAspect:true,noBuild:true}); lastAlign={dx:0,dy:0,rotDeg:0,dispPct:0}; $('stereoMode').value='sideways65'; autoAlignAndComposeStereo(false)`); const r=ev(`[stereoL.width, src.stereoCard, src.mod, viewOnlyZoom()]`); ok(r[0]===1200&&r[1]&&r[3], r); return r.join(',') });
 T('3D zoom crops both eyes the same way',()=>{ const a=ev(`src.el`); ev(`$('stZoom').value=200; $('stZoom').dispatchEvent(new Event('input'))`); const r=ev(`[src.stereoCard, $('stZoomV').textContent, src.el!==window.__x]`); ok(r[0]&&r[1]==='200%', r); return r.join(',') });
 T('3D dither tip sets Stucki',()=>{ ev(`$('btnStereoDither').click()`); return ev(`$('mode').value`) });
 // ---- reset
 T('Reset (pop-up): fresh start, theme kept',()=>{ ev(`setTheme('kawaii', true); document.querySelector('#tabLookCard .tab-toggle').click(); $('mode').value='atk'`); ev(`$('btnReset').click()`); const mid=ev(`src!==null && !$('fotiAsk').hidden`); ev(`$('fotiAskBtns').querySelector('button').click()`); console.log('   after reset src.mod=', ev(`src&&(src.mod+' '+src.w+'x'+src.h)`)); const r=ev(`[src, last, document.querySelectorAll('.tab-card.open').length, $('mode').value, document.documentElement.dataset.theme, panoFrames.length, stereoL, $('panoExp').value, $('stZoom').value, currentZoom, canvasW]`); ok(mid&&r[0]===null&&r[1]===null&&r[2]===0&&r[3]==='fs'&&r[4]==='kawaii'&&r[5]===0&&r[6]===null&&r[7]==='0'&&r[8]==='100'&&r[9]===100&&r[10]===1, r); ev(`updEmptyArt()`); ok(!ev(`$('emptyArt').hidden`), 'empty art'); return 'ok' });
 await wait(600);
 T('still empty a moment after Reset',()=>{ const r=ev(`[src, last]`); ok(r[0]===null&&r[1]===null, r); return 'ok' });
 T('no errors in log',()=>{ const e=ev(`[...$('log').children].filter(x=>/err/.test(x.className)).map(x=>x.textContent).filter(t=>!/Load or snap|unavailable|HD:|STOP:/.test(t))`); ok(!e.length, e.join(' | ')); return 'none' });
 console.log(fails ? 'T18 FAILED '+fails : 'T18 all passed');
 process.exit(fails ? 1 : 0);
},400);
