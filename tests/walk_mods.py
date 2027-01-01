#!/usr/bin/env python3
"""Walk through every mod like a person: open it, go through each tab, touch every button, slider, menu, tick box and text field, and say which ones do nothing.
Not in CI (about 6 minutes): run it after changing the host, the tabs or a mod.
  python3 tests/walk_mods.py               every mod, phone size
  python3 tests/walk_mods.py mask sketch   some
A control counts as working when the dots, the picture on the stage, the mod's own screen, a message or the log changes. "nothing" is a question, not always a bug."""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
PHOTO = """()=>{ document.querySelectorAll('.ob-ov').forEach(e=>e.remove()); $('acctOverlay').hidden=true; document.body.classList.remove('acct-open'); window.__log=[]; const _l=log; log=function(t,k){ __log.push([k||'',String(t)]); return _l.apply(this,arguments); };
 window.Pic=k=>{ const c=document.createElement('canvas'); c.width=900; c.height=1200; const x=c.getContext('2d'), q=x.createLinearGradient(0,0,900,1200); q.addColorStop(0,'#fff'); q.addColorStop(1,'#333'); x.fillStyle=q; x.fillRect(0,0,900,1200); x.fillStyle='#000'; x.beginPath(); x.arc(250+90*k,500,150,0,7); x.fill(); x.fillStyle='#fff'; x.fillRect(420,700,220,60+30*k); return c; };
 const c=Pic(0); src={el:c,w:900,h:1200}; draw(); saveToHistory(last); window.confirm=()=>true; window.prompt=()=>'x'; window.open=()=>null; HTMLInputElement.prototype.click=(o=>function(){ if(this.type==='file'){ __log.push(['','file picker']); return; } return o.call(this); })(HTMLInputElement.prototype.click); }"""
PREP = {'mural': "addPanoCanvas(Pic(1)); addPanoCanvas(Pic(2)); stitchPanorama(false,true)", 'dexp': "setDexpSide('A',Pic(1),900,1200); setDexpSide('B',Pic(3),900,1200); if($('btnDexpMake'))$('btnDexpMake').click()",
        'stereo': "setStereoSide('L',Pic(1),900,1200); setStereoSide('R',Pic(2),900,1200); if($('btnStereoMake'))$('btnStereoMake').click()", 'story': "ssAddEl(Pic(1)); ssAddEl(Pic(2))", 'diy': "umPick(UM.list[0].mod.id); umRun(true)", 'mask': "$('mfAll').click()", 'fonts': ''}
STATE = """c=>{ const h=a=>{let s=7;for(let i=0;i<a.length;i++)s=(s*31+a[i])%1000000007;return s}, card=$(c), t=[...card.querySelectorAll('*')].filter(e=>!e.children.length||e.classList.length).map(e=>(e.hidden?'h':'')+e.className+(e.children.length?'':e.textContent)).join('|');
 const cv=[...document.querySelectorAll('#'+c+' canvas, #mfCv, #pxCv, #z8Preview canvas')].map(q=>{ try{ return q.width?h(q.getContext('2d').getImageData(0,0,q.width,q.height).data):0; }catch(e){ return 0; } });
 return JSON.stringify([last&&last.mono?h(last.mono)+'x'+last.w+'x'+last.h:0, src?[src.w,src.h,src.mod]:0, h([...t].map(x=>x.charCodeAt(0))), cv, __log.length, document.body.className, document.querySelectorAll('.pb-ov:not([hidden]),dialog[open]').length, currentZoom, rot, mirror]); }"""
LIST = """c=>{ const vis=e=>e.getClientRects().length>0; return [...$(c).querySelectorAll(':scope > .tab-body button, :scope > .tab-body input, :scope > .tab-body select, :scope > .tab-body textarea')].filter(e=>!e.closest('.mk-tabs')&&!e.closest('.qhelp')&&!e.dataset.view&&vis(e)&&e.type!=='file').map(e=>{ if(!e.dataset.w) e.dataset.w='w'+(window.__w=(window.__w||0)+1); return [e.dataset.w, e.tagName==='BUTTON'?'button':e.tagName==='SELECT'?'select':e.tagName==='TEXTAREA'?'text':e.type, e.id||e.textContent.trim().slice(0,28), e.disabled, e.classList.contains('active')]; }); }"""
VIEWS = {'sticker': '#p3Tabs button'}   # a mod with its own row of tabs
SKIP = ('btnUmOnOff', 'btnMfOff', 'mfOff', 'btnUmOff', 'btnUmDel', 'btnUmShare')   # they end the visit
TOUCH = """([w,kind])=>{ const e=document.querySelector('[data-w="'+w+'"]'), f=t=>e.dispatchEvent(new Event(t,{bubbles:true})); if(!e) return 'gone';
 if(kind==='button'||kind==='checkbox'||kind==='radio'){ e.click(); return 1; }
 if(kind==='range'){ const a=+e.min,b=+e.max,v=+e.value; e.value=v>(a+b)/2?a+(b-a)*.2:a+(b-a)*.8; f('input'); f('change'); return 1; }
 if(kind==='select'){ if(e.options.length<2) return 'one choice'; e.selectedIndex=(e.selectedIndex+1)%e.options.length; f('input'); f('change'); return 1; }
 e.value=kind==='number'?'3':(e.value+' ABC').trim(); f('input'); f('change'); return 1; }"""
