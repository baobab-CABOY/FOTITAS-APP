'use strict';
/* UNKNOWN PRINTER QUESTION (owner, 2026-12-23: "ask first"). A printer whose name no table knows, but with the common FF00 channel, still gets the M02X driver as a guess (V1.7.7 rule).
   Before the first M02X bytes of a print go to it, the person is asked. Yes is remembered for that printer; No (or Stop, or closing the question) sends nothing and ends that print.
   Known M02 / M02X / T02 printers are never asked and their bytes do not change. Emergency Stop does not pass here.
   Uses the app's own question box: browser dialogs are unreliable in Bluefy. Plain script, needs legacy/. */
{ const KEY = 'fotitasM02xYes', T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  const read = () => { try{ const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; }catch(_){ return []; } };
  const yes = new Set();   /* printers without a name are only remembered while the app is open */
  let no = null, refused = 0;
  const known = n => { const by = printerByName(n); return modelMatches(n).some(m => m.drv === 'm02x') || !!(by && by.id === 'm02x'); };
  const kiosk = () => SO.on || document.body.classList.contains('kiosk-on');   /* Selfomaton and Kid mode: never ask a guest or a child */
  const ask = () => new Promise(res => {
    const job = currentPrintJobId; let iv = 0; const end = v => { clearInterval(iv); res(v); };
    fotiAsk('🔌 ' + T('Unknown printer'), T('FOTITAS does not know this printer. It can try Phomemo M02X commands, but they may be wrong for it.'), [[T('Print anyway'), () => end(true)], [T('Cancel'), () => end(false), 'primary']]);
    const mine = $('fotiAskBtns').firstChild;
    iv = setInterval(() => { const open = !$('fotiAsk').hidden && $('fotiAskBtns').firstChild === mine;
      if(streamAbort || job !== currentPrintJobId){ if(open) $('fotiAsk').hidden = true; end(false); } else if(!open) end(false); }, 150);
  });
  const allowed = async () => {
    const n = ((dev && dev.name) || '').trim(), id = (dev && dev.id) || '';
    if((n && known(n)) || yes.has(id) || (n && read().includes(n))) return true;
    const job = currentPrintJobId; if(no && no === job) return false;   /* one question per print */
    const hidden = kiosk(), ok = !hidden && await ask();
    if(ok && !streamAbort && job === currentPrintJobId){
      yes.add(id); if(n) try{ localStorage.setItem(KEY, JSON.stringify([...read(), n].slice(-50))); }catch(_){}
      log('Unknown printer "' + (n || '?') + '": M02X commands allowed by you', 'ok'); return true;
    }
    no = job; refused++; if(hidden) log('Unknown printer "' + (n || '?') + '": print it once outside Selfomaton / Kid mode first, the app asks there', 'err');
    if(SS.printing) SS.stop = true;   /* Short story, one picture at a time: No ends the series */
    return false;
  };
  const send = m02xWrite;
  m02xWrite = async function(bytes){
    if(streamAbort) return;
    if(!await allowed()){ if(streamAbort) return; setPrinterNote('🔌 ' + T('Nothing was sent. Choose your printer in the list, or open Connect your own printer.')); throw new Error('unknown printer: nothing sent'); }
    return send(bytes);
  };
  /* Connect your own printer: after No there is no result to report */
  const test = wzPrint;
  wzPrint = async function(){ const before = refused, r = await test.apply(this, arguments); if(refused > before){ wzSay(T('Nothing was sent. Choose your printer in the list, or open Connect your own printer.')); return false; } return r; };
}
