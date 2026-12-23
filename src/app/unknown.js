/* UNKNOWN PRINTER QUESTION (owner, 2026-12-23: "ask first"). A printer whose name no table knows, but with the common FF00 channel, still gets the M02X driver as a guess (V1.7.7 rule).
   Before the first M02X bytes of a print go to it, the person is asked. Yes is remembered for that printer; No sends nothing and ends that print.
   Known M02 / M02X / T02 printers are never asked and their bytes do not change. Emergency Stop does not pass here. Plain script, needs legacy/. */
{ const KEY = 'fotitasM02xYes', T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  const read = () => { try{ const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; }catch(_){ return []; } };
  const yes = new Set(), no = {job: null};   /* printers without a name are only remembered while the app is open */
  const known = n => { const by = printerByName(n); return modelMatches(n).some(m => m.drv === 'm02x') || !!(by && by.id === 'm02x'); };
  const allowed = () => {
    const n = (dev && dev.name) || '', id = (dev && dev.id) || '';
    if((n && known(n)) || yes.has(id) || (n && read().includes(n))) return true;
    if(no.job && no.job === currentPrintJobId) return false;   /* one question per print */
    if(window.confirm(T('FOTITAS does not know this printer. It can try Phomemo M02X commands, but they may be wrong for it. Print anyway?'))){
      yes.add(id); if(n) try{ localStorage.setItem(KEY, JSON.stringify([...read(), n].slice(-50))); }catch(_){}
      log('Unknown printer "' + (n || '?') + '": M02X commands allowed by you', 'ok'); return true;
    }
    no.job = currentPrintJobId; return false;
  };
  const send = m02xWrite;
  m02xWrite = async function(bytes){
    if(streamAbort) return;
    if(!allowed()){ setPrinterNote('🔌 ' + T('Nothing was sent. Choose your printer in the list, or open Connect your own printer.')); throw new Error('unknown printer: nothing sent (your choice)'); }
    return send(bytes);
  };
}
