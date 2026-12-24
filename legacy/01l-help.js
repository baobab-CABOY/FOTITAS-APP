'use strict';
/* ====================== V1.4.0: help, Community, Collage, Selfomaton ====================== */

/* ---------- Help: a faded "?" beside each module name; the top-bar ? turns them on / off ---------- */
const HSVG = inner => '<svg viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="1.5" width="197" height="107" rx="6" fill="#fffdf6" stroke-width="1.5"/>' + inner + '</svg>';
const HELP = {
  tabBoothCard: {t: 'Photomaton', what: 'A photo booth: timed shots, booth strips of 3 or 4, and a slow "scan" photo where moving people stretch and bend.',
    pic: HSVG('<rect x="80" y="8" width="40" height="94"/><rect x="86" y="14" width="28" height="22"/><rect x="86" y="42" width="28" height="22"/><rect x="86" y="70" width="28" height="22"/><circle cx="100" cy="23" r="5"/><circle cx="100" cy="51" r="5"/><circle cx="100" cy="79" r="5"/>'),
    ideas: ['Strip ×4 with friends: same pose, four moods.', 'Scan mode: move your head during the scan for a melting face.', 'Glue strips in a zine as a party diary.']},
  tabPosterCard: {t: 'Poster Strip', what: 'Splits one image into 2 to 10 strips so you can print a poster wider than the paper and tape the strips side by side.',
    pic: HSVG('<rect x="30" y="14" width="34" height="82"/><rect x="70" y="14" width="34" height="82"/><rect x="110" y="14" width="34" height="82"/><path d="M40 70c20-40 60-40 90 0" /><circle cx="87" cy="40" r="10"/><path d="M158 30l12-8M158 80l12 8" />'),
    ideas: ['Print a 5-strip portrait and hang it on a door.', 'SD mode gives big chunky pixels: great for posters.', 'Each guest prints one strip of a giant group photo.']},
  tabWizCard: {t: 'First print', what: 'Step by step: turn the printer on, find it, print a test card, check it. Use it with a new printer.', pic: HSVG('<circle cx="100" cy="60" r="40"/>'), ideas: ['Setting up a friend\'s printer.']},
};
Object.assign(HELP, modHelp());
let helpOn = true; try{ helpOn = localStorage.getItem('fotitaHelp') !== 'off'; }catch(_){}
function helpApply(){
  document.body.classList.toggle('help-off', !helpOn);
  if($('prefHelp')) $('prefHelp').checked = helpOn;
}
function helpOpen(id){
  const h = HELP[id]; if(!h) return;
  $('helpTitle').textContent = h.t; $('helpPic').innerHTML = h.pic; $('helpWhat').textContent = h.what;
  $('helpIdeas').innerHTML = ''; h.ideas.forEach(t => { const li = document.createElement('li'); li.textContent = t; $('helpIdeas').appendChild(li); });
  $('helpOverlay').hidden = false;
}
Object.keys(HELP).forEach(id => {
  const card = $(id), tg = card && card.querySelector(':scope > .tab-toggle, :scope > .poster-head > .tab-toggle');
  if(!tg) return;
  const q = document.createElement('span'); q.className = 'qhelp'; q.textContent = '?'; q.setAttribute('role', 'button'); q.setAttribute('aria-label', 'What is '+HELP[id].t+'?');
  q.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); helpOpen(id); });
  /* V1.8.3: the ? lives inside the open mod, top left (owner), not next to the icon */
  const body = card.querySelector(':scope > .tab-body'); if(body && card.closest('#tabGrid, #lfGrid')){ q.classList.add('qin'); body.prepend(q); } else { const chev = tg.querySelector('.chev'); chev.after(q); }
});
/* V1.6.0: the top ? opens "How FOTITAS works" (+ Reset); the per-tab ? are switched on / off in the Profile card */
/* ====================== Dec 8 evening: Printer protocol lab (Advanced & Debug) ======================
   Your own printer profile: which Bluetooth service / characteristic to write to, and the bytes around the picture.
   Templates are hex with tokens: {wb} = bytes per row (2 bytes, little-endian), {wb8} = 1 byte, {rows} = rows in this block (LE16), {rows8}, {row} = row number (LE16), {h} = image height (LE16).
   Everything here is unverified until a real print works; Dry run shows the bytes without sending them. */
