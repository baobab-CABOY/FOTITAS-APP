# V1.8.4 mod consistency check (real headless Chrome, no printer, no camera).
# For every mod with an ON switch (MOD_ON): load a test photo, open the mod, then:
#   open -> ON?   OFF -> off?   reopen -> ON again?   move a slider -> still ON?   Reset -> off?
# Usage: python3 tests/e2e_mods.py   (CHROME=/path/to/chrome to override)
import asyncio, subprocess, time, os, json
from playwright.async_api import async_playwright
REPO=os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')
srv = subprocess.Popen(['python3','-m','http.server','8781','-d',REPO], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
PHOTO = """(()=>{const c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,640,480);g.addColorStop(0,'#eee');g.addColorStop(1,'#333');x.fillStyle=g;x.fillRect(0,0,640,480);x.fillStyle='#111';x.beginPath();x.arc(320,220,130,0,7);x.fill();x.fillStyle='#fff';x.fillRect(260,180,30,30);x.fillRect(350,180,30,30);
  window.fotQuiet=0; src={el:c,w:640,h:480}; lastPlainSrc=src; draw();})()"""
# mods that need something from you before they make a picture (two photos, a capture, a frame, a label size, painting):
# they only have to switch OFF and Reset cleanly. Every other mod must be ON as soon as it is opened. (docs/MOD-FORMAT.md "Consistent mods")
NEEDS_INPUT = {'tabPanoCard','tabDexpCard','tabWeirdCard','tabStereoCard','tabSmearCard','tabFrameCard','tabStripCard','tabBlendCard','tabPaperCard','tabUserModCard','tabVideoCard','tabMaskCard','tabStoryCard'}
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    pg = await (await b.new_context(viewport={'width':430,'height':900})).new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script("localStorage.setItem('fotitasOnboarded','1');localStorage.setItem('fotitasShell','classic');localStorage.setItem('fotitaGuest','1');localStorage.setItem('fotitasModsOff','[]');window.confirm=()=>true;")
    await pg.goto(f'http://localhost:8781/index.html'); await pg.wait_for_timeout(2500)
    await pg.evaluate("document.querySelectorAll('#fotiAsk').forEach(e=>e.hidden=true)")
    ids = await pg.evaluate("Object.keys(MOD_ON).filter(id=>$(id) && !$(id).hidden)")
    rows=[]; bad=0
    for mid in ids:
      r={'mod':mid}
      async def on(): return await pg.evaluate(f"(()=>{{try{{return !!MOD_ON['{mid}']()}}catch(e){{return 'err'}}}})()")
      async def tog(): await pg.evaluate(f"document.querySelector('#{mid} > .tab-toggle').click()"); await pg.wait_for_timeout(900)
      await pg.evaluate("appReset()"); await pg.wait_for_timeout(1000); await pg.evaluate(PHOTO); await pg.wait_for_timeout(300)
      await tog(); r['open']=await on()
      if not r['open']:   # some mods need a first action (a button) to make a picture: press its main button if it has one
        await pg.evaluate(f"(()=>{{const b=document.querySelector('#{mid} .tab-body button.primary, #{mid} .tab-body .cap-start'); if(b) b.click();}})()"); await pg.wait_for_timeout(900); r['open']=await on(); r['needsButton']=True
      await pg.evaluate(f"modOff('{mid}')"); await pg.wait_for_timeout(500); r['off']=not await on()
      await pg.evaluate("document.querySelectorAll('.tab-card.open > .tab-toggle').forEach(t=>t.click())"); await pg.wait_for_timeout(200)   # OFF leaves the panel open since V1.10.0
      await tog(); r['reopen']=await on()
      await pg.evaluate(f"(()=>{{const s=document.querySelector('#{mid} .tab-body input[type=range]'); if(!s) return; s.value=String((+s.min+ +s.max)/2|0); s.dispatchEvent(new Event('input',{{bubbles:true}})); s.dispatchEvent(new Event('change',{{bubbles:true}}));}})()"); await pg.wait_for_timeout(700)
      r['slider']=await on()
      await pg.evaluate("appReset()"); await pg.wait_for_timeout(1200); r['reset']=not await on()
      keys = ['off','reset'] if mid in NEEDS_INPUT else ['open','off','reopen','slider','reset']
      ok = all(r.get(k) is True for k in keys); r['ok']=ok; bad += 0 if ok else 1; rows.append(r)
      if await pg.evaluate(f"$('{mid}').classList.contains('open')"): await tog()
    for r in rows: print(('OK  ' if r['ok'] else 'FAIL'), r['mod'].ljust(20), '(needs input)' if r['mod'] in NEEDS_INPUT else '', ' '.join(f"{k}={'y' if r.get(k) is True else 'n'}" for k in ['open','off','reopen','slider','reset']), '(button)' if r.get('needsButton') else '')
    print('page errors:', errs[:5]); print(f"e2e_mods: {len(rows)-bad}/{len(rows)} mods consistent")
    await b.close(); return bad
bad = asyncio.run(main()); srv.terminate(); raise SystemExit(1 if bad else 0)
