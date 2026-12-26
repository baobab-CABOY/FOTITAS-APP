/* ===================== V1.8.4 🎨 MY SKIN: your own look (ROOT mod) =====================
   A skin = a base theme + overrides (CSS variables on <html>, one generated <style id="skinStyle">). Pictures are kept small (≤ 1280 px JPEG).
   Stored in localStorage "fotitasSkin" (current) and "fotitasSkins" (up to 6 saved). Export / import as .json. */
const SKIN_KEYS = ['base', 'bg', 'card', 'fg', 'line', 'acc', 'bgImg', 'bgFit', 'bgOp', 'tex', 'texImg', 'texOp', 'rad', 'sh', 'bw', 'font', 'tile', 'icon'];
let SKIN = {}; try{ SKIN = JSON.parse(localStorage.getItem('fotitasSkin') || '{}') || {}; }catch(_){ SKIN = {}; }
try{ SKIN = skinClean(SKIN); }catch(_){ SKIN = {}; }
const SKIN_TEX = {grain: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
  dots: 'radial-gradient(#000 1px, transparent 1.6px) 0 0/10px 10px', grid: 'linear-gradient(#0003 1px, transparent 1px) 0 0/16px 16px, linear-gradient(90deg, #0003 1px, transparent 1px) 0 0/16px 16px',
  lines: 'repeating-linear-gradient(0deg, #0003 0 1px, transparent 1px 22px)', scan: 'repeating-linear-gradient(0deg, #0004 0 1px, transparent 1px 3px)'};
