/* ===================== Dec 9 new mods: Banner, Useful, Fonts, Paper & labels, First print =====================
   All five render a canvas and hand it to the stage as src {mod: 'banner' | 'useful' | 'label' | 'fonts'}: the Look,
   the print pipeline and the ON switch (MOD_ON) work for them like for every other mod. */

const $d = id => document.getElementById(id);
const FONT_LIST = [['mono', 'Mono'], ['implabel', 'Impact Label (real)'], ['implabelrev', 'Impact Label reversed (real)'], ['typewriter', 'Typewriter (worn, real)'], ['courier', 'Typewriter (clean)'], ['cutive', 'Typewriter (old office)'], ['dynamo', 'Dymo label (embossed)'], ['zmarker', 'Zine marker'], ['scrawl', 'Zine scrawl'], ['scribble', 'Zine handwriting'], ['bangers', 'Zine comic'], ['graffiti', 'Graffiti'], ['glitch', 'Glitch'], ['impact', 'Impact'], ['sans', 'Clean sans'], ['avenir', 'Avenir'], ['futura', 'Futura'], ['round', 'Rounded'], ['serif', 'Serif'], ['georgia', 'Serif italic'], ['didot', 'Didot'], ['copper', 'Copperplate'], ['rockwell', 'Rockwell'],
  ['marker', 'Marker'], ['hand', 'Handwritten'], ['note', 'Noteworthy'], ['script', 'Script'], ['chalk', 'Chalkboard'], ['comic', 'Comic'], ['party', 'Party'], ['papyrus', 'Papyrus'], ['stencil', 'Stencil'], ['steno', 'Stenographer (OCR)'], ['symbols', 'Symbols']];
let FONT_ON = null; try{ FONT_ON = JSON.parse(localStorage.getItem('fotitasFontsOn') || 'null'); }catch(_){}
/* V1.8.2: a curated set by default (owner: switch off the boring ones and the look-alikes); the new real fonts join saved lists once */
{ const NEW = ['typewriter', 'courier', 'cutive', 'dynamo', 'zmarker', 'scrawl', 'scribble', 'bangers', 'graffiti', 'glitch'];
  let done = false; try{ done = localStorage.getItem('fotitasFonts182') === '1'; }catch(_){}
  if(!done){ if(!FONT_ON) FONT_ON = ['mono', ...NEW, 'impact', 'sans', 'serif', 'script', 'stencil', 'symbols']; else NEW.forEach(k => { if(!FONT_ON.includes(k)) FONT_ON.push(k); });
    try{ localStorage.setItem('fotitasFontsOn', JSON.stringify(FONT_ON)); localStorage.setItem('fotitasFonts182', '1'); }catch(_){} } }
