/* ===================== V1.8.3 GUIDED TOUR: a spotlight on each part of the app, with a bubble that says what it does ===================== */
/* V1.8.4 guided tour: a bubble next to each part; for the mods it OPENS them (and closes them again) so you see how they work.
   Entry: [element, title, text, card to open (optional)]. Started after the first SNAP, from ? (About), the profile, Search and First print. */
const TOUR = [
  ['#btnConnect', '🔗 Connect', 'Tap here, then pick your printer in the list. Turn the printer on first, and close its own app.'],
  ['#btnLive', '🔴 LIVE', 'The camera, with your look and effects on top. Tap the big button again to take the picture.'],
  ['#btnLib', '🖼 Library', 'Or open a photo you already have.'],
  ['#view', '🎞 The stage', 'What you see here is exactly what prints: black and white dots. Pinch or use the side sliders to zoom and move.'],
  ['#btnPrint', '★ Print', 'Sends the picture to the printer. Long pictures print in one go; the ■ button stops everything.'],
  ['#tabLookBody', '🎨 Look', 'How the dots are made: contrast, brightness and the dither style. Try a few: it changes everything.', 'tabLookCard'],
  ['#tabFrameBody', '🖼 Frame', 'Add a frame, a date stamp or a caption around your picture.', 'tabFrameCard'],
  ['#tabGrid', '🧩 Mods', 'Each tile is a mod. Tap one to open it. ✕ closes it and it keeps working; the ON button on its tile switches it off.'],
  ['#tabZineBody', '🏷 A mod, open', 'This is the Sticker mod, open. Every mod works like this: choose, move the sliders, watch the stage, print.', 'tabZineCard'],
  ['#tabModBody', '🧩 Mod Store', 'Add or hide mods, install a kit, or make your own kit so the app shows only what you use.', 'tabModCard'],
  ['#histList', '🗂 Your Roll', 'Everything you saved or printed. Tap one to get it back exactly as it was.'],
  ['#btnCommunity', '🌍 Community', 'See what others print, like it, visit the Museum, get Ideas and Challenges, and share your own mods.'],
  ['#btnSearch', '🔍 Search', 'Type any word to find a mod, a setting or an idea.'],
  ['#btnAccount', '👤 Profile', 'Your account, language, theme, how the mods are laid out, and this tour again.'],
  ['#btnMasterStop', '■ Stop', 'Stops a print, the camera or anything running, right away.']
];
const TR = {i: 0, el: null, opened: null};
function tourCloseOpened(){ const id = TR.opened; TR.opened = null; if(!id) return; const c = $(id); if(c && c.classList.contains('open')){ const t = c.querySelector(':scope > .tab-toggle'); if(t) t.click(); }
  try{ if(!TR.wasOn && MOD_ON[id] && MOD_ON[id]()) modOff(id); }catch(_){} }   /* the tour only shows a mod: it leaves it OFF if it was OFF */
function tourStop(){ tourCloseOpened(); const o = $('tourOv'); if(o) o.remove(); document.removeEventListener('keydown', tourKey, true); }
function tourKey(e){ if(e.key === 'Escape') tourStop(); else if(e.key === 'ArrowRight') tourGo(TR.i + 1); else if(e.key === 'ArrowLeft') tourGo(TR.i - 1); }
function tourStart(){ $('aboutOverlay').hidden = true; ['acctOverlay', 'helpOverlay', 'searchOverlay', 'commPage', 'cloudPage'].forEach(id => { if($(id)) $(id).hidden = true; }); document.body.classList.remove('comm-open');
  try{ localStorage.removeItem('fotitasTourNext'); if($('prefTourNext')) $('prefTourNext').checked = false; }catch(_){}
  tourStop(); const o = document.createElement('div'); o.id = 'tourOv'; o.className = 'tour-ov';
  o.innerHTML = '<div class="tour-spot"></div><div class="tour-bub" role="dialog" aria-live="polite"><p class="tour-n"></p><h3></h3><p class="tour-t"></p><div class="tour-bar"><i></i></div><div class="row tour-btns"><button type="button" class="pill" data-a="skip">Skip</button><button type="button" class="pill" data-a="back">← Back</button><button type="button" class="pill cap-start" data-a="next">Next →</button></div></div>';
  document.body.appendChild(o); o.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if(!b) return; const a = b.dataset.a; if(a === 'skip') tourStop(); else tourGo(TR.i + (a === 'next' ? 1 : -1)); });
  document.addEventListener('keydown', tourKey, true); tourGo(0); }
