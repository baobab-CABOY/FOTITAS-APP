#!/usr/bin/env python3
"""The SD / HD switch in a real browser: button, Export menu, saved choice, export sizes, crop and turn, poster strips, Cook, prints for 300 dpi printers, and OFF = nothing changes."""
import sys, os; sys.argv = ['x']; here = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(here, 'hd_mods.py'), encoding='utf-8').read().replace('\nmain()\n', '\n').replace("os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')", repr(os.path.join(here, '..'))))
bad = 0
def ok(n, c, more=''):
    global bad; bad += not c; print(('OK   ' if c else 'FAIL ') + n, more)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome") if os.path.exists("/usr/bin/google-chrome") else p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}); errs = []
    def fresh():
        g = ctx.new_page(); g.on('pageerror', lambda e: errs.append((e.stack or str(e))[:300])); g.add_init_script(INIT); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(1800); g.evaluate(SETUP); g.wait_for_timeout(300)
        g.evaluate("()=>{ window.__exp=[]; exportBlob=(c,t)=>__exp.push([c.width,c.height,t]); window.dots=()=>{let h=7;for(const v of last.mono)h=(h*31+v)%1000000007;return h+':'+last.w+'x'+last.h}; }"); return g
    g = fresh(); d0 = g.evaluate('dots()')
    ok('starts OFF', not g.evaluate('hdOn()') and not g.evaluate("$('btnHD').classList.contains('changed')"))
    ex = lambda: (g.evaluate('__exp.length=0'), g.click('#btnSave'), g.wait_for_timeout(80), g.click('#btnExportSD'), g.wait_for_timeout(2500), g.evaluate('__exp[0]'))[-1]
    ok('OFF: export at printer size', (r := ex()) and r[0] == 384, r)
    g.click('#btnHD'); g.wait_for_timeout(200); ok('ON: button coloured, message', g.evaluate("$('btnHD').classList.contains('changed')&&$('fotiToast').textContent.includes('HD')"), g.evaluate("$('fotiToast').textContent"))
    ok('the picture on screen and the print stay the same', g.evaluate('dots()') == d0); ok('ON: export HD', (r := ex()) and r[0] >= 1500 and '-HD' in r[2], r)
    g.click('#btnSave'); g.wait_for_timeout(100); g.screenshot(path='/tmp/hdmenu.png'); ok('menu shows ON and premium', g.evaluate("$('btnExportHD').textContent.includes('ON')&&$('btnExportHD').textContent.includes('Premium')"), g.evaluate("$('exportMenu').innerText").replace('\n', ' / '))
    g.click('#btnExportHD'); ok('menu switch turns it OFF', not g.evaluate('hdOn()')); g.click('#btnExportHD'); ok('and ON', g.evaluate('hdOn()')); g.click('#btnSave')
    g.close(); g = fresh(); ok('remembered after a restart', g.evaluate('hdOn()'))
    # crop + turn inside mods: same picture in SD and HD
    for card, js in (('tabDexpCard', "setDexpSide('A',Pic(1),1800,2400); setDexpSide('B',Pic(3),1800,2400)"), ('tabReceiptCard', "set('rcPhoto',true)"), ('tabMaskCard', "mfStroke({x:300,y:300}); mfApply(true)"), ('tabMirrorCard', ''), ('tabUserModCard', "umPick(UM.list[0].mod.id); umRun(true)")):
        g.evaluate("()=>{ modResetAll(); photo(0); frameZoom(170); frameMove(0,.2); rot=1; draw(); }"); g.wait_for_timeout(500); g.evaluate("c=>openMod(c)", card); g.wait_for_timeout(700); g.evaluate('()=>{' + js + '}'); g.wait_for_timeout(700)
        g.evaluate("()=>{ frameZoom(140); frameMove(1,.8); }"); g.wait_for_timeout(400)
        r = g.evaluate("""()=>{ const f=m=>{ if(m.mono) return {o:Uint8Array.from(m.mono,v=>v?0:255),w:m.w,h:m.h}; return lum(m.color); }, a=f(last), q=renderHD(), h=f(q), A=grid(a,16), B=grid(h,16); let e=0; A.forEach((v,i)=>e+=Math.abs(v-(B[i]??0))); return [last.w,last.h,q.w,q.h,+(e/A.length).toFixed(3),A.length===B.length]; }""")
        ok(f'{card}: cropped and turned, HD = the same cut', r[2] > r[0] and r[4] < .06 and abs(r[1] / r[0] - r[3] / r[2]) < .02, r); g.evaluate("c=>{ modOff(c); }", card)
    # posters
    g.evaluate("()=>{ modResetAll(); photo(0); openMod('tabDexpCard'); setDexpSide('A',Pic(1),1800,2400); setDexpSide('B',Pic(3),1800,2400); }"); g.wait_for_timeout(700)
    P = "()=>{ const t=performance.now(); document.querySelector('[data-strips=\"3\"]').click(); draw(); const m=posterOverview; let h=7; for(const v of m.mono) h=(h*31+v)%1000000007; window.__p=window.__p||[]; __p.push({o:Uint8Array.from(m.mono,v=>v?0:255),w:m.w,h:m.h}); return [m.w,m.h,h,posterStrips.length,Math.round(performance.now()-t)]; }"
    hi = g.evaluate(P); g.evaluate('hdSet(false)'); lo = g.evaluate(P); df = g.evaluate("()=>{ const A=grid(__p[0],24),B=grid(__p[1],24); let e=0; A.forEach((v,i)=>e+=Math.abs(v-B[i])); return +(e/A.length).toFixed(3); }")
    ok('poster of 3 strips: finer with HD, same picture, same size', hi[:2] == lo[:2] and hi[2] != lo[2] and df < .05, [hi, lo, df]); g.evaluate("document.querySelector('[data-strips=\"1\"]').click()")
    # 300 dpi
    g.evaluate("()=>{ modResetAll(); photo(0); }"); g.wait_for_timeout(500)
    R = "()=>{ const s=regResample(last.mono,last.w,last.h,568); let h=7; for(const v of s.m) h=(h*31+v)%1000000007; window.__r=window.__r||[]; __r.push({o:Uint8Array.from(s.m,v=>v?0:255),w:s.w,h:s.h}); return [s.w,s.h,h]; }"
    a = g.evaluate(R); g.evaluate('hdSet(true)'); c = g.evaluate(R); df = g.evaluate("()=>{ const A=grid(__r[0],24),B=grid(__r[1],24); let e=0; A.forEach((v,i)=>e+=Math.abs(v-B[i])); return +(e/A.length).toFixed(3); }")
    ok('300 dpi print: same size, finer dots, same picture', a[:2] == c[:2] and a[2] != c[2] and df < .05, [a, c, df]); g.evaluate('hdSet(false)'); ok('300 dpi print with HD off: exactly as before', g.evaluate(R) == a); g.evaluate('hdSet(true)')
    # cook, long optical, no HD
    k = g.evaluate('(()=>{const c=cookCanvas();return [c.width,c.height]})()'); ok('Cook', k[0] == 1200 or k[0] > 1000, k)
    g.evaluate("()=>{ openMod('tabOpticCard'); set('opticLenCm','20'); }"); g.wait_for_timeout(900); print('  asked:', g.evaluate("($('fotiAsk')||{}).innerText||''").replace('\n', ' / ')[:200]); g.evaluate("()=>{ const a=$('fotiAsk'); if(a) a.hidden=true; }"); r = ex(); ok('Optical strip of 20 cm: HD', r and r[0] > 700 and 'HD' in r[2], r)
    g.evaluate("()=>{ modResetAll(); const c=Pic(0,600,800); src={el:c,w:600,h:800,mod:'dexp'}; draw(); }"); g.wait_for_timeout(300); r = ex(); ok('a picture without a recipe: says so, still exports', r and r[0] >= 384 and g.evaluate("hdWhy()!==''"), [r, g.evaluate('hdWhy()')])
    # memory: only the last pictures keep their steps
    n = g.evaluate("()=>{ for(let i=0;i<25;i++){ const c=hdDraw(()=>{const q=document.createElement('canvas');q.width=400;q.height=400;q.getContext('2d').drawImage(Pic(0,900,1200),0,0,400,400);return q}); src={el:c,w:400,h:400,mod:'x'}; draw(); } return HD_LAST.length; }"); ok('memory: at most 10 pictures keep their steps', n <= 10, n)
    ok('no page errors', not errs, errs[:2]); b.close()
print('hd_switch:', 'all good' if not bad else f'{bad} problems'); os._exit(1 if bad else 0)
