# V2.0: the new screens (src/app/shell), tapped like a person at iPhone size, in real headless Chrome. No printer: a pretend M02X counts bytes.
# MAKE → TRANSFORM → PRINT, every mod opened and closed, order / on-off / take away / undo, the Roll, the moment, Stop, heat rest, first minute, French.
# Usage: python3 tests/shell.py
import os, threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
PHOTO = os.path.join(ROOT, 'src/app/shell/img/raccoon.jpg'); bad = []
def ok(n, c, x=''):
    print('OK  ' if c else 'FAIL', n, x, flush=True)
    if not c: bad.append(n)
HASH = "(()=>{let h=7;const m=last.mono;for(let i=0;i<m.length;i+=3)h=(h*31+m[i]+i%7)|0;return h+'x'+last.w+'x'+last.h})()"
PRINTER = "()=>{ $('printerModel').value='m02x'; dev={name:'M02X',gatt:{connected:true,disconnect(){this.connected=false}},addEventListener(){},removeEventListener(){}}; window.__n=0; m02xChar={properties:{writeWithoutResponse:true,write:true},writeValueWithoutResponse:async b=>{__n+=b.byteLength;await sleep(4)},writeValue:async b=>{__n+=b.byteLength;await sleep(4)}}; updPrint(); }"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None, args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    def page(intro=False, lang='en-US'):
        c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, locale=lang, permissions=['camera']); g = c.new_page(); g.errs = []
        g.route(lambda u: '127.0.0.1' not in u and not u.startswith(('blob', 'data')), lambda r: r.abort()); g.on('pageerror', lambda e: g.errs.append((e.stack or str(e))[:300]))
        if not intro: c.add_init_script("localStorage.setItem('fotitasIntro2','1')")
        g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(1500); return g
    def tap(g, q, w=300): g.locator(q).first.tap(timeout=5000); g.wait_for_timeout(w)
    def photo(g): g.locator('#fLib').set_input_files(PHOTO); g.wait_for_function("RV.screen()==='transform'&&last", timeout=8000); g.wait_for_timeout(300)
    scr = lambda g: g.evaluate('RV.screen()'); steps = lambda g: g.evaluate("STK.list.map(s=>s.id+(s.off?'-':'')).join()")
    def add(g, mod, w=900): tap(g, '#rvAdd', 350); tap(g, f'.rv-sheet [data-mod={mod}]', w)

    # 1. the first minute
    g = page(True); ok('first start: the intro is there', g.locator('.rv-intro').count() == 1); tap(g, '.rv-word', 800); tap(g, '.rv-word', 1500); tap(g, '.rv-word', 5000); tap(g, '.rv-word', 700)
    ok('three touches later: MAKE', g.locator('.rv-intro').count() == 0 and scr(g) == 'make')
    want = ['tabDexpCard', 'tabPanoCard', 'tabSmearCard', 'tabStoryCard', 'tabBingoGenCard', 'tabBadgeGenCard', 'tabBlendCard']; ok('the first MAKE mods, in order', g.evaluate("[...document.querySelectorAll('#rvMake > .rv-grid')][0].querySelectorAll('.rv-card').length") == 7 and g.evaluate("[...document.querySelectorAll('#rvMake > .rv-grid')][0].children[0].dataset.mod") == want[0], g.evaluate("[...document.querySelectorAll('#rvMake > .rv-grid')][0].innerText.replace(/\\n+/g,' · ')"))
    tap(g, '#rvFlow [data-k=print]', 400); ok('PRINT without a picture stays on MAKE and says why', scr(g) == 'make' and g.evaluate("$('fotiToast').classList.contains('on')"))
    # 2. transform
    photo(g); h0 = g.evaluate(HASH); tap(g, '#rvAdd', 500); four = g.evaluate("[...document.querySelectorAll('.rv-sheet .rv-card')].slice(0,4).map(c=>c.dataset.mod).join()"); ok('the first TRANSFORM mods', four == 'tabMirrorCard,tabFrameCard,tabHaikuCard,tabDoodleCard', four); tap(g, '.rv-sheet [data-mod=tabMirrorCard]', 900); tap(g, '#rvDone', 600); h1 = g.evaluate(HASH); ok('Mirror changes the picture', h1 != h0)
    add(g, 'tabFrameCard', 2500); tap(g, '.fr-one:nth-child(3)', 900); tap(g, '#rvDone', 600); h2 = g.evaluate(HASH); ok('Frame goes on top', h2 != h1 and steps(g) == 'mirror,frame', steps(g))
    add(g, 'tabHaikuCard'); tap(g, '#rvDone', 700); ok('three steps', steps(g) == 'mirror,frame,haiku', steps(g)); h3 = g.evaluate(HASH)
    a, c = g.locator('.rv-step').nth(0).bounding_box(), g.locator('.rv-step').nth(2).bounding_box(); g.mouse.move(c['x'] + 25, c['y'] + 25); g.mouse.down(); [(g.mouse.move(c['x'] + 25 + (a['x'] - c['x']) * k / 12, c['y'] + 25), g.wait_for_timeout(25)) for k in range(1, 13)]; g.mouse.up(); g.wait_for_timeout(600)
    ok('sliding changes the order and the picture', steps(g) == 'haiku,mirror,frame' and g.evaluate(HASH) != h3, steps(g)); ok('still no mod opened by the slide', not g.evaluate("document.body.classList.contains('blk-mod')"))
    g.evaluate('STK.move(0,2)'); g.wait_for_timeout(500); ok('back in the first order: the same dots', g.evaluate(HASH) == h3, steps(g))
    tap(g, '.rv-step:nth-child(3) .rv-eye', 600); ok('off', steps(g) == 'mirror,frame,haiku-' and g.evaluate(HASH) == h2, steps(g)); tap(g, '.rv-step:nth-child(3) .rv-eye', 600); ok('on again', g.evaluate(HASH) == h3)
    tap(g, '.rv-step:nth-child(3) .rv-no', 600); ok('taken away', steps(g) == 'mirror,frame' and g.evaluate(HASH) == h2, steps(g)); g.evaluate("$('btnUndo').click()"); g.wait_for_timeout(700); ok('undo brings it back', steps(g) == 'mirror,frame,haiku' and g.evaluate(HASH) == h3, steps(g))
    for _ in range(3): tap(g, '.rv-step:nth-child(1) .rv-no', 500)
    ok('everything taken away: the photo as it was', g.evaluate(HASH) == h0 and steps(g) == '', steps(g))
    # cropped first, then framed: the crop never cuts the frame, and comes back
    g.evaluate("frameZoom(200)"); g.wait_for_timeout(400); hz = g.evaluate(HASH); g.evaluate("RV.open('tabFrameCard')"); g.wait_for_timeout(900); tap(g, '#rvDone', 500); ok('zoomed, then framed: whole frame', g.evaluate('currentZoom') == 100 and steps(g) == 'frame'); tap(g, '.rv-no', 600); ok('frame away: the zoom is back', g.evaluate('currentZoom') == 200 and g.evaluate(HASH) == hz)
    g.evaluate('frameReset();draw()'); ok('no page errors so far', not g.errs, str(g.errs[:2]))
    # the pad and the looks
    tap(g, '.rv-look', 700); q = g.locator('#lkPad').bounding_box(); g.touchscreen.tap(q['x'] + q['width'] * .8, q['y'] + q['height'] * .2); g.wait_for_timeout(400); ok('the pad moves contrast and light', g.evaluate("+$('ct').value>30&&+$('br').value>30"), g.evaluate("$('ct').value+' '+$('br').value")); ok('looks show your picture', g.evaluate("document.querySelectorAll('#presetBar canvas').length") > 10); g.evaluate("applyLook('portrait')"); tap(g, '#rvDone')
    # 3. print
    tap(g, '#rvFlow [data-k=print]', 700); ok('PRINT: find my printer', 'Find my printer' in g.inner_text('#rvGo') or 'Copy' in g.inner_text('#rvGo'), g.inner_text('#rvGo')); tap(g, '.rv-chips button:nth-child(2)', 600); ok('paper chosen before the printer: one label', g.evaluate('!!labelLock&&labelLock.wMm===40')); tap(g, '.rv-chips button:nth-child(1)', 600); ok('and back to the roll', g.evaluate('!labelLock'))
    tap(g, '.rv-less .rv-mid', 6500); ok('watch it come out, nothing printed', g.evaluate('RV.moment()&&RV.moment().end>0&&RV.moment().preview&&!isPrintingSessionActive')); tap(g, '.rv-moment-acts .rv-mid', 400)
    g.evaluate(PRINTER); g.wait_for_timeout(500); ok('ready', g.inner_text('#rvGo') == 'Print'); tap(g, '#rvGo', 500); ok('the moment follows the job', g.evaluate('!!RV.moment()&&!RV.moment().preview&&isPrintingSessionActive')); g.wait_for_function('!RV.moment()||RV.moment().end>.5', timeout=40000); n1 = g.evaluate('__n'); ok('it ended, bytes went out', g.evaluate('!!RV.moment()') and n1 > 20000, str(n1))
    tap(g, '.rv-moment-acts .rv-mid', 900); tap(g, '.rv-stop', 700); n2 = g.evaluate('__n'); g.wait_for_timeout(900); ok('Stop stops', g.evaluate('!isPrintingSessionActive&&!RV.moment()') and g.evaluate('__n') == n2, f'{n2 - n1} bytes of the second one')
    g.evaluate('dev.gatt.connected=true;updPrint();heat.pct=99;heat.t=performance.now()'); g.wait_for_timeout(500); tap(g, '#rvGo', 1600); ok('hot head: it rests and says so', g.evaluate("RV.moment()&&RV.moment().rest&&/Cooling/.test(RV.moment().note)")); tap(g, '.rv-stop', 600)
    # 4. the Roll
    g.evaluate("heat.pct=0;$('btnSaveRoll').click()"); g.wait_for_timeout(400); tap(g, '#rvFlow [data-k=make]', 500); tap(g, '.rv-way.roll', 700); ok('the Roll opens', g.evaluate("document.body.classList.contains('roll-open')")); tap(g, '.hitem .hpic', 1000); ok('a Roll picture goes to TRANSFORM', scr(g) == 'transform' and not g.evaluate("document.body.classList.contains('roll-open')"))
    # 5. the camera
    tap(g, '#rvFlow [data-k=make]', 400); tap(g, '.rv-way.live', 1800); ok('camera on', g.evaluate('!!stream') and g.locator('.rv-shot').is_visible()); tap(g, '.rv-shot', 1800); ok('photo taken', g.evaluate('!stream&&!!src') and scr(g) == 'transform' and g.locator('#rvAdd').is_visible()); tap(g, '#rvFlow [data-k=make]', 400); tap(g, '.rv-way.live', 1500); tap(g, '#rvCam .rv-round:nth-child(4)', 400); tap(g, '.rv-shot', 500); g.wait_for_function('!stream&&src&&src.h>src.w&&RV.screen()==="transform"', timeout=25000); ok('photobooth: a strip of three', True, g.evaluate("src.w+'x'+src.h")); ok('no page errors', not g.errs, str(g.errs[:2])); g.context.close()
    # 5b. a phone that asks first, and somebody who says no
    for no in (False, True):
        c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, permissions=['camera']); g = c.new_page(); g.route(lambda u: '127.0.0.1' not in u and not u.startswith(('blob', 'data')), lambda r: r.abort()); c.add_init_script("localStorage.setItem('fotitasIntro2','1');const g0=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{await new Promise(r=>setTimeout(r,1500));" + ("throw new DOMException('no','NotAllowedError')" if no else 'return g0(c)') + "};"); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(1500)
        tap(g, '.rv-way.live', 700); w = scr(g); g.wait_for_timeout(5500 if no else 2500); ok('camera refused: back to MAKE, with a word' if no else 'camera allowed late: it waits', w == 'transform' and (scr(g) == 'make' and g.locator('#rvMake').is_visible() if no else g.evaluate('!!stream') and scr(g) == 'transform'), w + ' ' + scr(g)); c.close()
    # 6. every mod, opened and closed
    g = page(); photo(g); ids = g.evaluate("MODS.map(m=>[m.id,m.cat])")
    for i, cat in ids:
        n = len(g.errs); w = []
        g.evaluate("i=>{ if(!src){ src={el:RV.samples.raccoon,w:480,h:600}; draw(); } RV.open(i); }", i); g.wait_for_timeout(700)
        if not g.evaluate("i=>$(i).classList.contains('open')", i): w.append('did not open')
        elif i != 'tabModCard' and not g.evaluate("()=>{const b=document.querySelector('.tab-card.open > .tab-body').getBoundingClientRect(),d=$('rvDone').getBoundingClientRect();return b.height>120&&d.height>50&&b.bottom<=d.top+2&&!$('rvDone').hidden}"): w.append('layout')
        g.evaluate("()=>{const c=document.querySelector('.tab-card.open > .tab-toggle'); if(c) c.click(); if(stream) stopCam(); document.querySelectorAll('.foti-ask:not([hidden]) button').forEach(b=>b.click()); }"); g.wait_for_timeout(450)
        if g.evaluate("!!document.querySelector('.tab-card.open')"): w.append('did not close')
        if scr(g) == 'transform' and not g.locator('#rvAdd').is_visible() and not g.evaluate('!!stream'): w.append('no way on')
        if len(g.errs) > n: w.append(g.errs[-1])
        if w: ok('mod ' + i, False, ' · '.join(w))
    ok(f'{len(ids)} mods open and close', True); g.evaluate("()=>{STK.list.slice().forEach(s=>STK.remove(s.id));src={el:RV.samples.raccoon,w:480,h:600};draw();RV.go('transform')}"); g.wait_for_timeout(400)
    add(g, 'tabStickerSheetCard'); tap(g, '#rvDone', 500); add(g, 'tabSketchCard'); tap(g, '#rvDone', 500); ok('a sheet, then sketched', steps(g) == 'sticker-sheet,sketch', steps(g)); x0 = g.evaluate(HASH); g.evaluate('STK.move(0,1)'); g.wait_for_timeout(500); ok('sketched, then a sheet: another picture', g.evaluate(HASH) != x0, steps(g)); ok('HD works with them', g.evaluate("(()=>{const r=renderHD(900);return !!r&&r.w>=384})()"))
    g.evaluate("RV.go('make')"); g.wait_for_timeout(300); g.evaluate("document.querySelector('.rv-more summary')&&document.querySelector('.rv-more summary').click()"); tap(g, '#rvTop .rv-round', 400); ok('menu', g.locator('#rvMenu').is_visible()); g.keyboard.press('Escape'); g.wait_for_timeout(300); ok('Escape closes it', g.locator('#rvMenu').count() == 0); ok('no page errors', not g.errs, str(g.errs[:2])); g.context.close()
    # 7. the maker, and French
    g = page(lang='fr-FR'); photo(g); ok('French', g.inner_text('#rvFlow [data-k=make]') == 'Créer', g.inner_text('#rvAdd')); add(g, 'tabFrameCard', 2500); tap(g, '.fr-own', 500); g.wait_for_selector('.fr-maker .ffm-body canvas', timeout=30000); g.wait_for_timeout(1500); before = g.evaluate("JSON.stringify(STK.at('frame').cfg)"); g.locator('.fr-maker .tools button').nth(3).tap(); g.wait_for_timeout(700); g.evaluate("[...document.querySelectorAll('.fr-maker button')].find(b=>b.innerText.trim()===FRAME_WORDS.fr['Use it']).click()"); g.wait_for_timeout(900); ok('the maker gives its frame back', g.locator('.fr-maker').count() == 0 and g.evaluate("JSON.stringify(STK.at('frame').cfg)") != before); ok('the unlicensed drawings are not there', g.evaluate("!Object.values(FotFrames.ART.frames).some(a=>a.lic==='private')")); ok('no page errors', not g.errs, str(g.errs[:2])); g.context.close()
    # 8. the classic screens are one address away
    g = page(); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?classic'); g.wait_for_timeout(1500); ok('?classic', g.evaluate("!document.body.classList.contains('rv')") and g.locator('#btnLive').is_visible()); g.context.close(); b.close()
print('shell: ' + ('all passed' if not bad else str(len(bad)) + ' FAILED: ' + ', '.join(bad))); raise SystemExit(1 if bad else 0)
