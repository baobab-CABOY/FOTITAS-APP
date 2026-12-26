/* ===================== V1.8.1 🔌 CONNECT YOUR OWN PRINTER =====================
   A guided series of tests, from simple to advanced. Safety (AGENTS.md): nothing is assumed from the name or the
   services; every test print is tiny, asked for, stoppable, and runs through the normal print path (heat guard on).
   A driver that prints for the user is saved for THIS user ("your test") and sent to the admins, who can publish
   it for everyone as a community profile (evidence "community", never "owner-tested"). */
EVIDENCE.user = 'printed in your own test (Connect your own printer)';
EVIDENCE.community = 'printed for a FOTITAS user (community profile, admin-approved)';
function addPrinterProfile(p, ev, note){
  if(!p || !p.drv || !p.name || !REG_OK(p.drv)) return null;
  const id = (ev === 'user' ? 'my_' : 'cp_') + String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 30) + '_' + p.drv;
  if(MODEL_BY_ID[id]) return MODEL_BY_ID[id];
  const m = {id, label: p.label || p.name, drv: p.drv, v: p.v || '', names: [p.name], w: +p.w || 384, dpi: +p.dpi || 203, ev, note: note || ''};
  m.res = m.names.map(n => ({len: n.length + 0.5, re: new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ _-]/g, '[ _-]?'), 'i')}));   /* +0.5: wins over a table entry with the same prefix */
  PRINTER_MODELS.unshift(m); MODEL_BY_ID[id] = m; return m;
}
function REG_OK(drv){ return drv === 'm02x' || drv === 'cat' || !!REG[drv]; }
function myPrinters(){ try{ return JSON.parse(localStorage.getItem('fotitasMyPrinters') || '[]') || []; }catch(_){ return []; } }
myPrinters().forEach(p => addPrinterProfile(p, 'user', 'your own test, ' + (p.when || '')));
(async () => { try{ if(typeof cloud !== 'function') return; const sb = await cloud(); const r = await sb.from('printer_catalog').select('name,label,drv,v,w,dpi,note').eq('approved', true).limit(500);
  if(r && r.data) r.data.forEach(p => addPrinterProfile(p, 'community', p.note || '')); }catch(_){} })();   /* table from docs/supabase/v181_printer_profiles.sql; silent if not there yet */

