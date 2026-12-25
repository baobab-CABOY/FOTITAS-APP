"""Printer auto test, Test prints, Thermocolor, Look Auto, look closer and label margins, in Chrome, with a pretend printer. Run: python3 tests/new_mods.py"""
import os, sys, re, base64
sys.argv = sys.argv[:1]
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'hd_mods.py')).read().replace('\nmain()\n', '\n'))
bad = []
def ok(name, good, more=''):
    print(('OK   ' if good else 'FAIL ') + name, more); good or bad.append(name)
# a colour test photo, made in the page
PHOTO = """async()=>{const c=document.createElement('canvas');c.width=700;c.height=860;const x=c.getContext('2d');x.fillStyle='#7ec8f0';x.fillRect(0,0,700,860);x.fillStyle='#4f9a3a';x.fillRect(0,560,700,300);x.fillStyle='#ffd428';x.beginPath();x.arc(560,140,80,0,7);x.fill();x.fillStyle='#d62f55';x.fillRect(160,600,380,260);x.fillStyle='#e8a27c';x.beginPath();x.ellipse(350,400,150,210,0,0,7);x.fill();src={el:c,w:700,h:860};lastSrcRef=null;draw()}"""
# a "phone photo" of a printed plate: turned, in perspective, warm and uneven light, on a dark table
SNAP = """([m,n])=>{const p=monoToCanvas(m),W=1500,H=2000,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),q=[[170+n*30,140],[1330,190-n*20],[1290-n*25,1840],[210,1800+n*20]],pw=p.width+70,ph=p.height+80,paper=document.createElement('canvas');paper.width=pw;paper.height=ph;const y=paper.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,pw,ph);y.drawImage(p,35,40);
  const M=tcPersp(q,[[0,0],[pw,0],[pw,ph],[0,ph]]),s=y.getImageData(0,0,pw,ph).data,d=x.createImageData(W,H);for(let Y=0;Y<H;Y++)for(let X=0;X<W;X++){const z=M[6]*X+M[7]*Y+1,u=(M[0]*X+M[1]*Y+M[2])/z,v=(M[3]*X+M[4]*Y+M[5])/z,i=(Y*W+X)*4;let g=60+20*Math.sin(Y/9);if(u>=0&&v>=0&&u<pw&&v<ph)g=48+s[((v|0)*pw+(u|0))*4]*.7;g*=1.08-.3*X/W-.15*Y/H;d.data[i]=g;d.data[i+1]=g*.96;d.data[i+2]=g*.86;d.data[i+3]=255}x.putImageData(d,0,0);const o=document.createElement('canvas');o.width=W;o.height=H;const k=o.getContext('2d');k.filter='blur(1.5px)';k.drawImage(c,0,0);return o.toDataURL('image/jpeg',.9)}"""
