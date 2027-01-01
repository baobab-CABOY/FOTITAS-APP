# V2.0: the new screens (src/app/shell), tapped like a person at iPhone size, in real headless Chrome. No printer: a pretend M02X counts bytes.
# The wheel → the camera or a picture → the chain of mods, crop, look → PRINT. Every mod opened and closed, order / on-off / take away / undo, the Roll, the moment, Stop, heat rest, first minute, French.
# Usage: python3 tests/shell.py
import os, threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
PHOTO = os.path.join(ROOT, 'tests/img/raccoon.jpg'); bad = []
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
    def turn(g, k): g.evaluate('k=>RV.wheel.at(k)', k); g.wait_for_timeout(900)
    turn(g, 'make'); want = ['tabDexpCard', 'tabPanoCard', 'tabSmearCard', 'tabStoryCard', 'tabBingoGenCard', 'tabBadgeGenCard', 'tabBlendCard']; ok('the first MAKE mods, in order', g.evaluate("[...document.querySelectorAll('#rvMake .rv-card')].slice(0,7).map(c=>c.dataset.mod).join()") == ','.join(want))
    w = g.locator('.rv-wheel').bounding_box(); k0 = g.evaluate('RV.wheel.key()'); g.mouse.move(w['x'] + 260, w['y'] + 80); g.mouse.down(); [(g.mouse.move(w['x'] + 260 - 12 * i, w['y'] + 80), g.wait_for_timeout(16)) for i in range(1, 13)]; g.mouse.up(); g.wait_for_timeout(1200); ok('the thumb turns the wheel', g.evaluate('RV.wheel.key()') != k0, k0 + ' → ' + g.evaluate('RV.wheel.key()'))
    ok('every word of the wheel has a page', g.evaluate("(async()=>{for(const k of ['live','transform','make','experience','roll','community']){RV.wheel.at(k);await new Promise(r=>setTimeout(r,900));if(!document.querySelector('.rv-sheetlet[data-k='+k+'] button'))return k}return ''})()") == '')
    g.evaluate("RV.go('print')"); g.wait_for_timeout(400); ok('PRINT without a picture stays and says why', scr(g) == 'make' and g.evaluate("$('fotiToast').classList.contains('on')"))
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
    tap(g, '.rv-look', 700); q = g.locator('.lk2-a').first.bounding_box(); g.touchscreen.tap(q['x'] + q['width'] * .8, q['y'] + q['height'] * .2); g.wait_for_timeout(400); ok('the pad moves contrast and brightness', g.evaluate("+$('ct').value>30&&+$('br').value>30"), g.evaluate("$('ct').value+' '+$('br').value")); g.evaluate("window.__m=new Set()"); n = g.evaluate("document.querySelectorAll('.lk2-one canvas').length"); ok('one box for every shader, no second list', n > 40 and not g.locator('#mode').is_visible() and g.evaluate("[...$('mode').options].every(o=>[...document.querySelectorAll('.lk2-one')].some(b=>b._q&&(b._q.mode===o.value||(b._q.L&&b._q.L.mode===o.value))))"), str(n)); tap(g, '.lk2-step button:last-child', 300); g.touchscreen.tap(q['x'] + q['width'] * .5, q['y'] + q['height'] * .5); g.wait_for_timeout(300); ok('▼ gives the pads other settings', g.evaluate("+$('lkShadow').value>30")); tap(g, '.lk2-inv button:last-child', 300); ok('inverted', g.evaluate("$('invert').checked")); g.evaluate("['lkShadow','lkHigh'].forEach(i=>$(i).value=0)"); g.evaluate("applyLook('portrait')"); tap(g, '#rvDone')
    # 2b. the chain: the same mod twice with its own settings, nothing takes over, the Look is last
    look = g.evaluate('currentLookKey'); add(g, 'tabMirrorCard'); tap(g, '[data-fm=k6]', 500); tap(g, '#rvDone', 500); add(g, 'tabMirrorCard'); ok('the second one starts fresh', g.evaluate("document.querySelector('#fmModes .active').dataset.fm") == 'bulge'); tap(g, '#rvDone', 500); tap(g, '.rv-step:nth-child(1) .rv-step-p', 700); ok('the first one kept its own settings', g.evaluate("document.querySelector('#fmModes .active').dataset.fm") == 'k6'); tap(g, '#rvDone', 500)
    for m in ('tabSketchCard', 'tabThermocolorCard', 'tabPixelCard', 'tabCollageCard'): add(g, m, 1300); tap(g, '#rvDone', 700)
    ok('all of them are in the chain', steps(g) == 'mirror,mirror,sketch,thermocolor,pixel,decoupage' and g.locator('.rv-step').count() == 6, steps(g)); ok('and the Look is still yours', g.evaluate('currentLookKey') == look and not g.evaluate('src.inColor') and not g.evaluate('PX.on'))
    hc = g.evaluate(HASH); g.evaluate('STK.turnAt(0,false)'); g.wait_for_timeout(700); ok('the first link still changes the end', g.evaluate(HASH) != hc); g.evaluate('STK.turnAt(0,true)'); g.wait_for_timeout(700); ok('and comes back exactly', g.evaluate(HASH) == hc); ok('Thermocolor: one plate per ink', g.evaluate("STK.plates(3).map(c=>c.width).join()") == '384,384,384' and g.evaluate(HASH) == hc)
    g.evaluate('while(STK.list.length) STK.removeAt(STK.list.length-1)'); g.wait_for_timeout(400); ok('empty again', g.evaluate(HASH) == h0)
    # 2c. crop, before and after
    add(g, 'tabFrameCard', 2000); tap(g, '#rvDone', 500)
    for first in (True, False):
        tap(g, '.rv-tools button', 400); tap(g, '.rv-seg button:nth-child(%d)' % (1 if first else 2), 300); tap(g, '.rv-crop .rv-chips button:nth-child(2)', 300); k = g.locator('.c-se').bounding_box(); g.mouse.move(k['x'] + 24, k['y'] + 24); g.mouse.down(); g.mouse.move(k['x'] - 50, k['y'] - 50, steps=5); g.mouse.up(); tap(g, '.rv-crop .rv-big', 700)
    ok('a crop before and a crop after', steps(g) == 'crop,frame,crop', steps(g)); ok('the crop is square', g.evaluate('Math.abs(STK.list[0].out.width-STK.list[0].out.height)<3')); g.evaluate('while(STK.list.length) STK.removeAt(STK.list.length-1)'); g.wait_for_timeout(400); ok('uncropped: the photo as it was', g.evaluate(HASH) == h0)
    # 2d. another photo through the same chain
    add(g, 'tabMirrorCard'); tap(g, '#rvDone', 500); tap(g, '.rv-photo', 400); g.evaluate("STK.swap()"); g.keyboard.press('Escape'); g.locator('#fLib').set_input_files(os.path.join(ROOT, 'src/app/shell/img/cup.jpg')); g.wait_for_timeout(1500); ok('another photo keeps the mods', steps(g) == 'mirror' and g.evaluate("STK.base.h") != 600, steps(g)); g.evaluate('STK.removeAt(0)'); g.wait_for_timeout(300)
    # 3. print
    tap(g, '#rvFlow [data-k=print]', 700); ok('PRINT: find my printer', 'Find my printer' in g.inner_text('#rvGo') or 'Copy' in g.inner_text('#rvGo'), g.inner_text('#rvGo')); tap(g, '.rv-chips button:nth-child(2)', 600); ok('paper chosen before the printer: one label', g.evaluate('!!labelLock&&labelLock.wMm===40')); tap(g, '.rv-chips button:nth-child(1)', 600); ok('and back to the roll', g.evaluate('!labelLock'))
    tap(g, '.rv-less .rv-mid', 6500); ok('watch it come out, nothing printed', g.evaluate('RV.moment()&&RV.moment().end>0&&RV.moment().preview&&!isPrintingSessionActive')); tap(g, '.rv-moment-acts .rv-mid', 400)
    g.evaluate(PRINTER); g.wait_for_timeout(500); ok('ready', g.inner_text('#rvGo') == 'Print'); tap(g, '#rvGo', 500); ok('the moment follows the job', g.evaluate('!!RV.moment()&&!RV.moment().preview&&isPrintingSessionActive')); g.wait_for_function('!RV.moment()||RV.moment().end>.5', timeout=40000); n1 = g.evaluate('__n'); ok('it ended, bytes went out', g.evaluate('!!RV.moment()') and n1 > 20000, str(n1))
    tap(g, '.rv-moment-acts .rv-mid', 900); tap(g, '.rv-stop', 700); n2 = g.evaluate('__n'); g.wait_for_timeout(900); ok('Stop stops', g.evaluate('!isPrintingSessionActive&&!RV.moment()') and g.evaluate('__n') == n2, f'{n2 - n1} bytes of the second one')
    g.evaluate('dev.gatt.connected=true;updPrint();heat.pct=99;heat.t=performance.now()'); g.wait_for_timeout(500); tap(g, '#rvGo', 1600); ok('hot head: it rests and says so', g.evaluate("RV.moment()&&RV.moment().rest&&/Cooling/.test(RV.moment().note)")); tap(g, '.rv-stop', 600)
    # 4. the Roll
    g.evaluate("heat.pct=0;$('btnSaveRoll').click()"); g.wait_for_timeout(400); tap(g, '.rv-home', 500); turn(g, 'roll'); tap(g, '.rv-wide', 700); ok('the Roll opens', g.evaluate("document.body.classList.contains('roll-open')")); tap(g, '.hitem .hpic', 1000); ok('a Roll picture goes to TRANSFORM', scr(g) == 'transform' and not g.evaluate("document.body.classList.contains('roll-open')"))
    # 5. the camera
    tap(g, '#rvFlow [data-k=make]', 400); turn(g, 'live'); tap(g, '.rv-do.tall', 1800); ok('camera on', g.evaluate('!!stream') and g.locator('.rv-shot').is_visible()); ok('only the camera: no steps, no tools, no menu', not any(g.locator(q).first.is_visible() for q in ('#rvFlow', '#rvTop', '#rvArr', '.stage-tools'))); tap(g, '.rv-shot', 1800); ok('photo taken', g.evaluate('!stream&&!!src') and scr(g) == 'transform' and g.locator('#rvAdd').is_visible()); tap(g, '#rvFlow [data-k=make]', 400); turn(g, 'live'); tap(g, '.rv-do.tall', 1500); tap(g, '.rv-modes button:nth-child(2)', 400); tap(g, '.rv-shot', 500); g.wait_for_function('!stream&&src&&src.h>src.w&&RV.screen()==="transform"', timeout=25000); ok('photobooth: a strip of three', True, g.evaluate("src.w+'x'+src.h")); ok('no page errors', not g.errs, str(g.errs[:2])); g.context.close()
    # 5b. a phone that asks first, and somebody who says no
    for no in (False, True):
        c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, permissions=['camera']); g = c.new_page(); g.route(lambda u: '127.0.0.1' not in u and not u.startswith(('blob', 'data')), lambda r: r.abort()); c.add_init_script("localStorage.setItem('fotitasIntro2','1');const g0=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{await new Promise(r=>setTimeout(r,1500));" + ("throw new DOMException('no','NotAllowedError')" if no else 'return g0(c)') + "};"); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(1500)
        tap(g, '.rv-do.tall', 700); w = 'transform' if g.evaluate("document.body.classList.contains('rv-cam')") else scr(g); g.wait_for_timeout(5500 if no else 2500); ok('camera refused: back to MAKE, with a word' if no else 'camera allowed late: it waits', w == 'transform' and (scr(g) == 'make' and g.locator('#rvMake').is_visible() if no else g.evaluate('!!stream') and g.locator('.rv-shot').is_visible()), w + ' ' + scr(g)); c.close()
    # 6. every mod, opened and closed
    g = page(); photo(g); ids = g.evaluate("MODS.map(m=>[m.id,m.cat])")
    for i, cat in ids:
        n = len(g.errs); w = []
        g.evaluate("i=>{ if(!src){ src={el:RV.samples.daisy,w:480,h:600}; draw(); } RV.open(i); }", i); g.wait_for_timeout(700)
        if not g.evaluate("i=>$(i).classList.contains('open')", i): w.append('did not open')
        elif i != 'tabModCard' and not g.evaluate("()=>{const b=document.querySelector('.tab-card.open > .tab-body').getBoundingClientRect(),d=$('rvDone').getBoundingClientRect();return b.height>120&&d.height>50&&b.bottom<=d.top+2&&!$('rvDone').hidden}"): w.append('layout')
        g.evaluate("()=>{const c=document.querySelector('.tab-card.open > .tab-toggle'); if(c) c.click(); if(stream) stopCam(); document.querySelectorAll('.foti-ask:not([hidden]) button').forEach(b=>b.click()); }"); g.wait_for_timeout(450)
        if g.evaluate("!!document.querySelector('.tab-card.open')"): w.append('did not close')
        if scr(g) == 'transform' and not g.locator('#rvAdd').is_visible() and not g.evaluate('!!stream'): w.append('no way on')
        if len(g.errs) > n: w.append(g.errs[-1])
        if w: ok('mod ' + i, False, ' · '.join(w))
    ok(f'{len(ids)} mods open and close', True); g.evaluate("()=>{STK.list.slice().forEach(s=>STK.remove(s.id));src={el:RV.samples.daisy,w:480,h:600};draw();RV.go('transform')}"); g.wait_for_timeout(400)
    add(g, 'tabStickerSheetCard'); tap(g, '#rvDone', 500); add(g, 'tabSketchCard'); tap(g, '#rvDone', 500); ok('a sheet, then sketched', steps(g) == 'sticker-sheet,sketch', steps(g)); x0 = g.evaluate(HASH); g.evaluate('STK.move(0,1)'); g.wait_for_timeout(500); ok('sketched, then a sheet: another picture', g.evaluate(HASH) != x0, steps(g)); ok('HD works with them', g.evaluate("(()=>{const r=renderHD(900);return !!r&&r.w>=384})()"))
    g.evaluate("RV.go('make')"); g.wait_for_timeout(300); tap(g, '#rvTop .rv-round:last-child', 400); ok('menu', g.locator('#rvMenu').is_visible())
    for word, q in (('Tools', '#rvTools .rv-tool'), ('Settings', '#rvSettings .rv-colours button'), ('Advanced and debug', '#rvDebug #log')): tap(g, f'.rv-item:has-text("{word}")', 400); ok('menu → ' + word, g.locator(q).first.is_visible() or g.locator(q).count() > 0); tap(g, '.rv-sheet-h .rv-round:first-child', 300)
    ok('every ROOT mod is in Tools', g.evaluate("(()=>{RV.tools();const h=[...document.querySelectorAll('.rv-tool')].map(b=>b.dataset.mod);return MODS.filter(m=>m.cat==='root'&&!h.includes(m.id)).map(m=>m.id).join()})()") == '')
    con = "(()=>{const f=c=>c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}),L=h=>{const c=f([1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));return .2126*c[0]+.7152*c[1]+.0722*c[2]},k=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};const bad=[];document.querySelectorAll('#stylePanel [data-theme]').forEach(b=>{RV.colours(b.dataset.theme);const r=RV.roles;if(k(r.cobalt,'#ffffff')<4.5||k(r.navy,r.cream)<7||k(r.navy,r.pink)<4.5||k(r.navy,r.pale)<4.5)bad.push(b.dataset.theme)});RV.colours('fold');return bad.join()})()"; ok('every colour set can be read', g.evaluate(con) == '', g.evaluate(con))
    g.evaluate('RV.account()'); g.wait_for_timeout(300); ok('the account is a page of the menu', g.locator('#rvAccount #btnGoIn').is_visible()); g.evaluate('RV.menu()'); g.wait_for_timeout(300); ok('and its form goes home', g.evaluate("!!document.querySelector('#acctOverlay > .acct-box')"))
    g.keyboard.press('Escape'); g.wait_for_timeout(300); ok('Escape closes it', g.locator('#rvMenu').count() == 0); ok('no page errors', not g.errs, str(g.errs[:2])); g.context.close()
    # 7. the maker, and French
    g = page(lang='fr-FR'); photo(g); ok('French', g.inner_text('#rvFlow [data-k=make]') == 'Créer', g.inner_text('#rvAdd')); add(g, 'tabFrameCard', 2500); tap(g, '.fr-own', 500); g.wait_for_selector('.fr-maker .ffm-body canvas', timeout=30000); g.wait_for_timeout(1500); before = g.evaluate("JSON.stringify(STK.at('frame').cfg)"); g.locator('.fr-maker .tools button').nth(3).tap(); g.wait_for_timeout(700); g.evaluate("[...document.querySelectorAll('.fr-maker button')].find(b=>b.innerText.trim()===FRAME_WORDS.fr['Use it']).click()"); g.wait_for_timeout(900); ok('the maker gives its frame back', g.locator('.fr-maker').count() == 0 and g.evaluate("JSON.stringify(STK.at('frame').cfg)") != before); ok('the unlicensed drawings are not there', g.evaluate("!Object.values(FotFrames.ART.frames).some(a=>a.lic==='private')")); ok('no page errors', not g.errs, str(g.errs[:2])); g.context.close()
    # 8. the classic screens are one address away
    g = page(); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?classic'); g.wait_for_timeout(1500); ok('?classic', g.evaluate("!document.body.classList.contains('rv')") and g.locator('#btnLive').is_visible()); g.context.close(); b.close()
print('shell: ' + ('all passed' if not bad else str(len(bad)) + ' FAILED: ' + ', '.join(bad))); raise SystemExit(1 if bad else 0)