const WZ = {answers: {}, tree: '', notes: [], tried: {}, works: null, w: null};
const WZ_STEPS = [
  ['ready', '1. Get ready', 'Printer on, charged, paper in. Close the printer\u2019s own app (most printers take one connection only). Do NOT pair it in your phone\u2019s Bluetooth settings.'],
  ['find', '2. Find it', 'FOTITAS asks the browser for ALL Bluetooth devices. Pick your printer (often its model name, or a code like Q199E…).'],
  ['look', '3. Look inside', 'FOTITAS reads what the printer offers (services and characteristics) and guesses which driver could talk to it.'],
  ['print', '4. Test prints', 'One tiny print per possible driver. Watch the paper and answer.'],
  ['width', '5. Width test', 'A ruler print: tell us the last number you can read, so pictures fit the head.'],
  ['listen', '6. Listen (advanced)', 'FOTITAS listens to the printer for 10 seconds. Open the lid or press its button meanwhile.'],
  ['raw', '7. Raw bytes (advanced)', 'Only if nothing printed: a few standard commands. Some printers only feed paper.'],
  ['send', '8. Send it to us', 'Everything goes to the FOTITAS admins. If it works, we publish it for everyone (and as open source).']
];
function wzLog(t){ WZ.notes.push(new Date().toISOString().slice(11, 19) + ' ' + t); log('🔌 ' + t, 'ok'); }
function wzCandidates(){
  const out = [], fits = drv => drv === 'm02x' ? !!m02xChar : drv === 'cat' ? !!((getC('ae30', 'ae01') || catChars.ae01) && (getC('ae30', 'ae03') || catChars.ae03)) : !!(REG[drv] && REG[drv].find && REG[drv].find());
  ['m02x', 'cat', ...Object.keys(REG)].forEach(d => { if(!out.includes(d)) { try{ if(fits(d)) out.push(d); }catch(_){} } });
  return out;
}
function wzTestBitmap(label, ruler){
  const w = 384, h = ruler ? 120 : 72, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#000';
  if(ruler){ for(let mm = 0; mm <= 48; mm++){ const px = Math.min(w - 2, mm * 8); x.fillRect(px, 0, 2, mm % 12 === 0 ? 46 : mm % 4 === 0 ? 30 : 16); }
    x.font = 'bold 18px monospace'; [6, 12, 18, 24, 30, 36, 42, 48].forEach(mm => x.fillText(String(mm), Math.min(w - 26, mm * 8 - 10), 70)); x.font = 'bold 14px monospace'; x.fillText('mm · last number you see?', 40, 104); }
  else { x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); x.font = 'bold 22px monospace'; x.fillText('FOTITAS TEST', 12, 32); x.font = 'bold 16px monospace'; x.fillText('driver: ' + label, 12, 56); }
  const d = x.getImageData(0, 0, w, h).data, mono = new Uint8Array(w * h); for(let i = 0; i < mono.length; i++) mono[i] = d[i * 4] < 128 ? 1 : 0;
  return {mono, w, h};
}
function wzUseDriver(drv){
  const sel = $('printerModel'); if(sel.value !== drv){ sel.value = drv; sel.selectedIndex = [...sel.options].findIndex(o => o.value === drv); }
  const n = (dev && dev.name) || ''; curModel = modelMatches(n).find(m => m.drv === drv) || PRINTER_MODELS.find(m => m.drv === drv) || null; fillVariant(true); updPrint();
}
async function wzPrint(drv, ruler){
  if(!printerReady()){ wzSay('Connect first (step 2).'); return false; }
  if(isPrintingSessionActive){ wzSay('A print is still running. Wait or press Stop.'); return false; }
  wzUseDriver(drv); wzLog('test print with driver ' + drv + (ruler ? ' (ruler)' : ''));
  await doPrint(wzTestBitmap(drv, ruler), true); return true;
}
function wzSay(t){ const e = $('wzMsg'); if(e) e.textContent = t; }
function wzAsk(box, q, opts, cb){ const d = document.createElement('div'); d.className = 'wz-q'; d.innerHTML = '<b></b><div class="row"></div>'; d.querySelector('b').textContent = q;
  opts.forEach(([k, t]) => { const b = pillBtn(t); b.addEventListener('click', () => { d.querySelectorAll('.pill').forEach(x => x.classList.toggle('active', x === b)); cb(k); }); d.querySelector('.row').appendChild(b); }); box.appendChild(d); return d; }
