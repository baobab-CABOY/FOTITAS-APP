#!/usr/bin/env python3
"""HD in every mod, in a real browser: makes each mod's picture, then its HD version, and compares the two.
  same picture   shrunk to a small grid, SD and HD look alike (same places, same settings)
  sharper        HD has more dots, and detail that the enlarged SD picture does not have
  python3 tests/hd_mods.py [id…]          check (CI)
  python3 tests/hd_mods.py --sd FILE      also write a fingerprint of every SD picture (to compare two versions: SD may never change)
  python3 tests/hd_mods.py --shots DIR    also save SD and HD side by side"""
import base64, functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.environ.get('ROOT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
args = sys.argv[1:]; SDF = args.pop(args.index('--sd') + 1) if '--sd' in args else None; SHOTS = args.pop(args.index('--shots') + 1) if '--shots' in args else None; ONLY = [a for a in args if not a.startswith('-')]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
INIT = """localStorage.setItem('fotitasModsOff',localStorage.getItem('fotitasModsOff')||'[]'); localStorage.setItem('fotitasShell','classic');localStorage.setItem('fotitaGuest','1'); localStorage.setItem('fotitasOnboarded','1'); { let s=7; Math.random=()=>(s=(s*16807)%2147483647)/2147483647; }
 const RD=Date; const T0=1766600000000; Date.prototype.toISOString=function(){ return '2026-12-25T10:00:00.000Z'; }; Date.prototype.toLocaleDateString=function(){ return 'Friday 25 December'; };"""
SETUP = """()=>{ document.querySelectorAll('.ob-ov').forEach(e=>e.remove()); $('acctOverlay').hidden=true; document.body.classList.remove('acct-open'); window.confirm=()=>true; window.__err=[]; { const l=log; log=function(t,k){ if(k==='err') __err.push(String(t)); return l.apply(this,arguments); }; }
 /* a photo with fine detail everywhere: thin lines and small words that a small copy cannot hold */
 window.Pic=(k,w=1800,h=2400)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'), g=x.createLinearGradient(0,0,w,h); g.addColorStop(0,'#fff'); g.addColorStop(1,k%2?'#666':'#999'); x.fillStyle=g; x.fillRect(0,0,w,h);
  x.strokeStyle='#000'; x.lineWidth=2; for(let y=90;y<h;y+=9){ if((y/90|0)%3) continue; x.beginPath(); x.moveTo(0,y); x.lineTo(w,y); x.stroke(); } x.fillStyle='#111'; x.beginPath(); x.arc(w*(.35+.12*k),h*.4,w*.2,0,7); x.fill(); x.fillStyle='#fff'; x.font='22px sans-serif'; for(let i=0;i<24;i++) x.fillText('fotitas makes small words '+k,w*(.18+.12*k),h*.3+i*24);
  x.fillStyle='#222'; x.fillRect(w*.55,h*.68,w*.25,h*.18); return c; };
 window.photo=k=>{ const c=Pic(k||0); src={el:c,w:c.width,h:c.height}; rot=0; mirror=false; currentZoom=100; cropCx=cropCy=.5; canvasW=canvasH=1; draw(); }; photo();
 window.openMod=c=>{ const t=$(c).querySelector(':scope > .tab-toggle'); if(!$(c).classList.contains('open')) t.click(); };
 window.set=(i,v)=>{ const e=$(i); if(e.type==='checkbox') e.checked=v; else if(typeof v==='number'&&e.options) e.selectedIndex=v; else e.value=v; ['input','change'].forEach(t=>e.dispatchEvent(new Event(t,{bubbles:true}))); };
 window.lum=el=>{ const c=document.createElement('canvas'); c.width=el.naturalWidth||el.width; c.height=el.naturalHeight||el.height; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(el,0,0); const d=x.getImageData(0,0,c.width,c.height).data,o=new Uint8Array(c.width*c.height); for(let i=0;i<o.length;i++) o[i]=d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114; return {o,w:c.width,h:c.height}; };
 window.grid=(m,n)=>{ const g=[], N=Math.max(4,Math.round(n*m.h/m.w)); for(let y=0;y<N;y++) for(let x=0;x<n;x++){ let s=0,k=0; const x0=x*m.w/n|0,x1=Math.max(x0+1,(x+1)*m.w/n|0),y0=y*m.h/N|0,y1=Math.max(y0+1,(y+1)*m.h/N|0); for(let b=y0;b<y1;b++) for(let a=x0;a<x1;a++){ s+=m.o[b*m.w+a]; k++; } g.push(s/k/255); } return g; };
 window.hash=m=>{ let h=7; for(let i=0;i<m.o.length;i++) h=(h*31+m.o[i])%1000000007; return m.w+'x'+m.h+':'+h; };
 window.look=()=>{ const el=src.el, S=lum(el), out={mod:src.mod||'', sd:hash(S), err:__err.splice(0)}; if(typeof hdOf!=='function') return out;
   out.can=modHasHD(); const r=hdOf(el), t=performance.now(); let big=null; try{ big=r&&r.make(3200); }catch(e){ out.err.push('HD '+(e.stack||e)); } out.ms=Math.round(performance.now()-t); if(!big){ out.none=true; out.w=S.w; out.h=S.h; return out; }
   const H=lum(big); out.size=[S.w,S.h,H.w,H.h]; const a=grid(S,24), b=grid(H,24); let e=0, mx=0; a.forEach((v,i)=>{ const d=Math.abs(v-b[i]); e+=d; mx=Math.max(mx,d); }); out.diff=+(e/a.length).toFixed(3); out.max=+mx.toFixed(2); out.cells=a.length===b.length;
   /* sharper: how much of HD is not in the enlarged SD picture */
   const u=document.createElement('canvas'); u.width=H.w; u.height=H.h; const x=u.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(el,0,0,H.w,H.h); const U=lum(u); let n=0; for(let i=0;i<U.o.length;i+=7) n+=Math.abs(U.o[i]-H.o[i]); out.sharp=+(n/(U.o.length/7)/255).toFixed(4); window.__big=big; window.__sd=el; return out; };
 window.shot=()=>{ const h=700, s=__sd, b=__big, k=h/(s.naturalHeight||s.height), w=Math.min(700,(s.naturalWidth||s.width)*k), c=document.createElement('canvas'); c.width=w*2+720; c.height=h; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,h); x.imageSmoothingEnabled=false; x.drawImage(s,0,0,w,h); x.drawImage(b,w+10,0,w,h);
   const sw=s.width*.3, z=350/sw; x.drawImage(s,s.width*.3,s.height*.3,sw,sw*2,w*2+20,0,350,700); x.drawImage(b,b.width*.3,b.height*.3,b.width*.3,b.width*.6,w*2+375,0,345,690); return c.toDataURL('image/jpeg',.8); }; }"""
sel = lambda i, n, pre='': [(f'{i}={k}', f"{pre}set('{i}',{k})") for k in range(n)]
FACE = """(()=>{ const pts=dx=>{ const p=new Float64Array(936), q=Pic(0,900,1100); for(let i=0;i<468;i++){ const a=i*2.399963,r=Math.sqrt(i/468)*260; p[2*i]=450+dx+Math.cos(a)*r*.8; p[2*i+1]=520+Math.sin(a)*r; } p[2*33]=350+dx; p[2*33+1]=440; p[2*263]=550+dx; p[2*263+1]=440; return p; };
 const F=__blend.FB; F.slots.A={c:Pic(0,900,1100),pts:pts(0),px:null}; F.slots.B={c:Pic(1,900,1100),pts:pts(20),px:null}; __blend.render(); })()"""
MODS = [   # id, card, first step, [(name, step)…]
 ('mirror', 'tabMirrorCard', '', [(m, f"$('fmModes').querySelectorAll('button')[{k}].click()") for k, m in enumerate(['bulge', 'pinch', 'tall', 'wide', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'])]),
 ('pixel', 'tabPixelCard', '', [('start', '')]),
 ('diy', 'tabUserModCard', "umPick(UM.list[0].mod.id); umRun(true)", [('start', '')]),
 ('dexp', 'tabDexpCard', "setDexpSide('A',Pic(1),1800,2400); setDexpSide('B',Pic(3),1800,2400)", sel('dexpMode', 5)),
 ('stereo', 'tabStereoCard', "setStereoSide('L',Pic(1,2400,1800),2400,1800); setStereoSide('R',Pic(2,2400,1800),2400,1800)", sel('stereoMode', 3)),
 ('optical', 'tabOpticCard', '', sel('opticPattern', 6) + [('words', "set('opticOverlayText','HELLO')")] + sel('opticTextMode', 2) + [('strip', "set('opticLenCm','12')")] + sel('opticFit', 5) + [('fade', "set('opticFade',50)")]),
 ('decoupage', 'tabCollageCard', "$('btnCutout').click()", [('auto', ''), ('sticker', "set('cutAlgo','sticker')"), ('geo', "set('cutAlgo','geo')"), ('people', "set('cutAlgo','people')"), ('faces', "set('cutAlgo','auto'); $('cutExpr').querySelector('[data-e]').click()"), ('move edge', "set('cutShift',6)")]),
 ('mask', 'tabMaskCard', "set('mfFeather',0); mfStroke({x:300,y:300}); mfStroke({x:380,y:420}); mfApply(true)", [('blur', ''), ('pixels', "MF.tool='pix'; mfStroke({x:500,y:700}); mfApply(true)"), ('light', "MF.tool='dodge'; mfStroke({x:500,y:300}); mfApply(true)"), ('subject', "MF.tool='subj'; for(let i=0;i<9;i++) mfStroke({x:250+i*30,y:400}); set('mfBg','white')"), ('dots', "set('mfBg','dots')"), ('blur bg', "set('mfBg','blur')"), ('soft', "set('mfFeather',12)")]),
 ('doodle', 'tabDoodleCard', "$('dpStage')&&0", [('pen', "(()=>{const o=$('dpStage'),x=o.getContext('2d'); DP2.undo.push(x.getImageData(0,0,o.width,o.height)); dpSeg(o,[40,40],[300,200]); DP2.undo.push(x.getImageData(0,0,o.width,o.height)); dpSeg(o,[40,300],[300,300]); x.putImageData(DP2.undo.pop(),0,0); DP2.tool='marker'; dpSeg(o,[60,420],[250,330]); dpBake();})()")]),
 ('banner', 'tabBannerCard', "set('bnText','HELLO')", sel('bnStyle', 5) + sel('bnIcons', 5) + [('edges', "set('bnPlace','both'); set('bnBorder',true)")]),
 ('useful', 'tabUsefulCard', '', sel('unTpl', 11) + sel('unFrame', 6, "set('unTpl',1); ")),
 ('fonts', 'tabFontCard', '', [('sample', 'fnPreview()'), ('test page', 'fontTestPage()')]),
 ('receipts', 'tabReceiptCard', '', [('words', ''), ('photo', "set('rcPhoto',true); rcLive()")]),
 ('haiku', 'tabHaikuCard', "set('hkPic',true)", sel('hkShape', 8)),
 ('sticker-sheet', 'tabStickerSheetCard', "B.stk=[1,2,3].map(k=>scaleTo(Pic(k),1600)); stkRebuild()", [('start', '')] + sel('stkShape', 5)),
 ('sticker', 'tabZineCard', '', [('sticker', ''), ('photo', "set('stkUsePhoto',true)")] + sel('stkFrame', 5)),
 ('story', 'tabStoryCard', "ssAddEl(Pic(1)); ssAddEl(Pic(2)); SS.items[0].t1='one line'; ssApply(true)", [('start', '')] + sel('ssShape', 4) + sel('ssFrame', 4) + [('number', "set('ssNum',true)")]),
 ('mural', 'tabPanoCard', "addPanoCanvas(Pic(1)); addPanoCanvas(Pic(2)); stitchPanorama(false,true)", [('two', '')]),
 ('zine', 'tabBookletCard', "$('z8AddText').click(); set('z8Text','HELLO')", [('page', "$('z8PrintPage').click()"), ('guide', "$('z8Guide').click()")]),
 ('smear', 'tabSmearCard', "SM.frames=[...Array(20)].map((_,i)=>{const c=mk(512,384),x=c.getContext('2d');cover(x,Pic(0),0,0,512,384);x.fillStyle='#000';x.fillRect(i*22,150,60,90);return c}); smRender()", sel('ssMode', 9)),
 ('blend', 'tabBlendCard', FACE, [('start', '')] + sel('fbStyle', 6)),
] + [(f'gen-{g}', f'tab{g[0].upper()+g[1:]}GenCard', f"GEN['{g}'].run(true)", [('start', '')] + ([(f'fx{k}', f"set('g_shader_fx',{k}); GEN.shader.run(true)") for k in range(11)] if g == 'shader' else [])) for g in 'badge bingo calendar coloring jigsaw journal memory postcard reflect shader song'.split()]
NATIVE = {'mural'}   # already works from the whole photos
LIMIT = {'gen-shader': (.09, .7), 'gen-coloring': (.09, .5), 'mirror': (.05, .65)}   # line drawings: a line that moves by half a dot counts a lot here
def main():
    bad = 0; sds = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for mid, card, first, steps in MODS:
            if ONLY and mid not in ONLY: continue
            g = b.new_page(viewport={'width': 1200, 'height': 900}); perr = []; g.on('pageerror', lambda e: perr.append((e.stack or str(e))[:300])); g.on('dialog', lambda d: d.dismiss()); g.add_init_script(INIT)
            g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(1800); g.evaluate(SETUP); g.wait_for_timeout(300); out = []
            try:
                g.evaluate("c=>{ $(c).hidden=false; $(c).classList.remove('mod-hidden'); openMod(c); }", card); g.wait_for_timeout(700); g.evaluate('()=>{' + first + '}'); g.wait_for_timeout(700)
                for name, js in steps:
                    g.evaluate('()=>{' + js + '}'); g.wait_for_timeout(650); r = g.evaluate('look()'); sds[f'{mid}/{name}'] = r['sd']; w = []
                    if 'can' in r:
                        if not r['mod'] : w.append('no picture made')
                        r['err'] = [e for e in r['err'] if not any(q in e for q in ('Camera failed', 'face(s) found'))]
                        if r['err']: w.append('said: ' + ' | '.join(r['err'])[:300])
                        if r.get('none'):
                            if mid not in NATIVE: w.append('NO HD')
                        else:
                            s = r['size']
                            if s[2] < s[0] * 1.2: w.append('hardly bigger')
                            if abs(s[0] / s[1] - s[2] / s[3]) > .02 * s[0] / s[1]: w.append('other shape')
                            if r['diff'] > LIMIT.get(mid, (.045, .5))[0] or r['max'] > LIMIT.get(mid, (.045, .5))[1]: w.append('OTHER PICTURE')
                            if r['sharp'] < .0001: w.append('not sharper')
                            if SHOTS: open(f"{SHOTS}/{mid}-{name.replace(' ', '_').replace('=', '')}.jpg", 'wb').write(base64.b64decode(g.evaluate('shot()').split(',')[1]))
                        if not r['can']: w.append('app says no HD')
                    if w: bad += 1
                    out.append(('✗ ' if w else '') + f"{name} {r.get('size', '')} d{r.get('diff', '-')} m{r.get('max', '-')} s{r.get('sharp', '-')} {r.get('ms', '')}ms" + (' ← ' + ', '.join(w) if w else ''))
            except Exception as e: bad += 1; out.append('✗ ' + str(e)[:400])
            if perr: bad += 1; out.append('✗ PAGE ERROR ' + ' || '.join(dict.fromkeys(perr)))
            fails = [o for o in out if o.startswith('✗')]; print(('FAIL ' if fails else 'OK   ') + f'{mid:14s} {len(out)} pictures' + ('' if not fails and '-v' not in sys.argv else '\n      ' + '\n      '.join(out if '-v' in sys.argv else fails)), flush=True); g.close()
        b.close()
    if SDF: json.dump(sds, open(SDF, 'w'), indent=1)
    print('hd_mods:', 'all good' if not bad else f'{bad} problems'); sys.exit(1 if bad else 0)
main()
