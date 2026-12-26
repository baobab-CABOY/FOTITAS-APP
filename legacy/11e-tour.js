/* ===================== V1.9.0 G · GUIDED TOUR, reviewed =====================
   The tour locks the page (no scrolling by hand), puts each part in view itself, uses a demo picture (two simple 3D faces)
   so the looks and mods show something, and follows: connect · live · library · the canvas · print · looks · a mod (Funny Mirror ON) ·
   its ON switch · the families · Mod Store · Roll (cloud) · Community · Profile. */
function tourDemo(){ const W0 = 960, H0 = 720, c = document.createElement('canvas'); c.width = W0; c.height = H0; const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, H0); bg.addColorStop(0, '#f1f1ee'); bg.addColorStop(1, '#bdbdb8'); x.fillStyle = bg; x.fillRect(0, 0, W0, H0);
  const sphere = (cx, cy, r, base) => { const g = x.createRadialGradient(cx - r * .38, cy - r * .42, r * .08, cx, cy, r * 1.05); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, base); g.addColorStop(1, '#1d1d1f'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const person = (cx, cy, r, base, tilt) => { x.save(); x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(cx + r * .15, H0 - 30, r * 1.5, 26, 0, 0, 7); x.fill();
    const g = x.createLinearGradient(cx - r * 1.5, 0, cx + r * 1.5, 0); g.addColorStop(0, '#d8d8d4'); g.addColorStop(.5, base); g.addColorStop(1, '#2a2a2c'); x.fillStyle = g; x.beginPath(); x.ellipse(cx, H0 + r * .35, r * 1.55, r * 1.25, 0, Math.PI, 0); x.fill();
    sphere(cx, cy + r * 1.05, r * .38, base); x.translate(cx, cy); x.rotate(tilt); sphere(0, 0, r, base);
    x.fillStyle = '#111'; [[-.34, -.08], [.3, -.08]].forEach(([ex, ey]) => { x.beginPath(); x.ellipse(ex * r, ey * r, r * .07, r * .1, 0, 0, 7); x.fill(); });
    x.strokeStyle = '#111'; x.lineWidth = r * .05; x.lineCap = 'round'; x.beginPath(); x.arc(0, r * .2, r * .28, .2 * Math.PI, .8 * Math.PI); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-r * .42, -r * .5, r * .16, r * .09, -.6, 0, 7); x.fill(); x.restore(); };
  person(330, 330, 150, '#9a9a96', -.08); person(650, 360, 128, '#6e6e6b', .1);
  return c; }