function wzRender(){
  const body = $('wzBody'); if(!body) return; body.innerHTML = '';
  WZ_STEPS.forEach(([k, t, hint]) => { const s = document.createElement('div'); s.className = 'wz-step2' + (WZ.answers[k] ? ' done' : ''); s.dataset.k = k;
    s.innerHTML = '<p class="label"></p><p class="bhint"></p><div class="wz-act"></div>'; s.querySelector('.label').textContent = (WZ.answers[k] ? '✓ ' : '') + t; s.querySelector('.bhint').textContent = hint; body.appendChild(s); wzStep(k, s.querySelector('.wz-act')); });
}
function wzStep(k, a){
  if(k === 'ready'){ const b = pillBtn('✓ Ready'); b.addEventListener('click', async () => { const on = await BT.poweredOn();
      if(!BT.available()){ wzSay('This browser has no Web Bluetooth. On iPhone use Bluefy, on Android and Mac use Chrome.'); WZ.answers.ready = 'no web bluetooth'; }
      else { WZ.answers.ready = 'bluetooth available: ' + on; wzSay(on === false ? 'Bluetooth seems OFF on this device: switch it on.' : 'OK. Step 2.'); } wzRender(); }); a.appendChild(b); }
  if(k === 'find'){ const b = pillBtn('📡 Find my printer'); b.addEventListener('click', async () => { const all = $('bleAll'); const was = all && all.checked; if(all) all.checked = true;
      try{ await connect(); }catch(e){ wzSay('Not connected: ' + errStr(e)); } if(all) all.checked = was;
      if(printerReady()){ WZ.answers.find = 'connected: "' + ((dev && dev.name) || '(no name)') + '"'; wzLog(WZ.answers.find); wzSay('Connected ✓ Step 3.'); }
      else wzSay('Not connected. Tips: printer awake (press its button), closer to the phone, its own app closed, try again. Still nothing? Go to step 8 and send what we have.');
      wzRender(); }); a.appendChild(b);
    if(dev) { const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'Now: ' + (dev.name || '(no name)') + (printerReady() ? ' · connected' : ' · not connected'); a.appendChild(p); } }
  if(k === 'look'){ const b = pillBtn('🔍 Look inside'); b.addEventListener('click', () => { if(!printerReady()){ wzSay('Connect first (step 2).'); return; }
      const lines = []; Object.keys(gatt || {}).forEach(sv => { lines.push('SERVICE ' + sv); Object.keys(gatt[sv]).forEach(ch => { const c = gatt[sv][ch]; lines.push('  CHAR ' + ch + ' [' + PROPS.filter(p => c.properties[p]).join(',') + ']'); }); });
      WZ.tree = lines.join('\n'); const guess = detectModel(), cands = wzCandidates(); WZ.cands = cands; WZ.guess = guess;
      WZ.answers.look = lines.filter(l => l.startsWith('SERVICE')).length + ' services · FOTITAS guess: ' + (guess || 'none') + (curModel ? ' (' + curModel.label + ', ' + EVIDENCE[curModel.ev] + ')' : '') + ' · drivers that could talk to it: ' + (cands.join(', ') || 'none');
      wzLog(WZ.answers.look); wzSay(cands.length ? 'Step 4: try the drivers one by one.' : 'No FOTITAS driver matches what this printer offers. Do steps 6, 7 and 8: we need the report.'); wzRender(); }); a.appendChild(b);
    if(WZ.answers.look){ const p = document.createElement('pre'); p.className = 'wz-tree'; p.textContent = WZ.tree; a.appendChild(p); } }
  if(k === 'print'){ const cands = WZ.cands || []; if(!cands.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'Do step 3 first.'; a.appendChild(p); return; }
    const order = WZ.guess && cands.includes(WZ.guess) ? [WZ.guess, ...cands.filter(c => c !== WZ.guess)] : cands;
    order.forEach(drv => { const row = document.createElement('div'); row.className = 'wz-try'; const b = pillBtn('🖨 Try ' + drv + (drv === WZ.guess ? ' (best guess)' : '')); row.appendChild(b);
      b.addEventListener('click', async () => { b.disabled = true; const ok = await wzPrint(drv, false); b.disabled = false; if(!ok) return;
        if(!row.querySelector('.wz-q')) wzAsk(row, 'What came out?', [['ok', '✅ Text, clear'], ['part', '〰 Part / stretched / faint'], ['junk', '🌫 Noise or garbage'], ['feed', '⬜ Blank paper'], ['none', '✖ Nothing']], v => {
          WZ.tried[drv] = v; wzLog('driver ' + drv + ': ' + v); if(v === 'ok' && !WZ.works){ WZ.works = drv; WZ.answers.print = 'works with ' + drv; wzSay('🎉 It printed with ' + drv + '! Do the width test (step 5), then send it (step 8).'); }
          else if(!WZ.works) WZ.answers.print = 'tried: ' + Object.entries(WZ.tried).map(([d, r]) => d + '=' + r).join(', '); wzRender(); }); });
      if(WZ.tried[drv]){ const t = document.createElement('span'); t.className = 'bhint'; t.textContent = ' → ' + WZ.tried[drv]; row.appendChild(t); } a.appendChild(row); });
    const st = pillBtn('⏹ Stop'); st.addEventListener('click', () => { try{ panicStop(); }catch(_){} }); a.appendChild(st); }
  if(k === 'width'){ const drv = WZ.works || (WZ.cands || [])[0]; if(!drv){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'After a test print worked.'; a.appendChild(p); return; }
    const b = pillBtn('📏 Print the ruler'); b.addEventListener('click', async () => { if(!(await wzPrint(drv, true))) return; if(a.querySelector('.wz-q')) return;
      wzAsk(a, 'The last number you can read:', [['12', '12'], ['24', '24'], ['36', '36'], ['42', '42'], ['48', '48 (all)']], v => { WZ.w = +v * 8; WZ.answers.width = 'last mm seen: ' + v + ' → ' + WZ.w + ' dots'; wzLog(WZ.answers.width); wzRender(); }); }); a.appendChild(b); }
  if(k === 'listen'){ const b = pillBtn('👂 Listen 10 s'); b.addEventListener('click', async () => { if(!printerReady()){ wzSay('Connect first.'); return; } const got = [], subs = [];
      for(const sv of Object.keys(gatt || {})) for(const ch of Object.keys(gatt[sv])){ const c = gatt[sv][ch]; if(!(c.properties.notify || c.properties.indicate)) continue;
        const h = dv => { const v = new Uint8Array(dv.buffer); got.push(ch.slice(4, 8) + ': ' + [...v].map(x => x.toString(16).padStart(2, '0')).join(' ')); };
        try{ subs.push(await BT.notify(c, h)); }catch(_){} }
      wzSay('Listening to ' + subs.length + ' channels: open the lid, press the button, take the paper out…'); await sleep(10000);
      subs.forEach(off => { try{ off(); }catch(_){} });
      WZ.answers.listen = subs.length + ' channels, ' + got.length + ' messages'; WZ.listen = got.slice(0, 200); wzLog(WZ.answers.listen); wzSay('Heard ' + got.length + ' messages.'); wzRender(); }); a.appendChild(b); }
  if(k === 'raw'){ const PRE = [['ESC/POS init + 3 feeds', '1B 40 0A 0A 0A'], ['ESC/POS "TEST" + feed', '1B 40 54 45 53 54 0A 0A 0A'], ['Phomemo feed', '1B 64 03']];
    PRE.forEach(([t, hex]) => { const b = pillBtn(t); armed(b, 'Send?', async () => { if(!printerReady() || !writable.length){ wzSay('Connect first.'); return; } const bytes = new Uint8Array(hex.split(' ').map(h => parseInt(h, 16)));
        const w = writable[0].c; try{ await BT.write(w, bytes); wzLog('raw ' + hex + ' → ' + w.uuid); }catch(e){ wzLog('raw ' + hex + ' failed: ' + errStr(e)); }
        if(!a.querySelector('.wz-q')) wzAsk(a, 'Did the paper move or print?', [['print', '🖨 It printed'], ['feed', '⬆ Paper moved'], ['none', '✖ Nothing']], v => { WZ.answers.raw = (WZ.answers.raw ? WZ.answers.raw + '; ' : '') + t + ': ' + v; wzLog('raw result ' + v); wzRender(); }); }); a.appendChild(b); }); }
  if(k === 'send'){ const nm = document.createElement('input'); nm.id = 'wzName'; nm.maxLength = 80; nm.placeholder = 'Printer model as written on it'; nm.value = WZ.name || (dev && dev.name) || ''; nm.addEventListener('input', () => WZ.name = nm.value);
    const ct = document.createElement('input'); ct.id = 'wzContact'; ct.maxLength = 120; ct.placeholder = 'How can we reach you? (optional)'; ct.value = WZ.contact || ''; ct.addEventListener('input', () => WZ.contact = ct.value);
    const gift = document.createElement('label'); gift.className = 'chk'; gift.innerHTML = '<input type="checkbox" id="wzGift" checked> Gift it: publish the result as open source for everyone';
    const b = pillBtn('📨 Send to FOTITAS'); b.classList.add('cap-start'); b.addEventListener('click', wzSend);
    const cp = pillBtn('📋 Copy the report'); cp.addEventListener('click', async () => { const r = wzReport(); try{ await navigator.clipboard.writeText(r); wzSay('Copied ✓'); }catch(_){ wzSay(r.slice(0, 300) + '…'); } });
    a.append(nm, ct, gift, b, cp); }
}
function wzProfile(){ const n = (dev && dev.name) || WZ.name || ''; if(!WZ.works || !n) return null; const base = PRINTER_MODELS.find(m => m.drv === WZ.works) || {};
  return {name: n.replace(/[_-]?[0-9A-F]{4,}$/i, '') || n, label: WZ.name || n, drv: WZ.works, v: (curModel && curModel.drv === WZ.works && curModel.v) || base.v || '', w: WZ.w || base.w || 384, dpi: base.dpi || 203, when: new Date().toISOString().slice(0, 10)}; }