if(document.fonts && document.fonts.load) setTimeout(() => { Promise.all(['FT Impact Label', 'FT Impact Label Reversed', 'FT Special Elite', 'FT Courier Prime', 'FT Cutive Mono', 'FT Permanent Marker', 'FT Rock Salt', 'FT Bangers', 'FT Rubik Glitch', 'FT Sedgwick', 'FT Reenie Beanie'].map(f => document.fonts.load('20px "' + f + '"').catch(() => {})).concat(document.fonts.load('700 20px "FT Saira XC"').catch(() => {}))).then(() => { try{ if(src) draw(); }catch(_){} }); }, 500);
{ let d4 = false; try{ d4 = localStorage.getItem('fotitasFonts184') === '1'; }catch(_){} if(!d4 && FONT_ON){ ['implabel', 'implabelrev'].forEach(k => { if(!FONT_ON.includes(k)) FONT_ON.push(k); }); try{ localStorage.setItem('fotitasFontsOn', JSON.stringify(FONT_ON)); localStorage.setItem('fotitasFonts184', '1'); }catch(_){} } }
const fontActive = k => !FONT_ON || FONT_ON.includes(k) || k === 'mono';
window.fontFam9 = k => { const t = LBL_FONTS[k]; return t ? t.replace(/^.*\{s\}px\s*/, '') : ''; };
const FONT_SELECTS = ['lblFont', 'frameFont', 'bnFont', 'unFont', 'ppFont', 'fnGlobal', 'z8Font', 'hkFont'];
const fontCss = (key, px, boldOverride) => { const f = (LBL_FONTS[key] || LBL_FONTS.mono).replace('{s}', Math.max(4, Math.round(px))); return boldOverride && !/bold/.test(f) ? 'bold ' + f : f; };
function toStage(c, mod){
  try{ if(stream) stopCam(); }catch(_){}
  sidewaysBanner = false; rot = 0; mirror = false;
  src = {el: c, w: c.width, h: c.height, mod}; draw(); try{ updTabDots(); }catch(_){}
}
/* V1.8.4: rebuilding the Sticker font list made Chrome scroll the page down (owner report); keep the page where it is */
const keepScroll = fn => { const y = window.scrollY; fn(); const t0 = Date.now(); const back = () => { if(Math.abs(window.scrollY - y) > 2) window.scrollTo({top: y, behavior: 'instant'}); if(Date.now() - t0 < 700) requestAnimationFrame(back); }; requestAnimationFrame(back); };
const fontOpts = sel => keepScroll(() => fontOpts0(sel));
const fontOpts0 = sel => { const s = $d(sel); if(!s) return; const cur = s.value; s.innerHTML = ''; [...FONTS_MINE.map(f => [f.key, '★ ' + f.name]), ...FONT_LIST].filter(([k]) => fontActive(k) || k === cur).forEach(([k, n]) => { const o = document.createElement('option'); o.value = k; o.textContent = n; s.appendChild(o); }); s.value = [...s.options].some(o => o.value === cur) ? cur : (FONT_GLOBAL || 'mono'); };

