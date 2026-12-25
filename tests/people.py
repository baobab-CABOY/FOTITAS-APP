"""TRANSFORM mods the way a person uses them: real taps on the tiles, the controls, the picture and ON / OFF, in a random order (always the same for a number).
Every mod must become a step, change the picture, pause, come back exactly, and all OFF must give the first picture back.
  python3 tests/people.py 12        twelve sessions
  python3 tests/people.py 1 7 9     only sessions 7 and 9"""
import os,sys,random; HERE=os.path.dirname(os.path.abspath(__file__)); N=int(sys.argv[1]) if len(sys.argv)>1 else 12; RUNS=[int(a) for a in sys.argv[2:]] or range(N); sys.argv=['x']
exec(open(os.path.join(HERE,'hd_mods.py')).read().replace('\nmain()\n','\n').replace("os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')","os.path.join(HERE,'..')"))
C={'mirror':'tabMirrorCard','decoupage':'tabCollageCard','sketch':'tabSketchCard','mask':'tabMaskCard','pixel':'tabPixelCard','diy':'tabUserModCard','doodle':'tabDoodleCard'}
bad=0; done=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome") if os.path.exists("/usr/bin/google-chrome") else p.chromium.launch()
    for run in RUNS:
        R=random.Random(run); g=b.new_page(viewport={'width':390,'height':844}); er=[]; g.on('pageerror',lambda e:er.append((e.stack or str(e))[:300])); g.add_init_script(INIT); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(1600); g.evaluate(SETUP); g.evaluate("()=>{modsOff=[];modsApply();window.st=()=>STK.list.map(s=>s.id+(s.off?'-':'')+':'+(s.out?hash(lum(s.out)):'0')+'<'+(s.inp?hash(lum(s.inp)):'0')).join(' ')+' look '+currentLookKey+' '+$('mode').value+' '+[src.mod,src.w,currentZoom,cropCx,canvasH];window.dots=()=>{let h=7;const a=last.mono||lum(last.color||last.canvas).o;for(const v of a)h=(h*31+v)%1000000007;return h+':'+last.w+'x'+last.h}}"); g.wait_for_timeout(300)
        base=R.random(); 
        if base<.3: g.evaluate("()=>{openMod('tabDexpCard');setDexpSide('A',Pic(1),1800,2400);setDexpSide('B',Pic(3),1800,2400)}"); g.wait_for_timeout(700); g.click('#blkX'); tag='on dexp'
        elif base<.5: g.evaluate("()=>{currentZoom=160;cropCx=.4;cropCy=.45;canvasH=.8;applyZoom();draw()}"); g.wait_for_timeout(300); tag='cropped'
        else: tag='photo'
        photo=g.evaluate('dots()'); order=[]; trail=[tag]; mods=list(C); R.shuffle(mods); mods=mods[:R.randint(3,6)]; pics={}
        def tap(sel):
            g.evaluate("s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),b=$('mainStageCard').getBoundingClientRect().bottom;window.scrollBy({top:r.top-b-60,behavior:'instant'})}",sel); g.wait_for_timeout(120); g.click(sel,timeout=4000)
        def close():
            if g.is_visible('#blkX'): g.click('#blkX'); g.wait_for_timeout(260)
        def order_ok(what):
            global bad
            o=g.evaluate('STK.order()')
            if o!=order: bad+=1; print('FAIL',run,trail,what,'want',order,'got',o); return False
            return True
        for m in mods:
            before=g.evaluate('dots()'); tap(f'#{C[m]} > .tab-toggle .ti'); g.wait_for_timeout(700)
            if m=='mask': 
                r=g.locator('#mfCv').bounding_box(); g.mouse.move(r['x']+r['width']*.3,r['y']+r['height']*.3); g.mouse.down(); [g.mouse.move(r['x']+r['width']*(.3+.05*i),r['y']+r['height']*(.3+.05*i)) for i in range(8)]; g.mouse.up()
            if m=='doodle':
                r=g.locator('#dpStage').bounding_box(); r or print(run,trail,m,'no paper',g.evaluate("[document.body.className,$('betaMod').value,$('tabDoodleCard').className,PX.on,!!stream,document.querySelector('#dpStage')&&$('dpStage').hidden]")); g.mouse.move(r['x']+r['width']*.2,r['y']+r['height']*.2); g.mouse.down(); [g.mouse.move(r['x']+r['width']*(.2+.06*i),r['y']+r['height']*(.25+.04*(i%3))) for i in range(9)]; g.mouse.up()
            if m=='diy': g.click('#umList button')
            g.wait_for_timeout(600); close(); g.wait_for_timeout(300); order.append(m); trail.append(m); after=g.evaluate('dots()')
            if order_ok('after opening') is False: break
            if after==before: bad+=1; print('FAIL',run,trail,'did nothing')
        else:
            full=g.evaluate('dots()'); s0=g.evaluate('st()')
            for m in R.sample(mods,len(mods)):   # pause and resume from the pill: the same picture comes back
                pill=f'#{C[m]} > .tab-toggle .mod-sw'; tap(pill); g.wait_for_timeout(500); off=g.evaluate('dots()'); vis=g.is_visible(pill); txt=g.inner_text(pill+' b')
                # (a brush stroke on an empty white part of a drawing can be invisible: mask is not asked here)
                if off==full and m!='mask': bad+=1; print('FAIL',run,trail,'OFF',m,'changed nothing')
                if not vis or txt!='OFF': bad+=1; print('FAIL',run,'pill gone after OFF',m,vis,txt)
                tap(pill); g.wait_for_timeout(600)
                if g.evaluate('dots()')!=full or g.evaluate('STK.order()')!=order: bad+=1; print('FAIL',run,trail,'ON again',m,'other picture',(print('  was',s0),print('  now',g.evaluate('st()')))[0] or '')
            for m in R.sample(mods,len(mods)): tap(f'#{C[m]} > .tab-toggle .mod-sw'); g.wait_for_timeout(350)
            if g.evaluate('dots()')!=photo: bad+=1; print('FAIL',run,trail,'all OFF is not the start')
            for m in mods: tap(f'#{C[m]} > .tab-toggle .mod-sw'); g.wait_for_timeout(350)
            if g.evaluate('dots()')!=full: bad+=1; print('FAIL',run,trail,'all ON again is another picture')
        if er: bad+=1; print('ERR',run,trail,er[:2])
        print('run',run,trail,flush=True); done+=1; g.close()
    b.close()
print('people test:', len(RUNS), 'sessions,', 'all good' if not bad and done==len(RUNS) else f'{bad} problems')
sys.exit(1 if bad or done!=len(RUNS) else 0)
