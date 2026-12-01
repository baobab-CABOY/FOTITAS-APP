import asyncio, subprocess, time, os, sys
REPO=os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')
from playwright.async_api import async_playwright
srv = subprocess.Popen(['python3','-m','http.server','8765','-d',REPO], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':760})
        pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(1500)
        print('overlay shown at first visit:', await pg.evaluate("!$('acctOverlay').hidden"))
        
        await pg.fill('#acctName','Tini'); await pg.fill('#acctPass','zine123'); await pg.click('#btnAcctNew'); await pg.wait_for_timeout(1500)
        print('signed in:', await pg.evaluate("ACCT.user && ACCT.user.display"), 'overlay hidden:', await pg.evaluate("$('acctOverlay').hidden"))
        # change settings + add a roll item
        await pg.evaluate("""(()=>{setTheme('kawaii'); $('stylePanel').querySelector('[data-theme=kawaii]').click(); $('br').value=17; $('br').dispatchEvent(new Event('change',{bubbles:true}));
          const c=document.createElement('canvas');c.width=600;c.height=400;const x=c.getContext('2d');x.fillStyle='#444';x.fillRect(0,0,600,400);x.fillStyle='#fff';x.fillRect(100,100,200,200);src={el:c,w:600,h:400};draw();})()""")
        await pg.wait_for_timeout(500)
        await pg.evaluate("saveToHistory(null,false)"); await pg.wait_for_timeout(2500)
        print('roll items:', await pg.evaluate("historyQueue.length"), 'saved:', await pg.evaluate("ACCT.saved.size"))
        await pg.reload(); await pg.wait_for_timeout(3000)
        print('after reload -> user:', await pg.evaluate("ACCT.user && ACCT.user.display"), 'roll:', await pg.evaluate("historyQueue.length"), 'theme:', await pg.evaluate("document.documentElement.dataset.theme"), 'br:', await pg.evaluate("$('br').value"), 'overlay hidden:', await pg.evaluate("$('acctOverlay').hidden"))
        await pg.evaluate("acctShow()"); await pg.wait_for_timeout(200); await pg.click('#btnAcctOut'); await pg.wait_for_timeout(800)
        print('after sign out roll:', await pg.evaluate("historyQueue.length"))
        await pg.fill('#acctName','tini'); await pg.fill('#acctPass','wrong'); await pg.click('#btnAcctIn'); await pg.wait_for_timeout(1000)
        print('wrong pass msg:', await pg.evaluate("$('acctMsg').textContent"))
        await pg.fill('#acctPass','zine123'); await pg.click('#btnAcctIn'); await pg.wait_for_timeout(1500)
        print('re-sign-in roll:', await pg.evaluate("historyQueue.length"), 'user:', await pg.evaluate("ACCT.user && ACCT.user.display"))
        await pg.evaluate("document.documentElement.removeAttribute('data-theme')"); await pg.evaluate("setTheme('zine',true); $('acctOverlay').hidden=true; src=null; last=null; draw && blank()"); await pg.wait_for_timeout(300)
        
        print('errors', errs)
        await b.close()
asyncio.run(main()); srv.terminate()