function tourGo(i){
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t), o = $('tourOv'); if(!o) return;
  const back = i < TR.i;
  if(i >= TOUR.length){ tourStop(); log('🎉 Tour done. Tap ? any time to see it again.', 'ok'); return; } if(i < 0) i = 0;
  tourCloseOpened();
  let k = i, el = null;
  while(k >= 0 && k < TOUR.length){ const card = TOUR[k][3] ? $(TOUR[k][3]) : null;
    if(card && !card.hidden && !card.classList.contains('open')){ const t = card.querySelector(':scope > .tab-toggle'); if(t){ try{ TR.wasOn = !!(MOD_ON[TOUR[k][3]] && MOD_ON[TOUR[k][3]]()); }catch(_){ TR.wasOn = false; } t.click(); TR.opened = TOUR[k][3]; } }
    el = document.querySelector(TOUR[k][0]); if(el && el.offsetParent !== null && el.getClientRects().length) break;
    tourCloseOpened(); k += back ? -1 : 1; }
  if(k < 0 || k >= TOUR.length){ tourStop(); return; }
  TR.i = k; TR.el = TR.opened ? ($(TR.opened).querySelector(':scope > .tab-toggle') || el) : el; TR.body = TR.opened ? el : null;
  (TR.body || TR.el).scrollIntoView({block: TR.body ? 'start' : 'center', behavior: 'smooth'});
  const [, h, t] = TOUR[k]; o.querySelector('h3').textContent = T(h); o.querySelector('.tour-t').textContent = T(t); o.querySelector('.tour-n').textContent = (k + 1) + ' / ' + TOUR.length;
  o.querySelector('.tour-bar i').style.width = Math.round((k + 1) / TOUR.length * 100) + '%';
  o.querySelector('[data-a="back"]').disabled = k === 0; o.querySelector('[data-a="next"]').textContent = k === TOUR.length - 1 ? T('Done ✓') : T('Next →');
  setTimeout(tourPlace, 420);
}
function tourPlace(){ const o = $('tourOv'); if(!o || !TR.el) return; const p = 8, sp = o.querySelector('.tour-spot'), bub = o.querySelector('.tour-bub');
  let r = TR.el.getBoundingClientRect();
  if(TR.body){ const b = TR.body.getBoundingClientRect(); r = {left: Math.min(r.left, b.left), top: Math.min(r.top, b.top), right: Math.max(r.right, b.right), bottom: Math.max(r.bottom, b.bottom)}; r.width = r.right - r.left; r.height = r.bottom - r.top; }
  const hh = Math.min(r.height, innerHeight * .55);
  Object.assign(sp.style, {left: (r.left - p) + 'px', top: (r.top - p) + 'px', width: (r.width + 2 * p) + 'px', height: (hh + 2 * p) + 'px'});
  const bw = Math.min(330, innerWidth - 24); bub.style.width = bw + 'px';
  const side = innerWidth >= 900 && (r.left + r.width + 20 + bw < innerWidth || r.left - 20 - bw > 0);   /* wide screens: next to it */
  if(side){ const right = r.left + r.width + 20 + bw < innerWidth; bub.style.left = (right ? r.left + r.width + 20 : r.left - 20 - bw) + 'px'; bub.style.top = Math.max(12, Math.min(innerHeight - bub.offsetHeight - 12, r.top)) + 'px'; bub.classList.remove('up'); return; }
  const below = r.top + hh + 14 + bub.offsetHeight < innerHeight;
  bub.style.left = Math.max(12, Math.min(innerWidth - bw - 12, r.left + r.width / 2 - bw / 2)) + 'px';
  bub.style.top = below ? (r.top + hh + 14) + 'px' : Math.max(12, r.top - 14 - bub.offsetHeight) + 'px';
  if(!below && r.top - 14 - bub.offsetHeight < 12) bub.style.top = Math.max(12, innerHeight - bub.offsetHeight - 12) + 'px';   /* tall part: bubble at the bottom of the screen */
  bub.classList.toggle('up', !below); }
addEventListener('resize', () => tourPlace()); addEventListener('scroll', () => { if($('tourOv')) tourPlace(); }, {passive: true});
$('btnTourGo').addEventListener('click', tourStart);
if($('btnProfTour')) $('btnProfTour').addEventListener('click', tourStart);
if($('prefTourNext')){ try{ $('prefTourNext').checked = localStorage.getItem('fotitasTourNext') === '1'; }catch(_){} $('prefTourNext').addEventListener('change', e => { try{ e.target.checked ? localStorage.setItem('fotitasTourNext', '1') : localStorage.removeItem('fotitasTourNext'); }catch(_){} }); }
{ let want = false; try{ want = localStorage.getItem('fotitasTourNext') === '1'; }catch(_){}   /* "show the tour at the next start" */
  if(want) (function w(n){ if(document.querySelector('.ob-ov, #acctOverlay:not([hidden]), #fotiAsk:not([hidden])') && n < 60) return setTimeout(() => w(n + 1), 1000); tourStart(); })(0); }
{ const _pc = pbClose; pbClose = function(){ const r = _pc.apply(this, arguments); let t = false; try{ t = localStorage.getItem('fotitasTourAfterSnap') === '1'; localStorage.removeItem('fotitasTourAfterSnap'); }catch(_){} if(t) setTimeout(tourStart, 700); return r; }; }