window.tourDemo = tourDemo;
TOUR.length = 0;
[['#btnConnect', '🔗 Connect', 'Turn the printer on, close its own app, then tap here and pick it in the list. Tap again to disconnect.'],
 ['#btnLive', '🔴 LIVE', 'The camera, with your look on top. While it is on, LIVE becomes 📸: tap it (or the big button) to take the photo.'],
 ['#btnLib', 'Library', 'Or open a photo you already have, with this button.', null, '#btnLib svg'],
 ['#view', '🎞 The canvas', 'What you see here is exactly what prints: black and white dots. The button with two sliders opens zoom, move and size.'],
 ['#btnPrint', '★ Print', 'Sends the canvas to the printer. The Bluetooth button stops everything while it prints.'],
 ['#presetBar', '🎨 Looks', 'Tap a look: the demo picture changes at once. ＋ Save this look keeps your own settings.', 'tabLookCard'],
 ['#tabMirrorBody', '🪞 A mod: Funny Mirror', 'Opening a mod switches it ON. Here Funny Mirror bends the demo picture. Move a slider and watch the canvas.', 'tabMirrorCard'],
 ['#tabMirrorCard > .tab-toggle', '🟢 Still ON', 'Closed, a mod keeps working: the green ON switch says so. Tap the switch to turn it off (your settings stay).', null, null, 'mirrorClosed'],
 ['#tabGrid > .mod-div[data-c="make"]', '📷 MAKE · 🔁 TRANSFORM · 🖼 SHAPE · 🎨 EXPERIENCES', 'MAKE builds a new picture (stickers, banners…). TRANSFORM changes your photo (mirror, sketch…). SHAPE lays it out (sheets, haiku). EXPERIENCES are bigger things (zine, video, kid mode). ROOT = paper, fonts, printers.'],
 ['#modGrid', '🧩 Mod Store', 'Tap a mod to hide it or add it back. Kits switch many at once; ✏ makes your own kit.', 'tabModCard'],
 ['#histList', '🎞 Your Roll', 'Everything you save or print, with all its settings. Signed in, it is also saved in your cloud by itself.'],
 ['#btnCommunity', '🌍 Community', 'See what others print, like it, visit the Museum, get Ideas and Challenges, share your own.'],
 ['#btnAccount', '👤 Profile', 'Your account, language, theme, layout, and this tour again (at the top).']].forEach(s => TOUR.push(s));
{ const _ts = tourStart; tourStart = function(){ const lk = currentLookKey; const r = _ts.apply(this, arguments); TR.demoPrevLook = lk;   /* _ts calls tourStop first: set the demo after it */
    if(!src){ if(stream) try{ stopCam(); }catch(_){} const d = tourDemo(); src = {el: d, w: d.width, h: d.height, mod: 'demo'}; rot = 0; mirror = false; draw(); TR.demo = src; } else TR.demo = null;
    document.body.classList.add('tour-lock'); return r; };
  const _st = tourStop; tourStop = function(){ const r = _st.apply(this, arguments); document.body.classList.remove('tour-lock');
    if(TR.demo){ if(src === TR.demo || (src && src.mod === 'demo')){ src = null; last = null; try{ schedule(); }catch(_){} } TR.demo = null; }
    try{ if(TR.demoPrevLook && currentLookKey !== TR.demoPrevLook) applyLook(TR.demoPrevLook); }catch(_){} return r; };
  tourGo = function(i){
    const o = $('tourOv'); if(!o) return; const back = i < TR.i;
    if(i >= TOUR.length){ tourStop(); log('🎉 Tour done. Tap ? or 👤 to see it again.', 'ok'); return; } if(i < 0) i = 0;
    if(TR.closeMod && !(TOUR[i] && TOUR[i][5] === 'mirrorClosed')){ try{ if(MOD_ON.tabMirrorCard && MOD_ON.tabMirrorCard() && !TR.mirrorWasOn) modOff('tabMirrorCard'); }catch(_){} TR.closeMod = false; }
    const step = TOUR[i];
    if(step[5] === 'mirrorClosed'){ const c = $('tabMirrorCard'); if(c && c.classList.contains('open')){ TR.opened = null; c.querySelector(':scope > .tab-toggle').click(); } TR.closeMod = true; }
    else tourCloseOpened();
    let k = i, el = null;
    while(k >= 0 && k < TOUR.length){ const st = TOUR[k], card = st[3] ? $(st[3]) : null;
      if(card && !card.hidden && !card.classList.contains('open')){ const t = card.querySelector(':scope > .tab-toggle'); if(t){ try{ TR.wasOn = !!(MOD_ON[st[3]] && MOD_ON[st[3]]()); }catch(_){ TR.wasOn = false; } if(st[3] === 'tabMirrorCard') TR.mirrorWasOn = TR.wasOn; t.click(); TR.opened = st[3] === 'tabMirrorCard' ? null : st[3]; if(st[3] === 'tabMirrorCard') TR.mirrorOpen = true; } }
      el = document.querySelector(st[0]); if(el && el.getClientRects().length) break;
      k += back ? -1 : 1; }
    if(k < 0 || k >= TOUR.length){ tourStop(); return; }
    TR.i = k; TR.el = el; TR.body = null;
    const T2 = t => (window.__i18n ? window.__i18n.tr(t) : t), st = TOUR[k], h3 = o.querySelector('h3'); h3.textContent = '';
    if(st[4]){ const ic = document.querySelector(st[4]); if(ic){ const c = ic.cloneNode(true); c.setAttribute('width', 22); c.setAttribute('height', 22); c.style.verticalAlign = '-4px'; c.style.marginRight = '6px'; h3.appendChild(c); } }
    h3.appendChild(document.createTextNode(T2(st[1]))); o.querySelector('.tour-t').textContent = T2(st[2]); o.querySelector('.tour-n').textContent = (k + 1) + ' / ' + TOUR.length;
    o.querySelector('.tour-bar i').style.width = Math.round((k + 1) / TOUR.length * 100) + '%';
    o.querySelector('[data-a="back"]').disabled = k === 0; o.querySelector('[data-a="next"]').textContent = k === TOUR.length - 1 ? T2('Done ✓') : T2('Next →');
    const put = () => { const r = el.getBoundingClientRect(), y = scrollY + r.top - Math.max(70, (innerHeight - Math.min(r.height, innerHeight * .5)) * .3); window.scrollTo({top: Math.max(0, y), behavior: 'instant'}); tourPlace(); };
    put(); [80, 350, 800, 1400].forEach(t => setTimeout(() => { if(TR.i === k && $('tourOv')) put(); }, t)); };
  /* the step that closes Funny Mirror leaves it as it was before the tour */
  const _tc = tourCloseOpened; tourCloseOpened = function(){ const r = _tc.apply(this, arguments); return r; }; }