function wzReport(){
  const prof = wzProfile();
  return '=== FOTITAS · Connect your own printer ===\nPrinter (your words): ' + (WZ.name || '') + '\nBluetooth name: ' + ((dev && dev.name) || '') + '\nContact: ' + (WZ.contact || '') + '\nGift as open source: ' + !!(($('wzGift') || {}).checked) +
    '\n\n--- Answers ---\n' + WZ_STEPS.map(([k, t]) => t + ': ' + (WZ.answers[k] || '-')).join('\n') + '\n\n--- Drivers tried ---\n' + (Object.entries(WZ.tried).map(([d, r]) => d + ': ' + r).join('\n') || '-') +
    '\n\n--- GATT ---\n' + (WZ.tree || '-') + '\n\n--- Heard ---\n' + ((WZ.listen || []).join('\n') || '-') + '\n\n--- Steps ---\n' + WZ.notes.join('\n') +
    '\n\n--- PROFILE JSON ---\n' + (prof ? JSON.stringify(prof) : 'none') + '\n--- END PROFILE ---';
}
async function wzSend(){
  const prof = wzProfile();
  if(prof){ const all = myPrinters().filter(p => !(p.name === prof.name && p.drv === prof.drv)); all.unshift(prof); try{ localStorage.setItem('fotitasMyPrinters', JSON.stringify(all.slice(0, 20))); }catch(_){} addPrinterProfile(prof, 'user', 'your own test, ' + prof.when); wzLog('saved for you: ' + prof.name + ' → ' + prof.drv + ' ' + prof.w + ' dots'); }
  if(!(CLOUD && CLOUD.user)){ wzSay((prof ? 'Saved on this phone: next time it connects by itself. ' : '') + 'Sign in (👤) to send it to us, or copy the report and email it.'); return; }
  try{ const sb = await cloud(), name = (WZ.name || (dev && dev.name) || 'Unknown printer').slice(0, 80);
    sbOk(await sb.from('printer_reports').insert({user_id: CLOUD.user.id, author: (CLOUD.display || 'artist').slice(0, 32), contact: (WZ.contact || '').slice(0, 120), printer_name: name, report: wzReport().slice(0, 60000)}));
    WZ.answers.send = 'sent'; wzSay('Sent ✓ Thank you! ' + (prof ? 'It already works for you; once an admin checks it, it works for everyone.' : 'We will look at it and come back to you.')); wzRender(); }
  catch(e){ wzSay('Could not send: ' + errStr(e) + '. Copy the report instead.'); }
}
{ const t = document.querySelector('#tabPrinterWizCard > .tab-toggle'); if(t) t.addEventListener('click', () => setTimeout(wzRender, 30)); }
{ const b = $('wzHelp'); if(b) b.insertAdjacentHTML('afterend', ''); }
/* the "Cannot see your printer?" note now opens the wizard */
{ const n = $('btHelpNote'); if(n) n.addEventListener('click', e => { e.stopImmediatePropagation(); n.hidden = true; const box = $('wnBox'); if(box) box.hidden = true; chalOpenCard('tabPrinterWizCard'); setTimeout(wzRender, 50); }, true); }

