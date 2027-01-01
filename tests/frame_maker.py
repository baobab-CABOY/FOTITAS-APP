#!/usr/bin/env python3
"""The frame maker inside the app, in a real browser: open, make, use, SD and HD, negative, colour, the Text tab, undo, reload, delete, a broken load, and every visible word in French and Spanish.
  python3 tests/frame_maker.py [--shots DIR]"""
import base64, functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
INIT = "localStorage.setItem('fotitasModsOff',localStorage.getItem('fotitasModsOff')||'[]'); localStorage.setItem('fotitaGuest','1'); localStorage.setItem('fotitasOnboarded','1'); localStorage.setItem('fotitasLang',localStorage.getItem('fotitasLang')||'en');"
SETUP = """()=>{ document.querySelectorAll('.ob-ov').forEach(e=>e.remove()); $('acctOverlay').hidden=true; document.body.classList.remove('acct-open'); window.confirm=()=>true; window.fotiAsk=()=>{}; $('fotiAsk').hidden=true;
 const c=document.createElement('canvas'); c.width=900; c.height=1200; const x=c.getContext('2d'),g=x.createLinearGradient(0,0,900,1200); g.addColorStop(0,'#fff'); g.addColorStop(1,'#555'); x.fillStyle=g; x.fillRect(0,0,900,1200); x.fillStyle='#111'; x.beginPath(); x.arc(450,500,210,0,7); x.fill(); x.fillStyle='#fff'; for(const a of [380,520]){ x.beginPath(); x.arc(a,450,34,0,7); x.fill(); }
 src={el:c,w:900,h:1200}; rot=0; mirror=false; currentZoom=100; cropCx=cropCy=.5; canvasW=canvasH=1; draw();
 window.ink=m=>{ let n=0; for(let i=0;i<m.length;i++) n+=m[i]; return n/m.length; }; }"""
fails = 0
def ok(v, name):
    global fails
    print(('OK   ' if v else 'FAIL ') + name)
    if not v: fails += 1
def phone(br, lang='en', **kw):
    cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2, **kw); pg = cx.new_page(); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)[:200])); pg.add_init_script(INIT.replace("||'en'", f"||'{lang}'")); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_timeout(900); pg.evaluate(SETUP); return pg
def shot(pg, n):
    if SHOTS: pg.wait_for_timeout(500); pg.screenshot(path=f'{SHOTS}/{n}.png')
def maker(pg):
    pg.evaluate("$('btnFrameMaker').click()"); pg.wait_for_selector('#frameMaker .ideas .ffm-card', timeout=60000); pg.wait_for_timeout(300)
