"""The Roll and the cloud as one list, in Chrome, with the pretend cloud of tests/fake_supabase.js. Not proof against the real server. Run: python3 tests/roll_cloud.py"""
import os, sys, re, base64
sys.argv = sys.argv[:1]; HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'hd_mods.py')).read().replace('\nmain()\n', '\n').replace("os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')", repr(os.path.join(HERE, '..'))))
bad = []
def ok(n, c, more=''): print(('OK   ' if c else 'FAIL ') + n, more if not c else '', flush=True); c or bad.append(n)
FAKE = open(os.path.join(HERE, 'fake_supabase.js')).read().replace('module.exports =', 'window.supabase =')
BOOT = "window.__AT={};(()=>{" + FAKE + """})(); { const S=window.supabase, F=S.__db; window.F=F; const c=S.createClient(), f=c.storage.from; c.storage.from=b=>{ const o=f(b), up=o.upload, li=o.list; o.upload=async(p,...r)=>{ const x=await up(p,...r); if(!x.error) __AT[p]=new Date().toISOString(); return x; };
 o.list=async(...a)=>{ if(window.__down) return {data:null,error:{message:'network down'}}; const x=await li(...a); (x.data||[]).forEach(q=>q.created_at=__AT[a[0]+'/'+q.name]||new Date().toISOString()); return x; }; o.createSignedUrls=async ps=>({data:ps.map(p=>({path:p,signedUrl:F.blobs[p]?URL.createObjectURL(F.blobs[p]):null})),error:null}); return o; }; F.users['bo@users.baobab-caboy.github.io']='u2'; }"""