/* Admin → 🖨 Printers: reports, status, publish a profile for everyone */
{ const t = document.createElement('button'); t.type = 'button'; t.dataset.a = 'printers'; t.textContent = '🖨 Printers'; $('adminTabs').appendChild(t); }
{ const _ar2 = adminRender; adminRender = async function(){
  if(ADM.tab !== 'printers') return _ar2.apply(this, arguments);
  const box = $('adminBody'); box.innerHTML = '<p class="bhint">Loading…</p>'; $('admSortRow').hidden = true; $('adminTabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.a === 'printers'));
  try{ if(!CLOUD.admin) throw new Error('Admins only'); const sb = await cloud();
    const rows = sbOk(await sb.from('printer_reports').select('id,author,contact,printer_name,report,status,created_at').order('created_at', {ascending: false}).limit(100)) || []; box.innerHTML = '';
    if(!rows.length){ box.innerHTML = '<p class="bhint">No printer reports yet.</p>'; return; }
    rows.forEach(r => { const c = document.createElement('div'); c.className = 'card comm-card'; c.innerHTML = '<p class="label"></p><span class="comm-by"></span><details><summary>Report</summary><pre class="wz-tree"></pre></details><div class="row"></div>';
      c.querySelector('.label').textContent = r.printer_name + ' · ' + r.status; c.querySelector('.comm-by').textContent = 'by ' + r.author + (r.contact ? ' · ' + r.contact : '') + ' · ' + commDate(r.created_at); c.querySelector('pre').textContent = r.report;
      const row = c.querySelector('.row'); ['talking', 'solved', 'closed'].forEach(st => { const b = pillBtn(st); b.addEventListener('click', async () => { try{ sbOk(await sb.from('printer_reports').update({status: st}).eq('id', r.id)); c.querySelector('.label').textContent = r.printer_name + ' · ' + st; }catch(e){ log(errStr(e), 'err'); } }); row.appendChild(b); });
      const m = /--- PROFILE JSON ---\n(\{.*\})\n/.exec(r.report || ''); if(m){ let prof = null; try{ prof = JSON.parse(m[1]); }catch(_){}
        if(prof){ const pb = pillBtn('🌍 Publish for everyone: ' + prof.name + ' → ' + prof.drv + ' ' + prof.w); armed(pb, 'Publish?', async () => { try{ sbOk(await sb.from('printer_catalog').insert({name: prof.name, label: prof.label || prof.name, drv: prof.drv, v: prof.v || '', w: prof.w, dpi: prof.dpi || 203, note: 'printed for ' + r.author + ' ' + (prof.when || ''), report_id: r.id, approved: true}));
            sbOk(await sb.from('printer_reports').update({status: 'solved'}).eq('id', r.id)); pb.textContent = '✓ Published'; log('Printer profile published: everyone with "' + prof.name + '" now gets ' + prof.drv + '. Add it to PRINTER_MODELS and STATUS too.', 'ok'); }
            catch(e){ log('Publish: ' + errStr(e) + ' (run docs/supabase/v181_printer_profiles.sql first)', 'err'); } }); row.appendChild(pb); } }
      box.appendChild(c); }); }
  catch(e){ box.innerHTML = ''; const t = document.createElement('p'); t.className = 'bhint'; t.textContent = errStr(e); box.appendChild(t); } }; }


