import asyncio, subprocess, time, os
from playwright.async_api import async_playwright
REPO=os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')
srv = subprocess.Popen(['python3','-m','http.server','8766','-d',REPO], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
        ctx = await b.new_context(viewport={'width':390,'height':800}, device_scale_factor=2, permissions=['camera'])
        pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        await pg.fill('#acctName','Host'); await pg.fill('#acctPass','party1'); await pg.click('#btnAcctNew'); await pg.wait_for_timeout(1200)
        pass
        # help
        await pg.evaluate("document.querySelector('#tabCollageCard .qhelp').click()"); await pg.wait_for_timeout(200)
        pass; print('help title:', await pg.evaluate("$('helpTitle').textContent"))
        await pg.click('#btnHelpClose')
        # V1.6.0: tab ? is switched in the Profile card (top ? = How FOTITAS works)
        await pg.evaluate("$('prefHelp').checked=false; $('prefHelp').dispatchEvent(new Event('change'))")
        print('help off hides ?:', await pg.evaluate("getComputedStyle(document.querySelector('.qhelp')).display"))
        await pg.evaluate("$('prefHelp').checked=true; $('prefHelp').dispatchEvent(new Event('change'))")
        # collage on synthetic subject
        await pg.evaluate("""(()=>{const c=document.createElement('canvas');c.width=800;c.height=1000;const x=c.getContext('2d');x.fillStyle='#d9e4ec';x.fillRect(0,0,800,1000);
          x.fillStyle='#7a4a2a';x.beginPath();x.arc(400,330,130,0,7);x.fill();x.fillStyle='#2d4f7a';x.beginPath();x.ellipse(400,800,260,300,0,0,7);x.fill();src={el:c,w:800,h:1000};draw();})()""")
        await pg.evaluate("document.querySelector('[data-target=tabCollageBody]').click()"); await pg.wait_for_timeout(100)
        await pg.click('#btnCutout'); await pg.wait_for_timeout(600)
        print('collage:', await pg.evaluate("[src.mod, $('cutInfo').textContent]"))
        await pg.evaluate("$('tabCollageCard').scrollIntoView(); window.scrollTo(0,0)")
        pass
        # community: share art w/ gift, like, report, import
        await pg.click('#btnCommunity'); await pg.wait_for_timeout(300)
        await pg.click('#btnCommShare'); await pg.fill('#commCaption','My cut-out'); await pg.check('#commAllowGift'); await pg.check('#commRules'); await pg.click('#btnCommPost'); await pg.wait_for_timeout(1500)
        print('posts:', await pg.evaluate("document.querySelectorAll('#commList .comm-card').length"))
        await pg.evaluate("[...document.querySelectorAll('#commList .comm-card button')].find(b=>b.textContent.startsWith('♥')).click()"); await pg.wait_for_timeout(600)
        print('likes:', await pg.evaluate("[...document.querySelectorAll('#commList .comm-card button')].find(b=>b.textContent.startsWith('♥')).textContent"))
        n0 = await pg.evaluate("historyQueue.length")
        await pg.evaluate("[...document.querySelectorAll('#commList .comm-card button')].find(b=>b.textContent.includes('Roll')).click()"); await pg.wait_for_timeout(800)
        print('gift import roll', n0, '->', await pg.evaluate("historyQueue.length"))
        pass
        await pg.click('#commTabs [data-g=ideas]'); await pg.wait_for_timeout(200)
        pass
        await pg.evaluate("document.querySelector('.idea-card button').click()"); await pg.wait_for_timeout(500)
        print('1-pager:', await pg.evaluate("[src.w, src.h, $('commPage').hidden]"))
        pass
        # report flow
        await pg.click('#btnCommunity'); await pg.click('#commTabs [data-g=art]'); await pg.wait_for_timeout(400)
        await pg.evaluate("const r=document.querySelector('.comm-report'); r.click(); r.click();"); await pg.wait_for_timeout(600)
        print('after report visible posts:', await pg.evaluate("document.querySelectorAll('#commList .comm-card').length"))
        await pg.click('#btnCommBack')
        # selfomaton with fake camera, no printer
        await pg.evaluate("document.querySelector('[data-target=tabSelfoBody]').click(); $('soNoPrinterOk').checked=true; $('soCount').value=0; $('soCool').value=5; $('soShowResult').checked=false; $('soTitle').value='Tini party'")
        await pg.click('#btnSoReady'); await pg.wait_for_timeout(1500)
        print('kiosk on:', await pg.evaluate("!$('kiosk').hidden"))
        pass
        await pg.click('#btnKGo'); await pg.wait_for_timeout(2500)
        print('kiosk shot:', await pg.evaluate("[src.mod, last && last.w, $('kStatus').textContent]"))
        await pg.evaluate("$('soMode').value='booth3'; $('soGap').value=1"); await pg.wait_for_timeout(5200)
        await pg.click('#btnKGo'); await pg.wait_for_timeout(4500)
        print('booth3:', await pg.evaluate("[src.mod, src.h > src.w]"))
        await pg.click('#btnKExit'); await pg.fill('#kLockPass','nope'); await pg.click('#btnKUnlock'); await pg.wait_for_timeout(800)
        print('wrong pw:', await pg.evaluate("[$('kLockMsg').textContent, !$('kiosk').hidden]"))
        await pg.fill('#kLockPass','party1'); await pg.click('#btnKUnlock'); await pg.wait_for_timeout(800)
        print('exit ok:', await pg.evaluate("$('kiosk').hidden"))
        print('errors', errs); await b.close()
asyncio.run(main()); srv.terminate()