/* ---------------- FONTS: one font for every mod, your own .ttf / .otf ---------------- */
let FONTS_MINE = [], FONT_GLOBAL = '';
try{ FONT_GLOBAL = localStorage.getItem('fotitasFont') || ''; }catch(_){}
const fdb = () => new Promise((res, rej) => { const r = indexedDB.open('fotitasFonts', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function fdbAll(){ try{ const db = await fdb(); return await new Promise(res => { const out = [], q = db.transaction('f').objectStore('f').openCursor(); q.onsuccess = () => { const c = q.result; if(c){ out.push(c.value); c.continue(); } else res(out); }; q.onerror = () => res(out); }); }catch(_){ return []; } }
async function fdbPut(v){ try{ const db = await fdb(); await new Promise(res => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(v, v.key); t.oncomplete = res; t.onerror = res; }); }catch(_){} }
async function fdbDel(k){ try{ const db = await fdb(); await new Promise(res => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').delete(k); t.oncomplete = res; t.onerror = res; }); }catch(_){} }
async function fontAdd(rec){
  const fam = 'FotiUser_' + rec.key.replace(/\W/g, '');
  const ff = new FontFace(fam, rec.buf); await ff.load(); document.fonts.add(ff);
  LBL_FONTS[rec.key] = '{s}px "' + fam + '",sans-serif';
  if(!FONTS_MINE.some(f => f.key === rec.key)) FONTS_MINE.push({key: rec.key, name: rec.name});
}
function fnPreview(){ hdDraw(fnPreview0); }
function fnPreview0(){
  if(!$d('tabFontCard') || !$d('tabFontCard').classList.contains('open')) return;
  const k = $d('fnGlobal').value, t = $d('fnSample').value || 'Be bold, italicize!', c = document.createElement('canvas'); c.width = W; const x = c.getContext('2d');
  let s = 64; for(; s > 12; s -= 2){ x.font = fontCss(k, s); if(wrapCanvasText(x, t, W - 32).length * s * 1.2 <= 260) break; }
  const lines = wrapCanvasText(x, t, W - 32); c.height = Math.max(120, Math.round(lines.length * s * 1.25 + 60)); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#000'; x.font = fontCss(k, s); x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, W / 2, 30 + s * .6 + i * s * 1.25)); x.font = '11px "Space Mono",monospace'; x.fillText(($d('fnGlobal').selectedOptions[0] || {}).textContent || k, W / 2, c.height - 14);
  toStage(c, 'fonts');
}
function fontsRefresh(){
  FONT_SELECTS.forEach(fontOpts);
  const A = $d('fnAll'); if(A){ A.innerHTML = ''; [...FONTS_MINE.map(f => [f.key, '★ ' + f.name]), ...FONT_LIST].forEach(([k, n]) => { const r = document.createElement('label'); r.className = 'fn-item'; r.innerHTML = '<span></span><span class="cute-sw"><input type="checkbox"><i></i></span>'; r.firstChild.textContent = n; r.firstChild.style.font = fontCss(k, 18); const cb = r.querySelector('input'); cb.checked = fontActive(k); cb.disabled = k === 'mono';
    cb.addEventListener('change', () => { const all = [...FONT_LIST, ...FONTS_MINE.map(f => [f.key])].map(a => a[0]); FONT_ON = (FONT_ON || all).filter(x => x !== k); if(cb.checked) FONT_ON.push(k); try{ localStorage.setItem('fotitasFontsOn', JSON.stringify(FONT_ON)); }catch(_){} FONT_SELECTS.forEach(fontOpts); }); A.appendChild(r); }); }
  const l = $d('fnMine'); if(!l) return; l.innerHTML = '';
  FONTS_MINE.forEach(f => { const r = document.createElement('div'); r.className = 'fn-item'; r.innerHTML = '<span></span><button type="button" class="pill" title="Remove">✕</button>'; r.firstChild.textContent = f.name; r.firstChild.style.font = fontCss(f.key, 18);
    r.lastChild.addEventListener('click', async () => { await fdbDel(f.key); FONTS_MINE = FONTS_MINE.filter(x => x !== f); delete LBL_FONTS[f.key]; if(FONT_GLOBAL === f.key) fontGlobalSet('mono'); fontsRefresh(); }); l.appendChild(r); });
  $d('fnNone').hidden = FONTS_MINE.length > 0;
}
function fontGlobalSet(k){
  FONT_GLOBAL = k; try{ localStorage.setItem('fotitasFont', k); }catch(_){}
  ['lblFont', 'frameFont', 'bnFont', 'unFont', 'ppFont', 'fnGlobal', 'z8Font'].forEach(id => { const s = $d(id); if(s && [...s.options].some(o => o.value === k)){ s.value = k; s.dispatchEvent(new Event('change', {bubbles: true})); } });
}
function fontTestPage(){ hdDraw(fontTestPage0); }
function fontTestPage0(){
  const all = [...FONT_LIST, ...FONTS_MINE.map(f => [f.key, f.name])].filter(([k]) => fontActive(k)), rowH = 58, c = document.createElement('canvas'); c.width = W; c.height = 40 + all.length * rowH + 20;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#000'; x.textBaseline = 'top';
  x.font = 'bold 18px "Space Mono",monospace'; x.fillText('FONT TEST · ' + new Date().toISOString().slice(0, 10), 10, 10);
  all.forEach(([k, n], i) => { const y = 40 + i * rowH; x.fillRect(10, y - 4, W - 20, 1); x.font = '11px "Space Mono",monospace'; x.fillText(n + (k === FONT_GLOBAL ? '  ★ used everywhere' : ''), 10, y);
    x.font = fontCss(k, 26); x.fillText(($d('fnSample').value || 'Aa Bb Gg 123 !? ♥').slice(0, 60), 10, y + 16, W - 20); });   /* V1.8.2: your own words */
  toStage(c, 'fonts');
}