MISS = """()=>{ const d=Object.assign({},__i18n.I18N[__i18n.lang]), out=new Set(), rx=/^([^A-Za-z\\u00c0-\\u024f0-9]*)([\\s\\S]*?)([^A-Za-z\\u00c0-\\u024f0-9)?!.]*)$/; const val=new Set(Object.values(d));
 const t=(s,w)=>{ s=(s||'').trim().replace(/\\s+/g,' '); if(!/[A-Za-z]{3}/.test(s)) return; const c=rx.exec(s)[2].trim(); if(val.has(s)||val.has(c)||[...val].some(v=>v.length>2&&rx.exec(v)&&rx.exec(v)[2].trim()===c)) return; out.add(w+': '+s); };
 const w=document.createTreeWalker(document.querySelector('#frameMaker'),NodeFilter.SHOW_TEXT); let n; while(n=w.nextNode()){ if(n.parentElement.closest('.ideas .cap, option')) continue; t(n.nodeValue,'text'); } document.querySelectorAll('#frameMaker [placeholder]').forEach(e=>t(e.placeholder,'placeholder')); return [...out]; }"""
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=next((c for c in ('/usr/bin/google-chrome', '/usr/bin/chromium') if os.path.exists(c)), None))
    pg = phone(br)
    ok(pg.evaluate("!window.FotFrames"), 'nothing of the maker is loaded at the start')
    before = pg.evaluate("()=>{ const r={}; for(const o of $('frame').options){ $('frame').value=o.value; const t=renderTile(cropRect(),1), c=composeWithFrame(t.mono,t.w,t.h,W); let h=7; for(let i=0;i<c.mono.length;i++) h=(h*31+c.mono[i])%1000000007; r[o.value]=h; } $('frame').value='none'; return r; }")
    pg.evaluate("document.querySelector('#tabFrameCard > .tab-toggle').click()"); shot(pg, '0-mod')
    maker(pg); shot(pg, '1-ideas')
    ok(pg.evaluate("Object.keys(FotFrames.ART.frames).every(k => FotFrames.ART.frames[k].lic !== 'private')") and not os.path.exists(ROOT + '/src/mods/frame/maker/art-studio-private.js'), 'no drawing without a commercial licence')
    ok(pg.evaluate("document.documentElement.scrollWidth <= innerWidth && $('frameMaker').scrollWidth <= innerWidth"), 'nothing wider than the phone')
    small = []
    for t in ['ideas', 'fit', 'cut', 'edge', 'living', 'paper', 'lines', 'borders', 'corners', 'stickers', 'object', 'art', 'text', 'draw', 'pics']:
        pg.click(f'.ffm-tabs [data-t={t}]'); pg.wait_for_timeout(200); small += pg.evaluate("t=>[...document.querySelectorAll('#frameMaker button')].filter(b=>b.offsetParent&&(b.offsetHeight<36||b.offsetWidth<36)).map(b=>t+' '+b.textContent+b.offsetWidth+'x'+b.offsetHeight)", t); shot(pg, '2-' + t)
        if pg.evaluate("$('frameMaker').scrollWidth > innerWidth"): ok(False, 'tab ' + t + ' is too wide')
    ok(not small, 'every button is big enough to touch ' + str(small[:4]))
    pg.click('.ffm-tabs [data-t=living]'); pg.click('.ffm-tiles button:nth-child(4)'); pg.fill('#ffm-name', 'My octopus'); pg.click('[data-a=use]'); pg.wait_for_timeout(600); shot(pg, '3-used')
    ok(pg.evaluate("!document.getElementById('frameMaker') && $('frame').value.startsWith('fx:') && $('frame').selectedOptions[0].textContent") == 'My octopus', 'Use it closes the maker and puts the frame on the picture')
    a = pg.evaluate("()=>({w:last.w,h:last.h,n:last.mono.length,only:last.mono.every(v=>v===0||v===1),ink:ink(last.mono)})"); print('    ', a)
    ok(a['w'] == 384 and a['n'] == a['w'] * a['h'] and a['only'] and .05 < a['ink'] < .9, 'the print: 384 dots wide, pure black and white')
    hd = pg.evaluate("()=>{ const t=performance.now(), r=renderHD(3200); return {w:r.w,h:r.h,ink:ink(r.mono),ms:Math.round(performance.now()-t)}; }"); print('    ', hd)
    ok(hd['w'] == 900 and abs(hd['h'] / hd['w'] - a['h'] / a['w']) < .02 and abs(hd['ink'] - a['ink']) < .05, 'HD: the same picture, bigger')
    ok(pg.evaluate("()=>{ const a=last.mono.slice(); $('invert').checked=true; draw(); const b=last.mono, same=a.length===b.length&&a.every((v,i)=>v!==b[i]); $('invert').checked=false; draw(); return same; }"), 'Negative turns every dot')
    ok(pg.evaluate("()=>{ const t=tuneRedraw(last.mono,384,352); return !!t&&t.w===352; }"), 'Paper margins draw it again at another width')
    ok(pg.evaluate("()=>{ const c=drawRegionColor(300,400,cropRect()), r=composeWithFrame(null,300,400,300,c); return !!r.canvas&&r.canvas.width===300; }"), 'a colour picture works')
    pg.evaluate("$('caption').value='hello'; draw()"); ok(pg.evaluate('last.h') > a['h'], 'the Text tab still writes'); pg.evaluate("$('caption').value=''; draw()")
    after = pg.evaluate("()=>{ const k=$('frame').value, r={}; for(const o of $('frame').options){ if(o.value.startsWith('fx:')) continue; $('frame').value=o.value; const t=renderTile(cropRect(),1), c=composeWithFrame(t.mono,t.w,t.h,W); let h=7; for(let i=0;i<c.mono.length;i++) h=(h*31+c.mono[i])%1000000007; r[o.value]=h; } $('frame').value=k; return r; }")
    ok(before == after, f'the {len(before)} old frames are exactly the same')
    v = pg.evaluate("$('frame').value"); pg.evaluate("()=>{ undoPush&&0; }") if 0 else None
    pg.evaluate("modOff('tabFrameCard')"); ok(pg.evaluate("$('frame').value") == 'none', 'OFF takes the frame away'); pg.evaluate('frameBack()'); ok(pg.evaluate("$('frame').value") == v, 'ON brings it back')
    pg.evaluate("()=>{ $('btnFrameMaker').click(); }"); pg.wait_for_selector('#frameMaker .ideas, #frameMaker .ffm-panel'); ok(pg.input_value('#ffm-name') == 'My octopus', 'opening it again opens this frame')
    pg.click('.ffm-tabs [data-t=stickers]'); pg.click('[data-g=lib]'); pg.fill('#ffm-q', 'rocket'); pg.wait_for_timeout(900); pg.click('.ffm-pics button:nth-child(2)'); n0 = pg.evaluate("JSON.stringify(FotFrames.TABLER.rocket).length"); pg.evaluate("document.activeElement.blur()"); pg.keyboard.press('Control+z'); pg.wait_for_timeout(200)
    ok(n0 > 50 and pg.evaluate("$('frame').value") == v, 'the icon library opens; ⌘Z stays inside the maker'); pg.keyboard.press('Escape'); ok(pg.evaluate("!document.getElementById('frameMaker')"), 'Escape closes it')
    pg.reload(); pg.wait_for_timeout(900); pg.evaluate(SETUP); ok(pg.evaluate("[...$('frame').options].some(o=>o.textContent==='My octopus')") and pg.evaluate('!window.FotFrames'), 'after a restart the frame is in the menu, still nothing loaded')
    pg.evaluate("v=>{ $('frame').value=v; $('frame').dispatchEvent(new Event('change',{bubbles:true})); $('frame').dispatchEvent(new Event('input',{bubbles:true})); }", v); pg.wait_for_function("window.frameMaker.ready()", timeout=60000); pg.wait_for_timeout(700); b = pg.evaluate("({w:last.w,h:last.h,ink:ink(last.mono)})"); ok(abs(b['h'] - a['h']) < 3 and abs(b['ink'] - a['ink']) < .02, 'choosing it loads the maker and gives the same picture')
    maker_open = pg.evaluate("$('btnFrameMaker').click()"); pg.wait_for_selector('.ffm-views'); pg.click('.ffm-views button:nth-child(3)'); pg.wait_for_selector('.ffm-wall .ffm-card'); shot(pg, '4-library'); ok(pg.locator('.ffm-wall .ffm-card').count() > 250 and pg.locator('.ffm-verdict').count() == 0, 'ready frames, without the review buttons')
    pg.click('.ffm-views button:nth-child(2)'); shot(pg, '5-mine'); d = pg.locator('.ffm-acts button').last; d.click(); d.click(); pg.wait_for_timeout(200); pg.click('.ffm-x'); ok(pg.evaluate("$('frame').value") == 'none' and pg.evaluate("![...$('frame').options].some(o=>o.value.startsWith('fx:'))"), 'a deleted frame leaves the picture and the menu'); ok(not pg.errs, 'no page error ' + str(pg.errs))
    pg.context.close()
    pg = phone(br); pg.route('**/maker/living.js*', lambda r: r.abort()); pg.evaluate("$('btnFrameMaker').click()"); pg.wait_for_selector('#frameMaker .pill', timeout=30000); ok('could not load' in pg.inner_text('#frameMaker'), 'no internet: it says so'); pg.click('#frameMaker .pill'); pg.unroute('**/maker/living.js*'); maker(pg); ok(True, 'and it works the next time'); pg.context.close()
    for lang in ('fr', 'es'):
        pg = phone(br, lang); maker(pg); miss = set()
        for t in ['ideas', 'fit', 'cut', 'edge', 'living', 'paper', 'lines', 'borders', 'corners', 'stickers', 'object', 'art', 'text', 'draw', 'pics']:
            pg.click(f'.ffm-tabs [data-t={t}]'); pg.wait_for_timeout(250)
            if t == 'fit': pg.click('.ffm-tiles button:nth-child(3)')
            if t in ('living', 'lines', 'borders', 'corners'):
                if pg.locator('.ffm-layers .add').count(): pg.click('.ffm-layers .add >> nth=0')
            if t == 'stickers': pg.click('.ffm-pics button:nth-child(3)')
            if t == 'text': pg.fill('#ffm-text', 'ok')
            pg.wait_for_timeout(200); miss |= set(pg.evaluate(MISS))
            if t == 'ideas': shot(pg, '6-' + lang)
        for n in (2, 3): pg.click(f'.ffm-views button:nth-child({n})'); pg.wait_for_timeout(300); miss |= set(pg.evaluate(MISS))
        ok(not miss, f'{lang}: every visible word is translated {sorted(miss)[:30]}'); ok(pg.evaluate("$('frameMaker').scrollWidth <= innerWidth"), lang + ': nothing too wide'); pg.context.close()
    br.close()
print('frame_maker: ' + (f'{fails} FAILED' if fails else 'all passed')); sys.exit(1 if fails else 0)
