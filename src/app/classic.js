'use strict';
/* Advanced → "Classic Bluetooth printer": older printers without Bluetooth LE (some Rongta, Nelko P21, Brother P-touch…), only where the browser can reach them.
   Web Serial does not tell the printer's name, so the person picks the driver first in the printer list. */
if(window.FOTITAS_SPP && FOTITAS_SPP.available() && window.V2 && $('printerVariant')){
  const b = document.createElement('button'), row = document.createElement('div'), hint = document.createElement('p'), T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  b.type = 'button'; b.className = 'pill'; b.id = 'btnClassic'; b.textContent = T('Connect a Classic Bluetooth printer'); hint.className = 'bhint'; row.className = 'row'; row.appendChild(b);
  hint.textContent = T('For older printers: pair it in the computer’s Bluetooth settings, choose its driver in the printer list, then tap here.');
  $('printerEvidence').after(row, hint);
  b.addEventListener('click', async () => {
    const id = $('printerModel').value, md = curModel;
    if(!V2.DRV[id] || !V2.DRV[id].pairs.some(p => p[0] === FOTITAS_SPP.SERVICE)){ window.fotiToast('Choose a V2 driver in the printer list first'); return; }
    if(dev && dev.gatt && dev.gatt.connected){ window.fotiToast('Disconnect the other printer first'); return; }
    if(!window.confirm(T('Not for a Phomemo M02 or M02X: these commands can damage it. Go on with another printer?'))) return;   /* Web Serial gives no name, so the M02X refusal cannot see it */
    try{ await attachDevice(await FOTITAS_SPP.pick('Classic ' + V2.DRV[id].label)); $('printerModel').value = id; curModel = md; fillVariant(true); await regListen(); fillWritable(); updPrint(); askPaper(); log('Classic Bluetooth connected, driver ' + V2.DRV[id].label + ' (never tested with a real printer)', 'ok'); }
    catch(e){ log('Classic Bluetooth: ' + errStr(e), 'err'); setState(false); }
  });
}