const PL_KEY = 'fotitasPrinterProfiles';
const PL_TEMPLATES = {
  escpos: {name: 'My ESC/POS printer', namePrefix: '', service: '000018f0-0000-1000-8000-00805f9b34fb', writeChar: '00002af1-0000-1000-8000-00805f9b34fb', notifyChar: '', widthPx: 384,
    chunk: 120, delayMs: 20, mode: 'band', bandRows: 24, init: '1b40', bandHeader: '1d763000{wb}{rows}', rowPrefix: '', rowSuffix: '', footer: '1b6403', lsbFirst: false, invert: false, note: ''},
  catRow: {name: 'My cat printer (row by row)', namePrefix: '', service: '0000ae30-0000-1000-8000-00805f9b34fb', writeChar: '0000ae01-0000-1000-8000-00805f9b34fb', notifyChar: '0000ae02-0000-1000-8000-00805f9b34fb', widthPx: 384,
    chunk: 120, delayMs: 8, mode: 'row', bandRows: 1, init: '', bandHeader: '', rowPrefix: '', rowSuffix: '', footer: '', lsbFirst: true, invert: false, note: 'Cat printers wrap every row in a 51 78 … CRC packet: this simple template does not compute CRC yet (unverified).'}
};
function plAll(){ try{ return JSON.parse(localStorage.getItem(PL_KEY) || '{}') || {}; }catch(_){ return {}; } }
function plSaveAll(o){ try{ localStorage.setItem(PL_KEY, JSON.stringify(o)); }catch(_){} }
function plActive(){ let id = ''; try{ id = localStorage.getItem('fotitasPrinterProfile') || ''; }catch(_){} return plAll()[id] || null; }
const PL_FIELDS = ['name', 'namePrefix', 'service', 'writeChar', 'notifyChar', 'widthPx', 'chunk', 'delayMs', 'mode', 'bandRows', 'init', 'bandHeader', 'rowPrefix', 'rowSuffix', 'footer', 'lsbFirst', 'invert', 'note'];
function plRead(){ const o = {}; PL_FIELDS.forEach(k => { const e = $('pl_' + k); if(!e) return; o[k] = e.type === 'checkbox' ? e.checked : e.type === 'number' ? +e.value : e.value.trim(); }); return o; }
function plWrite(o){ PL_FIELDS.forEach(k => { const e = $('pl_' + k); if(!e || o[k] == null) return; if(e.type === 'checkbox') e.checked = !!o[k]; else e.value = o[k]; }); }
function plHex(t, vars){
  const s = String(t || '').replace(/0x/gi, '').replace(/\{(\w+)\}/g, (_, k) => { const v = vars[k.replace(/8$/, '')] | 0; return /8$/.test(k) ? (v & 255).toString(16).padStart(2, '0') : ((v & 255).toString(16).padStart(2, '0') + ((v >> 8) & 255).toString(16).padStart(2, '0')); }).replace(/[^0-9a-f]/gi, '');
  if(s.length % 2) throw new Error('hex with an odd number of digits: ' + t);
  const o = new Uint8Array(s.length / 2); for(let i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16); return o;
}
function plCheck(o){
  const errs = [], uuid = /^[0-9a-f]{4}$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if(!o.name) errs.push('a name'); if(!uuid.test(o.service)) errs.push('a service UUID'); if(!uuid.test(o.writeChar)) errs.push('a write characteristic UUID');
  if(o.notifyChar && !uuid.test(o.notifyChar)) errs.push('a valid notify UUID (or empty)');
  if(!(o.widthPx >= 8 && o.widthPx <= 832 && o.widthPx % 8 === 0)) errs.push('a width that is a multiple of 8 (384 for 58 mm)');
  try{ ['init', 'bandHeader', 'rowPrefix', 'rowSuffix', 'footer'].forEach(k => plHex(o[k], {wb: 48, rows: 24, row: 0, h: 100})); }catch(e){ errs.push(errStr(e)); }
  return errs;
}
const plU = u => u.length === 4 ? '0000' + u.toLowerCase() + '-0000-1000-8000-00805f9b34fb' : u.toLowerCase();
REG.custom = {name: 'My printer profile (unverified)', widthPx: 384, get listen(){ const p = plActive(); return p && p.notifyChar ? [[plU(p.service), plU(p.notifyChar)]] : []; },
  find: () => { const p = plActive(); return p ? getC(plU(p.service), plU(p.writeChar)) : null; },
  rx(b){ log('  custom RX: ' + hex(b), 'rx'); },
  async print(mono, w0, h0, jobId){
    const p = plActive(); if(!p) throw new Error('No printer profile chosen (Advanced & Debug → Printer protocol lab).');
    const c = REG.custom.find(), f = regFit(regRot(mono), w0, h0, p.widthPx || 384), {m, w, h} = f, wb = w >> 3, sz = Math.max(20, p.chunk || 120), dl = Math.max(0, p.delayMs | 0);
    log('Custom profile "' + p.name + '": ' + w + ' × ' + h + ', ' + (p.mode === 'row' ? 'row by row' : 'blocks of ' + (p.bandRows || 24) + ' rows') + ' (unverified)');
    const pack = (y0, rows) => { const b = regPack(m, w, y0, rows, !!p.lsbFirst); if(p.invert) for(let i = 0; i < b.length; i++) b[i] ^= 255; return b; };
    const init = plHex(p.init, {wb, h}); if(init.length) await regChunks(c, init, sz, dl, 'init', jobId);
    if(p.mode === 'row'){
      await regBands(m, w, h, jobId, async (y0, rows) => { for(let y = y0; y < y0 + rows && !regStop(jobId); y++){
        const pre = plHex(p.rowPrefix, {wb, rows: 1, row: y, h}), suf = plHex(p.rowSuffix, {wb, rows: 1, row: y, h}), body = pack(y, 1), all = new Uint8Array(pre.length + body.length + suf.length);
        all.set(pre); all.set(body, pre.length); all.set(suf, pre.length + body.length); await regChunks(c, all, sz, dl, 'row', jobId); } });
    } else {
      const br = Math.max(1, Math.min(255, p.bandRows || 24));
      await regBands(m, w, h, jobId, async (y0, rows) => { for(let y = y0; y < y0 + rows && !regStop(jobId); y += br){
        const r = Math.min(br, y0 + rows - y), hd = plHex(p.bandHeader, {wb, rows: r, row: y, h}), body = pack(y, r), all = new Uint8Array(hd.length + body.length);
        all.set(hd); all.set(body, hd.length); await regChunks(c, all, sz, dl, 'block', jobId); if(!regDry()) await sleep(30); } });
    }
    const ft = plHex(p.footer, {wb, h}); if(ft.length) await regChunks(c, ft, sz, dl, 'footer', jobId);
  }};
