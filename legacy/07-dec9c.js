
/* ===================== Dec 9b: First print panel (top) + guided tour + "We need you" printer report ===================== */
const FOTI_HELP_EMAIL = '';   /* owner's support address (mailto); empty = the report goes to the FOTITAS server only */
(() => {
const $e = id => document.getElementById(id);
/* V1.9.0: the First print panel and its old tour bubble were removed (owner 2026-12-15). One tour: tourStart(). */

/* ---------- WE NEED YOU: unknown printer report ---------- */
const BT_SEEN = [];   /* every device the browser showed us this session */
{ const _r = BT.request; BT.request = async function(opts){ const d = await _r.apply(this, arguments); try{ if(d) BT_SEEN.push({name: d.name || '(no name)', id: d.id, when: new Date().toISOString()}); }catch(_){} return d; }; }
async function envInfo(){
  const n = navigator, c = n.connection || {}, ua = n.userAgent || '';
  const lines = ['App: ' + (document.title || '') + ' · ' + location.href, 'Time: ' + new Date().toString(), 'Browser: ' + ua,
    'Bluefy: ' + /bluefy/i.test(ua) + ' · iOS: ' + /iphone|ipad|ipod/i.test(ua) + ' · Android: ' + /android/i.test(ua) + ' · Mac: ' + /mac os x/i.test(ua) + ' · Windows: ' + /windows/i.test(ua),
    'Platform: ' + (n.userAgentData ? JSON.stringify(n.userAgentData.brands || []) + ' ' + (n.userAgentData.platform || '') + (n.userAgentData.mobile ? ' mobile' : '') : n.platform),
    'Screen: ' + screen.width + '×' + screen.height + ' @' + devicePixelRatio + ' · window ' + innerWidth + '×' + innerHeight + ' · standalone: ' + (matchMedia('(display-mode: standalone)').matches || !!n.standalone),
    'Language: ' + n.language + ' · time zone: ' + (Intl.DateTimeFormat().resolvedOptions().timeZone || ''),
    'Network: ' + (n.onLine ? 'online' : 'offline') + (c.effectiveType ? ' · ' + c.effectiveType : '') + (c.downlink ? ' · ' + c.downlink + ' Mb/s' : '') + (c.rtt != null ? ' · rtt ' + c.rtt + ' ms' : '') + ' (a VPN cannot be detected from a web page)',
    'CPU cores: ' + (n.hardwareConcurrency || '?') + ' · memory: ' + (n.deviceMemory ? n.deviceMemory + ' GB' : '?'),
    'Web Bluetooth: ' + !!n.bluetooth + ' · getDevices: ' + !!(n.bluetooth && n.bluetooth.getDevices) + ' · LE scan: ' + !!(n.bluetooth && n.bluetooth.requestLEScan),
    'Printer model chosen: ' + (($e('printerModel') || {}).value || '') + ' · connected: ' + printerReady() + (typeof dev !== 'undefined' && dev ? ' · device: ' + (dev.name || '(no name)') : '')];
  try{ if(n.bluetooth && n.bluetooth.getAvailability) lines.push('Bluetooth adapter on: ' + await n.bluetooth.getAvailability()); }catch(_){}
  return lines.join('\n');
}
async function btList(){
  const out = BT_SEEN.map(d => '- picked: ' + d.name + ' (' + d.id + ') ' + d.when);
  try{ const k = await BT.known(); k.forEach(d => out.push('- allowed before: ' + (d.name || '(no name)') + ' (' + d.id + ')')); }catch(_){}
  return out.length ? out.join('\n') : '(none yet: the browser only shows us the devices you pick. Tap "Scan" to pick your printer from the full list.)';
}
async function scanAll(){
  const n = navigator;
  if(n.bluetooth && n.bluetooth.requestLEScan){   /* Chrome with the experimental flag: a real 10 s list of everything nearby */
    try{ const seen = {}; const scan = await n.bluetooth.requestLEScan({acceptAllAdvertisements: true});
      const h = e => { seen[e.device.id] = (e.device.name || e.name || '(no name)') + ' · rssi ' + e.rssi + ' · uuids ' + (e.uuids || []).join(','); };
      n.bluetooth.addEventListener('advertisementreceived', h); await new Promise(r => setTimeout(r, 10000)); scan.stop(); n.bluetooth.removeEventListener('advertisementreceived', h);
      Object.values(seen).forEach(s => BT_SEEN.push({name: s, id: 'scan', when: new Date().toISOString()})); return; }catch(_){}
  }
  try{ await BT.request({acceptAllDevices: true, optionalServices: Array.from(new Set(SERVICES.map(s => s.toLowerCase())))}); }catch(e){ log('Scan: ' + errStr(e), 'warn'); }
}
window.fotiBuildReport = () => buildReport();
async function buildReport(){
  const logTxt = ($e('log') ? $e('log').innerText : '').split('\n').slice(-400).join('\n');
  return '=== FOTITAS printer report ===\nPrinter (your words): ' + ($e('wnName').value || '') + '\nContact: ' + ($e('wnContact').value || '') + '\nNotes: ' + ($e('wnNote').value || '') +
    '\n\n--- Bluetooth devices ---\n' + await btList() + '\n\n--- App and device ---\n' + await envInfo() + '\n\n--- Log (last 400 lines) ---\n' + logTxt;
}
const box = document.createElement('div'); box.id = 'wnBox'; box.className = 'foti-ask'; box.hidden = true;
box.innerHTML = `<div class="foti-ask-box wn-box"><b>🙋 WE NEED YOU!</b>
<p>Your printer is not in FOTITAS yet, or it does not print? Send us its details: we will do our best to make it work, and talk with you directly until it does. When we solve it, the fix goes to everyone with that printer. <b>Help us solve yours and you get FOTITAS free for life.</b></p>
<ol class="wn-steps"><li>Take a photo of the printer, <b>front and back</b>, with every label and sticker readable (model, FCC ID, serial).</li><li>Tap <b>📡 Scan</b> and pick your printer in the list (even if it fails).</li><li>Tap <b>📋 Copy the report</b> (or Send it), then email it with the photos${FOTI_HELP_EMAIL ? ' to <b>' + FOTI_HELP_EMAIL + '</b>' : ''}.</li></ol>
<input id="wnName" maxlength="80" placeholder="Printer name / model (as written on it)"><input id="wnContact" maxlength="120" placeholder="How can we reach you? (email, Instagram…)"><textarea id="wnNote" rows="2" maxlength="600" placeholder="What happens? (not in the list, connects but blank paper…)"></textarea>
<div class="foti-ask-btns"><button type="button" id="wnScan">📡 Scan (pick your printer)</button><button type="button" id="wnCopy" class="primary">📋 Copy the report</button>${FOTI_HELP_EMAIL ? '<button type="button" id="wnMail">✉ Email it</button>' : ''}<button type="button" id="wnSend">☁ Send to the FOTITAS team</button><button type="button" id="wnClose">Close</button></div><p id="wnMsg" class="bhint"></p></div>`;
document.body.appendChild(box);
const wnMsg = t => { $e('wnMsg').textContent = t; };
function openWN(){ box.hidden = false; try{ $e('wnName').value = $e('wnName').value || ((typeof dev !== 'undefined' && dev && dev.name) || ''); }catch(_){} }
$e('wnClose').addEventListener('click', () => box.hidden = true);
$e('wnScan').addEventListener('click', async () => { wnMsg('Pick your printer in the list…'); await scanAll(); wnMsg('Seen: ' + (BT_SEEN.map(d => d.name).join(', ') || 'nothing')); });
$e('wnCopy').addEventListener('click', async () => { const r = await buildReport(); try{ await navigator.clipboard.writeText(r); wnMsg('Copied ✓ (' + Math.round(r.length / 1000) + ' kB). Paste it in your email with the photos.'); }catch(_){ const t = document.createElement('textarea'); t.value = r; document.body.appendChild(t); t.select(); try{ document.execCommand('copy'); wnMsg('Copied ✓'); }catch(__){ wnMsg('Copy blocked by the browser: long-press the text to copy it.'); } t.remove(); } });
if($e('wnMail')) $e('wnMail').addEventListener('click', async () => { const r = await buildReport(); location.href = 'mailto:' + FOTI_HELP_EMAIL + '?subject=' + encodeURIComponent('FOTITAS printer: ' + ($e('wnName').value || 'unknown')) + '&body=' + encodeURIComponent(r.slice(0, 6000) + '\n\n(Full report copied: paste it here if it is cut.)'); });
$e('wnSend').addEventListener('click', async () => {
  if(!(CLOUD && CLOUD.user)){ wnMsg('Sign in to your FOTITAS account (Profile) to send it, or copy the report and email it.'); return; }
  try{ const sb = await cloud(), r = await buildReport(), name = ($e('wnName').value || 'Unknown printer').slice(0, 80);
    sbOk(await sb.from('printer_reports').insert({user_id: CLOUD.user.id, author: (CLOUD.display || 'artist').slice(0, 32), contact: ($e('wnContact').value || '').slice(0, 120), printer_name: name, report: r.slice(0, 60000)}));
    try{ sbOk(await sb.from('suggestions').insert({user_id: CLOUD.user.id, author: (CLOUD.display || 'artist').slice(0, 32), category: 'printers', title: ('Support printer: ' + name).slice(0, 80), body: ('Printer report sent. ' + ($e('wnNote').value || '')).slice(0, 500)})); }catch(_){}
    wnMsg('Sent ✓ Thank you! It is also in Community → Vote → Printers so others can vote for it. Email the photos too.'); }
  catch(e){ wnMsg('Could not send: ' + errStr(e) + '. Copy the report instead.'); }
});
window.openWN = openWN; { const wh = $e('wzHelp'); if(wh) wh.addEventListener('click', openWN); }
/* the note under the Bluetooth button, shown after a connect attempt */
const note = document.createElement('button'); note.type = 'button'; note.id = 'btHelpNote'; note.className = 'bt-help-note'; note.hidden = true; note.textContent = '🙋 Cannot see your printer or make it work?! Tap here';
document.body.appendChild(note); note.addEventListener('click', () => { note.hidden = true; openWN(); });
$e('btnConnect').addEventListener('click', () => { if(window.__btIntent !== 'connect') return; setTimeout(() => { if(!printerReady()) note.hidden = false; }, 1500); });
setInterval(() => { if(printerReady()) note.hidden = true; }, 2000);
window.__wn = {openWN, buildReport, envInfo};
})();