SAME = "(()=>{let h=7;for(const v of last.mono)h=(h*31+v)%1000000007;return h})()"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome") if os.path.exists("/usr/bin/google-chrome") else p.chromium.launch(); g = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; g.on('pageerror', lambda e: errs.append(e.stack[:300])); g.add_init_script(INIT)
    g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(1800); g.evaluate(SETUP)
    g.evaluate("""()=>{ window.J=[]; doPrint=async m=>{J.push({mono:m.mono,w:m.w,h:m.h,inten:+$('inten').value,feed:$('feed').value,sp:PRINT_TEST.speed,k:PRINT_TEST.k,m110:PRINT_TEST.m110(3),m02x:PRINT_TEST.m02x(4),tail:PRINT_TEST.tail(4)})}; printerReady=()=>true; dev={name:'x',gatt:{connected:true}}; }""")
    ok('without a test the printers get their usual numbers', g.evaluate("PRINT_TEST.m110(3)===3&&PRINT_TEST.m02x(4)===4&&PRINT_TEST.k===1&&PRINT_TEST.tail(4)===4"))
    def run():
        g.evaluate("()=>{J.length=0;$('btnPrint').disabled=false;$('btnPrint').click()}"); g.wait_for_function('PLAN.running===false', timeout=60000); return g.evaluate("J.map(j=>({...j,mono:0,ink:j.mono.reduce((a,b)=>a+b,0)}))")
    g.evaluate(PHOTO); before = g.evaluate(SAME); inten = g.evaluate("$('inten').value"); feed = g.evaluate("$('feed').value")
    # --- auto test
    g.evaluate("openMod('tabAutotestCard')"); g.wait_for_timeout(500); g.evaluate("()=>{set('atWait',0);$('atAll').click();$('atOne').click();AT_TESTS.forEach(t=>{if(t.v)AT.rows[t.k].pick=new Set(t.v)});atShow()}"); J = run(); n = g.evaluate("AT_TESTS.length")
    ok('auto test: every test prints', len(J) >= n and all(j['w'] == 384 and j['ink'] > 200 for j in J), f'{n} tests, {len(J)} prints')
    ok('auto test: five speeds, five intensities, never above the safe limit', [j['sp'] for j in J[:5]] == [1, 2, 3, 4, 5] and min(j['k'] for j in J) >= 1 and [j['m02x'] for j in J[5:10]] == [1, 1, 2, 3, 4] and max(j['inten'] for j in J) <= 178 and max(j['m02x'] for j in J) <= 4)
    ok('auto test: lengths 10, 20, 30, 50 cm', [round((j['h'] - 18) / 80) for j in J[10:14]] == [10, 20, 30, 50])
    ok('auto test: the paper is pushed out only after the last one', [j['tail'] for j in J] == [0] * (len(J) - 1) + [4])
    g.evaluate("set('atCode','soft')"); S = run(); ok('auto test: darkness by dots', S[5]['ink'] < S[7]['ink'] < S[9]['ink'] and S[5]['inten'] == int(inten))
    g.evaluate("()=>{$('atOne').click()}"); ok('auto test: picture tests in one print', len(run()) == 6)
    g.evaluate("()=>{set('atWait',5);J.length=0;$('btnPrint').disabled=false;$('btnPrint').click();setTimeout(()=>masterStop(),400)}"); g.wait_for_timeout(1200); ok('auto test: Stop ends the list', g.evaluate("J.length===1&&!PLAN.running"))
    ok('auto test: settings put back', g.evaluate("[$('inten').value,$('feed').value,PRINT_TEST.k,PRINT_TEST.speed,PRINT_TEST.power]") == [inten, feed, 1, None, None])
    g.evaluate("modOff('tabAutotestCard')"); g.wait_for_timeout(250); ok('auto test: OFF gives the photo back', g.evaluate(SAME) == before)
    # --- test prints
    g.evaluate("openMod('tabTestprintsCard')"); g.wait_for_timeout(500); ok('test prints: 3 × 3', g.evaluate("TP.cells.length") == 9)
    ok('test prints: the middle one is the Look of now', g.evaluate("(()=>{const s=TP.cells[4].set;return s.br==+$('br').value&&s.ct==+$('ct').value})()"))
    for how in ('detail', 'strip', 'whole'):
        g.evaluate("h=>set('tpShow',h)", how); g.wait_for_timeout(200); ok('test prints: ' + how, g.evaluate("TP.cells.length===9&&last.w===384&&last.mono.some(v=>v)&&last.mono.some(v=>!v)"))
    g.evaluate("()=>{set('tpA','mode');set('tpAn',4)}"); g.wait_for_timeout(250); ok('test prints: shaders', g.evaluate("TP.cells.length===12&&new Set(TP.cells.map(c=>c.set.mode)).size===4"))
    g.evaluate("()=>{set('tpA','br');set('tpAn',3)}"); g.wait_for_timeout(250); g.evaluate("()=>{tpPick(8);window.TPW=TP.cells[8].set;$('tpUse').click()}"); g.wait_for_timeout(200)
    ok('test prints: the chosen one becomes the Look', g.evaluate("+$('br').value===TPW.br&&+$('ct').value===TPW.ct&&!src.mod")); g.evaluate("applyLook('natural')")
    # --- thermocolor
    g.evaluate(PHOTO); before = g.evaluate(SAME); g.evaluate("openMod('tabThermocolorCard')"); g.wait_for_timeout(600); g.evaluate("set('tcWait',0)"); J = run(); ok('thermocolor: three black prints', len(J) == 3 and len({j['h'] for j in J}) == 1)
    shots = [base64.b64decode(g.evaluate("a=>(" + SNAP + ")([J[a],a])", i).split(',')[1]) for i in range(3)]; g.evaluate("$('tcFile').dataset.i=0")
    g.set_input_files('#tcFile', [{'name': f'{i}.jpg', 'mimeType': 'image/jpeg', 'buffer': s} for i, s in enumerate(shots)])
    try: g.wait_for_function("TC.back.filter(Boolean).length===3&&$('tcShow').value==='back'", timeout=30000)
    except Exception: pass
    g.wait_for_timeout(600); found = g.evaluate("TC.back.filter(Boolean).length"); ok('thermocolor: the prints are found in the photos', found == 3, str(found))
    if found == 3:
        c = g.evaluate("""()=>{const c=document.createElement('canvas');c.width=70;c.height=86;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src.el,0,0,70,86);return [[6,30],[56,14],[6,74],[35,76],[35,40]].map(([a,b])=>{const d=x.getImageData(a-2,b-2,5,5).data;let r=[0,0,0];for(let i=0;i<100;i+=4)for(let k=0;k<3;k++)r[k]+=d[i+k]/25;return r.map(Math.round)})}""")
        want = [(126, 200, 240), (255, 212, 40), (79, 154, 58), (214, 47, 85), (232, 162, 124)]; far = [max(abs(a - b) for a, b in zip(q, r)) for q, r in zip(c, want)]; ok('thermocolor: the colours come back', max(far) < 70, str(c))
    g.evaluate("()=>{$('tcForget').click();set('tcInks','cmyk')}"); g.wait_for_timeout(500); ok('thermocolor: four inks', len(run()) == 4)
    g.evaluate("modOff('tabThermocolorCard')"); g.wait_for_timeout(300); ok('thermocolor: OFF gives the photo back', g.evaluate(SAME) == before)
    # --- Look Auto, look closer, margins on labels
    r = g.evaluate("""()=>{const G=(a,b)=>Float32Array.from({length:4096},(_,i)=>a+(b-a)*((i*37)%4096)/4095);return [lookAuto(G(5,70),'fs',64),lookAuto(G(180,250),'fs',64),lookAuto(G(0,255),'fs',64)]}"""); ok('Auto: dark up, pale down, a good one nearly alone', r[0]['br'] > 20 and r[1]['br'] < -15 and abs(r[2]['br']) < 6 and abs(r[2]['ct']) < 10)
    g.evaluate("$('lkAuto').click()"); g.evaluate("applyLook('natural')"); g.evaluate("['lkSharp','lkShadow','lkHigh'].forEach(i=>set(i,0))"); g.wait_for_timeout(200)
    a = g.evaluate(SAME); g.evaluate("$('btnAdj').click()"); g.evaluate("$('btnLoupe').click()"); g.wait_for_timeout(200); ok('look closer: bigger on screen, same print', g.evaluate("$('paperSheet').style.transform.includes('scale(2)')&&currentZoom===100") and g.evaluate(SAME) == a); g.evaluate("$('btnLoupe').click()"); ok('look closer: off again', g.evaluate("$('paperSheet').style.transform===''"))
    g.evaluate("()=>{openMod('tabPaperCard');set('lpPaper','40x30')}"); g.wait_for_timeout(400); Q = "(()=>{const m=labelFit({mono:new Uint8Array(384*300).fill(1),w:384,h:300},false);let a=999,b=0,c=999,e=0;for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.mono[y*m.w+x]){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);e=Math.max(e,y)}return [m.w,m.h,b-a+1,e-c+1]})()"
    g.evaluate("()=>{set('tune_lside',4);set('tune_ltop',3)}"); r = g.evaluate(Q); ok('labels: 4 mm side and 3 mm top margins, same label size', r[:2] == [384, 240] and r[2] <= 256 and r[3] <= 192, str(r))
    g.evaluate("()=>{$('labelNudgeY').value=2;$('labelNudgeX').value=-1}"); n2 = g.evaluate(Q); ok('labels: moving goes into the margin, nothing cut', n2 == r, str(n2)); g.evaluate("()=>{$('labelNudgeY').value=$('labelNudgeX').value=0;$('tuneReset').click()}"); full = g.evaluate(Q)
    g.evaluate("()=>{const a=JSON.parse(localStorage.fotitasTune||'{}');a[dev.name]={side:2,top:20};localStorage.fotitasTune=JSON.stringify(a)}"); ok('labels: the margins of the roll do not touch them', g.evaluate(Q) == full, str(full)); g.evaluate("()=>{$('tuneReset').click();set('lpPaper','roll')}")
    # --- on top of other mods: the picture with them, and all of it back on OFF
    for under, name in (("tabMirrorCard", 'Funny Mirror'), ("tabSketchCard", 'Sketch'), ("tabUserModCard", 'DIY')):   # DIY: with Funny Mirror on top
        g.evaluate("()=>modResetAll()"); g.wait_for_timeout(900); g.evaluate(PHOTO); plain = g.evaluate(SAME); g.evaluate("c=>openMod(c)", under); g.wait_for_timeout(700)
        if name == 'DIY': g.evaluate("()=>{umInstall(JSON.stringify({fotitas_mod:1,id:'inv',name:'Inv',controls:[],steps:[{op:'invert'}]}),true); umPick('inv'); umRun(true)}"); g.wait_for_timeout(500); g.evaluate("openMod('tabMirrorCard')")
        g.wait_for_timeout(400); a = g.evaluate("[STK.order().join(),src.mod||'']"); s0 = g.evaluate(SAME)
        for card, mod in (('tabAutotestCard', 'autotest'), ('tabTestprintsCard', 'testprints'), ('tabThermocolorCard', 'thermocolor')):
            g.evaluate("c=>openMod(c)", card); g.wait_for_timeout(700); on = g.evaluate("src.mod"); jobs = g.evaluate("(()=>{for(const f of PLAN.all){const p=f();if(p)return p.jobs.length}return 0})()") if mod != 'testprints' else 1; g.evaluate("c=>modOff(c)", card); g.wait_for_timeout(500)
            ok(f'{mod} on top of {name}: works, and all is back on OFF', on == mod and jobs > 0 and g.evaluate("[STK.order().join(),src.mod||'']") == a and g.evaluate(SAME) == s0, str([on, jobs, a]))
        if s0 == plain: ok(name + ' changed the picture in this check', False)
    # --- Thermocolor with no photo on the stage
    g.evaluate("()=>modResetAll()"); g.wait_for_timeout(900); g.evaluate("()=>{src=null;lastPlainSrc=null;last=null}"); g.evaluate("openMod('tabThermocolorCard')"); g.wait_for_timeout(500); g.evaluate("()=>{$('tcFile').dataset.i=0;set('tcInks','rgb')}"); g.set_input_files('#tcFile', [{'name': f'{i}.jpg', 'mimeType': 'image/jpeg', 'buffer': s} for i, s in enumerate(shots)]); g.wait_for_timeout(6000)
    ok('thermocolor: tomorrow, with no photo on the stage', g.evaluate("TC.back.filter(Boolean).length===3&&src&&src.mod==='thermocolor'"), str(g.evaluate("[TC.back.length,TC.h,src&&src.w,src&&src.h]")))
    # --- a printer that fails stops the list, and says so
    g.evaluate("()=>{modOff('tabThermocolorCard');window.N=0;doPrint=async()=>{N++;return false};openMod('tabAutotestCard');set('atWait',0)}"); g.wait_for_timeout(500); g.evaluate("()=>{$('btnPrint').disabled=false;$('btnPrint').click()}"); g.wait_for_timeout(800); ok('a printer problem stops the list', g.evaluate("N===1&&!PLAN.running&&/^0 /.test($('fotiToast').textContent)"))
    ok('no page errors', not errs, str(errs[:2])); b.close()
print('new mods: all good' if not bad else f'new mods: {len(bad)} FAILED: ' + ', '.join(bad)); sys.exit(1 if bad else 0)
