"""Face Blend test in real headless Chrome with the vendored MediaPipe model.
Needs: python3, playwright (pip), scikit-image (pip, for the test face), Chrome at /usr/bin/google-chrome.
Run from the repo root:  python3 tests/t13_faceblend.py
Simulation only: says nothing about Bluefy on iPhone."""
import asyncio, sys, base64, subprocess, time, os, io
import numpy as np, skimage.data as d, skimage.transform as T
from PIL import Image
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def png_url(a):
    b = io.BytesIO(); Image.fromarray(a).save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
A = d.astronaut()
B = (T.rotate(T.resize(np.fliplr(A), (512, 620), anti_aliasing=True), 10, mode='edge') * 0.7 * 255).astype('uint8')  # other shape, tilt, tone
NOFACE = d.coffee()
fails = []
def check(name, ok, info=''):
    print(('OK   ' if ok else 'FAIL ') + name, info)
    if not ok: fails.append(name)
LOAD = '''async ([u,slot])=>{const im=new Image(); im.src=u; await im.decode(); const c=document.createElement('canvas'); c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0); %s}'''
async def main():
    async with async_playwright() as p:
        br = await (p.chromium.launch(executable_path='/usr/bin/google-chrome') if os.path.exists('/usr/bin/google-chrome') else p.chromium.launch())
        pg = await br.new_page(viewport={'width': 430, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html')
        await pg.wait_for_timeout(800)
        await pg.evaluate("(()=>{const o=document.getElementById('acctOverlay'); if(o&&!o.hidden){const b=document.getElementById('btnAcctSkip'); if(b) b.click();} if(typeof modsOff!=='undefined'){ modsOff=modsOff.filter(x=>x!=='tabBlendCard'); modsApply(); }})()")  # V1.7.3: Face Blend is a BETA mod, off until added
        await pg.click('[data-target="tabBlendBody"]')
        await pg.wait_for_function('window.__blend && window.__blend.FB.lm', timeout=120000)
        check('model loads from vendor/ on tab open', True)
        r = await pg.evaluate(LOAD % 'const p=await __blend.detect(c); return p && p.length/2;', [png_url(A), 'A'])
        check('detects 468 mesh points on face A', r == 468, r)
        r = await pg.evaluate(LOAD % 'return await __blend.detect(c);', [png_url(NOFACE), 'X'])
        check('no face in a coffee cup', r is None)
        for s, img in [('A', A), ('B', B)]:
            await pg.evaluate(LOAD % 'await __blend.setSlot(slot,c);', [png_url(img), s])
        await pg.wait_for_function('src && src.mod==="blend"', timeout=30000)
        check('both faces -> blend on stage', True, await pg.evaluate('src.w+"x"+src.h'))
        check('tab dot on', 'on' in await pg.evaluate('document.getElementById("dotBlend").className'))
        async def at(t, area='all'):
            await pg.evaluate(f'document.getElementById("fbT").value={t}; document.getElementById("fbArea").value="{area}"; __blend.render()')
            await pg.wait_for_function(f'__blend.FB.last && __blend.FB.last.o.t==={t/100} && __blend.FB.last.o.area==="{area}" && !__blend.FB.busy')
            u = await pg.evaluate('src.el.toDataURL()')
            return np.asarray(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')).astype(float)
        o0, o50, o100 = await at(0), await at(50), await at(100)
        # eye line must be level after alignment: compare left/right halves of the face rows
        check('t=0 differs from t=100', np.abs(o0 - o100).mean() > 10, round(np.abs(o0 - o100).mean(), 1))
        m = np.abs(o50 - (o0 + o100) / 2).mean()
        check('t=50 is not a plain cross-fade of t=0 and t=100 (shape is warped)', m > 2, round(m, 1))
        fa = await at(50, 'faceA')
        corner = lambda im: im[:60, :60].mean()
        check('face-only A keeps A background', abs(corner(fa) - corner(o0)) < 3, (round(corner(fa)), round(corner(o0))))
        ms = await pg.evaluate('__blend.FB.last.ms')
        check('blend under 1 s on desktop', ms < 1000, f'{ms} ms')
        # Roll: A, B and the slider come back (also through export/import)
        await pg.evaluate('document.getElementById("fbT").value=35; __blend.render()')
        await pg.wait_for_function('__blend.FB.last && __blend.FB.last.o.t===0.35 && !__blend.FB.busy')
        r = await pg.evaluate('(()=>{ saveToHistory(last); const it=historyQueue[0]; return !!(it.mods && it.mods.fbA && it.mods.fbB) && it.form.fbT; })()')
        check('Roll item keeps A and B (and fbT=35 in form)', r == '35', r)
        r = await pg.evaluate("""async()=>{ const it=historyQueue[0]; const o=JSON.parse(JSON.stringify(await serializeItem(it))); const back=await deserializeItem(o);
          historyQueue.unshift(back); __blend.FB.slots.A=null; __blend.FB.slots.B=null; document.getElementById('fbT').value=90;
          await loadRollItem(back);
          for(let i=0;i<200 && !(__blend.FB.slots.A&&__blend.FB.slots.A.pts&&__blend.FB.slots.B&&__blend.FB.slots.B.pts);i++) await new Promise(r=>setTimeout(r,100));
          const s=__blend.FB.slots; return [document.getElementById('fbT').value, s.A&&s.A.pts&&s.A.pts.length/2, s.B&&s.B.pts&&s.B.pts.length/2]; }""")
        check('export -> import -> load: slider and both faces restored', r == ['35', 468, 468], r)
        await pg.evaluate('document.getElementById("fbT").value=60; __blend.render()')
        await pg.wait_for_function('__blend.FB.last && __blend.FB.last.o.t===0.6 && !__blend.FB.busy')
        check('blend works again after restore', await pg.evaluate('src.mod==="blend"'))
        check('no page errors', not errs, errs)
        await br.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try: asyncio.run(main())
finally: srv.terminate()
print('FAILED: ' + ', '.join(fails) if fails else 'ALL OK'); sys.exit(1 if fails else 0)