REG.custom.printBitmap = async function(mono, w, h, jobId){
  regState.paused = false;
  if(regStop(jobId) || !isPrintingSessionActive){ log('Aborting printBitmap: cancelled or stale job', 'err'); return; }
  if(!(dev && dev.gatt && dev.gatt.connected && REG.custom.find())) throw new Error('My printer profile: not connected, or the write characteristic of the profile was not found on this printer');
  if(regDry()) log('DRY RUN: nothing will be sent to the printer', 'ok');
  await REG.custom.print(mono, w, h, jobId); regDryEnd(); log('Custom profile: job sent' + (regStop(jobId) ? ' (stopped early)' : ''), 'ok');
};
function plApplyActive(){
  const p = plActive(), sel = $('printerModel'); let o = [...sel.options].find(x => x.value === 'custom');
  if(p){ if(!o){ o = document.createElement('option'); o.value = 'custom'; sel.appendChild(o); } o.textContent = '★ ' + p.name.slice(0, 18);
    [p.service].forEach(u => { const f = plU(u); if(!SERVICES.map(x => String(x).toLowerCase()).includes(f)) SERVICES.push(f); }); }
  else if(o){ if(sel.value === 'custom') sel.value = 'm02x'; o.remove(); }
}
function plRender(){
  const all = plAll(), sel = $('plList'), cur = (() => { try{ return localStorage.getItem('fotitasPrinterProfile') || ''; }catch(_){ return ''; } })();
  sel.innerHTML = '<option value="">— new profile —</option>' + Object.keys(all).map(k => '<option value="' + k.replace(/"/g, '') + '">' + (k === cur ? '★ ' : '') + all[k].name.replace(/</g, '') + '</option>').join('');
  sel.value = $('plList').dataset.sel || ''; $('plMsg').textContent = cur && all[cur] ? 'In use for printing: ★ ' + all[cur].name + ' (choose "★" in the printer list, top left).' : 'No profile in use.';
}
$('plTpl').addEventListener('change', () => { const t = PL_TEMPLATES[$('plTpl').value]; if(t) plWrite(t); $('plTpl').value = ''; });
$('plList').addEventListener('change', () => { const all = plAll(), k = $('plList').value; $('plList').dataset.sel = k; if(k && all[k]) plWrite(all[k]); else plWrite(PL_TEMPLATES.escpos); });
$('btnPlSave').addEventListener('click', () => { const o = plRead(), e = plCheck(o); if(e.length){ $('plMsg').textContent = 'Please give ' + e.join(', ') + '.'; return; }
  const all = plAll(), k = $('plList').value || ('p' + Date.now().toString(36)); all[k] = o; plSaveAll(all); $('plList').dataset.sel = k; plRender(); plApplyActive(); $('plMsg').textContent = 'Saved on this device ✓'; });
$('btnPlUse').addEventListener('click', () => { const k = $('plList').value; if(!k){ $('plMsg').textContent = 'Save the profile first.'; return; }
  try{ localStorage.setItem('fotitasPrinterProfile', k); }catch(_){} plApplyActive(); $('printerModel').value = 'custom'; $('printerModel').dispatchEvent(new Event('change')); plRender();
  log('Printer profile in use: ' + plActive().name + ' (unverified). Connect with ALL ticked if the printer does not show up; reconnect after changing the service UUID.', 'warn'); });
$('btnPlStop').addEventListener('click', () => { try{ localStorage.removeItem('fotitasPrinterProfile'); }catch(_){} plApplyActive(); plRender(); });
armed($('btnPlDel'), 'Delete?', () => { const all = plAll(), k = $('plList').value; if(!k) return; delete all[k]; plSaveAll(all); let cur = ''; try{ cur = localStorage.getItem('fotitasPrinterProfile') || ''; }catch(_){} if(cur === k) try{ localStorage.removeItem('fotitasPrinterProfile'); }catch(_){} $('plList').dataset.sel = ''; plRender(); plApplyActive(); });
$('btnPlExport').addEventListener('click', () => { const o = plRead(); const b = new Blob([JSON.stringify({fotitasPrinterProfile: 1, profile: o}, null, 2)], {type: 'application/json'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (o.name || 'printer').replace(/[^\w -]/g, '') + '.fotitas-printer.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); });
$('plImport').addEventListener('change', async () => { const f = $('plImport').files[0]; if(!f) return; try{ const j = JSON.parse(await f.text()), o = j.profile || j; plWrite(o); $('plList').value = ''; $('plMsg').textContent = 'Imported: check it, then Save.'; }catch(e){ $('plMsg').textContent = 'Not a printer profile: ' + errStr(e); } $('plImport').value = ''; });
$('btnPlSend').addEventListener('click', async () => {
  const o = plRead(), e = plCheck(o); if(e.length){ $('plMsg').textContent = 'Please give ' + e.join(', ') + '.'; return; }
  let signed = false; try{ signed = !!CLOUD.user; }catch(_){} if(!signed){ $('plMsg').textContent = 'Sign in to your FOTITAS account (👤) to send it.'; acctShow(); return; }
  const note = o.note || '';
  if(!note){ $('plMsg').textContent = 'Write a few words in Notes first (which printer, did it print, what you changed), then send.'; $('pl_note').focus(); return; }
  try{ const sb = await cloud(); sbOk(await sb.from('printer_profiles').insert({user_id: CLOUD.user.id, author: (CLOUD.username || 'artist').slice(0, 32), name: o.name.slice(0, 60), printer_name: (dev && dev.name || '').slice(0, 60), profile: o, note: String(note).slice(0, 1000)}));
    $('plMsg').textContent = 'Sent to the FOTITAS team for review. Thank you! If it works for others it can join the app and the open protocol notes.'; }
  catch(err){ $('plMsg').textContent = 'Could not send: ' + errStr(err); }
});
$('btnPlReview').addEventListener('click', async () => {
  const box = $('plReview'); box.innerHTML = 'Loading…';
  try{ const sb = await cloud(), rows = sbOk(await sb.from('printer_profiles').select('id,author,name,printer_name,note,status,created_at,profile').order('created_at', {ascending: false}).limit(50)) || [];
    box.innerHTML = rows.length ? '' : '<p class="bhint">No profiles sent yet.</p>';
    rows.forEach(r => { const d = document.createElement('div'); d.className = 'card comm-card'; const t = document.createElement('p'); t.textContent = r.name + ' · ' + (r.printer_name || '?') + ' · by ' + r.author + ' · ' + r.status + ' · ' + r.created_at.slice(0, 10); d.appendChild(t);
      const n = document.createElement('p'); n.className = 'bhint'; n.textContent = r.note; d.appendChild(n);
      const row = document.createElement('div'); row.className = 'row';
      const ld = pillBtn('Open in the lab'); ld.addEventListener('click', () => { plWrite(r.profile); $('plList').value = ''; $('plMsg').textContent = 'Loaded "' + r.name + '": Save it to try it.'; }); row.appendChild(ld);
      ['reviewed', 'added', 'rejected'].forEach(st => { const b = pillBtn(st); b.addEventListener('click', async () => { try{ sbOk(await sb.from('printer_profiles').update({status: st}).eq('id', r.id)); $('btnPlReview').click(); }catch(e){ log(errStr(e), 'err'); } }); row.appendChild(b); });
      d.appendChild(row); box.appendChild(d); });
  }catch(e){ box.textContent = 'Could not load: ' + errStr(e); }
});
setInterval(() => { let a = false; try{ a = !!CLOUD.admin; }catch(_){} $('btnPlReview').hidden = !a; }, 1500);
plWrite(PL_TEMPLATES.escpos); plRender(); plApplyActive();

$('btnHelpToggle').addEventListener('click', () => { $('aboutOverlay').hidden = false; });
/* Dec 8 evening: the heat chip shows only when the printhead runs warm, the battery is just a % and only when the printer reports it */
{ const bi = $('batChip') && $('batChip').querySelector('span'); if(bi && bi.textContent === '🔋') bi.remove();
  setInterval(() => { const hc = $('heatChip'), bc = $('batChip'); if(hc) hc.hidden = !/heat-(warm|hot|crit|warn)/.test(hc.className); if(bc) bc.hidden = !/\d/.test($('batTxt').textContent); }, 700); }
/* the top bar (model, account, community, help) waits above: scroll up a little to see it */

/* stage side margin (preview only) */
{ const sm = () => { const v = +$('stageMargin').value; $('stageMarginV').textContent = v + ' mm'; document.documentElement.style.setProperty('--stageMargin', Math.round(v * 8) + 'px'); try{ localStorage.setItem('fotitasStageMargin', v); }catch(_){} };
  try{ const v = localStorage.getItem('fotitasStageMargin'); if(v != null) $('stageMargin').value = v; }catch(_){} $('stageMargin').addEventListener('input', sm); sm(); }
$('btnAboutClose').addEventListener('click', () => { $('aboutOverlay').hidden = true; });
$('aboutOverlay').addEventListener('click', e => { if(e.target === $('aboutOverlay')) $('aboutOverlay').hidden = true; });
$('prefHelp').addEventListener('change', () => { helpOn = $('prefHelp').checked; try{ localStorage.setItem('fotitaHelp', helpOn ? 'on' : 'off'); }catch(_){} helpApply(); log('Tab help '+(helpOn ? 'on' : 'off'), 'ok'); });
$('btnHelpClose').addEventListener('click', () => { $('helpOverlay').hidden = true; });
$('helpOverlay').addEventListener('click', e => { if(e.target === $('helpOverlay')) $('helpOverlay').hidden = true; });
helpApply();

