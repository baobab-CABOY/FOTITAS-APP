'use strict';
/* ====================== V1.7.3 (Dec 8): Icon library window (Zine Maker, and anywhere else) ====================== */
let iconLibCb = null, iconLibSet = 'all';
function iconLibRender(){
  const q = $('iconLibQ').value.trim().toLowerCase(), g = $('iconLibGrid'); g.innerHTML = '';
  const sets = $('iconLibSets'); sets.innerHTML = ''; ['all', 'cute', 'useful', 'words', 'library'].forEach(k => { const b = pillBtn(k === 'all' ? 'All' : k[0].toUpperCase() + k.slice(1)); b.classList.toggle('active', iconLibSet === k); b.addEventListener('click', () => { iconLibSet = k; iconLibRender(); }); sets.appendChild(b); });
  if(iconLibSet === 'library' && !AL.data){ g.innerHTML = '<p class="bhint">Loading 3,800 drawings…</p>'; alLoad().then(iconLibRender).catch(() => { g.innerHTML = '<p class="bhint">The library needs the app online (GitHub Pages).</p>'; }); return; }
  const keys = iconLibSet === 'all' ? [...STK_SETS.cute, ...STK_SETS.useful, ...STK_SETS.words] : iconLibSet === 'library' ? tbSearch(q, q ? '' : 'Animals', 120) : STK_SETS[iconLibSet] || [];
  keys.forEach(k => { const nm = (STK_ICONS[k] && STK_ICONS[k][0]) || (k[0] === 'w' && typeof STK_WORDS !== 'undefined' ? String(STK_WORDS[+k.slice(1)] || k) : k);
    if(q && !(nm + ' ' + k).toLowerCase().includes(q)) return;
    const b = document.createElement('button'); b.type = 'button'; let c = null; try{ c = stkIconCanvas(k, 96); }catch(_){} if(c){ const t = document.createElement('canvas'); t.width = 48; t.height = 48; t.getContext('2d').drawImage(c, 0, 0, 48, 48); b.appendChild(t); }
    const l = document.createElement('span'); l.textContent = nm; b.appendChild(l); b.addEventListener('click', () => { if(iconLibCb) iconLibCb(k, nm); $('iconLib').hidden = true; }); g.appendChild(b); });
  if(!g.children.length) g.innerHTML = '<p class="bhint">Nothing matches.</p>';
}
function iconLibOpen(cb){ iconLibCb = cb; $('iconLib').hidden = false; $('iconLibQ').value = ''; iconLibRender(); }
$('iconLibQ').addEventListener('input', iconLibRender); $('btnIconLibX').addEventListener('click', () => { $('iconLib').hidden = true; });
$('iconLib').addEventListener('click', e => { if(e.target === $('iconLib')) $('iconLib').hidden = true; });

/* ====================== V1.7.3 (Dec 8) BETA: Art Library — Tabler Icons (MIT), lazy-loaded ====================== */
const AL = {data: null, loading: null, cat: 'Animals', shown: 0, list: []};
const AL_CATS = ['Animals', 'Food', 'Nature', 'Weather', 'Mood', 'Gestures', 'Health', 'Sport', 'Vehicles', 'Buildings', 'Games', 'Zodiac', 'Symbols', 'Shapes', 'Photography', 'Map', 'Arrows', 'Devices', 'E-commerce', 'Media', 'Communication', 'Laundry', 'Design', 'System', 'Electrical', 'Badges', 'Gender', 'Logic'];
async function alLoad(){
  if(AL.data) return AL.data;
  if(!AL.loading) AL.loading = fetch(new URL('assets/tabler-thermal.json', document.baseURI).href).then(r => { if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  try{ const j = await AL.loading; AL.data = Object.entries(j.icons).map(([k, v]) => ({k, c: v[0], t: v[1], n: v[2]})); return AL.data; }
  catch(e){ AL.loading = null; throw e; }
}
function alSvg(it, sw){
  const esc = v => String(v).replace(/[&"<>]/g, c => ({'&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;'}[c]));
  const body = it.n.map(([tag, at]) => '<' + tag + ' ' + Object.entries(at).filter(([a]) => a !== 'key').map(([a, v]) => a + '="' + esc(v) + '"').join(' ') + '/>').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240" fill="none" stroke="#000" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
}
/* Dec 8 evening: the Art Library is no longer a mod; its 3,839 Tabler drawings are the Sticker "📚 Library" set (and in the icon window) */
const TB = {t: 0};
function tbEnsure(it){
  const k = 'tb:' + it.k; if(STK_ICONS[k]) return k;
  const im = new Image(); STK_ICONS[k] = [it.k.replace(/-/g, ' '), (x, size) => { if(im.complete && im.naturalWidth) x.drawImage(im, -size / 2, -size / 2, size, size); }];
  im.onload = () => { clearTimeout(TB.t); TB.t = setTimeout(() => { try{ if(stkSet === 'library') stkRenderPicker(); updateZineLivePreview(); }catch(_){} try{ if(!$('iconLib').hidden) iconLibRender(); }catch(_){} }, 120); };
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(alSvg(it, 2.2)); return k;
}
function tbSearch(q, cat, max){
  const d = AL.data || []; q = (q || '').trim().toLowerCase();
  const l = q ? d.filter(it => (' ' + it.k.replace(/-/g, ' ') + ' ' + it.t + ' ' + it.c).toLowerCase().includes(' ' + q)) : d.filter(it => !cat || it.c === cat);
  return l.slice(0, max || 150).map(tbEnsure);
}
async function tbFilter(){
  const msg = $('stkLibMsg');
  if(!AL.data){ msg.textContent = 'Loading the library (about 1 MB, once)…'; try{ await alLoad(); }catch(e){ msg.textContent = 'Could not load the library: it needs the app online (GitHub Pages).'; STK_SETS.library = []; stkRenderPicker(); return; } }
  if(!$('stkLibCat').options.length) AL_CATS.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = c; $('stkLibCat').appendChild(o); });
  STK_SETS.library = tbSearch($('stkLibQ').value, $('stkLibCat').value, 150);
  msg.textContent = STK_SETS.library.length + ' drawings · Tabler Icons (MIT)';
  if(stkSet === 'library'){ if(!stkMix && !STK_SETS.library.includes(stkIcon) && STK_SETS.library.length) stkIcon = STK_SETS.library[0]; stkRenderPicker(); }
}
STK_SETS.library = STK_SETS.library || [];
{ let t = 0; $('stkLibQ').addEventListener('input', () => { clearTimeout(t); t = setTimeout(tbFilter, 250); }); $('stkLibCat').addEventListener('change', () => { $('stkLibQ').value = ''; tbFilter(); }); }

