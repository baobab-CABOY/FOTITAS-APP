/* V1.8.2 My mods: install .fotitas files, run them on the picture, share them in Community → 🧩 Mods */
const UM = {list: [], cur: null, vals: {}, t: 0};
function umLoad(){ UM.list = []; let raw = []; try{ raw = JSON.parse(localStorage.getItem('fotitasUserMods') || '[]'); }catch(_){}
  raw.forEach(t => { try{ UM.list.push({text: t, mod: UMOD.parse(t)}); }catch(_){} }); }
function umSave(){ try{ localStorage.setItem('fotitasUserMods', JSON.stringify(UM.list.map(x => x.text))); }catch(e){ log('Could not save your mods: ' + errStr(e), 'err'); } }
function umInstall(text, quiet, fromCommunity){
  let m; try{ m = UMOD.parse(text); }catch(e){ log('Mod not installed: ' + (e.umod ? e.message : errStr(e)), 'err'); return null; }
  /* review: a community mod never silently replaces a different mod of yours with the same id: it gets its own id */
  const same = UM.list.find(x => x.mod.id === m.id);
  if(fromCommunity && same && same.text !== text && same.mod.author !== m.author){ try{ const j = JSON.parse(text); j.id = (m.id + '-' + m.author.toLowerCase().replace(/[^a-z0-9]/g, '')).slice(0, 40); text = JSON.stringify(j); }catch(_){} }
  try{ m = UMOD.parse(text); }catch(e){ log('Mod not installed: ' + (e.umod ? e.message : errStr(e)), 'err'); return null; }
  const i = UM.list.findIndex(x => x.mod.id === m.id); if(i >= 0) UM.list[i] = {text, mod: m}; else { if(UM.list.length >= 30){ log('30 mods max: remove one first.', 'err'); return null; } UM.list.push({text, mod: m}); }
  umSave(); umRender(); if(!quiet) log('🧩 ' + m.name + ' installed (by ' + m.author + ').', 'ok'); return m;
}
function umPick(id){ const x = UM.list.find(y => y.mod.id === id); UM.cur = x ? x.mod : null; UM.vals = {}; umRender(); }
function umRun(quiet){
  const m = UM.cur; if(!m) return; const base = genPhoto(); if(!base){ log('Open a photo first, then run the mod.', 'err'); return; }
  let c; try{ c = UMOD.run(m, base, UM.vals); }catch(e){ log(m.name + ': ' + errStr(e), 'err'); return; }
  try{ if(stream) stopCam(); }catch(_){} sidewaysBanner = false; rot = 0; src = {el: c, w: c.width, h: c.height, mod: 'umod:' + m.id}; draw(); try{ updTabDots(); }catch(_){}
  if(!quiet){ scrollToStage(); log('🧩 ' + m.name + ' applied.', 'ok'); }
}
function umRender(){
  const L = $('umList'), C = $('umCtl'), S = $('msMyMods'); if(!L) return;
  [L, S].forEach(box => { if(!box) return; box.innerHTML = ''; if(!UM.list.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'No mods yet: import a .fotitas file, or get one in Community → 🧩 Mods.'; box.appendChild(p); }
    UM.list.forEach(x => { const b = pillBtn(x.mod.icon + ' ' + x.mod.name); b.title = x.mod.desc + ' · by ' + x.mod.author; if(UM.cur && UM.cur.id === x.mod.id) b.classList.add('active');
      b.addEventListener('click', () => { umPick(x.mod.id); if(box === S) chalOpenCard('tabUserModCard'); umRun(false); }); box.appendChild(b); }); });
  C.innerHTML = ''; $('umBtns').hidden = !UM.cur; if(!UM.cur) return;
  const head = document.createElement('p'); head.className = 'bhint'; head.textContent = UM.cur.desc + ' · by ' + UM.cur.author; C.appendChild(head);
  UM.cur.controls.forEach(ct => { const v = UM.vals[ct.id] !== undefined ? UM.vals[ct.id] : ct.value, lab = document.createElement('label'); let inp;
    if(ct.type === 'toggle'){ lab.className = 'chk'; inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!v; lab.appendChild(inp); lab.append(' ' + ct.label); inp.addEventListener('change', () => { UM.vals[ct.id] = inp.checked ? 1 : 0; umLive(); }); }
    else if(ct.type === 'choice'){ lab.className = 'sl'; lab.textContent = ct.label; inp = document.createElement('select'); ct.options.forEach(o => { const op = document.createElement('option'); op.value = String(o); op.textContent = String(o); inp.appendChild(op); }); inp.value = String(v); lab.appendChild(inp);
      inp.addEventListener('change', () => { const o = ct.options.find(z => String(z) === inp.value); UM.vals[ct.id] = o; umLive(); }); }
    else { lab.className = 'sl'; lab.textContent = ct.label + ' '; const bv = document.createElement('b'); bv.textContent = v; lab.appendChild(bv); inp = document.createElement('input'); inp.type = 'range'; inp.min = ct.min; inp.max = ct.max; inp.step = ct.step; inp.value = v; lab.appendChild(inp);
      inp.addEventListener('input', () => { UM.vals[ct.id] = +inp.value; bv.textContent = inp.value; umLive(); }); }
    C.appendChild(lab); });
}
function umLive(){ if(!(src && UM.cur && src.mod === 'umod:' + UM.cur.id)) return; clearTimeout(UM.t); UM.t = setTimeout(() => umRun(true), 120); }
function umImportClick(){ $('fUserMod').click(); }
$('fUserMod').addEventListener('change', async e => { const fs = [...e.target.files]; e.target.value = ''; for(const f of fs){ if(f.size > UMOD.LIM.bytes){ log(f.name + ': too big for a mod (64 KB max).', 'err'); continue; } const m = umInstall(await f.text()); if(m){ umPick(m.id); umRun(false); } } });
['btnUmImport', 'btnMsImport'].forEach(id => $(id).addEventListener('click', umImportClick));
$('btnUmApply').addEventListener('click', () => umRun(false));
$('btnUmOff').addEventListener('click', () => modOff('tabUserModCard'));
armed($('btnUmDel'), 'Remove?', () => { if(!UM.cur) return; UM.list = UM.list.filter(x => x.mod.id !== UM.cur.id); UM.cur = null; umSave(); umRender(); });
$('btnUmExport').addEventListener('click', () => { const x = UM.list.find(y => UM.cur && y.mod.id === UM.cur.id); if(!x) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([x.text], {type: 'application/json'})); a.download = x.mod.id + '.fotitas'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
$('btnUmShare').addEventListener('click', () => umShare());
$('btnMsCommunity').addEventListener('click', () => { commOpen(); $('commTabs').querySelector('[data-g="cmods"]').click(); });
MOD_ON.tabUserModCard = () => !!(src && /^umod:/.test(src.mod || ''));
async function umShare(){
  const x = UM.list.find(y => UM.cur && y.mod.id === UM.cur.id); if(!x) return;
  if(!CLOUD.user){ log('Sign in (👤 → FOTITAS account) to share a mod with the community.', 'err'); return; }
  if(badWords(x.mod.name + ' ' + x.mod.desc)){ log('Please remove the rude words from the mod name or description.', 'err'); return; }
  try{ const sb = await cloud(); sbOk(await sb.from('community_mods').upsert({user_id: CLOUD.user.id, author: (CLOUD.display || x.mod.author).slice(0, 32), mod_id: x.mod.id, name: x.mod.name, icon: x.mod.icon, descr: x.mod.desc, body: x.text}, {onConflict: 'user_id,mod_id'}));   /* review: sharing again updates it */
    log('🌍 ' + x.mod.name + ' shared: it is in Community → 🧩 Mods.', 'ok'); }
  catch(e){ log(noServer(e) ? SERVER_SOON : errStr(e), 'err'); }
}
async function cmodsRender(list){
  const bar = document.createElement('div'); bar.className = 'row cmods-bar'; bar.innerHTML = '<select id="cmSort" aria-label="Sort"><option value="downloads">Most downloaded</option><option value="votes">Most voted</option><option value="new">Newest</option></select><button type="button" class="pill" id="cmImport">📥 Import a file</button>';
  list.appendChild(bar); bar.querySelector('#cmSort').value = UM.sort || 'downloads'; bar.querySelector('#cmSort').addEventListener('change', e => { UM.sort = e.target.value; commRender(); }); bar.querySelector('#cmImport').addEventListener('click', umImportClick);
  const note = document.createElement('p'); note.className = 'bhint'; note.textContent = 'Mods made by people using FOTITAS. A mod can only change the picture: it cannot read your photos, go online or touch the printer.'; list.appendChild(note);
  const box = document.createElement('div'); list.appendChild(box); const tok = COMM.tok;
  try{ const sb = await cloud(), col = {downloads: 'downloads', votes: 'votes', new: 'created_at'}[UM.sort || 'downloads'];
    const rows = sbOk(await sb.from('community_mods').select('id,user_id,author,mod_id,name,icon,descr,downloads,votes,created_at').order(col, {ascending: false}).limit(60)) || [];
    if(tok !== COMM.tok) return;
    const mine = new Set(); if(CLOUD.user && rows.length) (sbOk(await sb.from('community_mod_votes').select('mod_id').eq('user_id', CLOUD.user.id).in('mod_id', rows.map(r => r.id))) || []).forEach(r => mine.add(r.mod_id));
    if(!rows.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'No community mods yet: make one (see the guide) and share it from 🧩 DIY mods.'; box.appendChild(p); }
    rows.forEach(r => { const c = document.createElement('div'); c.className = 'card comm-card cmod-card'; c.innerHTML = '<p class="label"></p><p class="s-b"></p><span class="comm-by"></span><div class="row comm-actions"></div>';
      c.querySelector('.label').textContent = (r.icon || '🧩') + ' ' + r.name; c.querySelector('.s-b').textContent = r.descr || ''; c.querySelector('.comm-by').textContent = 'by ' + r.author + ' · ⬇ ' + r.downloads + ' · ▲ ' + r.votes;
      const act = c.querySelector('.comm-actions'), have = UM.list.some(x => x.mod.id === r.mod_id);
      const dl = pillBtn(have ? '✓ Installed · try' : '⬇ Get'); dl.classList.add('cap-start'); dl.addEventListener('click', async () => {
        try{ const one = sbOk(await sb.from('community_mods').select('body').eq('id', r.id).single()); const m = umInstall(one.body, false, true); if(!m) return; try{ await sb.rpc('community_mod_download', {m: r.id}); }catch(_){}
          umPick(m.id); commClose(); chalOpenCard('tabUserModCard'); umRun(false); }catch(e){ log(errStr(e), 'err'); } });
      const vt = pillBtn(mine.has(r.id) ? '▲ Voted' : '▲ Vote'); vt.addEventListener('click', async () => { if(!CLOUD.user){ log('Sign in to vote.', 'err'); return; }
        try{ if(mine.has(r.id)){ sbOk(await sb.from('community_mod_votes').delete().eq('mod_id', r.id).eq('user_id', CLOUD.user.id)); mine.delete(r.id); vt.textContent = '▲ Vote'; }
          else { sbOk(await sb.from('community_mod_votes').insert({mod_id: r.id, user_id: CLOUD.user.id})); mine.add(r.id); vt.textContent = '▲ Voted'; } }catch(e){ log(errStr(e), 'err'); } });
      act.appendChild(dl); act.appendChild(vt); box.appendChild(c); });
  }catch(e){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = noServer(e) ? SERVER_SOON : 'Could not load the community mods: ' + errStr(e); box.appendChild(p); }
}
umLoad();
if(!UM.list.length) umInstall(UMOD_SAMPLE, true);   /* one example so the card is never empty */
umRender();