def main():
    only = sys.argv[1:]; bad = 0
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        def fresh():
            g = b.new_page(viewport={'width': 390, 'height': 844}); g.errs = []
            g.on('pageerror', lambda e: g.errs.append((e.stack or str(e))[:260])); g.on('dialog', lambda d: d.dismiss()); g.add_init_script("localStorage.setItem('fotitasShell','classic');localStorage.setItem('fotitaGuest','1')")
            g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_timeout(1800); g.evaluate(PHOTO); g.wait_for_timeout(500); return g
        g = fresh(); mods = g.evaluate("[...MODHOST.all.map(m=>[m.id,m.card]), ...Object.keys(GEN).map(k=>['gen-'+k,'tab'+k[0].toUpperCase()+k.slice(1)+'GenCard'])]"); g.close()
        for mid, card in mods:
            if only and mid not in only: continue
            g = fresh(); g.evaluate("c=>{ const k=$(c); k.hidden=false; k.classList.remove('mod-hidden'); k.querySelector(':scope > .tab-toggle').click(); }", card); g.wait_for_timeout(700)
            if PREP.get(mid): g.evaluate("()=>{" + PREP[mid] + "}"); g.wait_for_timeout(900)
            if mid in VIEWS: g.evaluate("([c,q])=>{ const k=$(c); k.querySelectorAll(q).forEach((b,i)=>{ b.dataset.tab=b.dataset.tab||'v'+i; b.dataset.view=b.textContent.trim(); }); }", [card, VIEWS[mid]])
            tabs = g.evaluate("([c,q])=>[...$(c).querySelectorAll(q)].map(e=>e.dataset.view)", [card, VIEWS[mid]]) if mid in VIEWS else g.evaluate("c=>[...$(c).querySelectorAll('.mk-tabs [data-tab]')].map(e=>e.dataset.tab)", card) or ['']; n = 0; none = []; errs = []
            for t in tabs:
                go = lambda: t and g.evaluate("([c,t])=>{ const k=$(c); if(!k.classList.contains('open')) k.querySelector(':scope > .tab-toggle').click(); const b=[...k.querySelectorAll('.mk-tabs [data-tab], [data-view]')].find(e=>(e.dataset.view||e.dataset.tab)===t); if(b&&!b.classList.contains('active')) b.click(); }", [card, t])
                go(); g.wait_for_timeout(120); done = set()
                for _ in range(60):
                    todo = [x for x in g.evaluate(LIST, card) if x[0] not in done and x[1]+x[2] not in done and x[2] not in SKIP]
                    if not todo: break
                    w, kind, name, dis, act = todo[0]; done.update((w, kind + name))
                    if dis: continue
                    s0 = g.evaluate(STATE, card); r = g.evaluate(TOUCH, [w, kind])
                    if r != 1: continue
                    n += 1; same = True
                    for _w in range(8):
                        g.wait_for_timeout(130)
                        if g.evaluate(STATE, card) != s0: same = False; break
                    if same and not (kind == 'button' and act): none.append(f'{t}:{name}')
                    g.wait_for_timeout(60); k = g.evaluate("()=>{ document.querySelectorAll('.pb-ov:not([hidden]) .help-x, dialog[open] .help-x').forEach(e=>e.click()); if(typeof commClose==='function'&&document.body.classList.contains('comm-open')) commClose(); return __log.filter(x=>x[0]==='err').map(x=>x[1]); }")
                    new = [x for x in k if x not in errs]; errs += new; go()
            bad += len(g.errs)
            print(f"{'ERR ' if g.errs else 'OK  '} {mid:14s} {n:3d} touched" + (' · nothing: ' + ', '.join(none) if none else '') + (' · said: ' + ' | '.join(x[:110] for x in errs) if errs else '') + (' · PAGE ERRORS ' + ' || '.join(dict.fromkeys(g.errs)) if g.errs else ''), flush=True); g.close()
        b.close()
    print('page errors:', bad); sys.exit(1 if bad else 0)
main()
