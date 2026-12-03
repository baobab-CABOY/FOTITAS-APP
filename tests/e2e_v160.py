# V1.6.0 real-Chrome check (fake camera): logo per theme, ? placement, About, Canvas, live filter, HD export menu, collage editor, reset.
import asyncio, subprocess, time, os, sys
from playwright.async_api import async_playwright
REPO=os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome'); OUT=os.environ.get('SHOTS','/tmp/shots')
srv = subprocess.Popen(['python3','-m','http.server','8767','-d',REPO], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
        ctx = await b.new_context(viewport={'width':390,'height':800}, device_scale_factor=2, permissions=['camera'])
        pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8767/index.html'); await pg.wait_for_timeout(1500)
        await pg.click('#btnAcctSkip'); await pg.wait_for_timeout(900)
        for th in ['zine','kawaii','techbro','collage-cyan']:
            await pg.evaluate(f"setTheme('{th}', true)"); await pg.wait_for_timeout(300)
            await pg.locator('#mainStageCard').screenshot(path=f'{OUT}/logo-{th}.png')
        await pg.evaluate("setTheme('zine', true)")
        await pg.evaluate("document.querySelector('#tabPanoCard').scrollIntoView()"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=f'{OUT}/tabs.png')
        print('? right after name:', await pg.evaluate("(()=>{const t=document.querySelector('#tabPanoCard .tab-toggle'), c=t.querySelector('.chev').getBoundingClientRect(), q=t.querySelector('.qhelp').getBoundingClientRect(); return Math.round(q.left-c.right)})()"), 'px gap')
        await pg.click('#btnHelpToggle'); await pg.wait_for_timeout(200); await pg.screenshot(path=f'{OUT}/about.png'); await pg.click('#btnAboutClose')
        # live filter on the fake camera
        await pg.evaluate("window.scrollTo(0,0)"); await pg.click('#btnLiveFx'); await pg.click('#btnLive'); await pg.wait_for_timeout(1500)
        print('live filter canvas visible:', await pg.evaluate("!$('liveFxCv').hidden"))
        await pg.locator('#mainStageCard').screenshot(path=f'{OUT}/livefx.png')
        await pg.click('#btnShot'); await pg.wait_for_timeout(500)
        # canvas
        await pg.click('#btnCanvas'); await pg.evaluate("$('panX').value=400; $('panX').dispatchEvent(new Event('input'))"); await pg.wait_for_timeout(300)
        print('canvas print size:', await pg.evaluate("last.w+'x'+last.h"))
        await pg.locator('#mainStageCard').screenshot(path=f'{OUT}/canvas.png')
        await pg.click('#btnSave'); await pg.wait_for_timeout(200); await pg.locator('#mainStageCard').screenshot(path=f'{OUT}/export.png')
        print('HD size:', await pg.evaluate("(()=>{const h=renderHD(); return h.w+'x'+h.h})()"))
        await pg.click('#btnSave')
        # collage editor
        await pg.evaluate("document.querySelector('#tabCollageCard .tab-toggle').click()"); await pg.click('#btnCutout'); await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#tabCollageCard').scrollIntoView()"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=f'{OUT}/collage.png', full_page=False)
        print('collage editor visible:', await pg.evaluate("!$('cutEditBox').hidden"), await pg.evaluate("$('cutInfo').textContent"))
        # reset
        await pg.evaluate("window.scrollTo(0,0)"); await pg.click('#btnReset'); await pg.click('#btnReset'); await pg.wait_for_timeout(800)
        print('after reset: src', await pg.evaluate("src"), 'open tabs', await pg.evaluate("document.querySelectorAll('.tab-card.open').length"), 'empty art', await pg.evaluate("!$('emptyArt').hidden"))
        print('page errors:', errs or 'none')
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
