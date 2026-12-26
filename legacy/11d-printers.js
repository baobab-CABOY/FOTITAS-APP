/* ===================== V1.9.0 F · PRINTERS: whole families, TSPL (Rongta…), Printer doctor with AI =====================
   All new driver code here is UNVERIFIED until a real print (AGENTS.md). Nothing below changes the M02X / MXW01 / M110 / Niimbot bytes. */
const fam = (id, label, drv, names, w, dpi, note) => { const m = {id, label, drv, names, w, dpi, ev: 'family', note: note || 'family match: same protocol as its siblings (unverified on this model)'}; m.res = names.map(n => ({len: n.length, re: new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ _-]/g, '[ _-]?'), 'i')})); PRINTER_MODELS.push(m); MODEL_BY_ID[id] = m; return m; };
/* family fallbacks: a model we do not list by name still gets its brand's protocol (shortest prefixes = last resort) */
fam('pp_a9', 'PeriPage A9 / A9s / A9 Pro (80 mm)', 'peripage', ['PeriPage A9', 'PPG A9', 'PeriPage_A9'], 576, 203);
fam('pp_a40', 'PeriPage A40 (A4)', 'peripage', ['PeriPage A40', 'PPG A40'], 1728, 203, 'picture stays 48 mm wide, centred on A4 paper').v = 'a40';
fam('pp_any', 'PeriPage (other models)', 'peripage', ['PeriPage', 'PPG'], 384, 203);
fam('ph_m221', 'Phomemo M221 (labels)', 'm110', ['M221', 'Q218'], 576, 203, 'M110 family bytes, 72 mm head; on a roll: src/app/tune.js');
fam('ph_q_any', 'Phomemo label printer (Q-name)', 'm110', ['Q0', 'Q1', 'Q2'], 384, 203);
/* review: no 'Mr.in_' family entry: it out-matched ph_m02 (m02x) for 'Mr.in_M02' names */
fam('pa_any', 'Paperang (other models)', 'paperang', ['Paperang', 'PAPERANG'], 384, 203);
fam('nb_any', 'Niimbot (other models)', 'niimbot', ['NIIMBOT', 'Niimbot'], 384, 203, 'model read from the printer (protocol), name only for the picker');
/* Rongta / Rekdom / TSPL label printers */
fam('rt_d1', 'Rongta D1 (labels, TSPL)', 'tspl', ['RT-D1', 'Rongta D1', 'RONGTA D1', 'D1-'], 384, 203, 'Rongta mini label printer: TSPL over BLE (unverified)');
fam('rt_rp4', 'Rongta RP410 / RP420 / RP425 (4-inch, TSPL)', 'tspl', ['RP410', 'RP420', 'RP421', 'RP425', 'RP4'], 832, 203);
fam('rt_any', 'Rongta / Rekdom label printer (TSPL)', 'tspl', ['RONGTA', 'Rongta', 'REKDOM', 'Rekdom', 'RT-L', 'RTL'], 384, 203);
fam('rt_rpp', 'Rongta RPP02 / RPP300 receipt (ESC/POS)', 'escpos', ['RPP02', 'RPP300', 'RPP2', 'RPP3'], 384, 203);
PRINTERS.push({id: 'tspl', label: 'Rongta / TSPL label printers', status: 'unverified', names: ['RONGTA', 'Rongta', 'REKDOM', 'Rekdom', 'RT-D1', 'RP410', 'RP420', 'RP425']});
{ const p = PRINTERS[PRINTERS.length - 1]; p.re = new RegExp('^(' + p.names.join('|') + ')', 'i');
  ['peripage', 'm110', 'paperang'].forEach(id => { const q = printerById(id); if(!q) return; ({peripage: ['PeriPage', 'PPG', 'PERIPAGE', 'Peripage'], m110: ['M221', 'Q0', 'Q1', 'Q2'], paperang: ['Paperang']})[id].forEach(n => { if(!q.names.includes(n)) q.names.push(n); }); q.re = new RegExp('^(' + q.names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'i'); }); }
{ const sel = $('printerModel'); if(sel && ![...sel.options].some(o => o.value === 'tspl')){ const o = document.createElement('option'); o.value = 'tspl'; o.textContent = 'Rongta / TSPL'; sel.appendChild(o); } }
if(!LABEL_DRIVERS.includes('tspl')) LABEL_DRIVERS.push('tspl');
/* TSPL: SIZE / GAP / DENSITY / CLS / BITMAP / PRINT. Bits: 0 = black on most TSPL printers (switch in Printer doctor if it prints inverted). */
const TSPL_PAIRS = [['ff00', 'ff02'], ['49535343-fe7d-4ae5-8fa9-9fafd205e455', '49535343-8841-43f4-a8d4-ecbe34729bb3'], ['18f0', '2af1'], ['ffe0', 'ffe1'], ['fff0', 'fff2'], ['e7810a71-73ae-499d-8c15-faa9aef0c3f2', 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f']];
const tsplInv = () => { try{ return localStorage.getItem('fotitasTsplInv') !== '0'; }catch(_){ return true; } };
REG.tspl = {name: 'TSPL label printer (Rongta…, unverified)', widthPx: 384, listen: [],
  find: () => { for(const [a, b] of TSPL_PAIRS){ const c = getC(a, b); if(c) return c; } return null; },
  async print(mono, w, h, jobId){
    const md = modelOf('tspl') || {w: 384, dpi: 203}, dpmm = (md.dpi || 203) / 25.4, c = REG.tspl.find(), sz = regChunk(), enc = s => new TextEncoder().encode(s);
    let m = regRot(mono), W0 = w, H0 = h;
    const tw = Math.max(8, Math.min(md.w || 384, Math.round((labelLock ? labelLock.wMm * dpmm : w * dpmm / 8) / 8) * 8));
    if(tw !== W0 && labelLock && (md.dpi || 203) === 203 && tw < W0){ const x0 = (W0 - tw) >> 1, o = new Uint8Array(tw * H0); for(let y = 0; y < H0; y++) o.set(m.subarray(y * W0 + x0, y * W0 + x0 + tw), y * tw); m = o; W0 = tw; }   /* the label was laid out centred at 203 dpi: cut, do not scale */
    else if(tw > W0 && (md.dpi || 203) === 203){ const x0 = (tw - W0) >> 1, o = new Uint8Array(tw * H0); for(let y = 0; y < H0; y++) o.set(m.subarray(y * W0, (y + 1) * W0), y * tw + x0); m = o; W0 = tw; }   /* review: wide heads get the 48 mm layout centred at true size */
    else if(tw !== W0){ const f = tw < W0 ? regFit(m, W0, H0, tw) : regResample(m, W0, H0, tw); m = f.m; W0 = f.w; H0 = f.h; }
    const wb = W0 >> 3, mmW = (W0 / dpmm).toFixed(1), mmH = labelLock ? labelLock.hMm : (H0 / dpmm).toFixed(1), med = labelMedia();
    const dens = Math.max(1, Math.min(15, Math.round(regInten() / 255 * 15)));
    const head = 'SIZE ' + mmW + ' mm,' + mmH + ' mm\r\n' + (med === 'mark' ? 'BLINE 2 mm,0 mm\r\n' : med === 'gap' ? 'GAP 2 mm,0 mm\r\n' : 'GAP 0 mm,0 mm\r\n') + 'DIRECTION 1,0\r\nREFERENCE 0,0\r\nDENSITY ' + dens + '\r\nSPEED 2\r\nCLS\r\n';
    log('TSPL print start: ' + W0 + ' × ' + H0 + ' dots, ' + mmW + ' × ' + mmH + ' mm, ' + med + ', density ' + dens + ', bits ' + (tsplInv() ? '0 = black' : '1 = black') + ' (unverified)');
    await regHeatGate(m, jobId);
    await regChunks(c, enc(head), sz, 20, 'tspl-head', jobId);
    const body = regPack(m, W0, 0, H0, false); if(tsplInv()) for(let i = 0; i < body.length; i++) body[i] ^= 255;
    const bh = enc('BITMAP 0,0,' + wb + ',' + H0 + ',0,'), all = new Uint8Array(bh.length + body.length); all.set(bh); all.set(body, bh.length);
    await regChunks(c, all, sz, 20, 'tspl-bitmap', jobId);
    await regChunks(c, enc('\r\nPRINT 1,1\r\n'), sz, 20, 'tspl-print', jobId);
  }};
REG.tspl.printBitmap = async function(mono, w, h, jobId){
  if(regStop(jobId) || !isPrintingSessionActive){ log('Aborting printBitmap: cancelled or stale job', 'err'); return; }
  if(!(dev && dev.gatt && dev.gatt.connected && REG.tspl.find())) throw new Error(REG.tspl.name + ': not connected or no writable TSPL characteristic found');
  { const top = modelMatches((dev && dev.name) || '')[0]; if(top && top.drv === 'm02x') throw new Error('TSPL refused: this printer\'s name says M02 / M02X.'); }
  regState.paused = false; if(regDry()) log('DRY RUN: nothing will be sent to the printer', 'ok');
  await REG.tspl.print(mono, w, h, jobId); regDryEnd(); log(REG.tspl.name + ': job sent' + (regStop(jobId) ? ' (stopped early)' : ''), 'ok'); };
['ff00', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2'].forEach(u => { const f = u.length === 4 ? f16(u) : u; if(!SERVICES.map(x => String(x).toLowerCase()).includes(f)) SERVICES.push(f); });
/* detection: a TSPL-family name with a writable pair → tspl */
{ const _dm = detectModel; detectModel = function(){ const r = _dm.apply(this, arguments); try{ const n = (dev && dev.name) || '', top = modelMatches(n)[0];
    if(top && top.drv === 'tspl' && REG.tspl.find()){ curModel = top; return 'tspl'; } }catch(_){} return r; }; }

/* ---- 🩺 Printer doctor + AI: copy a ready-made question for Claude (or any AI), paste its answer back, the app applies it safely ---- */
{ const host = $('tabPrinterWizBody'); if(host){ const box = document.createElement('div'); box.className = 'sub-box pd-ai'; box.id = 'pdAi';
    box.innerHTML = '<p class="label">🩺 ' + T('Printer doctor + AI') + '</p><p class="bhint">' + T('1. Connect the printer (tick ALL if it is not listed) and try a test print. 2. Tap Copy and paste it to Claude. 3. Paste Claude\'s answer here and tap Apply. Repeat until it prints. Nothing is sent without your tap; heat guard and Stop stay on.') + '</p>' +
      '<div class="row"><button type="button" class="pill cap-start" id="pdCopy">📋 ' + T('Copy for the AI') + '</button><button type="button" class="pill" id="pdTry">🧪 ' + T('Test print with this driver') + '</button><button type="button" class="pill" id="pdInv">◐ ' + T('TSPL: swap black / white') + '</button></div>' +
      '<textarea id="pdAnswer" rows="4" placeholder="' + T('Paste the AI answer here (the part between ```json and ```)') + '"></textarea><div class="row"><button type="button" class="pill" id="pdApply">✓ ' + T('Apply the fix') + '</button></div><p class="bhint" id="pdMsg" aria-live="polite"></p>';
    host.prepend(box);
    const msg = t => { $('pdMsg').textContent = t; };
    const gattTree = () => { const out = []; try{ Object.keys(gatt).forEach(s => { out.push('service ' + s); Object.keys(gatt[s]).forEach(c => { const ch = gatt[s][c], p = ch && ch.properties ? PROPS.filter(k => ch.properties[k]).join(',') : ''; out.push('  char ' + c + ' [' + p + ']'); }); }); }catch(_){} return out.join('\n') || '(not connected)'; };
    $('pdCopy').addEventListener('click', async () => {
      const n = (dev && dev.name) || '(not connected)', cands = modelMatches(n).slice(0, 5).map(m => m.id + ' → ' + m.drv + ' (' + (m.w || '?') + ' dots, ' + (m.dpi || '?') + ' dpi, evidence ' + m.ev + ')').join('\n') || '(no name match)';
      const drivers = Object.keys(REG).concat(['m02x', 'cat']).map(d => d + (d === 'm02x' ? (m02xChar ? ' [writable found]' : '') : d === 'cat' ? '' : (REG[d] && REG[d].find && REG[d].find() ? ' [writable found]' : ''))).join(', ');
      let rep = ''; try{ rep = window.fotiBuildReport ? await window.fotiBuildReport() : ''; }catch(_){}
      const logTail = rep ? rep.slice(-9000) : (($('log') || {}).innerText || '').split('\n').slice(-150).join('\n');
      const q = 'I use FOTITAS (web app for small Bluetooth thermal printers). My printer does not print right. Please find the fix.\n' +
        'Answer with ONE json block, no other code: ```json {"fotitas_fix":1, "driver":"<one of the drivers below>", "variant":"<optional>", "tsplInvert":true|false, "profile":{optional custom profile: name, service, writeChar, notifyChar, widthPx (multiple of 8, ≤ 832), chunk, delayMs, mode ("band"|"row"), bandRows, init, bandHeader, rowPrefix, rowSuffix, footer (hex, tokens {wb} {rows} {row} {h} {wb8} {rows8}), lsbFirst, invert}, "say":"one sentence for me: what to try and what to look at"} ```\n' +
        'Keep bytes safe: no repeated density/heat commands, no firmware or settings commands.\n\n' +
        '--- printer ---\nBLE name: ' + n + '\nPicked driver: ' + $('printerModel').value + (curModel ? ' / model ' + curModel.id : '') + '\nName matches:\n' + cands + '\nDrivers in the app: ' + drivers + '\nPaper: ' + (labelLock ? labelLock.wMm + '×' + labelLock.hMm + ' mm ' + (LBL.shape || 'rect') + ', ' + labelMedia() : 'roll') + '\n\n--- GATT ---\n' + gattTree() + '\n\n--- report / log ---\n' + logTail + '\n\nWhat I saw on the paper: ';
      try{ await navigator.clipboard.writeText(q); msg('📋 ' + T('Copied. Paste it to Claude, add what you saw on the paper, then paste the answer below.')); }
      catch(_){ $('pdAnswer').value = q; $('pdAnswer').select(); msg(T('Copy blocked: the text is in the box, copy it from there.')); } });
    $('pdApply').addEventListener('click', () => { const raw = $('pdAnswer').value; let j = null;
      try{ const mm = raw.match(/\{[\s\S]*\}/); j = JSON.parse(mm ? mm[0] : raw); }catch(e){ msg('⚠ ' + T('Could not read the answer: paste only the json block.')); return; }
      if(!j || j.fotitas_fix !== 1){ msg('⚠ ' + T('This is not a FOTITAS fix (needs "fotitas_fix":1).')); return; }
      const done = [];
      if(j.profile && typeof j.profile === 'object'){ const o = Object.assign({}, PL_TEMPLATES.escpos); PL_FIELDS.forEach(k => { if(j.profile[k] != null) o[k] = j.profile[k]; }); o.name = String(o.name || 'AI fix').slice(0, 30); o.note = 'from Printer doctor + AI, ' + new Date().toISOString().slice(0, 10) + ' (unverified)';
        const er = plCheck(o); if(er.length){ msg('⚠ ' + T('The profile is missing') + ' ' + er.join(', ')); return; }
        const bytes = ['init', 'bandHeader', 'rowPrefix', 'rowSuffix', 'footer'].reduce((s, k) => s + String(o[k] || '').length / 2, 0); if(bytes > 400){ msg('⚠ ' + T('Refused: too many command bytes for a safe test.')); return; }
        const all = plAll(), k = 'ai' + Date.now().toString(36); all[k] = o; plSaveAll(all); try{ localStorage.setItem('fotitasPrinterProfile', k); }catch(_){} plApplyActive(); $('printerModel').value = 'custom'; $('printerModel').dispatchEvent(new Event('change')); done.push('profile "' + o.name + '"'); }
      else if(j.driver && [...$('printerModel').options].some(o => o.value === j.driver)){ $('printerModel').value = j.driver; $('printerModel').dispatchEvent(new Event('change')); done.push('driver ' + j.driver);
        if(j.variant && $('printerVariant')){ try{ $('printerVariant').value = j.variant; $('printerVariant').dispatchEvent(new Event('change')); done.push('variant ' + j.variant); }catch(_){} } }
      if(typeof j.tsplInvert === 'boolean'){ try{ localStorage.setItem('fotitasTsplInv', j.tsplInvert ? '1' : '0'); }catch(_){} done.push('TSPL bits ' + (j.tsplInvert ? '0 = black' : '1 = black')); }
      log('🩺 Printer doctor + AI applied: ' + (done.join(', ') || 'nothing') + (j.say ? ' · ' + String(j.say).slice(0, 200) : '') + ' (unverified until it prints)', 'ok');
      msg(done.length ? '✓ ' + done.join(', ') + (j.say ? ' — ' + String(j.say).slice(0, 200) : '') + ' · ' + T('Now tap Test print.') : T('Nothing to apply.')); });
    $('pdTry').addEventListener('click', async () => { if(!printerReady()){ msg(T('Connect the printer first.')); return; } try{ const c = window.__dec9 && window.__dec9.wzTest ? window.__dec9.wzTest() : null; if(c){ if(stream) stopCam(); src = {el: c, w: c.width, h: c.height, mod: 'wizard'}; rot = 0; draw(); await new Promise(r => setTimeout(r, 400)); $('btnPrint').click(); msg(T('Test card sent: what came out? Tell the AI.')); } }catch(e){ msg(errStr(e)); } });
    $('pdInv').addEventListener('click', () => { const v = !tsplInv(); try{ localStorage.setItem('fotitasTsplInv', v ? '1' : '0'); }catch(_){} msg('TSPL: ' + (v ? '0 = black' : '1 = black')); }); } }

