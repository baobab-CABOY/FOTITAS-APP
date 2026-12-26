#!/usr/bin/env python3
"""TRANSFORM mods on top of each other, in a real browser: order, number, a change in the middle, OFF in any order, undo, HD, on top of a MAKE mod."""
import sys, os; sys.argv = ['x']; here = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(here, 'hd_mods.py'), encoding='utf-8').read().replace('\nmain()\n', '\n').replace("os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')", repr(os.path.join(here, '..'))))
import itertools
bad = 0
def ok(n, c, more=''):
    global bad; bad += not c; print(('OK   ' if c else 'FAIL ') + n, more if not c or more else '', flush=True)
M = {'mirror': ('tabMirrorCard', "$('fmModes').querySelector('[data-fm=splitL]').click()", "$('fmModes').querySelector('[data-fm=quad]').click()"),
 'decoupage': ('tabCollageCard', "set('cutAlgo','geo'); $('btnCutout').click()", "set('cutThick',30)"),
 'sketch': ('tabSketchCard', '', "set('skMode',2)"),
 'mask': ('tabMaskCard', "MF.tool='dodge'; mfStroke({x:200,y:200}); mfStroke({x:300,y:600}); MF.last=null; mfApply(true)", "set('mfAmt',38)"),
 'pixel': ('tabPixelCard', '', "set('pxCols',$('pxCols').options?1:60)"),
 'diy': ('tabUserModCard', "umInstall(JSON.stringify({fotitas_mod:1,id:'inv',name:'Inv',controls:[{id:'a',type:'slider',label:'a',min:0,max:80,value:0}],steps:[{op:'invert'},{op:'brightness',amount:'$a'}]}),true); umPick('inv'); umRun(true)", "UM.vals.a=60; umRun(true)")}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome") if os.path.exists("/usr/bin/google-chrome") else p.chromium.launch(); errs = []
    def fresh():
        g = b.new_page(viewport={'width': 390, 'height': 844}); g.on('pageerror', lambda e: errs.append((e.stack or str(e))[:400])); g.add_init_script(INIT); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(1800); g.evaluate(SETUP); g.wait_for_timeout(300)
        g.evaluate("()=>{ window.dots=()=>{ if(!last.mono){ const m=lum(last.color||last.canvas); return hash(m); } let h=7;for(const v of last.mono)h=(h*31+v)%1000000007;return h+':'+last.w+'x'+last.h }; window.closeAll=()=>document.querySelectorAll('.tab-card.open > .tab-toggle').forEach(t=>t.click()); }"); return g
    def on(g, m): g.evaluate("c=>openMod(c)", M[m][0]); g.wait_for_timeout(600); g.evaluate('()=>{' + M[m][1] + '}'); g.wait_for_timeout(700); g.evaluate('closeAll()'); g.wait_for_timeout(250)
    num = lambda g, m: g.evaluate("c=>{ modSwSync(); const s=$(c).querySelector('.mod-sw'); return [s.getClientRects().length>0, s.querySelector('b').dataset.n||''] }", M[m][0])
    for a, c in itertools.permutations(M, 2):
        g = fresh(); d0 = g.evaluate('dots()'); on(g, a); d1 = g.evaluate('dots()'); on(g, c); d2 = g.evaluate('dots()'); w = []
        if g.evaluate('STK.order().join()') != f'{a},{c}': w.append('order ' + g.evaluate('STK.order().join()'))
        if num(g, a) != [True, '1'] or num(g, c) != [True, '2']: w.append(f'numbers {num(g, a)} {num(g, c)}')
        if len({d0, d1, d2}) != 3: w.append('second did nothing')
        g.evaluate("([c,js])=>{ openMod(c); eval(js); }", [M[a][0], M[a][2]]); g.wait_for_timeout(1000); g.evaluate('closeAll()'); g.wait_for_timeout(300); d3 = g.evaluate('dots()')
        if d3 == d2: w.append('a change in the first is not seen')
        if g.evaluate('STK.order().join()') != f'{a},{c}': w.append('order after change ' + g.evaluate('STK.order().join()'))
        r = g.evaluate("""()=>{ try{ const f=m=>m.mono?{o:Uint8Array.from(m.mono,v=>v?0:255),w:m.w,h:m.h}:lum(m.color||m.canvas), A=grid(f(last),14), q=renderHD(), B=grid(f(q),14); let e=0; A.forEach((v,i)=>e+=Math.abs(v-(B[i]??0))); return [last.w,q.w,+(e/A.length).toFixed(3)]; }catch(e){ return [0,0,String(e.stack||e).slice(0,300)]; } }""")
        if not (r[1] > r[0] and r[2] < (.15 if 'sketch' in (a, c) else .09)): w.append(f'HD {r}')
        g.evaluate("c=>modOff(c)", M[a][0]); g.wait_for_timeout(700)
        if g.evaluate('STK.order().join()') != c or num(g, c) != [True, '1']: w.append(f"after OFF of the first: {g.evaluate('STK.order().join()')} {num(g, c)}")
        d4 = g.evaluate('dots()');
        if d4 in (d3, d0): w.append('OFF of the first changed nothing')
        g.evaluate("c=>modOff(c)", M[c][0]); g.wait_for_timeout(700)
        if g.evaluate('dots()') != d0: w.append('photo not back')
        ok(f'{a} + {c}', not w, ' · '.join(w)); g.close()
    g = fresh(); d0 = g.evaluate('dots()'); st = []
    for m in ('mirror', 'mask', 'sketch', 'decoupage', 'diy'): on(g, m); st.append(g.evaluate('dots()'))
    ok('five at once', g.evaluate('STK.order().length') == 5 and len(set(st)) == 5, g.evaluate('STK.order().join()'))
    g.evaluate("()=>{ $('frame').value='simple'; ['input','change'].forEach(t=>$('frame').dispatchEvent(new Event(t,{bubbles:true}))); }"); g.wait_for_timeout(500); ok('Frame is SHAPE: on, without a number', g.evaluate("(modSwSync(),MOD_ON.tabFrameCard()&&!$('tabFrameCard').querySelector('.mod-sw b').dataset.n)")); g.screenshot(path='/tmp/stack.png')
    g.evaluate("modOff('tabFrameCard')"); g.wait_for_timeout(500)
    for k in range(9):
        if g.evaluate('STK.order().length') <= 3: break
        g.evaluate("$('btnUndo').click()"); g.wait_for_timeout(650)
    ok('undo goes back in the stack', g.evaluate('STK.order().length') == 3 and g.evaluate('dots()') == st[2], [g.evaluate('STK.order().join()'), k])
    for m in ('mask', 'mirror', 'sketch'): g.evaluate("c=>modOff(c)", M[m][0]); g.wait_for_timeout(500)
    ok('all off: the photo', g.evaluate('dots()') == d0 and not g.evaluate('STK.order().length'), g.evaluate('STK.order().join()'))
    # on a MAKE mod
    g.evaluate("()=>{ openMod('tabDexpCard'); setDexpSide('A',Pic(1),1800,2400); setDexpSide('B',Pic(3),1800,2400); closeAll(); }"); g.wait_for_timeout(700); x0 = g.evaluate('dots()'); on(g, 'mirror'); x1 = g.evaluate('dots()'); on(g, 'decoupage'); x2 = g.evaluate('dots()')
    ok('on top of Double exposure', len({x0, x1, x2}) == 3 and g.evaluate('STK.base.mod') == 'dexp', g.evaluate('STK.order().join()')); g.evaluate("modOff('tabMirrorCard')"); g.wait_for_timeout(500); g.evaluate("modOff('tabCollageCard')"); g.wait_for_timeout(500); ok('all off: Double exposure is back', g.evaluate('dots()') == x0)
    # a new photo starts clean; crop stays
    g.evaluate('photo(2)'); g.wait_for_timeout(500); ok('new photo: empty stack', not g.evaluate('STK.order().length')); on(g, 'mirror'); g.evaluate("()=>{ frameZoom(200); frameMove(0,.2); }"); g.wait_for_timeout(400); on(g, 'mask'); ok('the crop stays when a second mod goes on', g.evaluate('currentZoom') == 200, g.evaluate('currentZoom'))
    ok('no page errors', not errs, list(dict.fromkeys(errs))[:3]); b.close()
print('stack:', 'all good' if not bad else f'{bad} problems'); os._exit(1 if bad else 0)