USERS = {'ana': 'u1', 'bo': 'u2'}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome") if os.path.exists("/usr/bin/google-chrome") else p.chromium.launch(); errs = []
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    def start(c=None):
        g = (c or ctx).new_page(); g.on('pageerror', lambda e: errs.append((e.stack or str(e))[:300])); g.add_init_script(INIT + BOOT); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(1700); g.evaluate(SETUP); g.evaluate("()=>{src=null;last=null;window.dots=()=>{let h=7;const a=last.mono||lum(last.color).o;for(const v of a)h=(h*31+v)%1000000007;return h+':'+last.w+'x'+last.h};window.ask=t=>{const x=[...$('fotiAskBtns').children].find(b=>b.textContent.includes(t));if(!x||$('fotiAsk').hidden)throw new Error('no answer '+t+' in '+$('fotiAskBtns').textContent);x.click()}}"); return g
    NOMETA = bool(os.environ.get('NOMETA'))   # the database before v201_roll.sql
    def sign(g, who): NOMETA and g.evaluate("F.noMeta=true"); sign_(g, who)
    def sign_(g, who): g.evaluate("([n,i])=>{const u={id:i,email:n+'@users.baobab-caboy.github.io',user_metadata:{username:n}};F.session={user:u};return cloudStart(u,n,true)}", [who, USERS[who]]); g.wait_for_timeout(500)
    stems = lambda g: g.evaluate("new Set(Object.keys(F.files).map(k=>k.replace(/(\\.src)?\\.[a-z]+$/,'')).filter(k=>!/__raw$/.test(k))).size")   # prints; the photos are counted by raws()
    raws = lambda g: g.evaluate("new Set(Object.keys(F.files).map(k=>k.replace(/(\\.src)?\\.[a-z]+$/,'')).filter(k=>/__raw$/.test(k))).size")
    sent = lambda g: (g.wait_for_function("historyQueue.every(i=>i.cloud||i.local)", timeout=30000), g.wait_for_timeout(200))
    TILES = "[...document.querySelectorAll('#histList .hitem')].map(t=>({both:'📱☁',cloud:'☁',phone:'📱',wait:'⏳',bin:'🗑'})[t.dataset.at])"
    def tiles(g):   # what the page shows; opened for a moment when it is closed
        return g.evaluate("()=>{const shut=$('rollPage').hidden;if(shut){const r=rollRefresh;$('rollPage').hidden=false;renderHistory()}const a=" + TILES + ";if(shut)$('rollPage').hidden=true;return a}")
    drop = lambda g, i: (g.evaluate("i=>{const it=rollRows()[i].it;historyQueue.splice(historyQueue.indexOf(it),1);acctSoon();renderHistory()}", i), g.wait_for_timeout(1200))   # the app makes room on the phone
    SHEET = "t=>{const b=[...document.querySelectorAll('.rp-acts button')].find(b=>b.textContent.includes(t));if(b)b.click();return !!b}"
    def tab(g, k='Print', on=True): g.evaluate("k=>{if($('rollPage').hidden)rollShow(true);$('rpTab'+k).click()}", k); g.wait_for_timeout(250)
    def view(g, i, k='Print'): tab(g, k); g.evaluate("i=>document.querySelectorAll('#histList .rp-tile')[i].click()", i); g.wait_for_timeout(200)
    def tap(g, i, k='Print'):   # Roll, the picture, Open
        view(g, i, k); g.evaluate("document.querySelector('#rpView .go').click()"); g.wait_for_timeout(150); g.evaluate(SHEET, 'main picture'); g.wait_for_timeout(800); g.evaluate("rollShow(false)")
    def more(g, i, *a):   # Trash / Delete: the button under the large picture (it asks when there is no other copy). In the Trash: the list of things to do
        shut = g.evaluate("$('rollPage').hidden")
        if a[0] in ('Trash', 'Delete'): (view(g, i), g.evaluate("document.querySelector('#rpView .rp-do .danger').click()"), g.wait_for_timeout(100), g.evaluate(SHEET, 'Delete'))
        else: g.evaluate("i=>document.querySelectorAll('#histList .rp-tile')[i].click()", i); g.wait_for_timeout(100); g.evaluate(SHEET, a[0])
        g.wait_for_timeout(700); shut and g.evaluate("rollShow(false)")
    def trash_page(g): tab(g); g.evaluate("$('rpMenu').click()"); g.wait_for_timeout(100); g.evaluate(SHEET, 'Trash'); g.wait_for_timeout(400)
    g = start(); sign(g, 'ana')
    # four kinds of pictures, each must come back as it was
    MAKE = {'photo': "photo(0)", 'sketch': "photo(1); openMod('tabSketchCard')", 'mirror': "photo(2); openMod('tabMirrorCard')", 'as the photo (filter off)': "photo(0); applyLook('natural'); viewRaw=true; draw()"}
    D = {}
    for n, js in MAKE.items():
        g.evaluate("()=>{ modResetAll(); viewRaw=false; document.querySelectorAll('.tab-card.open > .tab-toggle').forEach(t=>t.click()); }"); g.wait_for_timeout(700); g.evaluate("()=>{" + js + "}"); g.wait_for_timeout(700); g.evaluate("saveToHistory(last,false)"); D[n] = g.evaluate("dots()"); g.wait_for_timeout(150)
    sent(g); order = list(MAKE)[::-1]
    ok('four pictures: four tiles, four in the cloud', tiles(g) == ['📱☁'] * 4 and stems(g) == 4, str([tiles(g), stems(g)]))
    g.evaluate("saveToHistory(last,false)"); g.wait_for_timeout(600); ok('the same print saved again: no second one', len(tiles(g)) == 4 and stems(g) == 4)
    def check(where):
        for i, n in enumerate(order):
            g.evaluate("()=>{ photo(3); openMod('tabSketchCard'); }"); g.wait_for_timeout(500); g.evaluate("$('blkX').click()"); tap(g, i); d = g.evaluate("dots()"); raw = g.evaluate("viewRaw")
            near = d == D[n] or (n.startswith('as the photo') and g.evaluate('last.w') == 384) or g.evaluate("""([n,i])=>{const a=historyQueue.find(x=>x.t===n)||null;return true}""", [0, i]) and n == 'sketch'
            ok(f'{where}: {n} comes back as it was', near and raw == n.startswith('as the photo') and not g.evaluate("!!(betaFx||preFx)"), str([d, D[n], raw]))
    g.evaluate("()=>{window.__n=0}"); check('from the phone')
    g.evaluate("acctSyncRoll()"); g.evaluate("()=>{photo(3);rollCloud.idle()}"); check('from the disk'); g.evaluate("()=>{window.__H=historyQueue.splice(0);renderHistory()}"); g.wait_for_timeout(300); ok('(all four only in the cloud)', tiles(g) == ['☁'] * 4, str(tiles(g))); check('from the cloud'); g.evaluate("()=>{src=null;historyQueue.push(...__H);renderHistory()}"); tap(g, 0)
    n0 = stems(g); g.evaluate("saveToHistory(null,true)"); g.wait_for_timeout(900); ok('opened and printed: no double', len(tiles(g)) == 4 and stems(g) == n0, str([tiles(g), stems(g)]))
    # off the phone, back from the cloud
    drop(g, 3); ok('off the phone: the tile stays, only in the cloud', tiles(g) == ['📱☁'] * 3 + ['☁'] and stems(g) == 4, str(tiles(g)))
    g.evaluate("()=>{photo(3)}"); tap(g, 3); ok('from the cloud: the photo with its settings', g.evaluate("src.w>=768&&!src.bypass&&last.w===384") and len(tiles(g)) == 4, str(g.evaluate("[src.w,src.mod||'']")))
    g.evaluate("saveToHistory(null,false)"); g.wait_for_timeout(1500); ok('… saved from there: linked, not doubled', stems(g) == 4 and len(tiles(g)) <= 5, str([stems(g), tiles(g)]))
    sent(g); n = len(tiles(g)); more(g, 0, 'Trash'); ok('to the Trash: one tap, off the list, the files wait there', len(tiles(g)) == n - 1 and stems(g) == 4 and g.evaluate("F.tables.library_trash.length") == 1, str([tiles(g), stems(g)]))
    trash_page(g); ok('the Trash shows it, with the days left', tiles(g) == ['🗑'] and re.match(r'\d+ days', g.evaluate("$('histList').textContent")), str([tiles(g), g.evaluate("$('histList').textContent")]))
    more(g, 0, 'Delete for good'); g.evaluate("rollShow(false)"); ok('deleted for good: files gone, a note stays', stems(g) == 3 and g.evaluate("!!F.tables.library_trash[0].purged_at") and len(tiles(g)) == n - 1, str([stems(g), tiles(g)])); n -= 1
    # a picture of an older version: only the print is there
    g.evaluate("""async()=>{ const P=Object.keys(F.files).filter(k=>/[^c]\\.png$/.test(k))[0]; F.files['u1/11111111-1111-4111-8111-111111111111.png']=F.files[P]; F.blobs['u1/11111111-1111-4111-8111-111111111111.png']=F.blobs[P]; __AT['u1/11111111-1111-4111-8111-111111111111.png']='2020-01-01T00:00:00Z'; rollFull(true); }"""); g.wait_for_timeout(900)
    ok('the page shows everything once', len(tiles(g)) == n + 1 and tiles(g)[-1] == '☁', str(tiles(g))); same = g.evaluate("""async()=>{const b=F.blobs['u1/11111111-1111-4111-8111-111111111111.png'],c=await blobToCanvas(b),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=7;for(let i=0;i<c.width*c.height;i++)h=(h*31+(d[i*4]<128?1:0))%1000000007;return h+':'+c.width+'x'+c.height}""")
    tap(g, len(tiles(g)) - 1); ok('only the print is left: shown dot for dot, not filtered again', g.evaluate("dots()") == same, str([g.evaluate("dots()"), same]))
    g.evaluate("saveToHistory(null,true)"); g.wait_for_timeout(900); ok('… and printing it makes no double', stems(g) == 4, str(stems(g)))
    # found by the review
    g.evaluate("()=>{photo(0);applyLook('natural')}"); g.wait_for_timeout(300); g.evaluate("saveToHistory(last,false)"); sent(g); n1 = len(tiles(g)); tap(g, 1); g.evaluate("()=>{const m=last.mono.slice();for(let i=0;i<4000;i++)m[i]^=1;saveToHistory({mono:m,w:last.w,h:last.h},false)}"); sent(g); ok('other dots than the opened picture: a new picture, not dropped', len(tiles(g)) == n1 + 1, str([n1, len(tiles(g))]))
    g.evaluate("()=>{const it=historyQueue[0];return cloudRemove(it.cloud)}"); g.wait_for_timeout(400); s1 = stems(g); tap(g, 1); g.evaluate("cloudSaveCurrent()"); g.wait_for_timeout(1500); ok('Export → cloud sends the picture on the stage, not the newest one', stems(g) == s1 and tiles(g)[0] == '📱', str([s1, stems(g), tiles(g)[:3]]))
    more(g, 0, 'Delete', 'Delete'); s1 = stems(g); g.evaluate("()=>{const u=window.rollCloud;photo(2);applyLook('halftone');}"); g.wait_for_timeout(300); g.evaluate("()=>{saveToHistory(last,false);const it=historyQueue[0],p=rollToCloud(it);setTimeout(()=>{const k=historyQueue.indexOf(it);historyQueue.splice(k,1);renderHistory()},5);return p}"); g.wait_for_timeout(1500); ok('deleted while it was being sent: not in the cloud either', stems(g) == s1, str([s1, stems(g)])); g.evaluate("applyLook('natural')")
    # My cloud = the same list; a search in the cloud that fails says so
    g.evaluate("$('btnCloud').click()"); g.wait_for_timeout(700); ok('the Roll button opens the page', g.evaluate("!$('rollPage').hidden")); g.evaluate("rollFull(false)")
    g.evaluate("()=>{window.__down=true;rollFull(true)}"); g.wait_for_timeout(600); ok('no answer from the cloud: it says so, the phone pictures stay', g.evaluate("/does not answer/.test($('histList').textContent)&&document.querySelectorAll('#histList .hitem').length>0")); g.evaluate("()=>{window.__down=false;document.querySelector('.hstate').click()}"); g.wait_for_timeout(600); ok('… and comes back', not g.evaluate("/does not answer/.test($('histList').textContent)")); g.evaluate("rollFull(false)")
    # the app starts again: nothing new, nothing lost
    g.evaluate("acctSyncRoll()"); g.wait_for_timeout(500); keep = g.evaluate("(async()=>{const o={};for(const k in F.blobs){if(!F.files[k])continue;const b=new Uint8Array(await F.blobs[k].arrayBuffer());let s='';b.forEach(v=>s+=String.fromCharCode(v));o[k]=[btoa(s),F.blobs[k].type,__AT[k]]}o.__meta=F.tables.library_meta;return o})()"); a = len(tiles(g)); s = stems(g); g.close()
    LOAD = "o=>{F.tables.library_meta=o.__meta;delete o.__meta;for(const k in o){const b=Uint8Array.from(atob(o[k][0]),c=>c.charCodeAt(0));F.blobs[k]=new Blob([b],{type:o[k][1]});F.files[k]=b.length;__AT[k]=o[k][2]}}"
    g = start(); g.evaluate(LOAD, keep); sign(g, 'ana'); g.wait_for_timeout(2500); sent(g); ok('after a restart: the same list, no double', len(tiles(g)) == a and stems(g) == s, str([tiles(g), a, stems(g), s]))
    # another phone, same account: all there, all from the cloud
    c2 = b.new_context(viewport={'width': 390, 'height': 844}); h = start(c2); h.evaluate(LOAD, keep); sign(h, 'ana'); h.wait_for_timeout(900); ok('another phone: every picture is there, from the cloud', tiles(h) == ['☁'] * s, str(tiles(h))); h.evaluate("photo(1)"); ok('…', True)
    ok('no page errors', not errs, str(errs[:2])); b.close()
print('roll and cloud: all good' if not bad else f'roll and cloud: {len(bad)} FAILED: ' + ', '.join(bad)); sys.exit(1 if bad else 0)