function skinSmall(file, max){ return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .82)); }; im.onerror = () => rej(new Error('not an image')); im.src = u; }); }
/* review: an imported skin keeps only known keys with values from our own lists (no remote images, no CSS tricks) */
function skinClean(o){ const sk = {}, opt = id => [...$(id).options].map(x => x.value), themes = [...document.querySelectorAll('#stylePanel button[data-theme]')].map(b => b.dataset.theme);
  const num = (v, a, b) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : undefined;
  ['bg', 'card', 'fg', 'line', 'acc'].forEach(k => { if(typeof o[k] === 'string' && /^#[0-9a-f]{3,8}$/i.test(o[k])) sk[k] = o[k]; });
  if(themes.includes(o.base)) sk.base = o.base;
  [['bgFit', 'skBgFit'], ['tex', 'skTex'], ['rad', 'skRad'], ['sh', 'skSh'], ['bw', 'skBw'], ['font', 'skFont'], ['tile', 'skTile']].forEach(([k, id]) => { if(o[k] != null && opt(id).includes(String(o[k]))) sk[k] = String(o[k]); });
  [['bgOp', 10, 100], ['texOp', 5, 80], ['icon', 70, 160]].forEach(([k, a, b]) => { const v = num(o[k], a, b); if(v !== undefined && o[k] != null) sk[k] = v; });
  ['bgImg', 'texImg'].forEach(k => { const v = o[k]; if(typeof v === 'string' && v.length < 3e6 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) sk[k] = v; });
  return sk; }
function skinApply(){
  const R = document.documentElement, S = SKIN;
  if(S.base){ try{ setTheme(S.base, true); }catch(_){} }
  [['--bg', S.bg], ['--card', S.card], ['--fg', S.fg], ['--line', S.line], ['--accent', S.acc]].forEach(([k, v]) => { if(v) R.style.setProperty(k, v); else R.style.removeProperty(k); });
  let css = '';
  if(S.bgImg){ const fit = S.bgFit || 'cover', op = (S.bgOp || 100) / 100;
    css += 'body{background-image:linear-gradient(rgba(255,255,255,' + (1 - op).toFixed(2) + '),rgba(255,255,255,' + (1 - op).toFixed(2) + ')),url(' + S.bgImg + ')!important;background-attachment:fixed!important;' + (fit === 'tile' ? 'background-size:auto,320px!important;background-repeat:repeat!important;' : fit === 'top' ? 'background-size:auto,100% auto!important;background-repeat:no-repeat!important;background-position:top center!important;' : 'background-size:auto,cover!important;background-position:center!important;') + '}'; }
  const tex = S.tex === 'mine' && S.texImg ? 'url(' + S.texImg + ')' : (Object.prototype.hasOwnProperty.call(SKIN_TEX, S.tex) ? SKIN_TEX[S.tex] : '');
  R.classList.toggle('skin-tex', !!tex); if(tex){ R.style.setProperty('--skTex', tex); R.style.setProperty('--skTexOp', ((S.texOp || 25) / 100).toFixed(2)); }
  const btn = '.pill,button.pill,.tab-toggle,.zinester-print,.icon-only,.card,.comm-card';
  if(S.rad !== undefined && S.rad !== ''){ css += S.rad === 'blob' ? btn + '{border-radius:22px 8px 18px 10px / 10px 18px 8px 22px!important}' : btn + '{border-radius:' + (+S.rad) + 'px!important}'; }
  if(S.sh){ css += btn + '{box-shadow:' + ({none: 'none', hard: '3px 3px 0 var(--line)', soft: '0 4px 14px rgba(0,0,0,.18)', glow: '0 0 0 2px var(--accent),0 0 14px var(--accent)'}[S.sh]) + '!important}'; }
  if(S.bw !== undefined && S.bw !== ''){ css += btn + '{border-width:' + (+S.bw) + 'px!important}'; }
  if(S.font){ css += 'body,button,input,select,textarea{font-family:' + S.font + '!important}'; }
  if(S.tile === 'filled') css += '#tabGrid>.tab-card>.tab-toggle{background:color-mix(in srgb,var(--accent) 22%,var(--card))!important}';
  if(S.tile === 'sticker') css += '#tabGrid>.tab-card:not(.open)>.tab-toggle{transform:rotate(-1.5deg)}#tabGrid>.tab-card:nth-child(even):not(.open)>.tab-toggle{transform:rotate(1.8deg)}#tabGrid>.tab-card>.tab-toggle{box-shadow:3px 3px 0 var(--line)!important;border-width:3px!important}';
  if(S.tile === 'glass') css += '#tabGrid>.tab-card>.tab-toggle{background:color-mix(in srgb,var(--card) 55%,transparent)!important;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}';
  if(S.tile === 'flat') css += '#tabGrid>.tab-card>.tab-toggle{box-shadow:none!important;border-left-width:2px!important}';
  if(S.icon && +S.icon !== 100) css += '#tabGrid>.tab-card>.tab-toggle .ti{font-size:' + (+S.icon / 100 * 1.3).toFixed(2) + 'em!important}#tabGrid>.tab-card>.tab-toggle .ti svg{transform:scale(' + (+S.icon / 100).toFixed(2) + ')}';
  let st = $('skinStyle'); if(!st){ st = document.createElement('style'); st.id = 'skinStyle'; document.head.appendChild(st); } st.textContent = css;
  try{ localStorage.setItem('fotitasSkin', JSON.stringify(SKIN)); }catch(e){ log('My skin: this device is out of space (try a smaller picture).', 'err'); }
}
function skinUI(){
  const sel = $('skBase'); if(!sel.options.length){ document.querySelectorAll('#stylePanel button[data-theme]').forEach(b => { const o = document.createElement('option'); o.value = b.dataset.theme; o.textContent = b.textContent.trim(); sel.appendChild(o); }); }
  let cur = 'zine'; try{ cur = localStorage.getItem('fotitasTheme') || 'zine'; }catch(_){} sel.value = SKIN.base || cur;
  const cs = getComputedStyle(document.documentElement), hex = v => { v = (v || '').trim(); if(/^#[0-9a-f]{6}$/i.test(v)) return v; if(/^#[0-9a-f]{3}$/i.test(v)) return '#' + [...v.slice(1)].map(c => c + c).join(''); const m = v.match(/\d+/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('') : '#000000'; };
  [['skBg', '--bg'], ['skCard', '--card'], ['skFg', '--fg'], ['skLine', '--line'], ['skAcc', '--accent']].forEach(([id, k]) => { $(id).value = hex(cs.getPropertyValue(k)); });
  $('skBgFit').value = SKIN.bgFit || 'cover'; $('skBgOp').value = SKIN.bgOp || 100; $('skBgOpV').textContent = $('skBgOp').value + '%'; $('skTex').value = SKIN.tex || 'none'; $('skTexOp').value = SKIN.texOp || 25; $('skTexOpV').textContent = $('skTexOp').value + '%';
  ['rad', 'sh', 'bw', 'font', 'tile'].forEach(k => { const e = $('sk' + k[0].toUpperCase() + k.slice(1)); if(e) e.value = SKIN[k] || ''; }); $('skIcon').value = SKIN.icon || 100; $('skIconV').textContent = $('skIcon').value + '%';
  skinSavedRender();
}
function skinSavedRender(){ const box = $('skSaved'); box.innerHTML = ''; let L = []; try{ L = JSON.parse(localStorage.getItem('fotitasSkins') || '[]') || []; }catch(_){}
  L.forEach((k, i) => { const w = document.createElement('span'); w.className = 'kit-pill'; const a = pillBtn(k.name || 'Skin ' + (i + 1)); a.addEventListener('click', () => { SKIN = Object.assign({}, k.skin); skinApply(); skinUI(); log('🎨 Skin: ' + (k.name || ''), 'ok'); });
    const x = pillBtn('✕'); x.addEventListener('click', () => { L.splice(i, 1); try{ localStorage.setItem('fotitasSkins', JSON.stringify(L)); }catch(_){} skinSavedRender(); }); w.append(a, x); box.appendChild(w); }); }
$('skBase').addEventListener('change', () => { SKIN = {base: $('skBase').value}; skinApply(); skinUI(); });   /* a new base starts clean */
[['skBg', 'bg'], ['skCard', 'card'], ['skFg', 'fg'], ['skLine', 'line'], ['skAcc', 'acc']].forEach(([id, k]) => $(id).addEventListener('input', () => { SKIN[k] = $(id).value; skinApply(); }));
[['skRad', 'rad'], ['skSh', 'sh'], ['skBw', 'bw'], ['skFont', 'font'], ['skTile', 'tile'], ['skBgFit', 'bgFit'], ['skTex', 'tex']].forEach(([id, k]) => $(id).addEventListener('change', () => { SKIN[k] = $(id).value; if(k === 'tex' && SKIN.tex === 'mine' && !SKIN.texImg){ $('skFile').dataset.for = 'tex'; $('skFile').click(); } skinApply(); }));
[['skBgOp', 'bgOp', '%'], ['skTexOp', 'texOp', '%'], ['skIcon', 'icon', '%']].forEach(([id, k, u]) => $(id).addEventListener('input', () => { SKIN[k] = +$(id).value; $(id + 'V').textContent = $(id).value + u; skinApply(); }));
$('skBgPick').addEventListener('click', () => { $('skFile').dataset.for = 'bg'; $('skFile').click(); });
$('skTexPick').addEventListener('click', () => { $('skFile').dataset.for = 'tex'; $('skFile').click(); });
$('skBgNone').addEventListener('click', () => { delete SKIN.bgImg; skinApply(); });
$('skFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if(!f) return; try{ const forTex = $('skFile').dataset.for === 'tex', d = await skinSmall(f, forTex ? 512 : 1280);
    if(forTex){ SKIN.texImg = d; SKIN.tex = 'mine'; $('skTex').value = 'mine'; } else SKIN.bgImg = d; skinApply(); }catch(err){ log('My skin: ' + errStr(err), 'err'); } });
$('skSave').addEventListener('click', () => { let L = []; try{ L = JSON.parse(localStorage.getItem('fotitasSkins') || '[]') || []; }catch(_){} const name = ($('skName').value || '').trim() || ('Skin ' + (L.length + 1));
  L = L.filter(k => k.name !== name); L.unshift({name, skin: Object.assign({}, SKIN)}); L = L.slice(0, 6); try{ localStorage.setItem('fotitasSkins', JSON.stringify(L)); log('🎨 Skin saved: ' + name, 'ok'); }catch(_){ log('My skin: this device is out of space (use smaller pictures).', 'err'); } skinSavedRender(); });
$('skExport').addEventListener('click', () => { const b = new Blob([JSON.stringify({magic: 'FOTITAS-SKIN', version: 1, name: ($('skName').value || 'my skin'), skin: SKIN})], {type: 'application/json'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'fotitas-skin.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
$('skImport').addEventListener('click', () => $('skJson').click());
$('skJson').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if(!f) return; try{ const o = JSON.parse(await f.text()); if(o.magic !== 'FOTITAS-SKIN' || typeof o.skin !== 'object') throw new Error('not a FOTITAS skin');
    const sk = skinClean(o.skin);
    SKIN = sk; skinApply(); skinUI(); log('🎨 Skin imported: ' + (o.name || ''), 'ok'); }catch(err){ log('My skin: ' + errStr(err), 'err'); } });
$('skReset').addEventListener('click', () => { const b = SKIN.base; SKIN = b ? {base: b} : {}; skinApply(); skinUI(); });
document.querySelector('#tabSkinCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if($('tabSkinCard').classList.contains('open')) skinUI(); }, 40));
$('stylePanel').addEventListener('click', e => { if(e.target.closest('button[data-theme]') && Object.keys(SKIN).length){ SKIN = {}; skinApply(); } }, true);   /* picking a plain theme in the profile drops the skin */
if(Object.keys(SKIN).length) skinApply();

