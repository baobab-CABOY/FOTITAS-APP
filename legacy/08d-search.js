/* ===================== V1.8.2 🔍 SEARCH: type to find a mod, a setting, an idea, a theme or an action ===================== */
const SRCH = {idx: null};
function srchNorm(t){ return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
function srchBuild(){
  const I = [], T = t => (window.__i18n ? window.__i18n.tr(t) : t), add = (kind, name, desc, go, icon) => I.push({kind, name: T(name), desc: T(desc || ''), en: name + ' ' + (desc || ''), go, icon: icon || ''});
  MODS.forEach(m => add('Mod', m.name, m.desc, () => { if(modsOff.includes(m.id)){ modsOff.splice(modsOff.indexOf(m.id), 1); try{ localStorage.setItem('fotitasModsOff', JSON.stringify(modsOff)); }catch(_){} modsApply(); log(m.name + ' added to your mods.', 'ok'); } chalOpenCard(m.id); }, m.icon));
  const adv = $('advConsoleBody'), openAdv = () => { if(adv.hidden) $('btnToggleConsole').click(); };
  const seen = new Set();
  document.querySelectorAll('#advConsoleBody label.sl, #advConsoleBody label.chk, #advConsoleBody label.cute-sw, #acctOverlay .pref-row label, #tabPaperBody label.sl').forEach(l => {
    const tx = (l.childNodes[0] && l.childNodes[0].nodeType === 3 ? l.childNodes[0].nodeValue : l.textContent).trim().replace(/\s+/g, ' ').slice(0, 70); if(!tx || seen.has(tx)) return; seen.add(tx);
    const inAdv = !!l.closest('#advConsoleBody'), inPaper = !!l.closest('#tabPaperBody');
    add('Setting', tx, inAdv ? 'Advanced & Debug' : inPaper ? 'Paper & labels' : 'Profile', () => { if(inAdv){ openAdv(); } else if(inPaper){ chalOpenCard('tabPaperCard'); } else { acctShow(); } setTimeout(() => { l.scrollIntoView({block: 'center'}); l.classList.add('flash-card'); setTimeout(() => l.classList.remove('flash-card'), 3200); }, 250); }, '⚙️'); });
  (typeof IDEAS !== 'undefined' ? IDEAS : []).forEach((it, i) => add('Idea', it.t, it.s, () => { commOpen(); $('commTabs').querySelector('[data-g="ideas"]').click(); setTimeout(() => { const c = document.querySelectorAll('#commList .idea-card')[i]; if(c){ c.hidden = false; c.scrollIntoView({block: 'center'}); c.classList.add('flash-card'); } }, 400); }, '💡'));
  document.querySelectorAll('#stylePanel [data-theme]').forEach(b => add('Theme', b.textContent.trim(), 'theme', () => { try{ setTheme(b.dataset.theme); }catch(_){ b.click(); } }, '🎨'));
  [['Connect the printer', 'Bluetooth', () => $('btnConnect').click(), '🔗'], ['Live camera', 'camera', () => $('btnLive').click(), '🔴'], ['Open a photo', 'library gallery picture', () => $('btnLib').click(), '🖼'],
   ['My roll', 'saved pictures history', () => chalGo('roll'), '🎞'], ['Community', 'share likes museum', () => commOpen(), '🌍'], ['Museum', 'slideshow full screen', () => { commOpen(); $('commTabs').querySelector('[data-g="museum"]').click(); }, '🏛'],
   ['Challenges', 'daily challenge', () => { commOpen(); $('commTabs').querySelector('[data-g="chal"]').click(); }, '🎯'], ['Roll', 'my pictures raw prints saved cloud', () => $('btnCloud').click(), '🎞'], ['Profile & settings', 'account language theme layout', () => acctShow(), '👤'],
   ['Advanced & Debug', 'log printer model heat memory', () => { if($('advConsoleBody').hidden) $('btnToggleConsole').click(); $('btnToggleConsole').scrollIntoView({block: 'start'}); }, '⚙️'], ['Mod store', 'add remove mods kits', () => chalOpenCard('tabModCard'), '🧩'],
   ['Photobooth', 'slit scan time camera crazy', () => pbOpen(), '🌀'], ['Record a video', '15 s live movie', () => chalOpenCard('tabVideoCard'), '⏺'], ['Welcome tour', 'onboarding intro help', () => obShow(true), '👋'],
   ['Guided tour', 'help tutorial how to learn start', () => tourStart(), '👣'],
   ['Stop everything', 'emergency stop', () => { try{ panicStop(); }catch(_){} }, '⏹']].forEach(([n, d, f, ic]) => add('Action', n, d, f, ic));
  I.forEach(o => o.key = srchNorm(o.name + ' ' + o.desc + ' ' + o.en)); return I;
}
function srchRender(){
  const q = srchNorm($('searchQ').value), box = $('searchRes'); box.innerHTML = ''; if(!SRCH.idx) SRCH.idx = srchBuild();
  const words = q.split(' ').filter(Boolean);
  let res = !words.length ? SRCH.idx.filter(o => o.kind === 'Action') : SRCH.idx.map(o => { let sc = 0; for(const w of words){ const i = o.key.indexOf(w); if(i < 0) return null; sc += (srchNorm(o.name).startsWith(w) ? 5 : 0) + (srchNorm(o.name).includes(w) ? 3 : 1); } return [sc + (o.kind === 'Mod' ? 2 : o.kind === 'Action' ? 1 : 0), o]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  res.slice(0, 40).forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'search-hit'; b.innerHTML = '<span class="sh-ic"></span><span class="sh-t"><b></b><small></small></span><i class="sh-k"></i>';
    b.querySelector('.sh-ic').textContent = o.icon; b.querySelector('b').textContent = o.name; b.querySelector('small').textContent = o.desc; b.querySelector('.sh-k').textContent = (window.__i18n ? window.__i18n.tr(o.kind) : o.kind);
    b.addEventListener('click', () => { srchClose(); setTimeout(o.go, 60); }); box.appendChild(b); });
  if(!res.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = (window.__i18n ? window.__i18n.tr('Nothing found. Try another word.') : 'Nothing found. Try another word.'); box.appendChild(p); }
}
function srchOpen(){ SRCH.idx = null; $('searchOverlay').hidden = false; $('searchQ').value = ''; srchRender(); setTimeout(() => $('searchQ').focus(), 50); }
function srchClose(){ $('searchOverlay').hidden = true; }
$('btnSearch').addEventListener('click', srchOpen); $('btnSearchClose').addEventListener('click', srchClose);
$('searchQ').addEventListener('input', srchRender);
$('searchQ').addEventListener('keydown', e => { if(e.key === 'Enter'){ const h = $('searchRes').querySelector('.search-hit'); if(h) h.click(); } if(e.key === 'Escape') srchClose(); });
$('searchOverlay').addEventListener('click', e => { if(e.target === $('searchOverlay')) srchClose(); });
document.addEventListener('keydown', e => { if((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); srchOpen(); } });


/* V1.8.2 Museum: Basic (a good-looking default, 4 settings) / Advanced (everything) */
{ const P = $('museumPanel'), bar = document.createElement('div'); bar.className = 'row mus-mode'; bar.innerHTML = '<button type="button" class="pill" data-m="basic">✨ Basic</button><button type="button" class="pill" data-m="adv">🛠 Advanced</button>';
  const mini = $('musMini'); mini.after(bar);
  const ADV = ['musOrder', 'musOrient', 'musFit', 'musBW', 'musInfo', 'musClkType', 'musLcdCol', 'musClkBack', 'musHide', 'musTags', 'musTagsHint', 'musBgFile'];
  const rowOf = id => { const e = $(id); if(!e) return null; return e.closest('label') || e; };
  const setM = m => { let v = m; try{ localStorage.setItem('fotitasMusMode', v); }catch(_){} bar.querySelectorAll('.pill').forEach(b => b.classList.toggle('active', b.dataset.m === v));
    ADV.forEach(id => { const r = rowOf(id); if(r) r.classList.toggle('mus-hidden', v === 'basic'); });
    P.querySelectorAll('#musHide, #musTags').forEach(e => { const lab = e.previousElementSibling; if(lab && lab.classList.contains('label')) lab.classList.toggle('mus-hidden', v === 'basic'); });
    if(v === 'basic' && $('musClock').checked) $('musClkRow').hidden = true; else $('musClkRow').hidden = !$('musClock').checked; };
  bar.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if(b) setM(b.dataset.m); });
  let m0 = 'basic'; try{ m0 = localStorage.getItem('fotitasMusMode') || 'basic'; }catch(_){}
  setM(m0); $('musLcdCol').addEventListener('change', () => { try{ musPreviewStart(); }catch(_){} }); }


