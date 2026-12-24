'use strict';
/* Which devices the Bluetooth list shows (owner, 2026-12-22: "make them all auto findable"). Plain script, loaded after legacy/.
   Chrome compares names, so it gets every printer name FOTITAS can drive.
   iPhone (Bluefy): the owner's PeriPage_59E2_BLE matched the name filter "PeriPage" and was still missing; other apps report the same.
   The likely reason (not proven): only advertised service ids are compared. So the iPhone also gets the ids printers advertise, and if
   the first list is closed without a choice, Connect pressed again within a minute shows every device. */
{
  const u = navigator.userAgent, IOS = /Bluefy|iPhone|iPad|iPod/i.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1);
  /* PeriPage advertises FEE7 (Techbrunch/peripage-p21, aaa4xu/peripage); FF00: Phomemo, Luck, PeriPage; the rest: serial-type ids of receipt and label printers */
  const EVERYWHERE = ['fee7', 'ff00'], IPHONE = ['ae00', 'abf0', 'ffe0', 'fff0', 'ffe6', '49535343-fe7d-4ae5-8fa9-9fafd205e455',
    'a002', '0000e0ff-3c17-d293-8e48-14fe2e4da212', '70954782-2d83-473d-9e5f-81e1d02d5273', 'be3dd650-2b3d-42f1-99c1-f0f749dd0678', '38eb4a80-c570-11e3-9507-0002a5d5c51b'];   /* second line: Supvan, Instax, LetraTag, Zebra */
  const base = pickerFilters, request = BT.request;
  pickerFilters = function(){
    const f = base(), seen = new Set(f.map(x => x.namePrefix || String(x.services)));
    const add = (k, x) => { if(!seen.has(k)){ seen.add(k); f.push(x); } }, name = n => (n.length >= 3 ? [n] : ['_', '-', ' '].map(x => n + x)).forEach(x => add(x, {namePrefix: x}));   /* 2 letters alone ("P2") would let headphones in */
    name('P2S');
    PRINTER_MODELS.forEach(m => { if(m.drv !== 'none') m.names.forEach(n => { name(n); if(/ /.test(n)) name(n.replace(/ /g, '_')); }); });   /* tables write "PPG A6", printers say "PPG_A6" */
    const C = window.TIMINI_CATALOG; if(C) Object.keys(C.names).forEach(n => { if(timiniReady({key: C.names[n], m: C.models[C.names[n]] || {}})) name(n); });
    if(window.V2 && !IOS){ const had = f.map(x => x.namePrefix).filter(Boolean); V2.names().forEach(n => { if(!had.some(h => n.startsWith(h))) name(n); }); }   /* the V2 drivers (src/printers/); names a shorter entry already covers are left out; on the iPhone names do not seem to count, so only their service ids are added */
    EVERYWHERE.concat(IOS ? IPHONE : []).forEach(s => add(fullU(s), {services: [fullU(s)]}));
    return f;
  };
  let missed = 0;   /* when the last short list was opened without a printer being chosen */
  BT.request = async function(opts){
    if(!IOS || !opts || !opts.filters) return request.apply(this, arguments);
    if(missed && Date.now() - missed < 60000){ missed = 0; log('Second try: showing every Bluetooth device', 'ok'); return request.call(this, {acceptAllDevices: true, optionalServices: opts.optionalServices}); }
    missed = Date.now();
    try{ const d = await request.apply(this, arguments); if(d) missed = 0; return d; }
    catch(e){ missed = Date.now(); window.fotiToast('Printer not in the list? Tap Connect again to see every device.'); throw e; }
  };
}
