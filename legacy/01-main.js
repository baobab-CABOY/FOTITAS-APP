
'use strict';
/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id);
const logEl = $('log');
function log(msg, kind){
  const d = document.createElement('div');
  if(kind) d.className = kind;
  d.textContent = new Date().toISOString().slice(11,23) + ' ' + msg;
  logEl.appendChild(d);
  while(logEl.childNodes.length > 600) logEl.removeChild(logEl.firstChild);
  logEl.scrollTop = logEl.scrollHeight;
}
const hex = dv => Array.from(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength))
  .map(b => b.toString(16).padStart(2,'0')).join(' ');
const short = u => { u = String(u).toLowerCase(); return u.length === 4 ? u : u.slice(4,8); };
function errStr(e){
  if(e instanceof Error) return e.name+': '+e.message;
  let j=''; try{ j=JSON.stringify(e, Object.getOwnPropertyNames(Object(e))); }catch(_){}
  return 'non-Error '+typeof e+' -> '+String(e)+' '+j;
}

function scrollToStage(){
  const el = $('mainStageCard');
  if(el) el.scrollIntoView({behavior:'smooth', block:'start'});
}

function triggerFlash(){
  const fl = $('flashOverlay');
  if(!fl) return;
  fl.classList.add('active');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      fl.classList.remove('active');
    });
  });
}

function setLiveCountdown(text){
  const ov = $('liveCountdownOverlay');
  const bd = $('liveCountdownBadge');
  if(text === null || text === undefined){
    ov.hidden = true;
    return;
  }
  bd.textContent = text;
  ov.hidden = false;
}

/* ---------- Collapsible Drawers & Console ---------- */
let stereoTabOpen = false, dexpTabOpen = false, dexpCamWanted = false;
/* V1.8.2: one handler, also used by cards made later (BETA generators, community mods) */
function tabToggleClick(btn){
    const target = $(btn.dataset.target);
    const card = btn.closest('.tab-card');
    const willOpen = target.hidden;
    if(willOpen && card && card.parentElement && card.parentElement.id === 'tabGrid')   /* V1.7.3: opening a mod closes the last one */
      document.querySelectorAll('#tabGrid > .tab-card.open').forEach(c => { if(c !== card){ const t = c.querySelector(':scope > .tab-toggle'); if(t) t.click(); } });
    target.hidden = !willOpen;
    card.classList.toggle('open', willOpen);

    stereoTabOpen = !$('tabStereoBody').hidden;
    dexpTabOpen = !$('tabDexpBody').hidden;

    if(stereoTabOpen || (dexpTabOpen && dexpCamWanted)) startDualSlotLive();   /* Dec 9: double exposure opens its camera only when asked */
    else stopDualSlotLive();

    if(btn.dataset.target === 'tabZineBody' && willOpen){
      if(activeZineSubTab === 'p3Optic') activeZineSubTab = stickerTab();
      if(activeZineSubTab !== 'p3Fav') updateZineLivePreview();
    }
    if(btn.dataset.target === 'tabOpticBody' && willOpen){ activeZineSubTab = 'p3Optic'; if(!(src && src.mod === 'optic')) opticDice(true); updateZineLivePreview(); }   /* V1.8.1: a fresh random pattern each time you open it */
    if(btn.dataset.target === 'tabBookletBody' && typeof window.z8Mode === 'function') window.z8Mode(willOpen);
    if(btn.dataset.target === 'tabStripBody') setTimeout(stripCardSync, 0);
}
function wireTabToggle(btn){ if(btn.dataset.wired) return; btn.dataset.wired = '1'; btn.addEventListener('click', () => tabToggleClick(btn)); }
document.querySelectorAll('.tab-toggle').forEach(wireTabToggle);

$('btnToggleConsole').addEventListener('click', () => {
  const body = $('advConsoleBody');
  const chev = $('consoleChev');
  const open = body.hidden;
  body.hidden = !open;
  chev.textContent = open ? '▾' : '▸';
});

/* ---------- Transport layer (DECISIONS 2026-11-29). New Bluetooth code talks to BT, never to navigator.bluetooth.
   Today the only backend is Web Bluetooth; Capacitor BLE / Web Serial can replace it later. ---------- */
const BT = {
  available(){ return !!navigator.bluetooth; },
  request(opts){ return navigator.bluetooth.requestDevice(opts); },
  async known(){ try{ return (navigator.bluetooth && navigator.bluetooth.getDevices) ? (await navigator.bluetooth.getDevices()) || [] : []; }catch(_){ return []; } },
  async connect(device){ return device.gatt.connect(); },
  async write(ch, bytes){
    const b = new Uint8Array(bytes.length); b.set(bytes);
    if(ch.properties.writeWithoutResponse && ch.writeValueWithoutResponse) await ch.writeValueWithoutResponse(b); else await ch.writeValue(b);
  },
  async notify(ch, cb){ ch.addEventListener('characteristicvaluechanged', ev => cb(ev.target.value)); await ch.startNotifications(); },
  disconnect(device){ if(device && device.gatt && device.gatt.connected) device.gatt.disconnect(); }
};

/* ---------- Printer catalog: one row per driver. The picker shows only devices matching a row (name prefix or
   advertised service); the ALL chip shows every device. Name lists come from public notes: UNVERIFIED per model. ---------- */
const f16 = h => '0000' + h + '-0000-1000-8000-00805f9b34fb';
const fullU = u => { u = String(u).toLowerCase(); return u.length === 4 ? f16(u) : u; };
const M02X_ALT_SVC = 'e7810a71-73ae-499d-8c15-faa9aef0c3f2';
const M02X_ALT_CHAR = 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f';
const NB_SVC = M02X_ALT_SVC, NB_CHR = M02X_ALT_CHAR;   /* Niimbot uses the same UUID pair as the Phomemo alt service */
const M02X_FF00_SVC = f16('ff00');
const CAT_AE30_SVC = f16('ae30');
const ESC_PAIRS = [['18f0', '2af1'], ['49535343-fe7d-4ae5-8fa9-9fafd205e455', '49535343-8841-43f4-a8d4-ecbe34729bb3'], ['ffe0', 'ffe1'], ['fff0', 'fff2']];

/* ---------- V1.7.7 printer model table (docs/PRINTER-CATALOGUE-COMPARISON.md). One row per model: which driver, head width,
   dpi, protocol variant and how much evidence exists. Name prefixes are matched longest first; a space, "_" or "-" in a table
   name also matches the other two. Sources: Photoboot src/printers/models.ts (MIT, 001d9e2), OpenTLP hardware records (CC0,
   cd3e4da), NiimBlueLib printer_models.ts + print_tasks (MIT, 1de2510), s04/phomemo (MIT), sgrankin/phomemo (MIT).
   ev: 'owner'    = prints for the FOTITAS owner (STATUS.md)
       'printed'  = printed on real hardware by the cited open-source project (not by FOTITAS)
       'reported' = protocol reported / implemented by others, nobody we can cite printed this exact model
       'new'      = FOTITAS port, not tried on any printer yet
       'none'     = known printer, FOTITAS has no driver for it yet
   drv: m02x / cat are the owner-working drivers (bytes locked by tests/t20.js). The rest are REG drivers. ---------- */
const EVIDENCE = {owner: 'works (owner-tested)', printed: 'printed by another open-source app, not yet by FOTITAS', reported: 'protocol from other apps, not tested on this model', new: 'new driver, not tested on any printer yet', none: 'known printer, no FOTITAS driver yet'};
const PRINTER_MODELS = [
  /* Phomemo, ESC/POS-style on FF00 */
  {id: 'ph_m02x', label: 'Phomemo M02X', drv: 'm02x', names: ['M02X', 'M02D', 'M02E', 'MR2', 'M02A', 'KP-Q1'], w: 384, dpi: 203, ev: 'owner'},
  {id: 'ph_m02', label: 'Phomemo M02 / T02', drv: 'm02x', names: ['M02', 'M02C', 'Mr.in', 'T02', 'T02E', 'Q02E', 'C02E', 'Memoking', 'Phomemo'], w: 384, dpi: 203, ev: 'reported', note: 'same bytes as the working M02X path (vivier/phomemo-tools M02 sequence)'},
  {id: 'ph_m02pro', label: 'Phomemo M02 Pro', drv: 'phomemo', v: 's04', names: ['M02 Pro', 'M02PRO', 'sandymaro', 'Mr.in_M02 Pro', 'Mr.in_M02PRO'], w: 576, dpi: 300, ev: 'printed', note: 's04/phomemo, tested on an M02 Pro'},
  {id: 'ph_m02s', label: 'Phomemo M02S', drv: 'phomemo', v: 's04', names: ['M02S', 'Mr.in_M02S'], w: 576, dpi: 300, ev: 'reported', note: 'width disputed: 576 (s04, Photoboot), 512 (sgrankin), 384 (OpenTLP)'},
  {id: 'ph_p2', label: 'Phomemo P2 / P2S', drv: 'phomemo', v: 'p2', names: ['P2'], w: 552, dpi: 300, ev: 'printed', note: 'Photoboot builds and tests on a P2S'},
  {id: 'ph_m03', label: 'Phomemo M03', drv: 'phomemo', v: 'mseries', names: ['M03'], w: 432, dpi: 203, ev: 'reported'},
  {id: 'ph_m200', label: 'Phomemo M200', drv: 'phomemo', v: 'mseries', names: ['M200'], w: 608, dpi: 203, ev: 'reported'},
  {id: 'ph_m250', label: 'Phomemo M250 / M260', drv: 'phomemo', v: 'mseries', names: ['M250', 'M260'], w: 576, dpi: 203, ev: 'reported'},
  {id: 'ph_m04', label: 'Phomemo M04S / M04AS', drv: 'phomemo', v: 'm04', names: ['M04S', 'M04AS'], w: 600, dpi: 300, ev: 'reported'},
  {id: 'ph_m110', label: 'Phomemo M110 / M120 (labels)', drv: 'm110', names: ['M110', 'M120', 'M102', 'M002', 'Q002', 'Q009', 'Q011', 'Q026', 'Q034', 'Q042', 'Q043', 'Q045', 'Q061', 'Q062', 'Q119', 'Q120', 'Q192', 'Q194', 'Q199', 'Q244', 'Q274', 'Q306', 'Q317', 'Q431', 'Q437', 'Q451', 'Q468', 'Q481', 'Q485', 'Q524', 'Q592', 'Q593'], w: 384, dpi: 203, ev: 'new', note: 'owner unit printed in pieces with V1.7.6; V1.7.7 sends one raster block per label'},
  {id: 'ph_m220', label: 'Phomemo M220 / M221 (labels)', drv: 'm110', names: ['M220', 'M221', 'Q054', 'Q155'], w: 576, dpi: 203, ev: 'reported'},
  {id: 'ph_dq', label: 'Phomemo D30 / Q30 / Q31 / Q32 (12 mm labels)', drv: 'dq', names: ['D30', 'D30S', 'Q30', 'Q31', 'Q32', 'D110'], w: 96, dpi: 203, ev: 'reported'},
  {id: 'ph_d35', label: 'Phomemo D35 / Q30S', drv: 'dq', names: ['D35', 'Q30S'], w: 120, dpi: 203, ev: 'reported'},
  {id: 'ph_d50', label: 'Phomemo D50', drv: 'dq', names: ['D50'], w: 192, dpi: 203, ev: 'reported'},
  {id: 'ph_p12', label: 'Phomemo P12 / A30 (tape)', drv: 'none', names: ['P12', 'P12 Pro', 'A30'], w: 96, dpi: 203, ev: 'none'},
  /* Cat printers on AE30. With AE03 present the device is always the MXW01 / V5X driver, whatever its name. */
  {id: 'cat_mxw01', label: 'MXW01 / V5X (Fun Print, WalkPrint)', drv: 'cat', names: ['MXW01', 'MXW13', 'MXW18', 'MXW-W5', 'V5X', 'C17', 'STICKERMATE', 'INSTANTPRINTPLUS', 'FLYINGTIGER', 'AC695X_PRINT', 'JK01', 'PORTABLEPRINTER', 'KERUI', 'BH03', 'Q15', 'Q17', 'REKA', 'HDMDT-00', 'M8HZ', 'HZ-M8', 'M13', 'ADQ19', 'QD01', 'JME13', 'JME15', 'LP28AI', 'BQTLY', 'STERENIA-PRINT', 'LEAPOM', 'IHEARTYARD', 'ELECOUTEK', 'Q25SZY', 'TCM747736', 'JME05', 'Q10', 'BHSZY', 'PD03', 'LP215', 'AI01', 'JK02', 'JP01', 'YY01', 'JK03', 'KERE03', 'YMX08', 'YMX10', 'CY08', 'KS03', 'HS03', 'JPH03', 'DY03', 'EY03', 'SY03', 'JY03', 'HDS03', 'GM01', 'PRINTER_Q8', 'DY05', 'D20', 'GD82', 'BW6', 'A12', 'JRP01', 'ZWY03', 'ZWY05', 'YT_PRINT', 'AI88', 'AI-82', 'GH03', '58T3', 'K33', 'MYFIRSTINSTAMAGIBOX', 'LH01', 'WUFK-PRT', 'MD-AICP20', 'M0XIPRINTER', 'K330', 'LH03', 'MAI10', 'MOXIPRINTER', 'V5-SE', 'YMXD2', 'YMXD3', 'WKN01', 'M9AI', 'YMXIN01', 'ZWY08', 'KS08', 'JK08', 'ARNSSIEN', 'YMX-M8AI', 'SL02', 'WZK-X11', 'YP09', 'TT-TPRINT', 'INSTAPRINT'], w: 384, dpi: 203, ev: 'reported', note: 'owner C9 prints with this driver; rebrand names from OpenTLP + Photoboot'},
  {id: 'cat_gb', label: 'Cat GB01-05 / GT01 / X5-X8 / LY0x', drv: 'gb0x', v: 'gb', names: ['GB01', 'GB02', 'GB03', 'GB04', 'GB05', 'GT01', 'GT02', 'GT04', 'GT08', 'GT09', 'LY01', 'LY02', 'LY03', 'LY05', 'X5', 'X6', 'X7', 'X8', 'X2H', 'X103H', 'SC03', 'MXTP'], w: 384, dpi: 203, ev: 'reported'},
  {id: 'cat_mx', label: 'Cat MX05-MX13 / YT01 / PD01', drv: 'gb0x', v: 'gb', names: ['MX05', 'MX06', 'MX08', 'MX09', 'MX10', 'MX11', 'MX12', 'MX13', 'MXW009', 'MXW010', 'YT01', 'YT02', 'PD01', 'BQ0'], w: 384, dpi: 203, ev: 'reported', note: 'GB bytes (OpenTLP, MeowPrinter); Photoboot uses a different MX init (not adopted, sources disagree)'},
  {id: 'cat_ly10', label: 'Cat LY10 / LY11 / LP100 (12 51 78)', drv: 'gb0x', v: 'prefixed', names: ['LY10', 'LY11', 'LP100'], w: 384, dpi: 203, ev: 'reported'},
  {id: 'cat_v5c', label: 'Cat YTB01 (V5C, 56 88)', drv: 'v5c', names: ['YTB01'], w: 384, dpi: 203, ev: 'reported'},
  {id: 'cat_a4', label: 'Cat JXM800 (A4, 1728 dots)', drv: 'none', names: ['JXM800', 'GG-D2100'], w: 1728, dpi: 203, ev: 'none'},
  {id: 'funny_lx', label: 'Funny Print LX-D / BH-01', drv: 'none', names: ['LX-D', 'BH-01'], w: 384, dpi: 203, ev: 'none'},
  /* LuckPrinter SDK family (Photoboot luck.ts) and PeriPage (OpenTLP peripage, A6+ BLE path observed by a third party) */
  {id: 'luck', label: 'LuckJingle D1 / L1 / S1, Crafts & Co, Lidl pocket printer', drv: 'luck', v: 'lujiang', names: ['LuckP_D1', 'LuckP_L1', 'LuckP_L3', 'LuckP_S1', 'LUCKJINGLE', 'DP_D1', 'DP_S1', 'DP-L1', 'C&Co', 'Seznik', 'Mini Pocket Printer', 'SILVERCREST', 'QIRUI'], w: 384, dpi: 203, ev: 'reported'},
  {id: 'ml_p50', label: 'Marklife P50', drv: 'luck', v: 'marklife', names: ['P50', 'LP50'], w: 384, dpi: 203, ev: 'reported'},
  {id: 'pp_a6p', label: 'PeriPage A6+ / C6+', drv: 'peripage', names: ['PeriPage+', 'PeriPage A6+', 'PPG A6+', 'PeriPage C6+', 'PPG C6+'], w: 576, dpi: 300, ev: 'reported', note: 'BLE path hardware-observed by ouor/my-bt-printers (via OpenTLP)'},
  {id: 'pp_a6', label: 'PeriPage A6 / C6 / P21', drv: 'peripage', names: ['PeriPage A6', 'PeriPage C6', 'PPG A6 SD', 'PPG P21 SD'], w: 384, dpi: 203, ev: 'reported'},
  {id: 'pp_hd', label: 'PeriPage A6 / P21 HD (304 dpi)', drv: 'peripage', names: ['PPG A6 HD', 'PPG A6 UD', 'PPG A6 UHD', 'PPG P21 HD', 'PPG P21 UD', 'PPG P21 UHD'], w: 384, dpi: 300, ev: 'reported'},
  {id: 'pp_p21p', label: 'PeriPage P21+ (compressed protocol)', drv: 'none', names: ['PPG P21+', 'PeriPage P21+'], w: 576, dpi: 300, ev: 'none'},
  {id: 'paperang', label: 'Paperang P1', drv: 'paperang', names: ['Paperang', 'MiaoMiaoJi'], w: 384, dpi: 203, ev: 'reported'},
  {id: 'paperang2', label: 'Paperang P2 / P2S', drv: 'paperang', names: ['Paperang_P2', 'Paperang P2'], w: 576, dpi: 300, ev: 'reported'},
  {id: 'marklife', label: 'Marklife label makers (P11 / P12 / P15 / L13 ...)', drv: 'none', names: ['P11', 'P15', 'P1S', 'P7', 'L13', 'L50', 'L80', 'LP15', 'LP90', 'LPC74', 'P50S', 'P80', 'P80S', 'D100', 'D200', 'D210', 'ET-Z0535', 'ET-Z0537'], w: 96, dpi: 203, ev: 'none'},
  /* Generic BLE ESC/POS receipt printers */
  {id: 'esc58', label: 'Receipt printer 58 mm (ESC/POS)', drv: 'escpos', names: ['MTP-', 'MPT-', 'PT-210', 'PT210', 'MP210', 'RPP02', 'Printer001', 'GOOJPRT'], w: 384, dpi: 203, ev: 'reported'},
  {id: 'esc80', label: 'Receipt printer 80 mm (ESC/POS)', drv: 'escpos', names: ['MPT-3', 'MTP-3'], w: 576, dpi: 203, ev: 'reported'},
  /* Niimbot (NiimBlueLib): v = print task; empty v = chosen from the protocol version the printer reports */
  {id:'nb_a1', label:'Niimbot A1', drv:'niimbot', names:['A1'], w:null, dpi:300, v:'', ids:[7424], dmax:5, ev:'reported'},
  {id:'nb_a1_pro', label:'Niimbot A1 PRO', drv:'niimbot', names:['A1 PRO'], w:null, dpi:300, v:'', ids:[7424], dmax:5, ev:'reported'},
  {id:'nb_a20', label:'Niimbot A20', drv:'niimbot', names:['A20'], w:400, dpi:203, v:'', ids:[2817], dmax:5, ev:'reported'},
  {id:'nb_a203', label:'Niimbot A203', drv:'niimbot', names:['A203'], w:400, dpi:203, v:'', ids:[2818], dmax:5, ev:'reported'},
  {id:'nb_a63', label:'Niimbot A63', drv:'niimbot', names:['A63'], w:851, dpi:300, v:'', ids:[2054], dmax:15, ev:'reported'},
  {id:'nb_a8', label:'Niimbot A8', drv:'niimbot', names:['A8'], w:576, dpi:203, v:'', ids:[256], dmax:5, ev:'reported'},
  {id:'nb_a8_p', label:'Niimbot A8 P', drv:'niimbot', names:['A8 P'], w:576, dpi:203, v:'', ids:[273], dmax:5, ev:'reported'},
  {id:'nb_b1', label:'Niimbot B1', drv:'niimbot', names:['B1'], w:384, dpi:203, v:'B1', ids:[4096], dmax:5, ev:'reported'},
  {id:'nb_b1_pro', label:'Niimbot B1 PRO', drv:'niimbot', names:['B1 PRO'], w:567, dpi:300, v:'D110M_V4', ids:[4097], dmax:5, ev:'reported'},
  {id:'nb_b1_se', label:'Niimbot B1 SE', drv:'niimbot', names:['B1 SE'], w:null, dpi:203, v:'', ids:[4098], dmax:5, ev:'reported'},
  {id:'nb_b11', label:'Niimbot B11', drv:'niimbot', names:['B11'], w:384, dpi:203, v:'', ids:[51457], dmax:15, ev:'reported'},
  {id:'nb_b16', label:'Niimbot B16', drv:'niimbot', names:['B16'], w:96, dpi:203, v:'', ids:[1792], dmax:3, ev:'reported'},
  {id:'nb_b18', label:'Niimbot B18', drv:'niimbot', names:['B18'], w:96, dpi:203, v:'', ids:[3584], dmax:3, ev:'reported'},
  {id:'nb_b18s', label:'Niimbot B18S', drv:'niimbot', names:['B18S'], w:96, dpi:203, v:'', ids:[3585], dmax:3, ev:'reported'},
  {id:'nb_b2', label:'Niimbot B2', drv:'niimbot', names:['B2'], w:384, dpi:203, v:'', ids:[6913], dmax:5, ev:'reported'},
  {id:'nb_b2_pro', label:'Niimbot B2 PRO', drv:'niimbot', names:['B2 PRO'], w:567, dpi:300, v:'', ids:[6912], dmax:5, ev:'reported'},
  {id:'nb_b203', label:'Niimbot B203', drv:'niimbot', names:['B203'], w:400, dpi:203, v:'', ids:[2816], dmax:5, ev:'reported'},
  {id:'nb_b21', label:'Niimbot B21', drv:'niimbot', names:['B21'], w:384, dpi:203, v:'B21_V1', ids:[768], dmax:5, ev:'reported'},
  {id:'nb_b21_pro', label:'Niimbot B21 PRO', drv:'niimbot', names:['B21 PRO'], w:591, dpi:300, v:'D110M_V4', ids:[785], dmax:5, ev:'reported'},
  {id:'nb_b21_c2b', label:'Niimbot B21 C2B', drv:'niimbot', names:['B21 C2B'], w:384, dpi:203, v:'B1', ids:[771,775], dmax:5, ev:'reported'},
  {id:'nb_b21_l2b', label:'Niimbot B21 L2B', drv:'niimbot', names:['B21 L2B'], w:384, dpi:203, v:'B21_L2B', ids:[769], dmax:5, ev:'reported'},
  {id:'nb_b21s', label:'Niimbot B21S', drv:'niimbot', names:['B21S'], w:384, dpi:203, v:'D110', ids:[777], dmax:5, ev:'reported'},
  {id:'nb_b21s_c2b', label:'Niimbot B21S C2B', drv:'niimbot', names:['B21S C2B'], w:384, dpi:203, v:'D110', ids:[776], dmax:5, ev:'reported'},
  {id:'nb_b3', label:'Niimbot B3', drv:'niimbot', names:['B3'], w:600, dpi:203, v:'', ids:[52993], dmax:5, ev:'reported'},
  {id:'nb_b31', label:'Niimbot B31', drv:'niimbot', names:['B31'], w:600, dpi:203, v:'', ids:[5632], dmax:5, ev:'reported'},
  {id:'nb_b32', label:'Niimbot B32', drv:'niimbot', names:['B32'], w:851, dpi:300, v:'', ids:[2049], dmax:15, ev:'reported'},
  {id:'nb_b32r', label:'Niimbot B32R', drv:'niimbot', names:['B32R'], w:851, dpi:300, v:'', ids:[2050], dmax:15, ev:'reported'},
  {id:'nb_b3s', label:'Niimbot B3S', drv:'niimbot', names:['B3S'], w:576, dpi:203, v:'', ids:[256,260,262], dmax:5, ev:'reported'},
  {id:'nb_b3s_a', label:'Niimbot B3S A', drv:'niimbot', names:['B3S A'], w:null, dpi:203, v:'', ids:[275], dmax:5, ev:'reported'},
  {id:'nb_b3s_p', label:'Niimbot B3S P', drv:'niimbot', names:['B3S P'], w:576, dpi:203, v:'', ids:[272], dmax:5, ev:'reported'},
  {id:'nb_b4', label:'Niimbot B4', drv:'niimbot', names:['B4'], w:832, dpi:203, v:'', ids:[6656], dmax:5, ev:'reported'},
  {id:'nb_b4_pro', label:'Niimbot B4 PRO', drv:'niimbot', names:['B4 PRO'], w:null, dpi:300, v:'', ids:[6657], dmax:5, ev:'reported'},
  {id:'nb_b50', label:'Niimbot B50', drv:'niimbot', names:['B50'], w:400, dpi:203, v:'', ids:[51713], dmax:15, ev:'reported'},
  {id:'nb_b50w', label:'Niimbot B50W', drv:'niimbot', names:['B50W'], w:384, dpi:203, v:'', ids:[51714], dmax:15, ev:'reported'},
  {id:'nb_c1', label:'Niimbot C1', drv:'niimbot', names:['C1'], w:178, dpi:300, v:'D110M_V4', ids:[5120], dmax:5, ev:'reported'},
  {id:'nb_d101', label:'Niimbot D101', drv:'niimbot', names:['D101'], w:192, dpi:203, v:'B1', ids:[2560], dmax:3, ev:'reported'},
  {id:'nb_d11', label:'Niimbot D11', drv:'niimbot', names:['D11'], w:96, dpi:203, v:'D11_V1', ids:[512], dmax:3, ev:'reported'},
  {id:'nb_d11_h', label:'Niimbot D11 H', drv:'niimbot', names:['D11 H'], w:142, dpi:300, v:'D110M_V4', ids:[528], dmax:5, ev:'reported'},
  {id:'nb_d11_pro', label:'Niimbot D11 PRO', drv:'niimbot', names:['D11 PRO'], w:142, dpi:300, v:'', ids:[531], dmax:5, ev:'reported'},
  {id:'nb_d110', label:'Niimbot D110', drv:'niimbot', names:['D110'], w:96, dpi:203, v:'D110', ids:[2304,2305], dmax:3, ev:'reported'},
  {id:'nb_d110_m', label:'Niimbot D110 M', drv:'niimbot', names:['D110 M'], w:96, dpi:203, v:'B1', ids:[2320], dmax:5, ev:'reported'},
  {id:'nb_d11s', label:'Niimbot D11S', drv:'niimbot', names:['D11S'], w:96, dpi:203, v:'D11_V1', ids:[514], dmax:3, ev:'reported'},
  {id:'nb_ep1c', label:'Niimbot EP1C', drv:'niimbot', names:['EP1C'], w:null, dpi:300, v:'D110M_V4', ids:[5121], dmax:5, ev:'reported'},
  {id:'nb_ep2m_h', label:'Niimbot EP2M H', drv:'niimbot', names:['EP2M H'], w:567, dpi:300, v:'', ids:[4610], dmax:5, ev:'reported'},
  {id:'nb_ep3m', label:'Niimbot EP3M', drv:'niimbot', names:['EP3M'], w:851, dpi:300, v:'', ids:[6402], dmax:5, ev:'reported'},
  {id:'nb_et10', label:'Niimbot ET10', drv:'niimbot', names:['ET10'], w:1600, dpi:203, v:'', ids:[5376], dmax:3, ev:'reported'},
  {id:'nb_h1', label:'Niimbot H1', drv:'niimbot', names:['H1'], w:96, dpi:203, v:'', ids:[3840], dmax:3, ev:'reported'},
  {id:'nb_h1s', label:'Niimbot H1S', drv:'niimbot', names:['H1S'], w:96, dpi:203, v:'H1S', ids:[4352], dmax:3, ev:'reported'},
  {id:'nb_k2', label:'Niimbot K2', drv:'niimbot', names:['K2'], w:448, dpi:203, v:'', ids:[6144], dmax:5, ev:'reported'},
  {id:'nb_k3', label:'Niimbot K3', drv:'niimbot', names:['K3'], w:640, dpi:203, v:'', ids:[4864], dmax:5, ev:'reported'},
  {id:'nb_k3_itd', label:'Niimbot K3 ITD', drv:'niimbot', names:['K3 ITD'], w:null, dpi:203, v:'', ids:[4868], dmax:5, ev:'reported'},
  {id:'nb_k3_w', label:'Niimbot K3 W', drv:'niimbot', names:['K3 W'], w:640, dpi:203, v:'', ids:[4865], dmax:5, ev:'reported'},
  {id:'nb_k4', label:'Niimbot K4', drv:'niimbot', names:['K4'], w:null, dpi:203, v:'', ids:[7168], dmax:15, ev:'reported'},
  {id:'nb_m2_h', label:'Niimbot M2 H', drv:'niimbot', names:['M2 H'], w:567, dpi:300, v:'B1', ids:[4608], dmax:5, ev:'reported'},
  {id:'nb_m3', label:'Niimbot M3', drv:'niimbot', names:['M3'], w:851, dpi:300, v:'', ids:[6400], dmax:5, ev:'reported'},
  {id:'nb_mp3k', label:'Niimbot MP3K', drv:'niimbot', names:['MP3K'], w:640, dpi:203, v:'', ids:[4866], dmax:5, ev:'reported'},
  {id:'nb_mp3k_w', label:'Niimbot MP3K W', drv:'niimbot', names:['MP3K W'], w:640, dpi:203, v:'', ids:[4867], dmax:5, ev:'reported'},
  {id:'nb_n1', label:'Niimbot N1', drv:'niimbot', names:['N1'], w:96, dpi:203, v:'B1', ids:[3586], dmax:3, ev:'reported'},
  {id:'nb_p1', label:'Niimbot P1', drv:'niimbot', names:['P1'], w:697, dpi:300, v:'', ids:[1024], dmax:5, ev:'reported'},
  {id:'nb_p18', label:'Niimbot P18', drv:'niimbot', names:['P18'], w:662, dpi:300, v:'', ids:[1026], dmax:5, ev:'reported'},
  {id:'nb_p1s', label:'Niimbot P1S', drv:'niimbot', names:['P1S'], w:662, dpi:300, v:'', ids:[1025], dmax:5, ev:'reported'},
  {id:'nb_s1', label:'Niimbot S1', drv:'niimbot', names:['S1'], w:384, dpi:203, v:'', ids:[51458], dmax:15, ev:'reported'},
  {id:'nb_s3', label:'Niimbot S3', drv:'niimbot', names:['S3'], w:384, dpi:203, v:'', ids:[51460], dmax:15, ev:'reported'},
  {id:'nb_s6', label:'Niimbot S6', drv:'niimbot', names:['S6'], w:576, dpi:203, v:'', ids:[261,259,258,257], dmax:5, ev:'reported'},
  {id:'nb_s6_p', label:'Niimbot S6 P', drv:'niimbot', names:['S6 P'], w:600, dpi:203, v:'', ids:[274], dmax:5, ev:'reported'},
  {id:'nb_t2s', label:'Niimbot T2S', drv:'niimbot', names:['T2S'], w:832, dpi:203, v:'', ids:[53250], dmax:20, ev:'reported'},
  {id:'nb_t6', label:'Niimbot T6', drv:'niimbot', names:['T6'], w:384, dpi:203, v:'', ids:[51715], dmax:15, ev:'reported'},
  {id:'nb_t7', label:'Niimbot T7', drv:'niimbot', names:['T7'], w:384, dpi:203, v:'', ids:[51717], dmax:15, ev:'reported'},
  {id:'nb_t8', label:'Niimbot T8', drv:'niimbot', names:['T8'], w:567, dpi:300, v:'', ids:[51718], dmax:15, ev:'reported'},
  {id:'nb_t8s', label:'Niimbot T8S', drv:'niimbot', names:['T8S'], w:851, dpi:300, v:'', ids:[2053], dmax:15, ev:'reported'},
  {id:'nb_tp2m_h', label:'Niimbot TP2M H', drv:'niimbot', names:['TP2M H'], w:591, dpi:300, v:'', ids:[4609], dmax:5, ev:'reported'},
  {id:'nb_z401', label:'Niimbot Z401', drv:'niimbot', names:['Z401'], w:851, dpi:300, v:'', ids:[2051], dmax:15, ev:'reported'}
];
const MODEL_BY_ID = Object.fromEntries(PRINTER_MODELS.map(m => [m.id, m]));
PRINTER_MODELS.forEach(m => { m.res = m.names.map(n => ({len: n.length, re: new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ _-]/g, '[ _-]?'), 'i')})); });
/* every table model whose name prefix matches, longest prefix first */
function modelMatches(name){
  if(!name) return [];
  const out = [];
  PRINTER_MODELS.forEach(m => { let best = 0; m.res.forEach(r => { if(r.re.test(name) && r.len > best) best = r.len; }); if(best) out.push({m, len: best}); });
  return out.sort((a, b) => b.len - a.len).map(x => x.m);
}
modelMatches.len = (m, name) => { let best = 0; m.res.forEach(r => { if(r.re.test(name) && r.len > best) best = r.len; }); return best; };
let curModel = null;

const PRINTERS = [
  {id: 'm02x',    label: 'Phomemo M02/M02S/M02X/T02',          status: 'owner reports M02X works', names: ['M02', 'Phomemo', 'T02', 'Mr.in']},
  {id: 'cat',     label: 'MXW01 cat (JEPEErbz C9)',            status: 'owner reports C9 works',   names: ['MXW01', 'MXW']},
  {id: 'gb0x',    label: 'Cat GB01/02/03, GT01, YT01, MX05-MX10', status: 'unverified',           names: ['GB0', 'GT01', 'YT01', 'MX05', 'MX06', 'MX08', 'MX09', 'MX10', 'MX11', 'X6', 'CAT', 'Cat']},
  {id: 'm110',    label: 'Phomemo M110/M120/M220 labels',      status: 'unverified',               names: ['M110', 'M120', 'M220']},
  {id: 'niimbot', label: 'Niimbot D11/D110/D101/B1/B18/B21',   status: 'unverified',               names: ['NIIMBOT', 'Niimbot', 'D11', 'D101', 'D110', 'B1', 'B18', 'B21', 'B203', 'B3S', 'B50']},
  {id: 'escpos',  label: 'Generic BLE ESC/POS receipt (58 mm)', status: 'unverified',              names: ['GOOJPRT', 'MTP', 'PT-210', 'PT210', 'Munbyn', 'MUNBYN', 'RPP', 'Xprinter', 'XP-', 'HPRT', 'PSF', 'MPT', 'BlueTooth Printer', 'Bluetooth Printer', 'BT Printer', 'Printer', 'POS', 'Thermal']},
  /* V1.7.7: cat family with the per-model recipe from the TiMini Print catalogue (vendor/timini/catalog.js). Picked by
     timiniMatch(name) after connecting, never by the picker list (the AE30 service filter already lists these printers). */
  {id: 'tiny',    label: 'Cat family, TiMini recipe',          status: 'unverified',               names: []}
];
[['v5c', 'Cat YTB01 (V5C)'], ['phomemo', 'Phomemo P2 / M02 Pro / M02S / M03 / M04'], ['dq', 'Phomemo D30 / Q30 labels'], ['peripage', 'PeriPage A6 / A6+'], ['luck', 'LuckJingle / Marklife P50'], ['paperang', 'Paperang P1 / P2']]
  .forEach(([id, label]) => PRINTERS.push({id, label, status: 'unverified', names: []}));
PRINTER_MODELS.forEach(m => { const p = PRINTERS.find(x => x.id === m.drv); if(!p || ['cat', 'gb0x', 'v5c', 'niimbot'].includes(m.drv)) return; m.names.forEach(n => { if(n.length >= 3 && !p.names.includes(n)) p.names.push(n); }); });
PRINTERS.forEach(p => { p.re = !p.names.length ? /(?!)/ : new RegExp('^(' + p.names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'i'); });
/* TiMini Print catalogue lookup (Apache-2.0 data, see vendor/timini/NOTICE). Exact name first (as TiMini itself decides),
   then case-insensitive, then without spaces, then the longest known prefix. Returns {key, m} or null. UNVERIFIED. */
function timiniMatch(name){
  const C = window.TIMINI_CATALOG; if(!C || !name) return null;
  const hit = k => k && C.models[k] ? {key: k, m: C.models[k]} : null;
  const n = String(name).trim(), up = n.toUpperCase(), ns = up.replace(/\s+/g, '');
  if(C.names[n]) return hit(C.names[n]);
  for(const k in C.names){ const K = k.toUpperCase(); if(K === up || K.replace(/\s+/g, '') === ns) return hit(C.names[k]); }
  /* names TiMini itself finds ambiguous stay unknown; short prefixes (P1, D1, X6…) are too loose to auto-pick */
  if((C.ambiguous || []).some(a => a.toUpperCase() === up)) return null;
  for(const [pfx, k] of C.prefixes) if(pfx.length >= 4 && up.startsWith(pfx.toUpperCase())) return hit(k);
  return null;
}
const timiniReady = r => !!(r && r.m.f === 'tiny' && !r.m.v && r.m.w === 384 && /^tiny_(raw|rle)$/.test(r.m.enc));
const printerById = id => PRINTERS.find(p => p.id === id) || null;
const printerByName = n => n ? PRINTERS.find(p => p.re.test(n)) || null : null;   /* first match wins: m02x before m110 is fixed by detectModel() */
/* advertised services that are printer-specific enough to list a device with an unknown name (generic UART UUIDs are left out on purpose) */
const PICKER_SVCS = [CAT_AE30_SVC, f16('af30'), f16('18f0'), NB_SVC];
function pickerFilters(){
  const seen = new Set(), f = [];
  PRINTERS.forEach(p => p.names.forEach(n => { if(!seen.has(n)){ seen.add(n); f.push({namePrefix: n}); } }));
  PICKER_SVCS.forEach(s => f.push({services: [s]}));
  try{ const pp = plActive(); if(pp && pp.namePrefix) f.push({namePrefix: pp.namePrefix}); if(pp && pp.service) f.push({services: [plU(pp.service)]}); }catch(_){}
  return f;
}

const SERVICES = [
  M02X_FF00_SVC,
  CAT_AE30_SVC,
  M02X_ALT_SVC,
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  ...['ae00','af30','abf0','ffe0','fff0','18f0','fee7','180a','180f','ffe6','fee0','ffa0']
    .map(f16)
];
function getC(svc, ch){ const m = gatt[fullU(svc)]; return (m && m[fullU(ch)]) || null; }
const PROPS = ['read','write','writeWithoutResponse','notify','indicate'];
let dev = null, server = null, writable = [], catChars = {}, m02xChar = null, printing = false, gatt = {}, regSubs = new Set();
let overheated = false, lastBattery = null, lastTemp = null, lastTempAt = 0, rxLastHex = '', rxRepeat = 0;

/* ---- Heat estimator: OUR model (unverified). Heat = black dots sent / budget, decaying exponentially while idle. ---- */
const heat = {pct: 0, t: performance.now()};
/* V1.8.4 owner request (2026-12-14, after real B1 use): Niimbot label printers (B1…) get twice the heat budget before the cool-down starts.
   Labels are short and the printer manages its own head; unverified on long jobs. Other printers unchanged. */
const HEAT_MULT = {niimbot: 2};
function heatBudget(){ let k = 1; try{ k = HEAT_MULT[$('printerModel').value] || 1; }catch(_){} return (+$('heatBudget').value || 500) * 1000 * k; }
function heatHalf(){ return +$('heatHalf').value || 20; }
function heatTick(){
  const n = performance.now();
  heat.pct *= Math.pow(0.5, (n - heat.t) / 1000 / heatHalf());
  heat.t = n; return heat.pct;
}
function heatAdd(dots){ heatTick(); heat.pct += dots / heatBudget() * 100; }
function monoDots(m, from, to){ let c = 0; for(let i = from; i < to; i++) c += m[i]; return c; }
/* Head temperature for the top chip (V1.3.4).
   Printer value: MXW01 status byte 10 (public notes say °C; unverified), used while < 90 s old and plausible.
   Otherwise an estimate from our heat model: 22 °C idle → ~65 °C at 100 % of the heat budget (rough guess). */
const TEMP_COOL = 35, TEMP_WARM = 50, TEMP_HOT = 60;
function headTemp(){
  const fresh = lastTemp != null && Date.now() - lastTempAt < 90000 && lastTemp >= 5 && lastTemp <= 95;
  if(fresh) return {c: lastTemp, real: true};
  return {c: Math.round(22 + Math.min(130, heatTick()) * 0.43), real: false};
}
function heatRefresh(){
  const p = heatTick();
  if(overheated) return;
  const chip = $('heatChip'), t = headTemp();
  chip.className = 'telem-chip ' + (t.c >= TEMP_HOT ? 'heat-hot' : t.c >= TEMP_WARM ? 'heat-warm' : t.c >= TEMP_COOL ? 'heat-ok' : 'heat-cool');
  $('heatTxt').textContent = (t.real ? '' : '≈') + t.c + '°C';
  chip.title = (t.real ? 'Printhead temperature reported by the printer (MXW01 status, unverified meaning).' : 'Estimated printhead temperature (no reading from this printer): based on black dots printed and cooling time. A guess, not a measurement.')
    + ' Blue = cool, green = fine, orange = warm (prints slow down), red = hot (stop). Heat budget used: '+Math.round(p)+'%.';
}
/* poll the MXW01 status (battery + temperature) while idle */
setInterval(() => {
  if($('printerModel').value !== 'cat' || !catChars.ae01 || !(dev && dev.gatt && dev.gatt.connected)) return;
  if(printing || isPrintingSessionActive || slitActive) return;
  getStatus().catch(() => {});
}, 30000);
function updBurn(){
  const b = $('burnBox');
  if(!last){ b.hidden = true; return; }
  const pct = monoDots(last.mono, 0, last.mono.length) / heatBudget() * 100;
  b.hidden = false;
  b.textContent = 'Burn ' + Math.round(pct) + '%';
  b.className = 'burn-box ' + (pct > 100 ? 'hot' : pct >= 80 ? 'warn' : '');
  b.title = 'Share of the heat budget this print uses (whole image incl. frame). Above 100% risks overheating in one print.';
}
/* V1.7.8 label lock: every print becomes exactly one label (cover-fit, centred on the 384 px head). Source: the printer when
   it reports its loaded label (Niimbot 0x59), else Advanced → "Fit every print to one label". A printer-reported size
   cannot be changed while that printer is connected. */
let labelLock = null;   /* {wMm, hMm, src: 'printer' | 'manual', name} */
function setPrinterNote(t){ const e = $('printerNote'); if(!e) return; e.textContent = t || ''; e.hidden = !t; }
function setLabelLock(l){
  labelLock = l && l.wMm > 0 && l.hMm > 0 ? l : null;
  const sel = $('labelSize'), info = $('labelLockInfo');
  if(sel){
    let o = [...sel.options].find(x => x.value === 'printer');
    if(labelLock && labelLock.src === 'printer'){ if(!o){ o = document.createElement('option'); o.value = 'printer'; sel.appendChild(o); } o.textContent = 'From the printer: '+labelLock.wMm+' × '+labelLock.hMm+' mm'; sel.value = 'printer'; sel.disabled = true; }
    else { if(o) o.remove(); sel.disabled = false; if(!labelLock) sel.value = 'off'; }
  }
  if(info) info.textContent = labelLock ? 'Prints are fitted to one '+labelLock.wMm+' × '+labelLock.hMm+' mm label'+(labelLock.src === 'printer' ? ' (read from the printer'+(labelLock.name ? ', roll '+labelLock.name : '')+')' : '')+'.' : '';
  if(labelLock) setPrinterNote('🏷 Label '+labelLock.wMm+' × '+labelLock.hMm+' mm'+(labelLock.src === 'printer' ? ' (read from the printer, locked)' : ' (Advanced → Fit every print to one label)')+': every print fits one label.');
  else if($('printerNote') && /^🏷/.test($('printerNote').textContent)) setPrinterNote('');
  try{ if(lastArgs) renderBitmapToView(...lastArgs); }catch(_){}
}
const LABEL_DRIVERS = ['m110', 'niimbot', 'dq'];
const labelOn = () => !!labelLock && LABEL_DRIVERS.includes($('printerModel').value);
/* V1.8.2 labels: the canvas is the label. LBL.orient 'L' turns the label (not the picture), LBL.bleed overshoots like a
   book's safe margin so small misalignment never shows white, LBL.panX/Y choose which part of the picture is on the label. */
const LBL = (() => { try{ return Object.assign({orient: 'P', bleed: 1, panX: .5, panY: .5}, JSON.parse(localStorage.getItem('fotitasLabel2') || '{}')); }catch(_){ return {orient: 'P', bleed: 1, panX: .5, panY: .5}; } })();
function lblSave(){ try{ localStorage.setItem('fotitasLabel2', JSON.stringify(LBL)); }catch(_){} }
function labelNativeOK(){ return !!(src && src.el && !src.bypass && !betaFx && !sidewaysBanner && !src.opticLong && $('mode').value !== 'off' && selectedStrips <= 1 && $('frame').value === 'none' && !getStampText() && !$('caption').value.trim()); }
function labelFit(o, nat){
  if(!labelOn() || !o || o.color || o.labelFit) return o;
  const W = Math.min(384, Math.round(labelLock.wMm * 8 / 8) * 8), H = Math.max(8, Math.round(labelLock.hMm * 8)), bp = Math.round((+LBL.bleed || 0) * 8);
  /* V1.8.2 review: never wider than this printer's head (D30 / D110: 96 dots), and never longer than the label (the overshoot is cut at both ends) */
  const md = (typeof modelOf === 'function') ? modelOf(($('printerModel') || {}).value) : null, HW = Math.max(8, Math.floor(Math.min(384, md && md.w ? md.w * 203 / (md.dpi || 203) : 384) / 8) * 8);
  const PW = Math.min(HW, W + 2 * bp), PH = H, LH = H + 2 * bp;
  const L = LBL.orient === 'L', CW = L ? LH : PW, CH = L ? PW : LH;   /* the composition with its safe margin, as the person sees the label */
  const s = Math.max(CW / o.w, CH / o.h), sw = CW / s, sh = CH / s, x0 = (o.w - sw) * Math.min(1, Math.max(0, LBL.panX)), y0 = (o.h - sh) * Math.min(1, Math.max(0, LBL.panY));
  let comp = null, native = false;
  if(nat && labelNativeOK()){ try{   /* V1.8.3: dither at the label's own size from the photo (was: re-sampling the finished dots = moiré, odd contrast, darker) */
    const R0 = cropRect(), a = CW / CH; let R = Object.assign({}, R0);
    if(R0.w / R0.h > a){ R.w = R0.h * a; R.x = R0.x + (R0.w - R.w) * Math.min(1, Math.max(0, LBL.panX)); } else { R.h = R0.w / a; R.y = R0.y + (R0.h - R.h) * Math.min(1, Math.max(0, LBL.panY)); }
    const g = computeGrayForSize(CW, CH, R); comp = ditherGrayToMono(g, CW, CH, $('mode').value, +$('th').value, +$('sf').value, 0, 1);
    if($('invert').checked) for(let i = 0; i < comp.length; i++) comp[i] ^= 1; native = true; }catch(e){ comp = null; } }
  if(!comp){ comp = new Uint8Array(CW * CH);
  for(let y = 0; y < CH; y++){ const sy = Math.min(o.h - 1, Math.max(0, Math.floor(y0 + y / s))); for(let x = 0; x < CW; x++){ const sx = Math.min(o.w - 1, Math.max(0, Math.floor(x0 + x / s))); comp[y * CW + x] = o.mono[sy * o.w + sx]; } } }
  const m = new Uint8Array(384 * PH), ox = (384 - PW) >> 1, nx = Math.round((+($('labelNudgeX') || {}).value || 0) * 8), ny = Math.round((+($('labelNudgeY') || {}).value || 0) * 8);
  for(let y = 0; y < PH; y++){ const ty = y + ny; if(ty < 0 || ty >= PH) continue;
    for(let x = 0; x < PW; x++){ const tx = ox + x + nx; if(tx < 0 || tx >= 384) continue; const yy = y + bp, v = L ? comp[(CH - 1 - x) * CW + yy] : comp[yy * CW + x]; m[ty * 384 + tx] = v; } }   /* landscape: turned 90° for the head */
  /* the view: the composition cut to the real label (bleed hidden), upright */
  const vb = Math.round((PW - W) / 2), vw = L ? H : W, vh = L ? W : H, view = new Uint8Array(vw * vh);
  for(let y = 0; y < vh; y++) for(let x = 0; x < vw; x++){ const cx = L ? x + bp : x + vb, cy = L ? y + vb : y + bp; view[y * vw + x] = comp[Math.min(CH - 1, cy) * CW + Math.min(CW - 1, cx)]; }
  return {mono: m, w: 384, h: PH, labelFit: true, native, W: PW, view: {mono: view, w: vw, h: vh}};
}
/* darkness compensation: thin the dots in dense areas just before printing (label stock spreads heat: owner, M110 "very too dark") */
function lighterFor(drv){ const d = {};   /* V1.8.3: default 0 for every printer (owner: the 35 % dot thinning did not help) */ try{ const v = JSON.parse(localStorage.getItem('fotitasLighter') || '{}'); if(v[drv] != null) return +v[drv]; }catch(_){} return d[drv] || 0; }
try{ if(!localStorage.getItem('fotitasLighter183')){ localStorage.setItem('fotitasLighter183', '1'); localStorage.removeItem('fotitasLighter'); } }catch(_){}   /* old values were dot-thinning % */
function lighterNow(){ try{ return Math.max(0, Math.min(100, lighterFor($('printerModel').value))) / 100; }catch(_){ return 0; } }
function darkComp(o, amt){
  if(!o || !o.mono || amt <= 0) return o; const w = o.w, h = o.h, M = o.mono, I = new Uint32Array((w + 1) * (h + 1));
  for(let y = 0; y < h; y++){ let r = 0; for(let x = 0; x < w; x++){ r += M[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + r; } }
  const B = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  const out = new Uint8Array(M), k = amt / 100, R = 2;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const i = y * w + x; if(!M[i]) continue;
    const xa = Math.max(0, x - R), xb = Math.min(w, x + R + 1), ya = Math.max(0, y - R), yb = Math.min(h, y + R + 1);
    const d = (I[yb * (w + 1) + xb] - I[ya * (w + 1) + xb] - I[yb * (w + 1) + xa] + I[ya * (w + 1) + xa]) / ((xb - xa) * (yb - ya));
    if(d > .3 && B[(y & 7) * 8 + (x & 7)] / 64 < k * (d - .3) / .7 * .75) out[i] = 0; }
  return Object.assign({}, o, {mono: out});
}
async function heatWait(target, jobId){
  let first = true;
  while(!streamAbort && jobId === currentPrintJobId && heatTick() > target){
    const secs = Math.ceil(heatHalf() * Math.log2(heat.pct / Math.max(1, target)));
    if(first){ log('FOTITAS heat guard (our estimate, not the printer): waiting ~'+secs+' s (est. heat '+Math.round(heat.pct)+'% → '+Math.round(target)+'%). Setting: Advanced → Heat-safe.','ok'); first = false; }
    $('info').textContent = 'FOTITAS heat guard: cooling ~'+secs+' s (estimate '+Math.round(heat.pct)+'%)';
    { const hn = $('heatNote'); if(hn){ hn.textContent = '🔥 FOTITAS cooling mode triggered: the print pauses to rest the head. Turn off in Advanced → Heat-safe.'; hn.hidden = false; } }
    await sleep(500);
  }
}

let isPrintingSessionActive = false;
let currentPrintJobId = null;

function renderFuseIcon(state){
  /* the Bluetooth rune only; state is shown by the button colour (green = connected, pulsing blue = printing) */
  $('fuseSvg').innerHTML = '<polyline points="6.5 6.5 17.5 17.5 12 23 12 1 17.5 6.5 6.5 17.5"/>';
}

function updateCamSign(connected){
  const btn = $('btnConnect');
  btn.classList.remove('ready', 'busy');
  if(printing || isPrintingSessionActive){
    btn.classList.add('busy');
    btn.title = 'Printing — busy';
    renderFuseIcon('busy');
  } else if(connected){
    btn.classList.add('ready');
    btn.title = 'Connected — printer ready';
    renderFuseIcon('ready');
  } else {
    btn.title = 'Connect via Bluetooth';
    renderFuseIcon('ble');
  }
}

function setHeatAlert(isHot, labelText){
  overheated = !!isHot;
  const chip = $('heatChip');
  const txt = $('heatTxt');
  if(overheated){
    chip.className = 'telem-chip heat-stop';
    txt.textContent = labelText || 'STOP/HOT';
    log('PRINTER OVERHEAT / STOP: '+txt.textContent,'err');
  } else {
    heatRefresh();
  }
  updPrint();
}

function setBatteryPct(pct){
  if(typeof pct === 'number' && !Number.isNaN(pct) && pct >= 0 && pct <= 100){
    lastBattery = pct;
    $('batTxt').textContent = pct + '%';
  }
}

function setState(connected){
  $('btnSend').disabled = !connected || !writable.length;
  updateCamSign(connected);
  updPrint();
}

async function attachDevice(targetDev){
  dev = targetDev;
  dev.addEventListener('gattserverdisconnected', () => {
    log('GATT disconnected','err');
    writable = []; catChars = {}; m02xChar = null; gatt = {}; lastTemp = null; regState.paused = false; fillWritable();
    if(labelLock && labelLock.src === 'printer'){ setLabelLock(null); restoreLabelPrefs(); }
    setState(false);
  });
  updateCamSign(false);
  server = await BT.connect(dev);
  log('GATT connected: '+(dev.name||'unnamed'),'ok');
  setState(true);
  await discover();
  autoPickModel();
  await regListen();
  fillWritable();
  setState(true);
  if($('printerModel').value === 'cat' && catChars.ae01) getStatus().catch(()=>{});
  if($('printerModel').value === 'niimbot' && !regDry() && REG.niimbot.find()){ nbState.info = null; nbIdentify(REG.niimbot.find(), 'connect').then(() => { if(!(labelLock && labelLock.src === 'printer')) askPaper(); }).catch(e => { log('Niimbot info: '+errStr(e), 'err'); askPaper(); }); }
  else if(['m110', 'dq'].includes($('printerModel').value)) askPaper();
}

async function autoReconnectKnown(){
  if(!BT.available()) return;
  try{
    const devices = await BT.known();
    if(!devices.length) return;
    const preferred = devices.find(d => printerByName(d.name || ''));
    if(preferred && (!dev || !dev.gatt || !dev.gatt.connected)){
      log('Auto-connecting to known printer: '+(preferred.name||preferred.id));
      await attachDevice(preferred);
    }
  }catch(_){}
}

/* Score every driver from the services found + the device name; highest wins. Hints only: the dropdown overrides. */
function detectModelScores(){
  const n = (dev && dev.name) || '';
  const ae01 = !!(getC('ae30', 'ae01') || catChars.ae01), ae03 = !!(getC('ae30', 'ae03') || catChars.ae03);
  const ff = !!(getC('ff00', 'ff02') || getC(NB_SVC, NB_CHR) || m02xChar), nb = !!getC(NB_SVC, NB_CHR);
  const es = ESC_PAIRS.find(([a, b]) => getC(a, b));
  const is = id => printerById(id).re.test(n);
  const sc = {
    m110:    ff && is('m110') ? 3 : 0,
    m02x:    ff ? (is('m02x') ? 2 : 1) : 0,
    cat:     ae01 && ae03 ? (is('cat') ? 3 : 2) : 0,
    gb0x:    ae01 && !ae03 ? (is('gb0x') ? 3 : 2) : 0,
    niimbot: nb && is('niimbot') ? 3 : 0,
    escpos:  es ? (is('escpos') ? 2 : (es[0] === '18f0' || es[0].length > 4 ? 1 : 0.5)) : 0,
    tiny:    ae01 && !(ae03 && is('cat')) && timiniReady(timiniMatch(n)) ? 4 : 0   /* recipe beats a guess; SC03h has ae03 too */
  };
  const tm = timiniMatch(n);
  if(tm) log('TiMini catalogue: "'+n+'" = '+tm.key+' (family '+tm.m.f+(tm.m.v ? ' / '+tm.m.v : '')+', '+tm.m.w+' px, '+(tm.m.spp ? 'Classic preferred' : 'BLE')+', from '+tm.m.o.join(', ')+')'+(timiniReady(tm) ? '' : ' · this family is not ported to FOTITAS yet'));
  let best = null, bs = 0;
  for(const id in sc) if(sc[id] > bs){ bs = sc[id]; best = id; }
  log('Detect: name "'+n+'" · ae01 '+ae01+' ae03 '+ae03+' ff02 '+ff+' niimbot '+nb+' escpos '+!!es+' → '+(best || 'none')+' ('+bs+')');
  if(!best){ const p = printerByName(n); if(p) best = p.id; }
  return best;
}
/* V1.7.7: name table first. Rules that protect the owner-working printers: AE30 + AE03 = MXW01 driver unless TiMini has a tiny recipe;
   a name the table does not know falls back to the old service scores (so an unknown FF00 printer still gets M02X, as before),
   but the log now says it is a guess. A known printer without a FOTITAS driver is named, not sent wrong bytes. */
function detectModel(){
  const scored = detectModelScores(), n = (dev && dev.name) || '';
  const ae01 = !!(getC('ae30', 'ae01') || catChars.ae01), ae03 = !!(getC('ae30', 'ae03') || catChars.ae03);
  const fits = drv => drv === 'm02x' ? !!m02xChar : drv === 'cat' ? (ae01 && ae03) : !!(REG[drv] && REG[drv].find && REG[drv].find());
  const cands = modelMatches(n);
  curModel = null;
  if(ae01 && ae03 && scored !== 'tiny' && !(cands[0] && cands[0].drv === 'm02x' && m02xChar)){ curModel = cands.find(m => m.drv === 'cat') || MODEL_BY_ID.cat_mxw01; return 'cat'; }
  if(scored === 'tiny') return 'tiny';   /* merge with main V1.7.7: a TiMini per-model recipe beats the generic GB0x guess (both unverified) */
  for(let i = 0; i < cands.length;){   /* candidates grouped by matched prefix length, longest first; 'none' wins only inside its group */
    const len = modelMatches.len(cands[i], n), group = []; while(i < cands.length && modelMatches.len(cands[i], n) === len) group.push(cands[i++]);
    const ok = group.find(m => m.drv !== 'none' && !(m.drv === 'gb0x' && ae03) && fits(m.drv));
    if(ok){ curModel = ok; return ok.drv; }
    const none = group.find(m => m.drv === 'none'); if(none){ curModel = none; return null; }
  }
  if(scored){ curModel = PRINTER_MODELS.find(m => m.drv === scored) || null; log('Name "'+n+'" is not in the printer table: "'+scored+'" is a guess from its Bluetooth services. If printing fails, pick the model by hand and send a printer report.', 'err'); }
  return scored;
}
function fillVariant(keep){
  const sel = $('printerVariant'); if(!sel) return;
  const drv = $('printerModel').value, list = PRINTER_MODELS.filter(m => m.drv === drv);
  sel.innerHTML = list.map(m => '<option value="'+m.id+'">'+m.label+' · '+m.w+' dots</option>').join('') || '<option value="">(one model)</option>';
  if(!(keep && curModel) && (!curModel || curModel.drv !== drv)) curModel = list[0] || null;
  if(curModel && curModel.drv === drv) sel.value = curModel.id;
  const ev = $('printerEvidence'); if(ev) ev.textContent = curModel ? EVIDENCE[curModel.ev] + (curModel.note ? ' · ' + curModel.note : '') : '';
}
function autoPickModel(){
  if($('printerModel').value === 'custom'){ log('Using your printer profile (★), not auto-detection.', 'ok'); return; }
  const id = detectModel(), sel = $('printerModel');
  if(!id && curModel && curModel.drv === 'none'){ log('Known printer: '+curModel.label+'. FOTITAS has no driver for it yet, so nothing will be sent. Please send a printer report (Cannot see your printer?).', 'err'); fillVariant(true); return; }
  if(!id){ log('Printer type not recognised from its services/name. Pick a model in the top-left list, then paste the log.', 'err'); return; }
  const p = printerById(id);
  if(sel.value !== id) sel.value = id;   /* programmatic: does not fire "change" */
  sel.selectedIndex = [...sel.options].findIndex(o => o.value === id);   /* Bluefy: make sure the visible label follows */
  const cm = curModel && curModel.drv === id ? curModel : null; fillVariant();
  if(cm) log('Detected: '+cm.label+' → driver '+id+' · '+EVIDENCE[cm.ev]+(cm.note ? ' ('+cm.note+')' : ''), cm.ev === 'owner' ? 'ok' : 'err');
  else log('Detected: '+p.label+' ['+p.status+']'+(p.status === 'unverified' ? ' — bytes are guesses until a real print works' : ''), p.status === 'unverified' ? 'err' : 'ok');
}

async function connect(){
  if(dev && dev.gatt && dev.gatt.connected){
    log('Already connected to '+(dev.name||'printer'),'ok');
    return;
  }
  if(!BT.available()){ log('Web Bluetooth unavailable in this browser.','err'); return; }
  try{
    const showAll = !!($('bleAll') && $('bleAll').checked);
    const optionalServices = Array.from(new Set(SERVICES.map(s => s.toLowerCase())));
    log('Requesting a printer via Bluetooth' + (showAll ? ' (ALL devices)' : ' (known printers only: ' + PRINTERS.map(p => p.id).join(', ') + '; tick ALL if yours is missing)') + '…');
    const picked = showAll
      ? await BT.request({acceptAllDevices: true, optionalServices})
      : await BT.request({filters: pickerFilters(), optionalServices});
    if(!picked) throw new Error('No device selected');
    const hint = printerByName(picked.name || '');
    log('Selected: "'+(picked.name||'unnamed')+'"'+(hint ? ' (name looks like '+hint.label+')' : ' (name not in the printer list)'));
    if(hint) $('printerModel').value = hint.id;
    await attachDevice(picked);
  }catch(e){
    log(errStr(e),'err');
    setState(false);
  }
}

async function discover(){
  writable = []; catChars = {}; m02xChar = null; gatt = {}; regSubs = new Set();
  let services = [];
  try{ services = await server.getPrimaryServices(); }
  catch(e){ log('getPrimaryServices failed: '+e.name+': '+e.message,'err'); }
  log('Services found: '+services.length);
  for(const s of services){
    log('SERVICE '+s.uuid);
    let chars = [];
    try{ chars = await s.getCharacteristics(); }
    catch(e){ log('  getCharacteristics failed: '+e.message,'err'); continue; }
    const gm = gatt[fullU(s.uuid)] = {};
    for(const c of chars){
      gm[fullU(c.uuid)] = c;
      const p = PROPS.filter(k => c.properties[k]);
      log('  CHAR '+c.uuid+' ['+p.join(',')+']');
      if(c.properties.write || c.properties.writeWithoutResponse) writable.push({svc:s.uuid, c});
      if(short(s.uuid) === 'ae30') catChars[short(c.uuid)] = c;
      if(short(s.uuid) === 'ff00' && short(c.uuid) === 'ff02') m02xChar = c;
      if(fullU(s.uuid) === M02X_ALT_SVC && fullU(c.uuid) === M02X_ALT_CHAR) m02xChar = c;
      if((c.properties.notify || c.properties.indicate) && (short(s.uuid) === 'ae30' || short(s.uuid) === 'ff00')){
        try{
          await BT.notify(c, dv => {
            const hx = hex(dv);
            if(hx === rxLastHex){ rxRepeat++; if(rxRepeat % 100 === 0) log('RX '+short(c.uuid)+': '+hx+' ×'+rxRepeat,'rx'); }
            else { rxLastHex = hx; rxRepeat = 1; log('RX '+short(c.uuid)+': '+hx,'rx'); }
            if(dv.byteLength === 3 && dv.getUint8(0) === 0x1a) m02xNote(dv.getUint8(1), dv.getUint8(2));
            onNotify(short(c.uuid), dv);
            regRx(dv);
          });
          regSubs.add(fullU(c.uuid));
          log('  notifications on for '+short(c.uuid));
        }catch(e){ log('  startNotifications '+short(c.uuid)+' failed: '+e.message,'err'); }
      }
    }
  }
  if(!m02xChar){
    try{
      const s = await server.getPrimaryService(M02X_FF00_SVC);
      m02xChar = await s.getCharacteristic('0000ff02-0000-1000-8000-00805f9b34fb');
    }catch(_){
      try{
        const s2 = await server.getPrimaryService(M02X_ALT_SVC);
        m02xChar = await s2.getCharacteristic(M02X_ALT_CHAR);
      }catch(__){}
    }
  }
  if(!services.length) log('No services visible: the printer may need its service UUID added to the app list. Paste this log.','err');
  fillWritable();
  log('Discovery done.','ok');
}

function fillWritable(){
  const sel = $('wsel');
  sel.innerHTML = '';
  if(!writable.length){ sel.innerHTML = '<option value="">No writable characteristic yet</option>'; return; }
  writable.forEach((w,i) => {
    const o = document.createElement('option');
    o.value = i; o.textContent = short(w.svc)+' / '+short(w.c.uuid);
    sel.appendChild(o);
  });
  const model = $('printerModel').value, rc = regChar(model);
  const pref = rc ? writable.findIndex(w => w.c === rc)
    : model === 'm02x'
    ? writable.findIndex(w => short(w.c.uuid) === 'ff02' || w.c.uuid.toLowerCase() === M02X_ALT_CHAR)
    : writable.findIndex(w => short(w.c.uuid) === 'ae01');
  if(pref >= 0) sel.value = pref;
}
async function sendHex(){
  const w = writable[+$('wsel').value];
  if(!w){ log('No characteristic selected','err'); return; }
  const clean = $('hexin').value.replace(/0x/gi,'').replace(/[^0-9a-f]/gi,'');
  if(!clean || clean.length % 2){ log('Bad hex input','err'); return; }
  const bytes = new Uint8Array(clean.match(/../g).map(h => parseInt(h,16)));
  for(let i = 0; i + 2 < bytes.length; i++) if(bytes[i] === 0x1F && bytes[i + 1] === 0x11 && bytes[i + 2] > 0x14){
    if(sendHex.armed !== clean){ sendHex.armed = clean; log('STOP: 1F 11 '+bytes[i + 2].toString(16)+' is above 1F 11 14. Probing those opcodes reportedly bricked a Phomemo M02X (sgrankin/phomemo). Tap Send again only if you are sure.', 'err'); return; }
  }
  sendHex.armed = null;
  try{
    log('TX '+short(w.c.uuid)+': '+hex(bytes),'tx');
    if(w.c.properties.writeWithoutResponse && w.c.writeValueWithoutResponse) await w.c.writeValueWithoutResponse(bytes);
    else await w.c.writeValue(bytes);
    log('  write ok');
  }catch(e){ log('Write failed: '+e.name+': '+e.message,'err'); }
}

function disconnect(){
  if(dev && dev.gatt && dev.gatt.connected){ log('Disconnecting…'); dev.gatt.disconnect(); }
  setState(false);
}

async function copyLog(){
  const text = logEl.innerText;
  try{ await navigator.clipboard.writeText(text); log('Log copied.','ok'); return; }catch(e){}
  const r = document.createRange(); r.selectNodeContents(logEl);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  log('Clipboard blocked: log selected, use Copy from the iOS menu.','err');
}

/* ---------- Creative Pipeline & Unified Frame Stamp Rendering ---------- */
const W = 384;
const KERNELS = {
  fs:[[1,0,7/16],[-1,1,3/16],[0,1,5/16],[1,1,1/16]],
  atk:[[1,0,1/8],[2,0,1/8],[-1,1,1/8],[0,1,1/8],[1,1,1/8],[0,2,1/8]],
  stucki:[[1,0,8/42],[2,0,4/42],[-2,1,2/42],[-1,1,4/42],[0,1,8/42],[1,1,4/42],[2,1,2/42],[-2,2,1/42],[-1,2,2/42],[0,2,4/42],[1,2,2/42],[2,2,1/42]]
};
const BAYER = (() => {
  let m = [0], n = 1;
  while(n < 8){
    const nm = new Array(4*n*n);
    for(let y = 0; y < n; y++) for(let x = 0; x < n; x++){
      const v = m[y*n+x];
      nm[y*2*n+x] = 4*v; nm[y*2*n+x+n] = 4*v+2; nm[(y+n)*2*n+x] = 4*v+3; nm[(y+n)*2*n+x+n] = 4*v+1;
    }
    m = nm; n *= 2;
  }
  return m;
})();
const ASCII_RAMP = ' .:-=+*#%@';

const view = $('view'), vid = $('vid'), vidWrap = $('vidWrap'), slitCv = $('slitCv'), work = document.createElement('canvas');
const DESKTOP = typeof matchMedia === 'function' && matchMedia('(pointer:fine)').matches && !matchMedia('(pointer:coarse)').matches && !/iPhone|iPad|Android/i.test(navigator.userAgent);
if(DESKTOP) document.documentElement.classList.add('desktop');
let betaFx = null;   /* live effect hook (BETA lab ASCII): canvas -> canvas */
let src = null, rot = 0, mirror = false, facing = 'environment', stream = null, last = null, raf = 0, lastUrl = null;
let slitActive = false, slitRaf = 0, slitPos = 0, slitAccum = null, slitDirOsc = 1, scanMode = 'once';
let posterStrips = [], activeStripIdx = 0, selectedStrips = 1, sidewaysBanner = false;
let currentZoom = 100, cropCx = 0.5, cropCy = 0.5, lastSrcRef = null, lastArgs = null, nextSrcMod = null;
/* V1.6.0 Canvas: canvasW / canvasH = share of the (zoomed) frame kept across / down. 1 = whole. */
let canvasMode = false, canvasW = 1, canvasH = 1;
const CANVAS_MIN = 0.15;
/* Mural, single-frame mural and the 3D card: zoom only looks closer, it never crops the print */
function viewOnlyZoom(){ return !!(src && (src.pano || src.mod === 'fresco' || src.mod === 'banner' || src.mod === 'optic' || src.stereoCard)); }   /* V1.8.2: Optical zoom = look closer, never crop the strip */   /* Dec 9b: banner zoom = look around, not crop */
const PRINT_MAX_ROWS = 24000;   /* Dec 9b: ~3 m; was 3600 with a frame and 8000 without (banners stopped midway) */
function canvasAllowed(){ return !!src && !viewOnlyZoom() && !sidewaysBanner; }
function cvF(){ return canvasAllowed() ? {w: canvasW, h: canvasH} : {w: 1, h: 1}; }
let currentLookKey = 'portrait', lookCustom = false;
function updSplitDots(){ const bm = (src && src.mod === 'beta' && src.bm) || '', mp = {dotStkSheet: 'sticker', dotReceipt: 'receipt', dotSmear: 'smear', dotAscii: 'ascii', dotSketch: 'sketch', dotHaiku: 'haiku', dotMorph: 'morph', dotDoodle: 'doodle'};
  Object.entries(mp).forEach(([d, k]) => { const e = $(d); if(e) e.classList.toggle('on', bm === k || (betaFx && $('betaMod') && $('betaMod').value === k)); });
  const fm = $('dotMirror'); if(fm) fm.classList.toggle('on', !!betaFx && $('tabMirrorCard') && $('tabMirrorCard').classList.contains('open')); }
function updTabDots(){ try{ updSplitDots(); }catch(_){}
  const m = (src && src.mod) || '';
  const on = {dotStereo: m === 'stereo', dotDexp: m === 'dexp', dotPoster: selectedStrips > 1 || !!posterGap, dotStrip: !stripSaved && (selectedStrips > 1 || !!posterGap), dotFrame: $('frame').value !== 'none' || !!$('caption').value.trim() || !!getStampText(), dotZine: m === 'zine', dotOptic: m === 'optic', dotPixel: m === 'pixel',
    dotWeird: m === 'weird' || (slitActive && scanMode === 'weird'), dotPano: m === 'fresco', dotBeta: m === 'beta', dotBlend: m === 'blend', dotBooth: m === 'booth' || m === 'scan'};
  for(const id in on){ const e = $(id); if(e) e.classList.toggle('on', !!on[id]); }
}

function lockY(){ return sidewaysBanner && !viewOnlyZoom(); }
function clampCrop(){
  const z = currentZoom / 100, f = cvF(), hx = 0.5 * f.w / z, hy = 0.5 * f.h / z;
  cropCx = Math.min(1 - hx, Math.max(hx, cropCx));
  cropCy = lockY() ? 0.5 : Math.min(1 - hy, Math.max(hy, cropCy));
}
function stageW(){ const b = $('stageBox'); return Math.max(80, (b ? b.clientWidth : 340) - 10); }
function stageMaxH(){ return Math.max(140, Math.round(window.innerHeight * 0.38) - 8); }
function fitView(){
  /* "Contain": the WHOLE image is always visible. Scale to fit both the stage width and height. */
  if(!view.width || !view.height) return;
  const s = Math.min(stageW() / view.width, stageMaxH() / view.height);
  view.style.width = Math.max(1, Math.round(view.width * s)) + 'px';
  view.style.height = Math.max(1, Math.round(view.height * s)) + 'px';
  view.style.imageRendering = s > 1 ? 'pixelated' : 'auto';
}
function applyZoom(){
  clampCrop();
  const z = currentZoom / 100, f = cvF(), hx = 0.5 * f.w / z, hy = 0.5 * f.h / z;
  $('zoomVal').textContent = Math.round(currentZoom) + '%';
  const cv = canvasMode && canvasAllowed();
  const sc = document.querySelector('.stage-card'); if(sc) sc.classList.toggle('canvas-on', cv);
  if($('btnCanvas')){ $('btnCanvas').classList.toggle('on', canvasMode); $('btnCanvas').textContent = '⬚'; }
  if(cv){
    /* Canvas: X slider = width kept (right end = full), Y slider = height kept (top = full) */
    $('panX').disabled = false; $('panY').disabled = false;
    $('panX').value = Math.round((canvasW - CANVAS_MIN) / (1 - CANVAS_MIN) * 1000);
    $('panY').value = Math.round((1 - canvasH) / (1 - CANVAS_MIN) * 1000);
  } else {
    const enX = hx < 0.4999, enY = hy < 0.4999 && !lockY();
    $('panX').disabled = !enX;
    $('panY').disabled = !enY;   /* long images: zoom shortens the length, full height stays */
    $('panX').value = enX ? Math.round((cropCx - hx) / (1 - 2*hx) * 1000) : 500;
    $('panY').value = enY ? Math.round((cropCy - hy) / (1 - 2*hy) * 1000) : 500;
  }
  if(labelOn() && !cv && currentZoom <= 100){ $('panX').disabled = false; $('panY').disabled = false; $('panX').value = Math.round(LBL.panX * 1000); $('panY').value = Math.round(LBL.panY * 1000); }   /* V1.8.2 */
  $('stageBox').classList.add('centered');
  fitView();
}
let zraf = 0;
function zoomChanged(){
  if(viewOnlyZoom() && lastArgs){
    cancelAnimationFrame(zraf);
    zraf = requestAnimationFrame(() => { if(lastArgs) renderBitmapToView(lastArgs[0], lastArgs[1], lastArgs[2], lastArgs[3]); });
  } else schedule();
}
$('zoomSlider').addEventListener('input', e => {
  currentZoom = Math.min(400, Math.max(100, +e.target.value || 100));
  applyZoom(); zoomChanged();
});
$('panX').addEventListener('input', e => {
  if(labelOn() && !canvasMode && currentZoom <= 100){ LBL.panX = +e.target.value / 1000; lblSave(); if(lastArgs) renderBitmapToView(...lastArgs); return; }   /* V1.8.2: label mode: choose the part of the picture on the label */
  if(canvasMode && canvasAllowed()){ canvasW = CANVAS_MIN + (+e.target.value / 1000) * (1 - CANVAS_MIN); clampCrop(); zoomChanged(); return; }
  const h = 0.5 * cvF().w / (currentZoom / 100);
  cropCx = h + (+e.target.value / 1000) * (1 - 2*h); clampCrop(); zoomChanged();
});
$('panY').addEventListener('input', e => {
  if(labelOn() && !canvasMode && currentZoom <= 100){ LBL.panY = +e.target.value / 1000; lblSave(); if(lastArgs) renderBitmapToView(...lastArgs); return; }
  if(canvasMode && canvasAllowed()){ canvasH = 1 - (+e.target.value / 1000) * (1 - CANVAS_MIN); clampCrop(); zoomChanged(); return; }
  const h = 0.5 * cvF().h / (currentZoom / 100);
  cropCy = h + (+e.target.value / 1000) * (1 - 2*h); clampCrop(); zoomChanged();
});
$('btnCanvas').addEventListener('click', () => {
  canvasMode = !canvasMode;
  if(canvasMode && src && !canvasAllowed()) log('Crop: not for Mural, the 3D card or long sideways prints (zoom only looks closer there).', 'err');
  else log(canvasMode ? 'Crop ON: ← → = width, ↑ ↓ = height. Tap again to move the crop instead.' : 'Crop OFF: sliders move the crop again (the new size is kept).', 'ok');
  applyZoom();
});
window.addEventListener('resize', fitView);

function syncSoftSliderVisibility(){
  const m = $('mode').value;
  $('softRow').hidden = (m !== 'soft');
}

function schedule(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }

function blank(){
  view.width = W; view.height = 240;
  const c = view.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0,0,W,240);
  c.fillStyle = '#666'; c.font = '14px monospace'; c.textAlign = 'center';
  c.fillText('Live / Booth / Stereo / Double Exp / Mural', W/2, 124);
  last = null;
  applyZoom();
}

function getStampText(){
  const opt = $('stampOpt').value;
  const cap = $('caption').value.trim();
  const d = new Date();
  const yyyy = d.getFullYear(), mm = String(d.getMonth()+1).padStart(2,'0'), dd = String(d.getDate()).padStart(2,'0');
  const hh = String(d.getHours()).padStart(2,'0'), mi = String(d.getMinutes()).padStart(2,'0');
  if(opt === 'date') return cap ? `${cap} · ${yyyy}.${mm}.${dd}` : `${yyyy}.${mm}.${dd}`;
  if(opt === 'datetime') return cap ? `${cap} · ${yyyy}.${mm}.${dd} ${hh}:${mi}` : `${yyyy}.${mm}.${dd} ${hh}:${mi}`;
  if(opt === 'sign') return cap;
  return '';
}

/* ditherGrayToMono with optional dotScale (1 = 1px dot, 2 = 2x2 dot cell, 3 = 3x3 dot cell) */
function ditherGrayToMono(g, w, h, mode, t, sfVal, yOff, dotScale){
  if(mode === 'off') mode = 'fs';   /* Off look has no dither of its own; print fallback */
  yOff = yOff || 0;
  dotScale = Math.max(1, Math.round(dotScale || 1));   /* V1.7.3: whole dots only (fractional = NaN reads) */
  const mono = new Uint8Array(w * h);

  if(dotScale > 1){
    const gw = Math.max(1, Math.ceil(w / dotScale));
    const gh = Math.max(1, Math.ceil(h / dotScale));
    const coarse = new Float32Array(gw * gh);
    for(let gy = 0; gy < gh; gy++){
      for(let gx = 0; gx < gw; gx++){
        let sum = 0, cnt = 0;
        for(let dy = 0; dy < dotScale; dy++){
          for(let dx = 0; dx < dotScale; dx++){
            const sx = gx * dotScale + dx, sy = gy * dotScale + dy;
            if(sx < w && sy < h){ sum += g[sy * w + sx]; cnt++; }
          }
        }
        coarse[gy * gw + gx] = cnt ? (sum / cnt) : 255;
      }
    }
    const subMono = ditherGrayToMono(coarse, gw, gh, mode, t, sfVal, Math.floor(yOff / dotScale), 1);
    for(let y = 0; y < h; y++){
      const sy = Math.min(gh - 1, Math.floor(y / dotScale));
      for(let x = 0; x < w; x++){
        const sx = Math.min(gw - 1, Math.floor(x / dotScale));
        mono[y * w + x] = subMono[sy * gw + sx];
      }
    }
    return mono;
  }

  if(mode === 'gameboy'){
    const scale = 3, gw = Math.floor(w / scale), gh = Math.floor(h / scale);
    const small = new Float32Array(gw * gh);
    for(let gy = 0; gy < gh; gy++){
      for(let gx = 0; gx < gw; gx++){
        let sum = 0, cnt = 0;
        for(let dy = 0; dy < scale; dy++) for(let dx = 0; dx < scale; dx++){
          const sx = gx*scale + dx, sy = gy*scale + dy;
          if(sx < w && sy < h){ sum += g[sy*w + sx]; cnt++; }
        }
        const avg = (sum / cnt) + (128 - t);
        small[gy*gw + gx] = avg < 64 ? 0 : avg < 128 ? 85 : avg < 192 ? 170 : 255;
      }
    }
    for(let y = 0; y < h; y++){
      for(let x = 0; x < w; x++){
        const gx = Math.min(gw - 1, Math.floor(x / scale));
        const gy = Math.min(gh - 1, Math.floor(y / scale));
        const val = small[gy*gw + gx];
        const b = (BAYER[((y+yOff)&7)*8 + (x&7)] + 0.5) * 4;
        mono[y*w + x] = val < b ? 1 : 0;
      }
    }
    return mono;
  }

  if(mode === 'halftone'){
    const freq = 0.92;
    for(let y = 0; y < h; y++){
      for(let x = 0; x < w; x++){
        const yy = y + yOff;
        const u = x * 0.866 - yy * 0.5;
        const v = x * 0.5 + yy * 0.866;
        const spot = (Math.sin(u * freq) * Math.sin(v * freq) + 1) * 127.5;
        const lum = g[y*w + x] + (128 - t);
        mono[y*w + x] = lum < spot ? 1 : 0;
      }
    }
    return mono;
  }

  if(mode === 'lines'){
    const pitch = 4;
    for(let y = 0; y < h; y++){
      const phase = Math.abs(((y + yOff) % pitch) - (pitch - 1) / 2) / (pitch / 2);
      for(let x = 0; x < w; x++){
        const lum = Math.max(0, Math.min(255, g[y*w + x] + (128 - t)));
        const darkness = 1 - lum / 255;
        mono[y*w + x] = darkness > phase * 0.95 ? 1 : 0;
      }
    }
    return mono;
  }

  if(mode === 'ascii'){
    /* Dec 9: the old ASCII mod lives here now: letter sets, your words, size 1–24 (1–4 = fine dithering at that cell size),
       and the zoom makes the letters bigger (it magnifies the ASCII) */
    const zf = Math.max(1, (typeof currentZoom === 'number' ? currentZoom : 100) / 100);
    const fs0 = Math.max(1, +(($('asciiSize') || {}).value || 8)), fs = Math.max(1, Math.round(fs0 * zf)), gp = Math.max(0, +(($('asciiGap') || {}).value || 0));
    const aset = ($('asciiSet') || {}).value || 'classic';
    if(fs < 2){   /* Dec 9b: only size 1 dithers; 2–4 stay letters (tiny texture), no jump to blocks */
      const cols = Math.max(1, Math.floor(w / fs)), rows = Math.max(1, Math.floor(h / fs)), gg = new Float32Array(cols * rows);
      for(let r = 0; r < rows; r++) for(let c = 0; c < cols; c++){ let sm = 0, n = 0; for(let dy = 0; dy < fs; dy++) for(let dx = 0; dx < fs; dx++){ sm += g[(r * fs + dy) * w + c * fs + dx]; n++; } gg[r * cols + c] = sm / n + (128 - t); }
      for(let r = 0; r < rows; r++) for(let c = 0; c < cols; c++){ const i = r * cols + c, old = gg[i], nw = old < 128 ? 0 : 255, e = (old - nw) / 8;
        if(!nw) for(let dy = 0; dy < fs; dy++) for(let dx = 0; dx < fs; dx++) mono[(r * fs + dy) * w + c * fs + dx] = 1;
        [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]].forEach(([a, b]) => { const X = c + a, Y = r + b; if(X >= 0 && X < cols && Y < rows) gg[Y * cols + X] += e; }); }
      return mono;
    }
    const RAMPS_L = {classic: ASCII_RAMP, blocks: ' ░▒▓█', binary: '  10', dots: '  ·∘○◉●', hatch: ' .-|/\\x%#', letters: ' IJLTFCVYEZKXRHAGDOQNBWM'};
    const words = ((($('asciiText') || {}).value) || 'FOTITAS ').replace(/\s+/g, ' '); let wk = 0;
    const cw = Math.max(3, Math.round(fs * 0.75) + gp), ch = fs + gp, cols = Math.floor(w / cw), rows = Math.floor(h / ch);
    const ox = Math.floor((w - cols * cw) / 2), oy = Math.floor((h - rows * ch) / 2);
    const ac = document.createElement('canvas'); ac.width = w; ac.height = h;
    const ctx = ac.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#000'; ctx.font = 'bold ' + fs + 'px monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    for(let r = 0; r < rows; r++){
      let line = '';
      for(let c = 0; c < cols; c++){
        let sum = 0, cnt = 0;
        for(let dy = 0; dy < ch; dy++) for(let dx = 0; dx < cw; dx++){
          const sx = ox + c*cw + dx, sy = oy + r*ch + dy;
          if(sx < w && sy < h){ sum += g[sy*w + sx]; cnt++; }
        }
        const lum = Math.max(0, Math.min(255, (sum / cnt) + (128 - t)));
        if(aset === 'words'){ const k2 = words[wk++ % words.length]; if(k2 === ' ' || lum > 240) continue; const sz = Math.max(3, Math.round(fs * (.45 + (1 - lum / 255) * .85))); ctx.font = 'bold ' + sz + 'px monospace'; ctx.fillText(k2, ox + c * cw + cw / 2, oy + r * ch + ch / 2); continue; }
        const RP = RAMPS_L[aset] || ASCII_RAMP, idx = Math.min(RP.length - 1, Math.floor((1 - lum / 255) * RP.length));
        const chr = RP[idx];
        if(chr !== ' ') ctx.fillText(chr, ox + c * cw + cw / 2, oy + r * ch + ch / 2);
      }
    }
    const d = ctx.getImageData(0, 0, w, h).data;
    for(let i = 0; i < w*h; i++) mono[i] = d[i*4] < 160 ? 1 : 0;
    return mono;
  }

  const K = KERNELS[mode];
  const band = 8 + sfVal * 1.2;
  const add = (x,y,e) => { if(x >= 0 && x < w && y < h) g[y*w+x] += e; };
  for(let y = 0; y < h; y++){
    for(let x = 0; x < w; x++){
      const i = y*w + x, old = g[i];
      if(mode === 'soft'){
        let sv = (old - (t - band)) / (2*band); sv = sv < 0 ? 0 : sv > 1 ? 1 : sv; sv = sv*sv*(3 - 2*sv);
        const n = (52.9829189 * ((0.06711056*x + 0.00583715*(y+yOff)) % 1)) % 1;
        mono[i] = sv > n ? 0 : 1; continue;
      }
      if(mode === 'bayer'){
        mono[i] = old < (BAYER[((y+yOff)&7)*8 + (x&7)] + 0.5) * 3.984375 + (t - 128) ? 1 : 0;
        continue;
      }
      const nw = old < t ? 0 : 255, e = old - nw;
      mono[i] = nw === 0 ? 1 : 0;
      for(const k of K) add(x+k[0], y+k[1], e*k[2]);
    }
  }
  return mono;
}

function heartPath(c, x, y, w, h){   /* V1.7.3 heart-shape frame */
  c.beginPath(); c.moveTo(x + w / 2, y + h * 0.28);
  c.bezierCurveTo(x + w * 0.42, y - h * 0.04, x - w * 0.02, y + h * 0.02, x, y + h * 0.32);
  c.bezierCurveTo(x, y + h * 0.6, x + w * 0.38, y + h * 0.78, x + w / 2, y + h);
  c.bezierCurveTo(x + w * 0.62, y + h * 0.78, x + w, y + h * 0.6, x + w, y + h * 0.32);
  c.bezierCurveTo(x + w * 1.02, y + h * 0.02, x + w * 0.58, y - h * 0.04, x + w / 2, y + h * 0.28); c.closePath();
}
/* V1.7.3 Dec 8: kid frames, minimalist faces drawn in a few strokes */
function kidFace(x, cx, cy, r, kind){
  x.save(); x.lineWidth = Math.max(2, r * .14); x.lineCap = 'round'; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#000';
  const e = r * .36, ey = cy - r * .2;
  if(kind % 4 === 0){ /* grimace: squint eyes + teeth */ x.beginPath(); x.moveTo(cx - e - r * .15, ey - r * .1); x.lineTo(cx - e + r * .15, ey + r * .05); x.moveTo(cx + e + r * .15, ey - r * .1); x.lineTo(cx + e - r * .15, ey + r * .05); x.stroke();
    x.strokeRect(cx - r * .45, cy + r * .2, r * .9, r * .32); x.beginPath(); for(let k = 1; k < 4; k++){ x.moveTo(cx - r * .45 + k * r * .225, cy + r * .2); x.lineTo(cx - r * .45 + k * r * .225, cy + r * .52); } x.stroke(); }
  else if(kind % 4 === 1){ /* tongue out */ x.beginPath(); x.arc(cx - e, ey, r * .1, 0, 7); x.arc(cx + e, ey, r * .1, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - r * .4, cy + r * .25); x.lineTo(cx + r * .4, cy + r * .25); x.stroke(); x.beginPath(); x.arc(cx + r * .1, cy + r * .3, r * .18, 0, Math.PI); x.stroke(); }
  else if(kind % 4 === 2){ /* shock: O mouth, big eyes */ x.beginPath(); x.arc(cx - e, ey, r * .16, 0, 7); x.arc(cx + e, ey, r * .16, 0, 7); x.stroke(); x.beginPath(); x.ellipse(cx, cy + r * .38, r * .16, r * .22, 0, 0, 7); x.stroke(); }
  else { /* zigzag teeth grin */ x.beginPath(); x.arc(cx - e, ey, r * .1, 0, 7); x.arc(cx + e, ey, r * .1, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - r * .5, cy + r * .2); for(let k = 0; k <= 6; k++) x.lineTo(cx - r * .5 + k * r / 6, cy + r * (k % 2 ? .45 : .2)); x.stroke(); }
  x.restore();
}
function drawFrameDeco(x, f, W2, H2, px, py, iw, ih, T, S){
  if(f.startsWith('kid')){ x.save(); x.strokeStyle = '#000'; x.fillStyle = '#000'; x.lineWidth = Math.max(3, T);
    x.strokeRect(px - T / 2, py - T / 2, iw + T, ih + T);
    const r = 15 * S, along = (fn) => { const st = r * 2.6; let k = 0; for(let a = r + 4 * S; a < W2 - r; a += st){ fn(a, r + 5 * S, k++); fn(W2 - a, H2 - r - 5 * S, k++); } for(let b = r * 3.6; b < H2 - r * 3; b += st){ fn(r + 5 * S, b, k++); fn(W2 - r - 5 * S, H2 - b, k++); } };
    if(f === 'kidFaces') along((a, b, k) => kidFace(x, a, b, r, k));
    else if(f === 'kidMonsters') along((a, b, k) => { x.save(); x.lineWidth = Math.max(2, r * .14); x.fillStyle = '#000'; x.beginPath(); x.moveTo(a - r, b + r * .8); x.quadraticCurveTo(a - r, b - r * 1.1, a, b - r); x.quadraticCurveTo(a + r, b - r * 1.1, a + r, b + r * .8); for(let t = 0; t < 4; t++) x.lineTo(a + r - (t + .5) * r / 2, b + (t % 2 ? r * .8 : r * .45)); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(a + (k % 2 ? 0 : -r * .3), b - r * .25, r * .28, 0, 7); if(!(k % 2)) x.arc(a + r * .3, b - r * .25, r * .28, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(a, b - r * .2, r * .1, 0, 7); x.fill(); x.restore(); });
    else if(f === 'kidClouds'){ x.lineWidth = Math.max(2, T * .7); const R0 = 14 * S; x.beginPath(); for(let a = R0; a < W2; a += R0 * 1.6){ x.moveTo(a + R0, R0 * 1.1); x.arc(a, R0 * 1.1, R0, 0, Math.PI, true); x.moveTo(a + R0, H2 - R0 * 1.1); x.arc(a, H2 - R0 * 1.1, R0, 0, Math.PI); } for(let b = R0 * 2.6; b < H2 - R0 * 2; b += R0 * 1.6){ x.moveTo(R0 * 1.1, b - R0); x.arc(R0 * 1.1, b, R0, -Math.PI / 2, Math.PI / 2, true); x.moveTo(W2 - R0 * 1.1, b - R0); x.arc(W2 - R0 * 1.1, b, R0, -Math.PI / 2, Math.PI / 2); } x.stroke();
      kidFace(x, W2 - 30 * S, 30 * S, 18 * S, 1); }
    else if(f === 'kidCrown'){ const cw = 120 * S, cx0 = W2 / 2, top = 4 * S, h = 30 * S; x.beginPath(); x.moveTo(cx0 - cw / 2, top + h); for(let k = 0; k <= 4; k++) x.lineTo(cx0 - cw / 2 + k * cw / 4, top + (k % 2 ? h * .35 : 0)); x.lineTo(cx0 + cw / 2, top + h); x.closePath(); x.fill();
      for(let k = 0; k < 14; k++){ const a = (k * 97) % (W2 - 30 * S) + 15 * S, b = k % 2 ? H2 - 14 * S : (k % 3 ? 16 * S : H2 / 2); if(Math.abs(a - cx0) < cw / 2 + 10 * S && b < 50 * S) continue; x.save(); x.translate(a, b); x.beginPath(); for(let i = 0; i < 10; i++){ const ang = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 4 * S : 10 * S; x.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } x.fill(); x.restore(); } }
    else if(f === 'kidBubbles'){ x.lineWidth = Math.max(2, T * .6); for(let k = 0; k < 26; k++){ const t = k / 26, per = 2 * (W2 + H2); let d = t * per, a, b; if(d < W2){ a = d; b = 14 * S; } else if((d -= W2) < H2){ a = W2 - 14 * S; b = d; } else if((d -= H2) < W2){ a = W2 - d; b = H2 - 14 * S; } else { a = 14 * S; b = H2 - (d - W2); }
        x.beginPath(); x.arc(a, b, (5 + (k * 7) % 9) * S, 0, 7); x.stroke(); }
      x.save(); x.font = '900 ' + Math.round(22 * S) + 'px Impact,"Arial Black",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.lineWidth = 5 * S; x.strokeText('WOW!', W2 - 46 * S, 34 * S); x.fillStyle = '#000'; x.fillText('WOW!', W2 - 46 * S, 34 * S); x.restore(); }
    x.restore(); return; }
  x.save(); x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = T; x.lineJoin = 'round';
  const box = (i) => x.strokeRect(i + T / 2, i + T / 2, W2 - 2 * i - T, H2 - 2 * i - T);
  if(f === 'simple') box(Math.round(4 * S));
  else if(f === 'thick'){ x.lineWidth = T * 2; x.strokeRect(T, T, W2 - 2 * T, H2 - 2 * T); }
  else if(f === 'rounded'){ x.beginPath(); const r = 24 * S; x.roundRect ? x.roundRect(T / 2 + 3 * S, T / 2 + 3 * S, W2 - T - 6 * S, H2 - T - 6 * S, r) : x.rect(T / 2, T / 2, W2 - T, H2 - T); x.stroke(); }
  else if(f === 'double'){ box(Math.round(3 * S)); x.lineWidth = Math.max(1, T / 2); box(Math.round(3 * S) + T * 2 + 2); }
  else if(f === 'dots'){ const st = Math.max(6, T * 2.4); for(let a = st / 2; a < W2; a += st){ x.beginPath(); x.arc(a, st / 2 + 2, T * 0.7, 0, 7); x.arc(a, H2 - st / 2 - 2, T * 0.7, 0, 7); x.fill(); } for(let b = st * 1.5; b < H2 - st; b += st){ x.beginPath(); x.arc(st / 2 + 2, b, T * 0.7, 0, 7); x.arc(W2 - st / 2 - 2, b, T * 0.7, 0, 7); x.fill(); } }
  else if(f === 'stamp'){ const r = 6 * S, st = r * 3; x.beginPath(); x.rect(0, 0, W2, H2); x.rect(r * 1.6, r * 1.6, W2 - r * 3.2, H2 - r * 3.2); x.fill('evenodd');
    x.globalCompositeOperation = 'destination-out'; for(let a = st / 2; a < W2; a += st){ x.beginPath(); x.arc(a, 0, r, 0, 7); x.arc(a, H2, r, 0, 7); x.fill(); } for(let b = st / 2; b < H2; b += st){ x.beginPath(); x.arc(0, b, r, 0, 7); x.arc(W2, b, r, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, W2, H2); x.globalCompositeOperation = 'source-over'; x.lineWidth = Math.max(1, T / 3); x.strokeRect(px - 4 * S, py - 4 * S, iw + 8 * S, ih + 8 * S); }
  else if(f === 'receipt'){ const z = 9 * S; x.fillStyle = '#000'; x.beginPath(); x.moveTo(0, 0); for(let a = 0; a <= W2; a += z * 2){ x.lineTo(a + z, z); x.lineTo(a + z * 2, 0); } x.closePath(); x.fill();
    x.beginPath(); x.moveTo(0, H2); for(let a = 0; a <= W2; a += z * 2){ x.lineTo(a + z, H2 - z); x.lineTo(a + z * 2, H2); } x.closePath(); x.fill();
    x.setLineDash([5 * S, 4 * S]); x.lineWidth = Math.max(1, 1.5 * S); x.beginPath(); x.moveTo(8 * S, py + ih + 6 * S); x.lineTo(W2 - 8 * S, py + ih + 6 * S); x.stroke(); x.setLineDash([]); }
  else if(f === 'comic'){ x.lineWidth = Math.max(2, T); x.strokeRect(px, py, iw, ih); x.fillRect(px + iw, py + T * 1.2, T * 1.4, ih); x.fillRect(px + T * 1.2, py + ih, iw + T * 0.2, T * 1.4); }
  else if(f === 'heart'){ heartPath(x, px - T / 2, py - T / 2, iw + T, ih + T); x.stroke(); }
  else if(f === 'circle'){ x.beginPath(); x.ellipse(px + iw / 2, py + ih / 2, iw / 2 + T / 2, ih / 2 + T / 2, 0, 0, 7); x.stroke(); }
  else if(f === 'hearts' || f === 'stars'){ const sz = 22 * S, st = sz * 1.35;
    const draw = (cx, cy) => { x.save(); x.translate(cx, cy); const k = sz / 40;
      if(f === 'hearts'){ x.beginPath(); x.moveTo(0, 12 * k); x.bezierCurveTo(-24 * k, -6 * k, -12 * k, -22 * k, 0, -10 * k); x.bezierCurveTo(12 * k, -22 * k, 24 * k, -6 * k, 0, 12 * k); x.fill(); }
      else { x.beginPath(); for(let i = 0; i < 10; i++){ const r = i % 2 ? 7 * k : 17 * k, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); }
      x.restore(); };
    for(let a = st / 2; a < W2; a += st){ draw(a, sz * 0.6); draw(a, H2 - sz * 0.6); } for(let b = st * 1.2; b < H2 - st * 0.8; b += st){ draw(sz * 0.6, b); draw(W2 - sz * 0.6, b); } }
  else if(f === 'tape'){ const tw = 70 * S, th = 22 * S;
    [[px, py, -0.6], [px + iw, py, 0.6], [px, py + ih, 0.6], [px + iw, py + ih, -0.6]].forEach(([cx, cy, a]) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#fff'; x.fillRect(-tw / 2, -th / 2, tw, th); x.lineWidth = Math.max(1, 1.5 * S); x.strokeRect(-tw / 2, -th / 2, tw, th);
      x.fillStyle = '#000'; for(let i = -tw / 2 + 6 * S; i < tw / 2; i += 9 * S) x.fillRect(i, -th / 2 + 3 * S, 3 * S, th - 6 * S); x.restore(); }); }
  else if(f === 'torn'){ let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280; const j = 7 * S;
    x.fillStyle = '#fff'; const edge = (ax, ay, bx, by, nx, ny) => { x.beginPath(); x.moveTo(ax - nx * j * 3, ay - ny * j * 3); const n = Math.max(8, Math.round(Math.hypot(bx - ax, by - ay) / (6 * S)));
      for(let i = 0; i <= n; i++){ const t = i / n, d = rnd() * j; x.lineTo(ax + (bx - ax) * t + nx * d, ay + (by - ay) * t + ny * d); } x.lineTo(bx - nx * j * 3, by - ny * j * 3); x.closePath(); x.fill(); };
    edge(px, py, px + iw, py, 0, 1); edge(px, py + ih, px + iw, py + ih, 0, -1); edge(px, py, px, py + ih, 1, 0); edge(px + iw, py, px + iw, py + ih, -1, 0);
    x.lineWidth = Math.max(1, T / 3); x.strokeRect(T / 2, T / 2, W2 - T, H2 - T); }
  x.restore();
}
function composeWithFrame(photoMono, pw, ph, targetW, photoCv){   /* photoCv: colour photo (Off look) → returns {canvas} */
  targetW = targetW || W;
  const frame = $('frame').value;
  const stamp = getStampText();
  const cap = $('caption').value.trim();
  const scaleFactor = targetW / W;

  let padTop = 0, padSide = 0, padBot = 0;
  const tsz = Math.max(8, +(($('frameSize') || {}).value || 13));   /* V1.7.3 text size; the text strip grows with it */
  const tTop0 = ($('framePos') || {}).value === 'top', tSide = ['left', 'right', 'sides'].includes(($('framePos') || {}).value), taS = Math.max(26, Math.round(tsz * 2));   /* V1.8.1: text on the sides */
  if(frame === 'polaroid'){ padTop = 18; padSide = 18; padBot = Math.max(54, Math.round(tsz * 2.6)); if(tSide && (cap || stamp)){ padSide += taS; padBot = 54; } }
  else if(frame === 'ticket'){ padTop = 26; padSide = 22; padBot = Math.max(40, Math.round(tsz * 2.2 + 12)); }
  else if(frame === 'film'){ padTop = 14; padSide = 32; padBot = Math.max(28, Math.round(tsz * 1.9)); }
  else if(stamp || cap){ const ta = Math.max(26, Math.round(tsz * 2)); if(tSide) padSide = ta; else if(tTop0) padTop = ta; else padBot = ta; }   /* Dec 9b: text gets its own strip (never on the picture), above or below, date or not */
  /* V1.7.3 more frames: one margin around the photo, text strip below or above */
  const NEWF = ['simple', 'thick', 'rounded', 'double', 'dots', 'stamp', 'receipt', 'comic', 'circle', 'heart', 'hearts', 'stars', 'tape', 'torn', 'kidFaces', 'kidMonsters', 'kidClouds', 'kidCrown', 'kidBubbles'];
  const thick = Math.max(1, +(($('frameThick') || {}).value || 6)), isNew = NEWF.includes(frame), tTop = ($('framePos') || {}).value === 'top';
  if(isNew){
    const deco = {hearts: 30, stars: 30, stamp: 22, receipt: 18, tape: 22, torn: 18, comic: 14, circle: 16, heart: 16, kidFaces: 40, kidMonsters: 40, kidClouds: 34, kidCrown: 40, kidBubbles: 36}[frame] || 0;
    const m = Math.max(deco, thick * 2 + 8);
    padSide = m; padTop = m; padBot = m + (frame === 'comic' ? thick : 0);
    if(cap || stamp){ const ta = Math.round(tsz * 2.2); if(tSide) padSide += ta; else if(tTop) padTop += ta; else padBot += ta; }
    padSide = padSide; /* scaled below */
  }

  padTop = Math.round(padTop * scaleFactor);
  padSide = Math.round(padSide * scaleFactor);
  padBot = Math.round(padBot * scaleFactor);

  const outW = targetW;
  const innerW = Math.max(16, outW - padSide * 2);
  const innerH = Math.round(ph * (innerW / pw));
  const outH = Math.min(Math.round(PRINT_MAX_ROWS * Math.max(1, scaleFactor)), padTop + innerH + padBot);   /* HD export scales the cap too; print (scale 1) unchanged */

  const fc = document.createElement('canvas');
  fc.width = outW; fc.height = outH;
  const ctx = fc.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, outW, outH);

  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';

  if(frame === 'film'){
    ctx.fillRect(0, 0, outW, outH);
    ctx.fillStyle = '#fff';
    const stepY = Math.max(12, Math.round(26 * scaleFactor));
    for(let y = Math.round(10 * scaleFactor); y < outH - Math.round(12 * scaleFactor); y += stepY){
      ctx.fillRect(Math.round(8 * scaleFactor), y, Math.round(14 * scaleFactor), Math.round(16 * scaleFactor));
      ctx.fillRect(outW - Math.round(22 * scaleFactor), y, Math.round(14 * scaleFactor), Math.round(16 * scaleFactor));
    }
  }

  if(frame === 'ticket'){
    ctx.lineWidth = Math.max(2, 2 * scaleFactor);
    ctx.strokeRect(10 * scaleFactor, 10 * scaleFactor, outW - 20 * scaleFactor, outH - 20 * scaleFactor);
    const tearY = outH - padBot + 8 * scaleFactor;
    ctx.setLineDash([4 * scaleFactor, 4 * scaleFactor]);
    ctx.beginPath(); ctx.moveTo(18 * scaleFactor, tearY); ctx.lineTo(outW - 18 * scaleFactor, tearY); ctx.stroke();
    ctx.setLineDash([]);
  }

  if(frame === 'polaroid'){
    /* thick black outline so the card stands out from the white paper, plus a thin line around the photo */
    const lw = Math.max(5, Math.round(6 * scaleFactor));
    ctx.lineWidth = lw; ctx.strokeRect(lw / 2, lw / 2, outW - lw, outH - lw);
    ctx.lineWidth = Math.max(2, Math.round(2 * scaleFactor));
    ctx.strokeRect(padSide - ctx.lineWidth, padTop - ctx.lineWidth, innerW + ctx.lineWidth * 2, innerH + ctx.lineWidth * 2);
  }

  const T = Math.max(1, Math.round(thick * scaleFactor)), S = scaleFactor;
  if(frame === 'heart'){ ctx.save(); heartPath(ctx, padSide, padTop, innerW, innerH); ctx.clip(); }
  if(frame === 'circle'){ ctx.save(); ctx.beginPath(); ctx.ellipse(padSide + innerW / 2, padTop + innerH / 2, innerW / 2, innerH / 2, 0, 0, Math.PI * 2); ctx.clip(); }
  if(frame === 'rounded'){ ctx.save(); const r = Math.min(innerW, innerH) * 0.12; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(padSide, padTop, innerW, innerH, r) : ctx.rect(padSide, padTop, innerW, innerH); ctx.clip(); }
  if(photoCv){
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photoCv, padSide, padTop, innerW, innerH);
  } else {
    const pc = document.createElement('canvas'); pc.width = pw; pc.height = ph;
    const pid = pc.getContext('2d').createImageData(pw, ph);
    for(let i = 0, j = 0; i < photoMono.length; i++, j += 4){
      const v = photoMono[i] ? 0 : 255;
      pid.data[j] = pid.data[j+1] = pid.data[j+2] = v; pid.data[j+3] = 255;
    }
    pc.getContext('2d').putImageData(pid, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pc, padSide, padTop, innerW, innerH);
  }
  if(frame === 'circle' || frame === 'rounded' || frame === 'heart') ctx.restore();
  if(isNew) drawFrameDeco(ctx, frame, outW, outH, padSide, padTop, innerW, innerH, T, S);

  const displayLabel = stamp || cap || '';
  if(displayLabel && tSide && frame !== 'film' && frame !== 'ticket'){
    ctx.fillStyle = '#000'; const fk = ($('frameFont') || {}).value || 'mono', px = Math.max(8, Math.round(tsz * scaleFactor));
    ctx.font = (typeof LBL_FONTS !== 'undefined' && fk !== 'mono' && LBL_FONTS[fk]) ? LBL_FONTS[fk].replace('{s}', px) : 'bold ' + px + 'px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const pos = $('framePos').value, cx = Math.round(taS * scaleFactor / 2 + 4 * scaleFactor), len = innerH - 8 * scaleFactor;
    const side = (x, a) => { ctx.save(); ctx.translate(x, padTop + innerH / 2); ctx.rotate(a); ctx.fillText(displayLabel, 0, 0, len); ctx.restore(); };
    if(pos === 'left' || pos === 'sides') side(cx, -Math.PI / 2);
    if(pos === 'right' || pos === 'sides') side(outW - cx, Math.PI / 2);
  }
  else if(displayLabel){
    ctx.fillStyle = frame === 'film' ? '#fff' : '#000';
    const fk = ($('frameFont') || {}).value || 'mono', px = Math.max(8, Math.round(tsz * scaleFactor));
    ctx.font = (typeof LBL_FONTS !== 'undefined' && fk !== 'mono' && LBL_FONTS[fk]) ? LBL_FONTS[fk].replace('{s}', px) : 'bold ' + px + 'px monospace';
    const al = ($('frameAlign') || {}).value || 'center';
    /* V1.7.3: vertically centred in the frame's text area (was 12 px above the bottom edge = too low) */
    let top = outH - padBot, bot = outH;
    if(frame === 'ticket'){ top = outH - padBot + 8 * scaleFactor; bot = outH - 10 * scaleFactor; }
    else if(frame === 'polaroid'){ bot = outH - Math.max(5, Math.round(6 * scaleFactor)); }
    else if(isNew){ if(tTop){ top = 0; bot = padTop - Math.round(4 * S); } else { top = padTop + innerH + Math.round(4 * S); bot = outH - Math.round(Math.min(padSide, 30 * S) * 0.6); } }
    else if(frame !== 'film' && tTop){ top = 0; bot = padTop; }
    ctx.textBaseline = 'middle'; ctx.textAlign = frame === 'none' && !padBot && !padTop ? 'right' : al;
    const m = (frame === 'film' ? 34 : frame === 'none' ? 10 : 24) * scaleFactor;
    const tx = ctx.textAlign === 'left' ? m : ctx.textAlign === 'right' ? outW - m : outW / 2;
    if(frame === 'none' && !padBot && !padTop){ ctx.textBaseline = 'alphabetic'; ctx.fillText(displayLabel, outW - 10 * scaleFactor, outH - 8 * scaleFactor, outW - 20 * scaleFactor); }
    else ctx.fillText(displayLabel, tx, (top + bot) / 2, outW - m * 2);
  }
  if(photoCv) return {canvas: fc};

  const outId = ctx.getImageData(0, 0, outW, outH).data;
  const outMono = new Uint8Array(outW * outH);
  const inv = $('invert').checked;
  for(let i = 0; i < outMono.length; i++){
    const black = outId[i*4] < 128 ? 1 : 0;
    outMono[i] = inv ? (black ^ 1) : black;
  }
  return {mono: outMono, w: outW, h: outH};
}

function renderBitmapToView(imgObj, tagNote, disp, ov){
  lastArgs = [imgObj, tagNote, disp, ov];
  if(labelOn() && !ov) imgObj = labelFit(imgObj, !!(imgObj && imgObj.fromDraw));
  const printObj = imgObj;
  if(imgObj && imgObj.labelFit && imgObj.view){ imgObj = Object.assign({labelFit: true}, imgObj.view); }
  else if(imgObj && imgObj.labelFit && imgObj.W && imgObj.W < imgObj.w){ const W = imgObj.W, x0 = (imgObj.w - W) >> 1, mm = new Uint8Array(W * imgObj.h); for(let y = 0; y < imgObj.h; y++) mm.set(imgObj.mono.subarray(y * imgObj.w + x0, y * imgObj.w + x0 + W), y * W); imgObj = {mono: mm, w: W, h: imgObj.h, labelFit: true}; }
  const dsrc = ov || imgObj;
  const w = dsrc.w, h = dsrc.h, m = dsrc.mono;
  /* disp = true: bitmap is printed sideways (rotated 90° CW); show it upright */
  const vw = imgObj.color ? imgObj.color.width : (disp ? h : w), vh = imgObj.color ? imgObj.color.height : (disp ? w : h);
  let full = document.createElement('canvas'); full.width = vw; full.height = vh;
  const fctx = full.getContext('2d');
  const outId = fctx.createImageData(vw, vh), d = outId.data;
  if(imgObj.color){ /* Off look: original colours */ }
  else if(!disp){
    for(let i = 0; i < w*h; i++){
      const j = i * 4, v = m[i] ? 0 : 255;
      d[j] = d[j+1] = d[j+2] = v; d[j+3] = 255;
    }
  } else {
    for(let py = 0; py < h; py++) for(let px = 0; px < w; px++){
      const j = ((w - 1 - px) * vw + py) * 4, v = m[py * w + px] ? 0 : 255;
      d[j] = d[j+1] = d[j+2] = v; d[j+3] = 255;
    }
  }
  if(imgObj.color){ full = imgObj.color; }
  else fctx.putImageData(outId, 0, 0);
  if(viewRaw && !stream && !ov && !disp && src && !betaFx){ try{ full = drawRegionColor(vw, vh, cropRect()); }catch(_){} }   /* V1.7.3: filter OFF = see the original photo (prints stay 1-bit) */
  if(ov){
    const sw = imgObj.w, n = ov.n, g = ov.gap || 0, st = sw + g;
    fctx.fillStyle = '#9ca3af';
    for(let i = 1; i < n; i++){
      const a0 = i * st - g, gw = Math.max(1, g);
      if(disp) fctx.fillRect(0, a0, vw, gw); else fctx.fillRect(a0, 0, gw, vh);
    }
    fctx.strokeStyle = '#ec4899'; fctx.lineWidth = Math.max(3, Math.round(Math.max(vw, vh) / 400));
    if(disp) fctx.strokeRect(1.5, activeStripIdx * st + 1.5, vw - 3, sw - 3);
    else fctx.strokeRect(activeStripIdx * st + 1.5, 1.5, sw - 3, vh - 3);
  }
  /* Preview: halve step by step (box-like averaging) so downscaled dither stays smooth, never a noisy skip-sample */
  if(viewOnlyZoom() && currentZoom > 100){
    /* Fresco view zoom: show a window of the finished print (crisp dots), the print itself is untouched */
    const z = currentZoom / 100, hFill = vw * stageMaxH() / Math.max(1, stageW());
    let cw = Math.max(1, Math.round(vw / z)), ch = Math.max(1, Math.round(vh / z));
    if(vh > hFill * 1.05){   /* V1.8.3: a tall strip (Optical, long prints) gets wider as you zoom, until it fills the stage; then it looks closer. View only. */
      const r = (vh / z) / hFill; if(r >= 1){ cw = vw; ch = Math.round(vh / z); } else { cw = Math.max(1, Math.round(vw * r)); ch = Math.max(1, Math.round(hFill * r)); } }
    const sx = Math.round(Math.min(vw - cw, Math.max(0, cropCx * vw - cw / 2))), sy = Math.round(Math.min(vh - ch, Math.max(0, cropCy * vh - ch / 2)));
    const cc = document.createElement('canvas'); cc.width = cw; cc.height = ch;
    const cx = cc.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(full, sx, sy, cw, ch, 0, 0, cw, ch);
    full = cc;
  }
  const fitS = Math.min(stageW() / full.width, stageMaxH() / full.height);
  const target = Math.max(1, Math.round(full.width * Math.min(1, fitS) * Math.min(2, window.devicePixelRatio || 1)));
  let cur = full;
  while(cur.width > target * 1.5){
    const nx = document.createElement('canvas');
    nx.width = Math.max(1, Math.ceil(cur.width / 2)); nx.height = Math.max(1, Math.ceil(cur.height / 2));
    const c2 = nx.getContext('2d'); c2.imageSmoothingEnabled = true; c2.imageSmoothingQuality = 'high';
    c2.drawImage(cur, 0, 0, nx.width, nx.height); cur = nx;
  }
  view.width = cur.width; view.height = cur.height;
  view.getContext('2d').drawImage(cur, 0, 0);
  view.style.imageRendering = imgObj.color ? 'auto' : '';   /* colour photo (Off look) must stay smooth */
  last = printObj && printObj.labelFit ? printObj : imgObj;
  applyZoom();
  updBurn();
  updPrint();
  updTabDots();
  $('info').textContent = imgObj.w+' × '+imgObj.h+' px · '+Math.round(imgObj.h/8)+' mm'
    + (disp ? ' · sideways' : '') + (currentZoom > 100 ? (viewOnlyZoom() ? ' · view ' : ' · crop ')+Math.round(currentZoom)+'%' : '') + (canvasAllowed() && (canvasW < 0.999 || canvasH < 0.999) ? ' · canvas '+Math.round(canvasW*100)+'×'+Math.round(canvasH*100)+'%' : '') + (tagNote ? ' · '+tagNote : '');
}

/* ---- Source access: mip chain keeps the original at full resolution and avoids aliasing when downscaling ---- */
function srcMip(level){
  if(!src.mips) src.mips = [src.el];
  while(src.mips.length <= level){
    const p = src.mips[src.mips.length - 1];
    const pw = p.naturalWidth || p.width, ph = p.naturalHeight || p.height;
    const c = document.createElement('canvas');
    c.width = Math.max(1, pw >> 1); c.height = Math.max(1, ph >> 1);
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(p, 0, 0, c.width, c.height);
    src.mips.push(c);
  }
  return src.mips[level];
}
/* "View frame" = original after user rotation + mirror (what you see). Crop & strips are cut in this frame. */
function viewDims(){ const o = rot % 2 === 1; return {vw: o ? src.h : src.w, vh: o ? src.w : src.h}; }
function cropRect(){
  const {vw, vh} = viewDims(), z = currentZoom / 100;
  if(viewOnlyZoom()) return {x: 0, y: 0, w: vw, h: vh};   /* Mural / 3D card: zoom is view-only, the print is always the whole image */
  if(sidewaysBanner){ const cw = vw / z; return {x: cropCx * vw - cw/2, y: 0, w: cw, h: vh}; }
  const f = cvF(), cw = vw / z * f.w, ch = vh / z * f.h;
  return {x: cropCx * vw - cw/2, y: cropCy * vh - ch/2, w: cw, h: ch};
}

/* View-frame rectangle -> bounding box in untouched SOURCE space (undoes mirror + rotation). */
function srcBoxFor(reg){
  const {vw, vh} = viewDims();
  const th = -rot * Math.PI / 2, cs = Math.round(Math.cos(th)), sn = Math.round(Math.sin(th));
  let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
  for(const [px, py] of [[reg.x, reg.y],[reg.x + reg.w, reg.y],[reg.x, reg.y + reg.h],[reg.x + reg.w, reg.y + reg.h]]){
    let rx = px - vw/2; const ry = py - vh/2;
    if(mirror) rx = -rx;
    const qx = rx * cs - ry * sn, qy = rx * sn + ry * cs;
    const sx = qx + src.w/2, sy = qy + src.h/2;
    x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
  }
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(src.w, x1); y1 = Math.min(src.h, y1);
  return {x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0)};
}

/* Gray values of a view-frame region, drawn straight from the untouched original into targetW×targetH.
   Banner (sideways) mode rotates the region 90° CW so the long side runs along the roll.
   Fresco sources are composed on demand from the ORIGINAL frames, so every zoom / strip keeps full detail. */
function computeGrayForSize(targetW, targetH, reg){
  const extra = sidewaysBanner ? 1 : 0;
  const s = extra ? targetW / reg.h : targetW / reg.w;
  const odd = rot % 2 === 1;
  let S = {w: src.w, h: src.h}, R = reg, img;
  if(src.layers){
    const bb = srcBoxFor(reg);
    img = composeFresco(bb, s);
    S = {w: bb.w, h: bb.h};
    R = {x: 0, y: 0, w: odd ? bb.h : bb.w, h: odd ? bb.w : bb.h};
  } else {
    let lvl = 0, k = s;
    while(k < 0.5 && lvl < 10){ k *= 2; lvl++; }
    img = lvl ? srcMip(lvl) : src.el;
  }
  const vw = odd ? S.h : S.w, vh = odd ? S.w : S.h;
  const tCv = document.createElement('canvas'); tCv.width = targetW; tCv.height = targetH;
  const c = tCv.getContext('2d', {willReadFrequently:true});
  c.fillStyle = '#fff'; c.fillRect(0, 0, targetW, targetH);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.save();
  c.translate(targetW/2, targetH/2);
  c.rotate(extra * Math.PI / 2);
  c.scale(s, s);
  c.translate(-(R.x + R.w/2), -(R.y + R.h/2));
  c.translate(vw/2, vh/2);
  if(mirror) c.scale(-1, 1);
  c.rotate(rot * Math.PI / 2);
  c.drawImage(img, -S.w/2, -S.h/2, S.w, S.h);
  c.restore();

  const id = c.getImageData(0, 0, targetW, targetH), d = id.data, g = new Float32Array(targetW * targetH);
  const byp = !!(src && src.bypass), br = byp ? 0 : +$('br').value * 2.55, ct = byp ? 0 : +$('ct').value * 2.55, gm = byp ? 1 : +$('gm').value;   /* V1.8.1: Shader Lab output skips the Look */
  const cf = (259 * (ct + 255)) / (255 * (259 - ct));
  for(let i = 0, j = 0; i < g.length; i++, j += 4){
    let v = 0.299*d[j] + 0.587*d[j+1] + 0.114*d[j+2] + br;
    v = cf * (v - 128) + 128;
    v = v < 0 ? 0 : v > 255 ? 255 : v;
    g[i] = 255 * Math.pow(v / 255, 1 / gm);
  }
  if(!byp) lookExtras(g, targetW, targetH);
  { const lk = byp ? 0 : lighterNow(); if(lk > 0){ const e = 1 / (1 + 1.6 * lk), lift = 0.22 * lk; for(let i = 0; i < g.length; i++){ let v = 255 * Math.pow(Math.max(0, Math.min(255, g[i])) / 255, e); g[i] = v + (255 - v) * lift; } } }   /* V1.8.3 Lighter: a tone curve before the dots (was: thinning dots after) */
  return g;
}
/* V1.8.1 Look: sharpen, open shadows, save highlights, vignette (on the grey picture, before the dither) */
function lookExtras(g, w, h){
  const sh = +(($('lkSharp') || {}).value || 0) / 100, lo = +(($('lkShadow') || {}).value || 0) / 100, hi = +(($('lkHigh') || {}).value || 0) / 100, vg = +(($('lkVig') || {}).value || 0) / 100;
  if(lo || hi){ for(let i = 0; i < g.length; i++){ let v = g[i] / 255; if(lo) v += lo * 0.6 * v * (1 - v) * (1 - v) * 2.2; if(hi) v -= hi * 0.6 * v * v * (1 - v) * 2.2; g[i] = v < 0 ? 0 : v > 1 ? 255 : v * 255; } }
  if(sh && w > 2 && h > 2){ const o = Float32Array.from(g), k = sh * 1.6;
    for(let y = 1; y < h - 1; y++) for(let x = 1, i = y * w + 1; x < w - 1; x++, i++){ const b = (o[i - 1] + o[i + 1] + o[i - w] + o[i + w] + o[i]) / 5, v = o[i] + k * (o[i] - b); g[i] = v < 0 ? 0 : v > 255 ? 255 : v; } }
  if(vg){ const cx = w / 2, cy = h / 2, R = Math.hypot(cx, cy);
    for(let y = 0; y < h; y++) for(let x = 0, i = y * w; x < w; x++, i++){ const r = Math.hypot(x - cx, y - cy) / R, f = Math.max(0, (r - 0.45) / 0.55); const e = f * f * Math.abs(vg); g[i] = vg > 0 ? g[i] * (1 - 0.85 * e) : g[i] + (255 - g[i]) * 0.85 * e; } }
}

/* One tile = one printed piece, always cut from the original region and filtered AFTER cutting.
   Aspect ratio is kept: output is W wide, height follows the region's shape (no stretching). */
function renderTile(reg, scale){
  const extra = sidewaysBanner;
  const across = extra ? reg.h : reg.w, along = extra ? reg.w : reg.h;
  const sc = W / across;
  let th = Math.max(8, Math.round(along * sc));
  let r = reg;
  if(th > PRINT_MAX_ROWS){
    log('Print longer than ' + PRINT_MAX_ROWS + ' rows (3 m): end cut.','err');
    th = PRINT_MAX_ROWS;
    const al = PRINT_MAX_ROWS / sc;
    r = extra ? {x: reg.x, y: reg.y, w: al, h: reg.h} : {x: reg.x, y: reg.y, w: reg.w, h: al};
  }
  const byp = !!(src && src.bypass), mode = byp ? 'soft' : $('mode').value, t = byp ? 128 : +$('th').value, sf = byp ? 0 : +$('sf').value;
  if(scale <= 1){
    const g = computeGrayForSize(W, th, r);
    return {mono: ditherGrayToMono(g, W, th, mode, t, sf, 0, 1), w: W, h: th};
  }
  const hw = W * scale, hh = th * scale;
  const g = computeGrayForSize(hw, hh, r);
  const hm = ditherGrayToMono(g, hw, hh, mode, t, sf, 0, scale);
  const hc = document.createElement('canvas'); hc.width = hw; hc.height = hh;
  const hid = hc.getContext('2d').createImageData(hw, hh);
  for(let i = 0, j = 0; i < hm.length; i++, j += 4){
    const v = hm[i] ? 0 : 255;
    hid.data[j] = hid.data[j+1] = hid.data[j+2] = v; hid.data[j+3] = 255;
  }
  hc.getContext('2d').putImageData(hid, 0, 0);
  const sc2 = document.createElement('canvas'); sc2.width = W; sc2.height = th;
  const sctx = sc2.getContext('2d');
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(hc, 0, 0, W, th);
  const sd = sctx.getImageData(0, 0, W, th).data;
  const sm = new Uint8Array(W * th);
  for(let i = 0; i < sm.length; i++) sm[i] = sd[i*4] < 128 ? 1 : 0;
  return {mono: sm, w: W, h: th};
}

/* Poster strips: split the (cropped) original region first, then dither each piece.
   vertical   = N pieces side by side (poster is N paper-widths wide)
   horizontal = N bands of the image at normal size, one after the other */
let posterOverview = null, posterGap = false;
function buildPosterStrips(R, numStrips){
  posterStrips = [];
  posterOverview = null;
  if(activeStripIdx >= numStrips) activeStripIdx = 0;
  const bar = $('stripBar');
  const scaleOpt = +$('posterScaleMode').value || 1;
  const scaleBadge = scaleOpt === 1 ? '1× Res' : scaleOpt === 2 ? '2× Fine' : '3× Micro';
  const N = Math.max(1, numStrips | 0);
  $('posterDims').textContent = `${N}× · ${$('posterRes').value === 'sd' ? 'SD' : scaleBadge}${posterGap ? ' · gap' : ''}`;

  if(N === 1){
    activeStripIdx = 0;
    bar.hidden = true;
    const t = renderTile(R, scaleOpt);
    return composeWithFrame(t.mono, t.w, t.h, W);
  }

  const extra = sidewaysBanner, inv = $('invert').checked;
  /* Paper gap: the joint between two strips can't be printed (paper margin). The image runs on behind it, so the
     4 mm (32 dots) under each joint is SKIPPED, never printed as white. Virtual poster = N strips + (N-1) gaps. */
  const GAP = posterGap ? 32 : 0, VW = N * W + (N - 1) * GAP;
  const sd = $('posterRes').value === 'sd';
  const across = extra ? R.h : R.w;
  if(!sd){
    for(let i = 0; i < N; i++){
      const off = across * i * (W + GAP) / VW, len = across * W / VW;
      const reg = extra ? {x: R.x, y: R.y + off, w: R.w, h: len} : {x: R.x + off, y: R.y, w: len, h: R.h};
      const t = renderTile(reg, scaleOpt);
      if(inv) for(let k = 0; k < t.mono.length; k++) t.mono[k] ^= 1;
      posterStrips.push(t);
    }
  } else {
    /* SD: the look is applied once at single-strip size, then enlarged (nearest neighbour) and cut */
    const base = renderTile(R, 1), k = VW / W;
    if(inv) for(let q = 0; q < base.mono.length; q++) base.mono[q] ^= 1;
    let VL = Math.round(base.h * k);
    if(VL > 8000){ log('SD poster strips capped at 8000 rows (100 cm) each.', 'err'); VL = 8000; }
    const bxs = new Int32Array(VW); for(let x = 0; x < VW; x++) bxs[x] = Math.min(W - 1, Math.floor(x / k));
    for(let i = 0; i < N; i++){
      const s0 = i * (W + GAP), x0 = extra ? VW - s0 - W : s0, m = new Uint8Array(W * VL);
      for(let y = 0; y < VL; y++){
        const row = Math.min(base.h - 1, Math.floor(y / k)) * W, o = y * W;
        for(let x = 0; x < W; x++) m[o + x] = base.mono[row + bxs[x0 + x]];
      }
      posterStrips.push({mono: m, w: W, h: VL});
    }
  }

  /* Overview: whole poster side by side, so the full image is always visible */
  const oh = Math.max(...posterStrips.map(t => t.h)), ow = VW;
  const om = new Uint8Array(ow * oh);
  posterStrips.forEach((t, i) => {
    const col = extra ? (N - 1 - i) : i;
    for(let y = 0; y < t.h; y++) om.set(t.mono.subarray(y * W, (y + 1) * W), y * ow + col * (W + GAP));
  });
  posterOverview = {mono: om, w: ow, h: oh, n: N, gap: GAP};

  bar.hidden = false;
  bar.innerHTML = '';
  posterStrips.forEach((_, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pill' + (idx === activeStripIdx ? ' active' : '');
    b.textContent = String(idx + 1); b.title = `Print strip ${idx+1} of ${N}`;
    b.addEventListener('click', () => pickPosterStrip(idx));
    bar.appendChild(b);
  });
  return posterStrips[activeStripIdx];
}

function pickPosterStrip(idx){
  if(!posterOverview || !posterStrips[idx]) return;
  const N = posterStrips.length;
  activeStripIdx = idx;
  $('stripBar').querySelectorAll('button').forEach((el, k) => el.classList.toggle('active', k === idx));
  renderBitmapToView(posterStrips[idx], `Strip ${idx+1}/${N} · ready to print`, sidewaysBanner, posterOverview);
  updBurn(); updPrint();
}
/* tap a strip on the preview to choose it */
view.addEventListener('click', e => {
  const a = lastArgs, ov = a && a[3];
  if(!ov || !ov.n || ov.n < 2) return;
  const r = view.getBoundingClientRect(), disp = a[2];
  const f = disp ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
  const pos = f * ov.w, idx = Math.max(0, Math.min(ov.n - 1, Math.floor(pos / (a[0].w + (ov.gap || 0)))));
  pickPosterStrip(idx);
});

/* Colour copy of a view-frame region, no filter (Off look) */
function drawRegionColor(targetW, targetH, reg){
  const s = targetW / reg.w, odd = rot % 2 === 1;
  let S = {w: src.w, h: src.h}, R = reg, img;
  if(src.layers){
    const bb = srcBoxFor(reg);
    img = composeFresco(bb, s);
    S = {w: bb.w, h: bb.h};
    R = {x: 0, y: 0, w: odd ? bb.h : bb.w, h: odd ? bb.w : bb.h};
  } else {
    let lvl = 0, k = s;
    while(k < 0.5 && lvl < 10){ k *= 2; lvl++; }
    img = lvl ? srcMip(lvl) : src.el;
  }
  const vw = odd ? S.h : S.w, vh = odd ? S.w : S.h;
  const cv = document.createElement('canvas'); cv.width = targetW; cv.height = targetH;
  const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, targetW, targetH);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.save();
  c.translate(targetW / 2, targetH / 2);
  c.scale(s, s);
  c.translate(-(R.x + R.w / 2), -(R.y + R.h / 2));
  c.translate(vw / 2, vh / 2);
  if(mirror) c.scale(-1, 1);
  c.rotate(rot * Math.PI / 2);
  c.drawImage(img, -S.w / 2, -S.h / 2, S.w, S.h);
  c.restore();
  return cv;
}
function offAdjust(cv){
  const br = +$('br').value * 2.55, ct = +$('ct').value * 2.55, gm = +$('gm').value || 1, inv = $('invert').checked;
  if(!br && !ct && Math.abs(gm - 1) < 0.001 && !inv) return cv;
  const cf = (259 * (ct + 255)) / (255 * (259 - ct)), lut = new Uint8ClampedArray(256);
  for(let v0 = 0; v0 < 256; v0++){
    let v = cf * (v0 + br - 128) + 128; v = v < 0 ? 0 : v > 255 ? 255 : v;
    v = 255 * Math.pow(v / 255, 1 / gm); lut[v0] = inv ? 255 - v : v;
  }
  const x = cv.getContext('2d', {willReadFrequently: true}), id = x.getImageData(0, 0, cv.width, cv.height), d = id.data;
  for(let j = 0; j < d.length; j += 4){ d[j] = lut[d[j]]; d[j+1] = lut[d[j+1]]; d[j+2] = lut[d[j+2]]; }
  x.putImageData(id, 0, 0); return cv;
}
function drawOff(){
  const sr = rot, sb = sidewaysBanner;
  let cv;
  try{
    if(src.pano && rot === 3) rot = 0;   /* vertical fresco: show it upright */
    sidewaysBanner = false;
    const vd = viewDims(), R = src.pano ? {x: 0, y: 0, w: vd.vw, h: vd.vh} : cropRect();
    const cap = Math.min(1, Math.sqrt(16e6 / Math.max(1, R.w * R.h)), 8192 / Math.max(R.w, R.h));
    cv = drawRegionColor(Math.max(1, Math.round(R.w * cap)), Math.max(1, Math.round(R.h * cap)), R);
  } finally { rot = sr; sidewaysBanner = sb; }
  /* Off = no dither filter, but brightness / contrast / gamma / invert, frame and caption still apply (in colour) */
  cv = offAdjust(cv);
  if($('frame').value !== 'none' || getStampText() || $('caption').value.trim()) cv = composeWithFrame(null, cv.width, cv.height, cv.width, cv).canvas;
  /* basic 1-bit copy so Print still works */
  const pw = W, ph = Math.min(PRINT_MAX_ROWS, Math.max(8, Math.round(cv.height * W / cv.width)));
  const sm = document.createElement('canvas'); sm.width = pw; sm.height = ph;
  const sx = sm.getContext('2d', {willReadFrequently: true});
  sx.fillStyle = '#fff'; sx.fillRect(0, 0, pw, ph); sx.imageSmoothingQuality = 'high'; sx.drawImage(cv, 0, 0, pw, ph);
  const d = sx.getImageData(0, 0, pw, ph).data, g = new Float32Array(pw * ph);
  for(let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * d[j] + 0.587 * d[j+1] + 0.114 * d[j+2];
  renderBitmapToView({mono: ditherGrayToMono(g, pw, ph, 'fs', 128, +$('sf').value, 0, 1), w: pw, h: ph, color: cv}, 'Original colors ' + cv.width + '×' + cv.height + ' (Save exports this)', false, null);
}

function drawFx(){
  let R = cropRect(); const z = currentZoom / 100, vz = betaFx.viewZoom && z > 1.001;
  if(vz) R = {x: R.x + R.w / 2 - R.w * z / 2, y: R.y + R.h / 2 - R.h * z / 2, w: R.w * z, h: R.h * z};   /* Dec 8: in ASCII the zoom magnifies the result, it does not re-crop the photo */
  const k = Math.min(1, 900 / Math.max(R.w, R.h));
  const cv = drawRegionColor(Math.max(1, Math.round(R.w * k)), Math.max(1, Math.round(R.h * k)), R);
  let out = betaFx(cv);
  if(vz){ const ow = out.width, oh = out.height, cw = ow / z, ch = oh / z, o2 = document.createElement('canvas'); o2.width = ow; o2.height = Math.round(oh); const x2 = o2.getContext('2d'); x2.imageSmoothingEnabled = false; x2.drawImage(out, (ow - cw) / 2, (oh - ch) / 2, cw, ch, 0, 0, ow, oh); out = o2; }
  const w = out.width, h = out.height;
  const d = out.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, w, h).data, mono = new Uint8Array(w * h);
  for(let i = 0, j = 0; i < mono.length; i++, j += 4) mono[i] = (0.299 * d[j] + 0.587 * d[j+1] + 0.114 * d[j+2]) < 128 ? 1 : 0;
  renderBitmapToView({mono, w, h}, 'Live effect (zoom and options rebuild it)', false, null);
}
function draw(){
  ['br','ct','gm','th','sf'].forEach(k => { $(k+'v').textContent = $(k).value; });
  $('offNote').hidden = $('mode').value !== 'off';
  syncSoftSliderVisibility();
  if(!src) return;
  if(src.mod === 'banner' && (!sidewaysBanner || rot)){ sidewaysBanner = true; rot = 0; }   /* V1.8.0: a banner always prints the long way */
  if(src !== lastSrcRef){
    if(!src.keepView){ currentZoom = 100; cropCx = 0.5; cropCy = 0.5; canvasW = canvasH = 1; }
    lastSrcRef = src;
  }
  clampCrop();
  if(betaFx && !src.pano){
    try{ drawFx(); return; }catch(e){ log('Live effect failed: ' + (e && e.message || e), 'err'); betaFx = null; }
  }
  if($('mode').value === 'off' && !(src && src.bypass)){ drawOff(); return; }
  const chosen = buildPosterStrips(cropRect(), selectedStrips); if(chosen) chosen.fromDraw = true;
  renderBitmapToView(chosen, (selectedStrips > 1 ? 'Strip '+(activeStripIdx+1)+'/'+selectedStrips+' selected' : '') + (sidewaysBanner ? ' Sideways' : ''), sidewaysBanner, posterOverview);
}

/* ---------- Export PNG & Save to Roll ---------- */
/* V1.6.0 HD export: the same crop and look, rendered at the photo's own resolution (up to 3200 px across, 24 MP).
   Frame / caption scale with it. Printing is unchanged (always 384 px). */
function renderHD(maxW){
  if(!src || betaFx) return null;
  const R = cropRect(), extra = sidewaysBanner;
  const across = extra ? R.h : R.w, along = extra ? R.w : R.h;
  let HW = Math.max(W, Math.min(maxW || 3200, Math.round(across)));
  let hh = Math.max(8, Math.round(along * HW / across));
  if(HW * hh > 24e6){ const k = Math.sqrt(24e6 / (HW * hh)); HW = Math.max(W, Math.round(HW * k)); hh = Math.max(8, Math.round(hh * k)); }
  if($('mode').value === 'off' && !(src && src.bypass)){   /* Off look: the colour crop at full size, with frame / caption */
    let cv = drawRegionColor(HW, hh, R);
    if($('frame').value !== 'none' || getStampText() || $('caption').value.trim()) cv = composeWithFrame(null, cv.width, cv.height, cv.width, cv).canvas || cv;
    return {color: cv, w: cv.width, h: cv.height};
  }
  const g = computeGrayForSize(HW, hh, R);
  /* V1.7.3: dither every pixel of the big image (was: printer-sized dots blown up by a fractional factor = blank white) */
  let mono = ditherGrayToMono(g, HW, hh, $('mode').value, +$('th').value, +$('sf').value, 0, 1), w = HW, h = hh;
  if($('frame').value !== 'none' || getStampText() || $('caption').value.trim()){
    const f = composeWithFrame(mono, HW, hh, HW); mono = f.mono; w = f.w; h = f.h;   /* frame applies invert */
  } else if($('invert').checked) for(let i = 0; i < mono.length; i++) mono[i] ^= 1;
  return {mono, w, h};
}
function isTouchDevice(){ try{ return matchMedia('(pointer:coarse)').matches; }catch(_){ return false; } }
function exportCurrentImage(hd){
  if(!last) return;
  const {sc, tag} = exportCanvas(hd);
  exportBlob(sc, tag);
}
/* V1.8.0: a long Optical strip exports at full length (owner: export was only a short part). Cap 300 cm for memory. */
function exportCanvas(hd){
  let sc, tag = '';
  if(src && src.opticLong && opticLenCm() > 0){ try{ return {sc: opticFullCanvas(), tag: '-optical-'+Math.min(opticLenCm(), 300)+'cm'}; }catch(e){ log('Full-length Optical export failed: '+errStr(e), 'err'); } }
  if(hd === true){
    let r = null;
    try{ r = renderHD(); }catch(e){ log('HD export failed: '+errStr(e)+'. Exporting printer size.', 'err'); }
    if(r && r.color && r.w > last.w){ sc = r.color; tag = '-HD'; }
    else if(r && r.mono && r.w > last.w){
      sc = document.createElement('canvas'); sc.width = r.w; sc.height = r.h;
      const x = sc.getContext('2d'), id = x.createImageData(r.w, r.h);
      for(let i = 0, j = 0; i < r.mono.length; i++, j += 4){ const v = r.mono[i] ? 0 : 255; id.data[j] = id.data[j+1] = id.data[j+2] = v; id.data[j+3] = 255; }
      x.putImageData(id, 0, 0); tag = '-HD';
    }
    else log(betaFx ? 'HD: live effects export at printer size.' : 'HD: the original is not bigger than the print. Exporting printer size.', 'ok');
  }
  if(sc){ /* HD canvas ready */ }
  else if(last.color){ sc = last.color; }
  else {
    sc = document.createElement('canvas');
    sc.width = last.w; sc.height = last.h;
    const id = sc.getContext('2d').createImageData(last.w, last.h);
    for(let i = 0, j = 0; i < last.mono.length; i++, j += 4){
      const v = last.mono[i] ? 0 : 255;
      id.data[j] = id.data[j+1] = id.data[j+2] = v; id.data[j+3] = 255;
    }
    sc.getContext('2d').putImageData(id, 0, 0);
  }
  return {sc, tag};
}
function exportBlob(sc, tag){
  sc.toBlob(async blob => {
    if(!blob) return;
    const fname = `fotitas${tag}-${Date.now()}.png`;
    const file = new File([blob], fname, {type: 'image/png'});
    if(isTouchDevice() && navigator.canShare && navigator.canShare({files: [file]})){   /* V1.7.3: computers just download */
      try{
        await navigator.share({files: [file], title: 'FOTITAS'});
        log('Exported / Shared PNG ('+sc.width+'×'+sc.height+')','ok');
        return;
      }catch(e){
        if(e && e.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    log('Exported PNG ('+sc.width+'×'+sc.height+')','ok');
  }, 'image/png');
}
$('btnSave').addEventListener('click', () => { if(!last) return; $('exportMenu').hidden = !$('exportMenu').hidden; });
$('btnExportSD').addEventListener('click', () => { $('exportMenu').hidden = true; exportCurrentImage(false); });
$('btnExportHD').addEventListener('click', () => { $('exportMenu').hidden = true; exportCurrentImage(true); });

$('btnSaveRoll').addEventListener('click', () => {
  if(!last) return;
  saveToHistory(last);
  const btn = $('btnSaveRoll');
  const orig = btn.innerHTML;
  btn.innerHTML = '✓ Saved!';
  setTimeout(() => { btn.innerHTML = orig; }, 1100);
  log('Saved bitmap to Roll ('+last.w+'×'+last.h+')','ok');
});

/* ---------- Presets (Cutest replaces Cool giveaway; Xerox removed; Natural & Game Boy tuned) ---------- */
const LOOK_NAMES = {
  natural:'Natural', portrait:'High-Key Portrait', cutest:'💖 Cutest',
  gameboy:'Game Boy', halftone:'Halftone', ascii:'ASCII', blueprint:'Blueprint', off:'Off', lines:'〰 Scanlines'
};
const LOOKS = {
  natural:   {mode:'atk',      br:0,   ct:0,   gm:1.0,  th:132, inv:false, inten:85, coolPause:0},
  portrait:  {mode:'fs',       br:0,   ct:0,   gm:1.22, th:136, inv:false, inten:82, coolPause:0},
  cutest:    {mode:'stucki',   br:0,   ct:0,   gm:0.7,  th:134, inv:false, inten:76, coolPause:0},
  lines:     {mode:'lines',    br:8,   ct:15,  gm:1.0,  th:128, inv:false, inten:86, coolPause:0},
  gameboy:   {mode:'gameboy',  br:0,   ct:0,   gm:1.0,  th:128, inv:false, inten:88, coolPause:0},
  halftone:  {mode:'halftone', br:14,  ct:12,  gm:1.05, th:130, inv:false, inten:88, coolPause:0},
  ascii:     {mode:'ascii',    br:15,  ct:20,  gm:1.1,  th:128, inv:false, inten:92, coolPause:0},
  blueprint: {mode:'stucki',   br:10,  ct:10,  gm:1.0,  th:128, inv:true,  inten:72, coolPause:0},
  off:       {mode:'off',      br:0,   ct:0,   gm:1.0,  th:128, inv:false, inten:85, coolPause:0}
};

function setLookUI(){
  if(typeof asciiSync === 'function' && $('asciiOpts')) asciiSync();
  document.querySelectorAll('#presetBar .pill').forEach(b => b.classList.toggle('active', !lookCustom && b.dataset.look === currentLookKey));
  if($('lookBadge')) $('lookBadge').textContent = lookCustom ? 'Custom' : (LOOK_NAMES[currentLookKey] || currentLookKey);
}
function refreshLookBadge(){
  const L = LOOKS[currentLookKey]; if(!L) return;
  lookCustom = L.mode !== $('mode').value || +$('br').value !== L.br || +$('ct').value !== L.ct
    || Math.abs(+$('gm').value - L.gm) > 0.001 || +$('th').value !== L.th || $('invert').checked !== L.inv;
  setLookUI();
}
function applyLook(key){
  const L = LOOKS[key];
  if(!L) return;
  currentLookKey = key; lookCustom = false;
  $('mode').value = L.mode; setLookUI();   /* Dec 9b: options follow the new mode (was the previous one = press twice) */
  $('br').value = L.br; $('ct').value = L.ct; $('gm').value = L.gm; $('th').value = L.th;
  $('invert').checked = L.inv;
  $('inten').value = L.inten; $('inv').textContent = L.inten;
  $('coolPause').value = L.coolPause; $('cpv').textContent = L.coolPause + 's';
  syncSoftSliderVisibility();
  schedule();
}

$('presetBar').addEventListener('click', e => {
  const btn = e.target.closest('button[data-look]');
  if(btn) applyLook(btn.dataset.look);
});

$('btnApplyCool30').addEventListener('click', () => {
  $('coolPause').value = 30;
  $('cpv').textContent = '30s';
  $('inten').value = 62;
  $('inv').textContent = '62';
  log('Applied 30s cool-off pause & lower printhead intensity (62) for strip printing.', 'ok');
});

/* ---------- Photomaton Booth & Camera Control ---------- */
function stopCam(){
  slitActive = false;
  if(typeof weirdStream !== 'undefined' && weirdStream) weirdStream.stop = true;
  cancelAnimationFrame(slitRaf);
  setLiveCountdown(null);
  if(stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
  vid.srcObject = null; vidWrap.hidden = true; slitCv.hidden = true; $('paperSheet').hidden = false;
  $('liveFxCv').hidden = true; cancelAnimationFrame(liveFxRaf);
  $('ghostOverlay').hidden = true;
  $('cropGuide').hidden = true;
  $('btnShot').hidden = true; if($('btnVidRec')){ $('btnVidRec').hidden = true; try{ if(VR.rec) vrStop(); }catch(_){} }
  $('btnLive').textContent = 'Live';
  $('btnScan').textContent = '▶ Start scanline';
  $('btnStartWeirdScan').textContent = '▶ Start Endless';
  updTabDots();
  if(stereoTabOpen || dexpTabOpen) startDualSlotLive();
}

function updateVideoPreviewTransform(){
  const tx = (facing === 'user') ? 'scaleX(-1)' : 'none';
  vid.style.transform = tx;
  $('ghostOverlay').style.transform = tx;
}

async function startCam(forSlit, showLandscapeGuide){
  if(!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)){
    log('Live camera unavailable here (needs HTTPS). Use Camera or Library.','err'); return false;
  }
  stopDualSlotLive();
  try{
    if(stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
    log('Starting '+facing+' camera…');
    stream = await navigator.mediaDevices.getUserMedia({
      video:{facingMode:{ideal:facing}, width:{ideal:1280}, height:{ideal:960}},
      audio:false
    });
    vid.srcObject = stream; await vid.play();
    if(DESKTOP){
      /* laptop webcam: behave like a mirror (move left, image moves left) and never crop the frame */
      const trk = stream.getVideoTracks && stream.getVideoTracks()[0];
      const fm = trk && trk.getSettings && trk.getSettings().facingMode;
      if(!fm && facing !== 'user') facing = 'user';
      if(vid.videoWidth) vidWrap.style.aspectRatio = vid.videoWidth + ' / ' + vid.videoHeight;
      vid.style.objectFit = 'contain'; $('ghostOverlay').style.objectFit = 'contain';
    }
    updateVideoPreviewTransform();
    $('cropGuide').hidden = !(showLandscapeGuide && vid.videoHeight > vid.videoWidth);
    if(!forSlit){
      vidWrap.hidden = false; slitCv.hidden = true; $('paperSheet').hidden = true;
      $('btnShot').hidden = false; if($('btnVidRec')) $('btnVidRec').hidden = false; $('btnLive').textContent = 'Stop';
      liveFxStart();
    }
    log('Camera on ('+facing+'): '+vid.videoWidth+'×'+vid.videoHeight,'ok');
    return true;
  }catch(e){ log('Camera failed: '+errStr(e),'err'); stopCam(); return false; }
}

async function setCameraFacing(targetFacing){
  facing = targetFacing;
  mirror = false;
  $('fCam').setAttribute('capture', facing);
  if(stream){
    const keepGuide = !$('cropGuide').hidden;
    const wasSlit = slitActive;
    slitActive = false;
    cancelAnimationFrame(slitRaf);
    await startCam(wasSlit, keepGuide);
    if(wasSlit) (scanMode === 'weird' ? startWeirdScan() : startScanOnce());
  } else if(stereoTabOpen || dexpTabOpen){
    await startDualSlotLive();
  } else if(src){
    schedule();
  }
}

async function toggleSelfie(){
  const next = facing === 'environment' ? 'user' : 'environment';
  log('Camera switched to '+(next === 'user' ? 'selfie (front)' : 'rear'));
  await setCameraFacing(next);
}

function grabFrameCanvas(forceLandscape){
  const w = vid.videoWidth, h = vid.videoHeight;
  if(!w) return null;
  let sx = 0, sy = 0, sw = w, sh = h;
  if(forceLandscape && h > w){
    sh = Math.round(w * 0.75);
    sy = Math.max(0, Math.round((h - sh) / 2));
  }
  const c = document.createElement('canvas'); c.width = sw; c.height = sh;
  const ctx = c.getContext('2d');
  if(facing === 'user'){ ctx.translate(sw, 0); ctx.scale(-1, 1); }
  ctx.drawImage(vid, sx, sy, sw, sh, 0, 0, sw, sh);
  return c;
}

function shot(){
  const c = grabFrameCanvas(false);
  if(!c){ log('Camera has no frame yet','err'); return; }
  triggerFlash();
  sidewaysBanner = false;
  
  src = {el:c, w:c.width, h:c.height}; rot = 0; stopCam(); draw();
  log('Captured '+c.width+'×'+c.height);
}

async function runPhotoBooth(){
  if(last){
    saveToHistory(last);
    log('Auto-saved previous image to Roll before Booth','ok');
  }

  const modeVal = $('boothCount').value;
  const sec = +$('boothDelay').value || 2;
  scrollToStage();

  await setCameraFacing('user');
  const ok = await startCam(false, false);
  if(!ok) return;

  const frames = [];
  const labels = [];

  if(modeVal === 'crazy'){
    const plan = [
      {facing:'user',        kind:'photo', tag:'1/4 SELFIE'},
      {facing:'environment', kind:'photo', tag:'2/4 FRONT'},
      {facing:'user',        kind:'slit',  tag:'3/4 SLIT SELFIE'},
      {facing:'environment', kind:'slit',  tag:'4/4 SLIT FRONT'}
    ];
    for(let i = 0; i < plan.length; i++){
      const item = plan[i];
      if(facing !== item.facing) await setCameraFacing(item.facing);
      if(item.kind === 'photo'){
        vidWrap.hidden = false; slitCv.hidden = true; $('paperSheet').hidden = true;
        for(let s = sec; s > 0; s--){
          setLiveCountdown(`${item.tag} · ${s}`);
          await new Promise(r => setTimeout(r, 1000));
        }
        setLiveCountdown(item.tag);
        triggerFlash();
        const snap = grabFx();
        if(snap){ frames.push(snap); labels.push(item.tag); }
        await new Promise(r => setTimeout(r, 300));
      } else {
        for(let s = sec; s > 0; s--){
          setLiveCountdown(`${item.tag} · ${s}`);
          await new Promise(r => setTimeout(r, 1000));
        }
        setLiveCountdown(null);
        const sl = await runFastSlitForBooth(1100);
        if(sl){ frames.push(sl); labels.push(item.tag); }
      }
    }
  } else {
    const count = modeVal === 'strip4' ? 4 : modeVal === 'strip3' ? 3 : (+modeVal || 3);
    for(let k = 1; k <= count; k++){
      for(let s = sec; s > 0; s--){
        setLiveCountdown(`${k}/${count} · ${s}`);
        await new Promise(r => setTimeout(r, 1000));
      }
      setLiveCountdown(`${k}/${count}!`);
      triggerFlash();
      const snap = grabFx();
      if(snap){ frames.push(snap); labels.push(`#${k}`); }
      await new Promise(r => setTimeout(r, 350));
    }
  }

  setLiveCountdown(null);
  stopCam();
  if(!frames.length){ log('Photo booth captured no frames','err'); return; }

  /* Dec 9b: every booth result is composed from the kept frames, so Style and Shape can still change afterwards */
  BOOTH9.frames = frames; BOOTH9.mode = modeVal; boothCompose();
  log('Photobooth: ' + frames.length + ' shots. Change Style or Shape any time.', 'ok');
}

async function runFastSlitForBooth(durationMs){
  const ok = await startCam(true, false);
  if(!ok) return null;
  const sw = 384, sh = 288;
  slitCv.width = sw; slitCv.height = sh;
  vidWrap.hidden = true; $('paperSheet').hidden = true; slitCv.hidden = false;
  $('btnShot').hidden = true; if($('btnVidRec')){ $('btnVidRec').hidden = true; try{ if(VR.rec) vrStop(); }catch(_){} }

  const accum = document.createElement('canvas'); accum.width = sw; accum.height = sh;
  const actx = accum.getContext('2d');
  actx.fillStyle = '#000'; actx.fillRect(0, 0, sw, sh);

  const tmp = document.createElement('canvas'); tmp.width = sw; tmp.height = sh;
  const tctx = tmp.getContext('2d');
  const sctx = slitCv.getContext('2d');

  const start = performance.now();
  await new Promise(resolve => {
    const step = now => {
      const elapsed = now - start;
      const prog = Math.min(1, elapsed / durationMs);
      const pos = Math.min(sh - 10, Math.floor(prog * sh));
      const vw = vid.videoWidth || 640, vh = vid.videoHeight || 480;
      const scale = Math.max(sw / vw, sh / vh);
      const dw = vw * scale, dh = vh * scale;
      tctx.save();
      if(facing === 'user'){ tctx.translate(sw, 0); tctx.scale(-1, 1); }
      tctx.drawImage(vid, (sw - dw)/2, (sh - dh)/2, dw, dh);
      tctx.restore();

      actx.drawImage(tmp, 0, pos, sw, 10, 0, pos, sw, 10);
      sctx.fillStyle = '#000'; sctx.fillRect(0, 0, sw, sh);
      sctx.drawImage(accum, 0, 0, sw, pos + 10, 0, 0, sw, pos + 10);
      sctx.globalAlpha = 0.35;
      sctx.drawImage(tmp, 0, pos + 10, sw, sh - (pos + 10), 0, pos + 10, sw, sh - (pos + 10));
      sctx.globalAlpha = 1.0;
      sctx.fillStyle = '#ff2e63'; sctx.fillRect(0, pos + 10, sw, 4);

      if(prog < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });

  triggerFlash();
  return accum;
}

/* ---------- Scan button: ONE pass, 1–30 s. Modes: down, right, random pixels / clusters ---------- */
async function startScanOnce(){
  if(slitActive){ finishSlitScan(); return; }
  if(!stream){
    const ok = await startCam(true, false);
    if(!ok) return;
  }
  scanMode = 'once';
  const dir = $('scanDir').value;
  const DURATION = Math.min(600, Math.max(1, +$('scanSecs').value || 5)) * 1000;   /* Dec 9b: 1 s – 10 min */
  const vw0 = vid.videoWidth || 640, vh0 = vid.videoHeight || 480;
  const k = Math.min(1, 1280 / Math.max(vw0, vh0));
  const sw = Math.round(vw0 * k), sh = Math.round(vh0 * k);
  slitCv.width = sw; slitCv.height = sh;
  const ctx = slitCv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, sw, sh);

  slitAccum = document.createElement('canvas');
  slitAccum.width = sw; slitAccum.height = sh;
  const actx = slitAccum.getContext('2d');
  actx.fillStyle = '#000'; actx.fillRect(0, 0, sw, sh);

  slitPos = 0; slitActive = true;
  vidWrap.hidden = true; $('paperSheet').hidden = true; slitCv.hidden = false;
  $('btnShot').hidden = true; if($('btnVidRec')){ $('btnVidRec').hidden = true; try{ if(VR.rec) vrStop(); }catch(_){} }
  $('btnScan').textContent = '■ Capture';
  updTabDots();

  const tmp = document.createElement('canvas'); tmp.width = sw; tmp.height = sh;
  const tctx = tmp.getContext('2d', {willReadFrequently: true});
  const total = dir === 'v' ? sh : sw;
  let done = 0;

  /* Dec 9b: every mode except ↓ / → is a list of timed cell events (random, mirror, radar, rings, diagonal, zigzag).
     Source rectangles are clamped to the frame: Safari draws nothing for a rectangle that goes past the edge (= the black holes in Random). */
  const EV = dir !== 'v' && dir !== 'h';
  let cs = 0, gx = 0, gy = 0, ev = null, ei = 0, filled = null;
  if(EV){
    cs = Math.max(4, Math.round(Math.sqrt(sw * sh / 12000)));
    gx = Math.ceil(sw / cs); gy = Math.ceil(sh / cs); filled = new Uint8Array(gx * gy);
    const list = [], cx0 = gx / 2, cy0 = gy / 2, rmax = Math.hypot(cx0, cy0);
    for(let cy = 0; cy < gy; cy++) for(let cx = 0; cx < gx; cx++){
      const u = cy * gx + cx; let t;
      if(dir === 'r') t = Math.random();
      else if(dir === 'm'){ list.push([cy / gy * .5, u]); t = 1 - (cy + 1) / gy * .5; }
      else if(dir === 'radar'){ const a = Math.atan2(cy - cy0, cx - cx0) + Math.PI / 2; t = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2); }
      else if(dir === 'ring') t = Math.hypot(cx - cx0, cy - cy0) / rmax;
      else if(dir === 'diag') t = (cx / gx + cy / gy) / 2;
      else { const band = Math.floor(cy / Math.max(1, Math.round(gy / 6))), nb = Math.ceil(gy / Math.max(1, Math.round(gy / 6))); t = (band + (band % 2 ? 1 - cx / gx : cx / gx)) / nb; }
      list.push([t, u]);
    }
    list.sort((a, b) => a[0] - b[0]); ev = list;
    actx.clearRect(0, 0, sw, sh);   /* transparent until a cell is taken: the live picture shows through */
  }
  const fillCells = (cx, cy, n) => {
    const x0 = cx * cs, y0 = cy * cs, w = Math.min(sw - x0, n * cs), h = Math.min(sh - y0, n * cs);
    if(w > 0 && h > 0) actx.drawImage(tmp, x0, y0, w, h, x0, y0, w, h);
    for(let yy = cy; yy < Math.min(gy, cy + n); yy++) for(let xx = cx; xx < Math.min(gx, cx + n); xx++) filled[yy * gx + xx] = 1;
  };
  slitFillRest = EV ? () => { for(let u = 0; u < filled.length; u++) if(!filled[u]) fillCells(u % gx, (u / gx) | 0, 1); } : null;
  const t0 = performance.now();

  const tick = () => {
    if(!slitActive || scanMode !== 'once') return;
    const p = Math.min(1, (performance.now() - t0) / DURATION);
    tctx.save();
    if(facing === 'user' || mirror){ tctx.translate(sw, 0); tctx.scale(-1, 1); }
    tctx.drawImage(vid, 0, 0, sw, sh);
    tctx.restore();

    if(EV){
      while(ei < ev.length && ev[ei][0] <= p){ const u = ev[ei++][1]; fillCells(u % gx, (u / gx) | 0, 1); }
      if(p >= 1 && slitFillRest) slitFillRest();
      ctx.drawImage(tmp, 0, 0); ctx.drawImage(slitAccum, 0, 0);
    } else {
      const upto = Math.min(total, Math.round(p * total));
      if(upto > done){
        if(dir === 'v') actx.drawImage(tmp, 0, done, sw, upto - done, 0, done, sw, upto - done);
        else actx.drawImage(tmp, done, 0, upto - done, sh, done, 0, upto - done, sh);
        done = upto;
      }
      ctx.drawImage(tmp, 0, 0);   /* V1.7.3: live picture everywhere, the fixed lines on top */
      if(done > 0){ if(dir === 'v') ctx.drawImage(slitAccum, 0, 0, sw, done, 0, 0, sw, done); else ctx.drawImage(slitAccum, 0, 0, done, sh, 0, 0, done, sh); }
      ctx.fillStyle = '#ff2e63';
      if(dir === 'v') ctx.fillRect(0, Math.min(done, sh - 4), sw, 4);
      else ctx.fillRect(Math.min(done, sw - 4), 0, 4, sh);
    }
    $('info').textContent = `Scanning… ${(p * DURATION / 1000).toFixed(1)} / ${DURATION / 1000} s`;
    if(p >= 1){ finishSlitScan(); return; }
    slitRaf = requestAnimationFrame(tick);
  };
  slitRaf = requestAnimationFrame(tick);
}

/* ---------- Endless Weird: every captured line is appended to one endless image, optional live print ---------- */
var weirdStream = null, weirdRow = 0, endless = null;
const ENDLESS_MAX_ROWS = 24000, ENDLESS_SEG = 1024;   /* stored image keeps the newest 24000 rows (~3 m); live print has no limit */

function endlessAppend(img){
  const e = endless; let y = 0;
  while(y < img.height){
    let sg = e.segs[e.segs.length - 1];
    if(!sg || sg.rows >= ENDLESS_SEG){
      const cv = document.createElement('canvas'); cv.width = e.w; cv.height = ENDLESS_SEG;
      sg = {cv, rows: 0, ctx: cv.getContext('2d')}; e.segs.push(sg);
    }
    const n = Math.min(img.height - y, ENDLESS_SEG - sg.rows);
    sg.ctx.putImageData(img, 0, sg.rows - y, 0, y, e.w, n);
    sg.rows += n; y += n; e.rows += n;
  }
  while(e.rows > ENDLESS_MAX_ROWS && e.segs.length > 1){ const d = e.segs.shift(); e.rows -= d.rows; e.dropped += d.rows; }
}

async function startWeirdPrint(){
  if(!printerReady()){ log('Endless: printer not connected, scanning on screen only.'); return; }
  if(isPrintingSessionActive || overheated){ log('Endless: printer busy, scanning on screen only.','err'); return; }
  const jobId = sessionOpen();
  const ws = {jobId, queue: [], qrows: 0, stop: false, task: null};
  weirdStream = ws;
  ws.task = (async () => {
    try{
      const sink = await makeSink(jobId, 240);
      log('Endless: live printing started','ok');
      while(true){
        if(streamAbort) break;
        if(ws.queue.length){
          const t0 = performance.now(), parts = []; let h = 0;
          while(ws.queue.length && h < 12){ const b = ws.queue.shift(); parts.push(b.mono); h += b.h; ws.qrows -= b.h; }
          let mono = parts[0];
          if(parts.length > 1){ mono = new Uint8Array(h * 384); let o = 0; for(const p of parts){ mono.set(p, o); o += p.length; } }
          if($('heatSafe').checked && heatTick() > 100) await heatWait(70, jobId);
          await sink.push(mono, 384, h);
          /* heat is counted by the sink / driver (once) */
          /* pace the lines so the printer never gets more than it can print (adjustable) */
          const want = h * (+$('weirdLineMs').value || 25), spent = performance.now() - t0;
          if(spent < want) await sleep(want - spent);
          continue;
        }
        if(ws.stop) break;
        await sleep(10);
      }
      await sink.end();
      log('Endless: live print finished','ok');
    }catch(e){ log('Endless Weird print failed: '+errStr(e),'err'); }
    finally{ ws.stop = true; if(weirdStream === ws) weirdStream = null; sessionClose(); }
  })();
}

/* One slice of `chunk` lines at `pos`. Going up, the lines inside the slice are read in reverse. Returns ImageData (outW x chunk). */
function grabWeirdSlice(tctx, dir, pos, chunk, sw, sh, up){
  const outW = dir === 'v' ? sw : sh;
  const out = tctx.createImageData(outW, chunk), o = out.data;
  if(dir === 'v'){
    const d = tctx.getImageData(0, pos, sw, chunk).data;
    for(let r = 0; r < chunk; r++){ const sr = up ? chunk - 1 - r : r; o.set(d.subarray(sr * sw * 4, (sr + 1) * sw * 4), r * sw * 4); }
  } else {
    /* horizontal sweep: each captured column becomes one printed row */
    const d = tctx.getImageData(pos, 0, chunk, sh).data;
    for(let r = 0; r < chunk; r++){
      const sc = up ? chunk - 1 - r : r;
      for(let x = 0; x < sh; x++){ const j = (x * chunk + sc) * 4, k = (r * sh + x) * 4; o[k] = d[j]; o[k+1] = d[j+1]; o[k+2] = d[j+2]; o[k+3] = 255; }
    }
  }
  return out;
}
function queueWeirdImg(img){
  const w = img.width, h = img.height, d = img.data, lum = new Float32Array(w * h);
  for(let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = 0.299*d[j] + 0.587*d[j+1] + 0.114*d[j+2];
  weirdStream.queue.push({mono: lumToMono(lum, w, h, weirdRow), w, h});
  weirdStream.qrows += h; weirdRow += h;
}

async function startWeirdScan(){
  if(slitActive){ finishSlitScan(); return; }
  if(!stream){
    const ok = await startCam(true, false);
    if(!ok) return;
  }
  scanMode = 'weird';
  const dir = $('weirdSweepDir').value;
  const sw = 384, sh = dir === 'v' ? 512 : 384, outW = 384, viewH = 512;
  slitCv.width = outW; slitCv.height = viewH;
  const ctx = slitCv.getContext('2d');
  ctx.fillStyle = '#141210'; ctx.fillRect(0, 0, outW, viewH);

  endless = {w: outW, segs: [], rows: 0, dropped: 0};
  slitAccum = null;
  /* on-screen window: the newest rows, scrolling up like paper coming out */
  const tail = document.createElement('canvas'); tail.width = outW; tail.height = viewH;
  const tl = tail.getContext('2d'); tl.fillStyle = '#141210'; tl.fillRect(0, 0, outW, viewH);
  let tailRows = 0;
  const tailAppend = img => {
    const n = img.height;
    if(tailRows + n <= viewH){ tl.putImageData(img, 0, tailRows); tailRows += n; }
    else { tl.drawImage(tail, 0, -(tailRows + n - viewH)); tl.putImageData(img, 0, viewH - n); tailRows = viewH; }
  };

  slitPos = 0; slitDirOsc = 1; slitActive = true; weirdRow = 0;
  vidWrap.hidden = true; $('paperSheet').hidden = true; slitCv.hidden = false;
  $('btnShot').hidden = true; if($('btnVidRec')){ $('btnVidRec').hidden = true; try{ if(VR.rec) vrStop(); }catch(_){} }
  $('btnStartWeirdScan').textContent = '■ Stop & keep image';
  const live = $('weirdPrint').value === 'on';
  if(live) startWeirdPrint();
  else log('Endless: live print is OFF, the image is stored when you press Stop.');
  updTabDots();

  const tmp = document.createElement('canvas'); tmp.width = sw; tmp.height = sh;
  const tctx = tmp.getContext('2d', {willReadFrequently: true});
  let passCount = 1, nextT = performance.now();

  const tick = now => {
    if(!slitActive || scanMode !== 'weird') return;
    const chunk = +$('weirdStep').value || 10;
    const lps = +$('weirdScanSpeed').value || 80;
    const printing = () => !!(weirdStream && !weirdStream.stop);
    const full = () => printing() && weirdStream.qrows >= Math.max(2 * chunk, 12);
    let grabbed = false, g = 0;
    while(now >= nextT && g < 24 && !full()){
      if(!grabbed){
        const vw = vid.videoWidth || 640, vh = vid.videoHeight || 480;
        const scale = Math.max(sw / vw, sh / vh), dw = vw * scale, dh = vh * scale;
        tctx.save();
        if(facing === 'user' || mirror){ tctx.translate(sw, 0); tctx.scale(-1, 1); }
        tctx.drawImage(vid, (sw - dw)/2, (sh - dh)/2, dw, dh);
        tctx.restore();
        grabbed = true;
      }
      const img = grabWeirdSlice(tctx, dir, slitPos, chunk, sw, sh, slitDirOsc < 0 && $('weirdReverse').value === 'yes');
      endlessAppend(img); tailAppend(img);
      if(printing()) queueWeirdImg(img);
      const lim = (dir === 'v' ? sh : sw) - chunk;
      slitPos += chunk * slitDirOsc;
      if(slitPos >= lim){ slitPos = lim; slitDirOsc = -1; passCount++; }
      else if(slitPos <= 0){ slitPos = 0; slitDirOsc = 1; passCount++; }
      nextT += chunk / lps * 1000; g++;
    }
    if(now - nextT > 200 || full()) nextT = now;   /* never build up a backlog */
    ctx.fillStyle = '#141210'; ctx.fillRect(0, 0, outW, viewH);
    ctx.drawImage(tail, 0, 0);
    /* slit position marker on the right edge */
    const span = (dir === 'v' ? sh : sw), my = Math.round(slitPos / span * viewH);
    ctx.fillStyle = '#ff2e63'; ctx.fillRect(outW - 6, 0, 6, viewH); ctx.fillStyle = '#fff'; ctx.fillRect(outW - 6, Math.max(0, my - 2), 6, 5);
    $('info').textContent = `Endless Weird · ${endless.rows + endless.dropped} rows · ${((endless.rows + endless.dropped) / 80).toFixed(0)} cm · pass ${passCount}` + (printing() ? ' · printing' : ' · not printing');
    slitRaf = requestAnimationFrame(tick);
  };
  slitRaf = requestAnimationFrame(tick);
}

var slitFillRest = null;
function finishSlitScan(){
  if(slitFillRest){ try{ slitFillRest(); }catch(_){} slitFillRest = null; }   /* Dec 9b: Capture early = the rest from the last frame, never black */
  if(weirdStream) weirdStream.stop = true;
  let out;
  if(scanMode === 'weird'){
    if(!endless || !endless.rows){ endless = null; stopCam(); log('Endless: nothing captured.','err'); return; }
    out = document.createElement('canvas'); out.width = endless.w; out.height = endless.rows;
    const ox = out.getContext('2d'); let y = 0;
    for(const sg of endless.segs){ ox.drawImage(sg.cv, 0, 0, endless.w, sg.rows, 0, y, endless.w, sg.rows); y += sg.rows; }
    if(endless.dropped) log('Endless: stored image keeps the newest '+endless.rows+' rows ('+endless.dropped+' older rows were already printed or dropped).','err');
    endless = null;
  } else {
    if(!slitAccum) return;
    out = document.createElement('canvas'); out.width = slitAccum.width; out.height = slitAccum.height;
    out.getContext('2d').drawImage(slitAccum, 0, 0);
  }
  sidewaysBanner = false;
  $('btnStartWeirdScan').textContent = '▶ Start Endless';
  $('btnScan').textContent = '▶ Start scanline';
  src = {el: out, w: out.width, h: out.height, mod: scanMode === 'weird' ? 'weird' : 'scan'};
  rot = 0; stopCam(); draw();
  log((scanMode === 'weird' ? 'Endless Weird image stored' : 'Scan captured')+' ('+out.width+'×'+out.height+')','ok');
}

$('btnStartWeirdScan').addEventListener('click', () => {
  if(slitActive) finishSlitScan();
  else { scrollToStage(); startWeirdScan(); }
});
$('btnScan').addEventListener('click', () => {
  if(slitActive) finishSlitScan();
  else { scrollToStage(); startScanOnce(); }
});


/* ---------- Fresco (multi-photo stitch, rendered on demand from the original frames) ---------- */
let panoFrames = [];

function frameStats(f){
  if(f._stat) return f._stat;
  const sw = 64, sh = Math.max(8, Math.round(64 * f.height / f.width));
  const c = document.createElement('canvas'); c.width = sw; c.height = sh;
  const x = c.getContext('2d'); x.drawImage(f, 0, 0, sw, sh);
  const d = x.getImageData(0, 0, sw, sh).data;
  let sum = 0, sq = 0; const n = sw * sh;
  for(let i = 0; i < d.length; i += 4){ const l = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2]; sum += l; sq += l*l; }
  const mean = sum / n;
  f._stat = {mean, std: Math.sqrt(Math.max(1, sq / n - mean * mean))};
  return f._stat;
}

function renderPanoFrames(){
  const ov = +$('panoOverlap').value || 25;
  const exp = +$('panoExp').value;
  $('povOverlap').textContent = ov + '%';
  $('povExp').textContent = exp + '%';
  $('povVig').textContent = $('panoVig').value + '%';
  updFrescoStatus();

  const box = $('panoFrameList');
  box.innerHTML = '';
  if(!panoFrames.length){
    box.textContent = 'No frames yet.';
    return;
  }
  panoFrames.forEach((f, i) => {
    const cell = document.createElement('div');
    cell.style.cssText = 'display:inline-flex;flex-direction:column;align-items:center;gap:2px;margin:2px;padding:3px;border:1.5px solid var(--line);border-radius:6px;background:var(--bg);vertical-align:top';
    const th = document.createElement('canvas');
    const tw = Math.max(24, Math.round(44 * f.width / f.height));
    th.width = tw; th.height = 44; th.style.cssText = 'display:block;border-radius:2px;background:#000';
    th.getContext('2d').drawImage(f, 0, 0, tw, 44);
    const lab = document.createElement('span'); lab.textContent = '#' + (i + 1); lab.style.fontWeight = '700';
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:2px';
    const mk = (txt, title, fn, dis) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = title; b.disabled = !!dis;
      b.style.cssText = 'min-height:24px;width:26px;padding:0;font-size:12px;flex:0 0 26px;box-shadow:1px 1px 0 var(--line)';
      b.addEventListener('click', fn); return b;
    };
    row.appendChild(mk('◀', 'Move earlier', () => moveFrame(i, -1), i === 0));
    row.appendChild(mk('▶', 'Move later', () => moveFrame(i, 1), i === panoFrames.length - 1));
    row.appendChild(mk('✕', 'Remove this frame', () => removeFrame(i)));
    const row2 = document.createElement('div'); row2.style.cssText = 'display:flex;gap:2px';
    const horiz = $('panoDir').value === 'horizontal';
    /* cross = up/down for a horizontal mural (left/right for vertical); along = more / less overlap */
    row2.appendChild(mk(horiz ? '↑' : '←', 'Nudge this photo', () => nudgeFrame(i, 0, -0.01)));
    row2.appendChild(mk(horiz ? '↓' : '→', 'Nudge this photo', () => nudgeFrame(i, 0, 0.01)));
    row2.appendChild(mk('‹', 'More overlap with the previous photo', () => nudgeFrame(i, -0.01, 0), i === 0));
    row2.appendChild(mk('›', 'Less overlap with the previous photo', () => nudgeFrame(i, 0.01, 0), i === 0));
    cell.appendChild(th); cell.appendChild(lab); cell.appendChild(row); cell.appendChild(row2);
    box.appendChild(cell);
  });
}
function nudgeFrame(i, da, dc){
  const f = panoFrames[i]; if(!f) return;
  f._ax = Math.max(-0.5, Math.min(0.5, (f._ax || 0) + da)); f._cx = Math.max(-0.3, Math.min(0.3, (f._cx || 0) + dc));
  stitchSoon();
}
/* Auto-align: each photo against the previous one, on small edge maps (robust to exposure), searching overlap and cross shift */
function autoAlignMural(){
  const n = panoFrames.length; if(n < 2){ log('Auto-align needs 2 photos or more.', 'err'); return; }
  const horiz = $('panoDir').value === 'horizontal', ovPct = (+$('panoOverlap').value || 25) / 100;
  const B = 120, base = horiz ? panoFrames[0].height : panoFrames[0].width;
  const edges = f => {
    const w = horiz ? Math.max(8, Math.round(B * f.width / f.height)) : B, h = horiz ? B : Math.max(8, Math.round(B * f.height / f.width));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(f, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h), e = new Float32Array(w * h);
    for(let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * d[j] + 0.587 * d[j+1] + 0.114 * d[j+2];
    for(let y = 1; y < h - 1; y++) for(let xx = 1; xx < w - 1; xx++){ const i = y * w + xx; e[i] = Math.abs(g[i+1] - g[i-1]) + Math.abs(g[i+w] - g[i-w]); }
    return {w, h, e, len: horiz ? w : h};
  };
  const at = (E, a, c) => horiz ? E.e[c * E.w + a] : E.e[a * E.w + c];
  let prev = edges(panoFrames[0]); panoFrames[0]._ax = 0; panoFrames[0]._cx = panoFrames[0]._cx || 0;
  let found = 0;
  for(let i = 1; i < n; i++){
    const cur = edges(panoFrames[i]);
    const step = Math.max(2, Math.round(prev.len * (1 - ovPct)));
    let best = Infinity, bA = 0, bC = 0;
    const RA = Math.round(B * 0.18), RC = Math.round(B * 0.1);
    for(let da = -RA; da <= RA; da++){
      const off = step + da; if(off < 4 || off > prev.len - 6) continue;
      for(let dc = -RC; dc <= RC; dc++){
        let sum = 0, cnt = 0;
        for(let a = off; a < prev.len; a += 2){ const a2 = a - off; if(a2 >= cur.len) break;
          for(let c = 2; c < B - 2; c += 2){ const c2 = c - dc; if(c2 < 1 || c2 >= B - 1) continue; sum += Math.abs(at(prev, a, c) - at(cur, a2, c2)); cnt++; } }
        if(cnt < 60) continue;
        const sc = sum / cnt; if(sc < best){ best = sc; bA = da; bC = dc; }
      }
    }
    if(best < Infinity){ found++; panoFrames[i]._ax = bA / B; panoFrames[i]._cx = (panoFrames[i-1]._cx || 0) + bC / B; }
    prev = cur;
  }
  renderPanoFrames(); stitchPanorama(false, true);
  log(`Mural auto-align: ${found} of ${n - 1} joins matched. Nudge by hand if one looks off.`, found ? 'ok' : 'err');
}
function moveFrame(i, dir){
  const j = i + dir;
  if(j < 0 || j >= panoFrames.length) return;
  [panoFrames[i], panoFrames[j]] = [panoFrames[j], panoFrames[i]];
  renderPanoFrames();
  stitchPanorama(false, true);
}
function removeFrame(i){
  panoFrames.splice(i, 1);
  renderPanoFrames();
  if(panoFrames.length) stitchPanorama(false, true);
  else $('btnPanoClear').click();
}

const FR_MAXROWS = 40000;   /* technical safety cap only (~500 cm), not a paper setting */
const FR_BUDGET_HD = 48e6;   /* total frame pixels kept in memory (about 190 MB of canvas) */
const FR_RES = {sd: {max: 1280, budget: 20e6}, hd: {max: 4096, budget: FR_BUDGET_HD}};
const frRes = () => FR_RES[$('panoRes') && $('panoRes').value] || FR_RES.sd;
let FR_BUDGET = FR_RES.sd.budget;
function frescoLayout(frames, horiz, ovPct){
  const base = horiz ? frames[0].height : frames[0].width;
  const dims = frames.map(f => horiz
    ? {w: Math.max(40, Math.round(base * f.width / f.height)), h: base}
    : {w: base, h: Math.max(40, Math.round(base * f.height / f.width))});
  const pos = []; let cur = 0, tot = 0;
  dims.forEach((d, i) => {
    if(i > 0){ const p = dims[i-1]; cur += Math.max(20, Math.round((horiz ? p.w : p.h) * (1 - ovPct) + (frames[i]._ax || 0) * base)); }
    pos.push(cur); tot = Math.max(tot, cur + (horiz ? d.w : d.h));
  });
  /* V1.6.0 cross nudges: keep only the band every photo covers (no white edges) */
  const offs = frames.map(f => Math.round((f._cx || 0) * base)), oMax = Math.max(...offs), oMin = Math.min(...offs);
  const cross = offs.map(o => o - oMax), band = Math.max(40, base - (oMax - oMin));
  const pw = horiz ? tot : band, ph = horiz ? band : tot;
  const rows = Math.round(Math.max(pw, ph) / Math.min(pw, ph) * 384);   /* printed length in rows (384 px wide) */
  return {base, dims, pos, cross, tot, pw, ph, rows, cm: rows / 80};
}
function updFrescoStatus(){
  const el = $('panoBadge'); if(!el) return;
  if(!panoFrames.length){ el.textContent = 'No frames yet'; el.classList.remove('bad'); return; }
  const lay = frescoLayout(panoFrames, $('panoDir').value === 'horizontal', (+$('panoOverlap').value || 25) / 100);
  const px = panoFrames.reduce((a, f) => a + f.width * f.height, 0);
  el.textContent = `${panoFrames.length} frame${panoFrames.length > 1 ? 's' : ''} · ${lay.cm.toFixed(0)} cm of paper · memory ${Math.round(px / FR_BUDGET * 100)}%`;
  el.classList.toggle('bad', lay.rows > FR_MAXROWS);
}

function addPanoCanvas(cv, batch){
  const cw0 = cv.naturalWidth || cv.width, ch0 = cv.naturalHeight || cv.height, RS = frRes();
  FR_BUDGET = RS.budget;
  const used = panoFrames.reduce((a, f) => a + f.width * f.height, 0), memLeft = memRoom() / 4;
  if(memLeft < 1.5e6){ memDenied('another Mural frame'); return false; }
  const left = Math.min(FR_BUDGET - used, memLeft);
  if(left < 1.5e6){ log('Mural memory is full (' + Math.round(used / 1e6) + ' MP). Remove a frame first.', 'err'); return false; }
  /* near-native resolution; only the phone-safe ceiling (4096 px) and the shared memory budget limit it */
  const psc = Math.min(1, RS.max / Math.max(cw0, ch0), Math.sqrt(left / (cw0 * ch0)));
  const norm = document.createElement('canvas');
  norm.width = Math.max(1, Math.round(cw0 * psc)); norm.height = Math.max(1, Math.round(ch0 * psc));
  { const nx = norm.getContext('2d'); nx.imageSmoothingQuality = 'high'; nx.drawImage(cv, 0, 0, norm.width, norm.height); }
  const lay = frescoLayout(panoFrames.concat([norm]), $('panoDir').value === 'horizontal', (+$('panoOverlap').value || 25) / 100);
  if(lay.rows > FR_MAXROWS){
    log(`This frame would make the mural ${lay.cm.toFixed(0)} cm, too long for the app to hold in memory. Not added.`, 'err');
    return false;
  }
  panoFrames.push(norm);
  renderPanoFrames();
  if(batch) stitchSoon(); else stitchPanorama(false);
  return true;
}

async function snapPanoFrame(){
  if(!stream){
    const ok = await startCam(false, true);
    if(!ok) return;
  }
  triggerFlash();
  const snap = grabFrameCanvas(true);
  if(snap){
    addPanoCanvas(snap);
    log(`Mural frame #${panoFrames.length} snapped`, 'ok');
  }
}

/* Renders box (stitched coordinates) at k px per unit from the ORIGINAL frames:
   exposure-matched, feathered over the overlap with the previous frame (per-pixel alpha, no compositing modes). */
function composeFresco(box, k){
  const maxPx = 24e6;
  let kk = k;
  if(box.w * kk * box.h * kk > maxPx) kk = Math.sqrt(maxPx / (box.w * box.h));
  const cw = Math.max(1, Math.round(box.w * kk)), ch = Math.max(1, Math.round(box.h * kk));
  const out = document.createElement('canvas'); out.width = cw; out.height = ch;
  const octx = out.getContext('2d');
  octx.fillStyle = '#fff'; octx.fillRect(0, 0, cw, ch);
  for(const L of src.layers){
    const dx = (L.x - box.x) * kk, dy = (L.y - box.y) * kk, dw = L.w * kk, dh = L.h * kk;
    const ix0 = Math.max(0, Math.floor(dx)), iy0 = Math.max(0, Math.floor(dy));
    const ix1 = Math.min(cw, Math.ceil(dx + dw)), iy1 = Math.min(ch, Math.ceil(dy + dh));
    if(ix1 <= ix0 || iy1 <= iy0) continue;
    const tw = ix1 - ix0, th = iy1 - iy0;
    const t = document.createElement('canvas'); t.width = tw; t.height = th;
    const tc = t.getContext('2d', {willReadFrequently: true});
    tc.imageSmoothingEnabled = true; tc.imageSmoothingQuality = 'high';
    tc.drawImage(L.img, dx - ix0, dy - iy0, dw, dh);
    const needAdj = Math.abs(L.a - 1) > 0.002 || Math.abs(L.b) > 0.2;
    const ovPx = L.ov * kk, vig = L.vig || 0, seam = L.seam || 'feather';
    if(needAdj || ovPx > 1 || vig > 0){
      const id = tc.getImageData(0, 0, tw, th), d = id.data;
      for(let y = 0; y < th; y++){
        for(let x = 0; x < tw; x++){
          const j = (y * tw + x) * 4;
          if(vig > 0){
            /* lens edge fix: brighten towards the corners of each photo (phone lenses darken them) */
            const lx = (ix0 + x + 0.5 - dx) / dw - 0.5, ly = (iy0 + y + 0.5 - dy) / dh - 0.5, gk = 1 + vig * 0.9 * (lx * lx + ly * ly) * 2;
            d[j] = Math.min(255, d[j] * gk); d[j+1] = Math.min(255, d[j+1] * gk); d[j+2] = Math.min(255, d[j+2] * gk);
          }
          if(needAdj){
            const r = d[j] * L.a + L.b, g = d[j+1] * L.a + L.b, b = d[j+2] * L.a + L.b;
            d[j] = r < 0 ? 0 : r > 255 ? 255 : r; d[j+1] = g < 0 ? 0 : g > 255 ? 255 : g; d[j+2] = b < 0 ? 0 : b > 255 ? 255 : b;
          }
          if(ovPx > 1){
            const u = L.horiz ? (ix0 + x + 0.5 - dx) : (iy0 + y + 0.5 - dy);
            if(u < ovPx){
              let t = u / ovPx;
              if(seam === 'smooth') t = t * t * (3 - 2 * t);
              else if(seam === 'hard') t = t < 0.5 ? 0 : 1;
              d[j+3] = Math.max(0, Math.min(255, Math.round(255 * t)));
            }
          }
        }
      }
      tc.putImageData(id, 0, 0);
    }
    octx.drawImage(t, ix0, iy0);
  }
  return out;
}

function stitchPanorama(andScroll, quiet){
  const n = panoFrames.length;
  if(!n) return;
  updFrescoStatus();
  if(n === 1){
    const f = panoFrames[0];
    src = {el: f, w: f.width, h: f.height, mod: 'fresco'};
    rot = 0; sidewaysBanner = false; stopCam(); draw();
    if(andScroll) scrollToStage();
    return;
  }
  const horiz = $('panoDir').value === 'horizontal';
  const ovPct = (+$('panoOverlap').value || 25) / 100;
  const st = Math.max(0, Math.min(1, (+$('panoExp').value || 0) / 100));
  const lay = frescoLayout(panoFrames, horiz, ovPct);
  const {dims, pos, cross, pw, ph} = lay;
  const seam = $('panoSeam').value, vig = (+$('panoVig').value || 0) / 100;

  /* Exposure match: pull each frame's mean lightness (and a bit of its contrast) toward the group average. */
  const stats = panoFrames.map(frameStats);
  const mt = stats.reduce((a, q) => a + q.mean, 0) / n, sdt = stats.reduce((a, q) => a + q.std, 0) / n;
  const layers = panoFrames.map((f, i) => {
    const q = stats[i];
    const g = Math.max(0.6, Math.min(1.6, 1 + (sdt / q.std - 1) * st * 0.6));
    const a = g, b = q.mean * (1 - g) + (mt - q.mean) * st;
    const prevLen = i > 0 ? (horiz ? dims[i-1].w : dims[i-1].h) : 0;
    const ov = i > 0 ? Math.max(0, prevLen + pos[i-1] - pos[i]) : 0;
    return {img: f, x: horiz ? pos[i] : cross[i], y: horiz ? cross[i] : pos[i], w: dims[i].w, h: dims[i].h, ov, horiz, a, b, seam, vig};
  });

  const wasPano = !!(src && src.pano);
  src = {el: null, w: pw, h: ph, pano: true, mod: 'fresco', layers, keepView: true};
  src.el = composeFresco({x: 0, y: 0, w: pw, h: ph}, Math.min(1, 1600 / Math.max(pw, ph)));   /* small stand-in, never printed */

  if(horiz){ rot = 0; sidewaysBanner = pw > ph * 1.15; }
  else { rot = ph > pw * 1.15 ? 3 : 0; sidewaysBanner = rot === 3; }
  if(!wasPano){ currentZoom = 100; cropCx = cropCy = 0.5; }
  stopCam(); draw();
  if(andScroll) scrollToStage();
  if(!quiet) log(`Mural stitched (${n} frames, ${pw}×${ph}, ${lay.cm.toFixed(0)} cm)`, 'ok');
}
let stitchTimer = 0;
function stitchSoon(){ clearTimeout(stitchTimer); stitchTimer = setTimeout(() => stitchPanorama(false, true), 160); }

$('btnPanoSnap').addEventListener('click', snapPanoFrame);
const panoOpen = () => !!($('tabPanoBody') && !$('tabPanoBody').hidden);
$('btnPanoRoll').addEventListener('click', () => { renderHistory(); const r = $('histList') || document.querySelector('.hitem'); if(r && r.scrollIntoView) r.scrollIntoView({behavior: 'smooth', block: 'center'}); log('Roll: tap "🧩 To mural" on the pictures you want, in order.', 'ok'); });
$('btnPanoCur').addEventListener('click', () => {
  const el = (lastPlainSrc && lastPlainSrc.el) || (src && !src.pano && src.mod !== 'fresco' && src.el);
  if(!el){ log('No photo on the stage yet.', 'err'); return; }
  if(addPanoCanvas(el)) log('Mural frame #'+panoFrames.length+' from the current photo', 'ok');
});
$('btnPanoLoad').addEventListener('click', () => $('fPano').click());
$('fPano').addEventListener('change', async e => {
  const files = Array.from(e.target.files || []);
  e.target.value = '';
  for(const f of files){
    const url = URL.createObjectURL(f);
    const im = new Image(); im.src = url;
    try{ await im.decode(); }catch(err){ URL.revokeObjectURL(url); log('Mural: could not open '+f.name, 'err'); continue; }
    URL.revokeObjectURL(url);
    const ok = addPanoCanvas(im, files.length > 1);
    im.src = '';   /* let iOS free the full-size decode right away */
    if(!ok) break;
    await sleep(0);
  }
});
$('panoRes').addEventListener('change', () => {
  const RS = frRes(); FR_BUDGET = RS.budget;
  let n = 0;
  panoFrames = panoFrames.map(f => {
    const k = RS.max / Math.max(f.width, f.height); if(k >= 1) return f;
    const c = document.createElement('canvas'); c.width = Math.round(f.width * k); c.height = Math.round(f.height * k);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(f, 0, 0, c.width, c.height); n++; return c;
  });
  log('Mural quality: '+$('panoRes').value.toUpperCase()+(n ? ' ('+n+' frames reduced)' : '')+'. HD only affects frames added from now on.', 'ok');
  renderPanoFrames(); if(panoFrames.length) stitchSoon();
});
$('btnPanoClear').addEventListener('click', () => {
  clearTimeout(stitchTimer);
  panoFrames = []; renderPanoFrames();
  src = null; last = null; lastSrcRef = null; posterStrips = []; posterOverview = null;
  sidewaysBanner = false; rot = 0; 
  currentZoom = 100; cropCx = cropCy = 0.5;
  $('stripBar').hidden = true;
  blank(); updBurn(); updPrint();
  $('info').textContent = 'Mural cleared.';
  log('Mural frames and image cleared.', 'ok');
});
$('btnPanoAlign').addEventListener('click', autoAlignMural);
$('btnPanoStraight').addEventListener('click', () => { panoFrames.forEach(f => { f._ax = 0; f._cx = 0; }); renderPanoFrames(); if(panoFrames.length) stitchPanorama(false, true); log('Mural alignment reset.', 'ok'); });
['panoDir','panoOverlap','panoExp','panoSeam','panoVig'].forEach(id => {
  $(id).addEventListener('input', () => { renderPanoFrames(); if(panoFrames.length >= 1) stitchSoon(); });
  $(id).addEventListener('change', () => { renderPanoFrames(); if(panoFrames.length >= 1) stitchSoon(); });
});

/* ---------- File & Basic Source Loading ---------- */
async function loadFile(f){
  if(!f) return;
  try{
    if(lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(f);
    const im = new Image(); im.src = lastUrl; await im.decode();
    /* memory limit: the old photo is freed unless the Roll keeps it */
    let el = im, iw = im.naturalWidth, ih = im.naturalHeight;
    const fit = memFitImage(iw, ih, memSkipSrc());
    if(fit <= 0){ im.src = ''; memDenied('this photo ('+iw+'×'+ih+')'); return; }
    if(fit < 1){
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(iw * fit)); c.height = Math.max(1, Math.round(ih * fit));
      const cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(im, 0, 0, c.width, c.height);
      im.src = ''; el = c;
      log('Memory limit ('+MEM_MODES[memMode].name+'): photo reduced from '+iw+'×'+ih+' to '+c.width+'×'+c.height+' to keep the app stable.', 'warn');
      iw = c.width; ih = c.height;
    }
    sidewaysBanner = false;
    
    src = {el, w:iw, h:ih}; rot = 0; stopCam(); draw();
    log('Loaded '+src.w+'×'+src.h+' ('+Math.round(f.size/1024)+' KB)');
    memRefresh();
  }catch(e){ log('Image load failed: '+errStr(e),'err'); }
}

/* ---------- Shared Dual-Slot Stream ---------- */
let stereoL = null, stereoR = null;
let dexpA = null, dexpB = null;
let dualSlotStream = null;
let lastAlign = {dx: 0, dy: 0, rotDeg: 0, dispPct: 0};
let wiggleTimer = null;

function syncDualSlotLiveVideos(){
  const tx = (facing === 'user') ? 'scaleX(-1)' : 'none';
  const pairs = [
    ['vidStereoL', !stereoL && stereoTabOpen],
    ['vidStereoR', !stereoR && stereoTabOpen],
    ['vidDexpA',   !dexpA   && dexpTabOpen],
    ['vidDexpB',   !dexpB   && dexpTabOpen]
  ];
  for(const [id, active] of pairs){
    const v = $(id);
    if(!v) continue;
    v.style.transform = tx;
    if(active && dualSlotStream){
      v.srcObject = dualSlotStream;
      v.hidden = false;
      v.play().catch(()=>{});
    } else {
      v.hidden = true;
    }
  }
}

async function startDualSlotLive(){
  if(!stereoTabOpen && !dexpTabOpen) return;
  if(!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return;
  if(stream) return;
  try{
    if(!dualSlotStream){
      dualSlotStream = await navigator.mediaDevices.getUserMedia({
        video:{facingMode:{ideal:facing}, width:{ideal:960}, height:{ideal:720}},
        audio:false
      });
    }
    syncDualSlotLiveVideos();
  }catch(e){
    log('Slot live preview note: '+errStr(e));
  }
}

function stopDualSlotLive(){
  if(dualSlotStream){
    dualSlotStream.getTracks().forEach(t => t.stop());
    dualSlotStream = null;
  }
  ['vidStereoL','vidStereoR','vidDexpA','vidDexpB'].forEach(id => {
    const v = $(id);
    if(v){ v.srcObject = null; v.hidden = true; }
  });
}

function grabFromSlotVideo(videoEl){
  const w = videoEl.videoWidth, h = videoEl.videoHeight;
  if(!w) return null;
  let sx = 0, sy = 0, sw = w, sh = h;
  if(h > w){
    sh = Math.round(w * 0.75);
    sy = Math.max(0, Math.round((h - sh) / 2));
  }
  const c = document.createElement('canvas'); c.width = sw; c.height = sh;
  const ctx = c.getContext('2d');
  if(facing === 'user'){ ctx.translate(sw, 0); ctx.scale(-1, 1); }
  ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, sw, sh);
  return c;
}

function drawThumb(canvasId, imgCanvas){
  const cv = $(canvasId);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  if(!imgCanvas) return;
  const sc = Math.max(cv.width / imgCanvas.width, cv.height / imgCanvas.height);
  const dw = imgCanvas.width * sc, dh = imgCanvas.height * sc;
  ctx.drawImage(imgCanvas, (cv.width - dw)/2, (cv.height - dh)/2, dw, dh);
}

/* V1.6.0: 3D eyes keep up to 1600 px (was 480) so zoom stays sharp; imported pairs keep their own shape */
function normStereo(el, w, h, keepAspect){
  let sx = 0, sy = 0, sw = w, sh = h;
  if(!keepAspect && h > w){ sh = Math.round(w * 0.75); sy = Math.max(0, Math.round((h - sh) / 2)); }
  const tw = Math.max(480, Math.min(1600, sw)), c = document.createElement('canvas');
  c.width = tw; c.height = Math.max(120, Math.round(tw * sh / sw));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(el, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c;
}
function normalizeLandscapeCanvas(el, w, h){
  let sx = 0, sy = 0, sw = w, sh = h;
  if(h > w){
    sh = Math.round(w * 0.75);
    sy = Math.max(0, Math.round((h - sh) / 2));
  }
  const norm = document.createElement('canvas');
  norm.width = 480;
  norm.height = Math.max(240, Math.round(480 * (sh / sw)));
  norm.getContext('2d').drawImage(el, sx, sy, sw, sh, 0, 0, norm.width, norm.height);
  return norm;
}

/* ---------- Stereoscopic 3D Engine ---------- */
function setStereoSide(side, el, w, h, opt){
  opt = opt || {};
  const norm = normStereo(el, w, h, !!opt.keepAspect);
  if(side === 'L'){
    stereoL = norm;
    $('slotL').classList.add('loaded');
    drawThumb('cvStereoL', norm);
    log('Stereo Left eye set');
  } else {
    stereoR = norm;
    $('slotR').classList.add('loaded');
    drawThumb('cvStereoR', norm);
    log('Stereo Right eye set');
  }
  syncDualSlotLiveVideos();
  if(opt.noBuild) return;
  if(stereoL && stereoR) autoAlignAndComposeStereo(true);
}

function clearStereoSlot(side){
  if(side === 'L' || side === 'ALL'){
    stereoL = null;
    $('slotL').classList.remove('loaded');
    drawThumb('cvStereoL', null);
  }
  if(side === 'R' || side === 'ALL'){
    stereoR = null;
    $('slotR').classList.remove('loaded');
    drawThumb('cvStereoR', null);
  }
  $('stereoMetrics').textContent = 'Ready · L + R';
  if(!stereoL || !stereoR){
    clearInterval(wiggleTimer); wiggleTimer = null;
    $('ghostOverlay').hidden = true;
  }
  syncDualSlotLiveVideos();
  if(stereoTabOpen) startDualSlotLive();
}

async function captureStereoSlot(side){
  const slotVid = side === 'L' ? $('vidStereoL') : $('vidStereoR');
  if(dualSlotStream && slotVid && slotVid.videoWidth > 0){
    const snap = grabFromSlotVideo(slotVid);
    if(snap){
      setStereoSide(side, snap, snap.width, snap.height);
      if(side === 'L' && !stereoR) $('stereoMetrics').textContent = 'Shift ~65mm Right → Snap R';
      return;
    }
  }
  if(!stream){
    const ok = await startCam(false, true);
    if(!ok) return;
  }
  const snap = grabFrameCanvas(true);
  if(!snap) return;
  setStereoSide(side, snap, snap.width, snap.height);
  if(side === 'L' && !stereoR){
    const ghost = $('ghostOverlay');
    ghost.src = snap.toDataURL('image/jpeg', 0.7);
    ghost.hidden = false;
    $('stereoMetrics').textContent = 'Shift ~65mm Right → Snap R';
  } else {
    $('ghostOverlay').hidden = true;
    stopCam();
  }
}

async function runAutoStereo(){
  stopDualSlotLive();
  scrollToStage();
  if(!stream){
    const ok = await startCam(false, true);
    if(!ok) return;
  }
  $('ghostOverlay').hidden = true;

  for(let s = 3; s > 0; s--){
    setLiveCountdown(`L · ${s}`);
    await new Promise(r => setTimeout(r, 1000));
  }
  setLiveCountdown('L!');
  triggerFlash();
  const snapL = grabFrameCanvas(true);
  if(!snapL){ setLiveCountdown(null); stopCam(); return; }
  setStereoSide('L', snapL, snapL.width, snapL.height);

  const ghost = $('ghostOverlay');
  ghost.src = snapL.toDataURL('image/jpeg', 0.7);
  ghost.hidden = false;

  for(let s = 3; s > 0; s--){
    setLiveCountdown(`R · ${s}`);
    await new Promise(r => setTimeout(r, 1000));
  }
  setLiveCountdown('R!');
  triggerFlash();
  const snapR = grabFrameCanvas(true);
  ghost.hidden = true;
  setLiveCountdown(null);
  stopCam();
  if(snapR) setStereoSide('R', snapR, snapR.width, snapR.height);
}

function computeStereoAlignment(cvL, cvR){
  const aw = 160, ah = Math.round(160 * (cvL.height / cvL.width));
  const getGray = (cv, deg) => {
    const c = document.createElement('canvas'); c.width = aw; c.height = ah;
    const ctx = c.getContext('2d');
    ctx.translate(aw/2, ah/2);
    ctx.rotate(deg * Math.PI / 180);
    ctx.drawImage(cv, -aw/2, -ah/2, aw, ah);
    const d = ctx.getImageData(0, 0, aw, ah).data;
    const g = new Float32Array(aw * ah); let m = 0, q = 0;
    for(let i = 0; i < g.length; i++){ const v = 0.299*d[i*4] + 0.587*d[i*4+1] + 0.114*d[i*4+2]; g[i] = v; m += v; q += v * v; }
    /* V1.8.2: zero mean, unit contrast, so two eyes with different exposure still match */
    m /= g.length; const sd = Math.sqrt(Math.max(1, q / g.length - m * m)); for(let i = 0; i < g.length; i++) g[i] = (g[i] - m) / sd * 40;
    return g;
  };

  const gL = getGray(cvL, 0);
  let bestScore = Infinity, bestDx = 0, bestDy = 0, bestDeg = 0;

  const tryAt = (degs, dys, dxs) => { for(const deg of degs){
    const gR = getGray(cvR, deg);
    for(const dy of dys){
      for(const dx of dxs){
        let sad = 0, cnt = 0;
        for(let y = 20; y < ah - 20; y += 2){
          const ry = y + dy;
          if(ry < 4 || ry >= ah - 4) continue;
          for(let x = 26; x < aw - 26; x += 2){
            const rx = x + dx;
            if(rx < 4 || rx >= aw - 4) continue;
            sad += Math.abs(gL[y * aw + x] - gR[ry * aw + rx]);
            cnt++;
          }
        }
        const meanErr = cnt > 0 ? sad / cnt : Infinity;
        if(meanErr < bestScore){ bestScore = meanErr; bestDx = dx; bestDy = dy; bestDeg = deg; }
      }
    }
  } };
  const rng = (a, b, st) => { const r = []; for(let v = a; v <= b + 1e-9; v += st) r.push(Math.round(v * 100) / 100); return r; };
  tryAt(rng(-4, 4, 1), rng(-16, 16, 2), rng(-26, 26, 2));                                                        /* coarse */
  tryAt(rng(bestDeg - 0.5, bestDeg + 0.5, 0.25), rng(bestDy - 2, bestDy + 2, 1), rng(bestDx - 2, bestDx + 2, 1));  /* fine: 1 px, 0.25° */

  const scaleToFull = cvL.width / aw;
  return {
    dx: Math.round(bestDx * scaleToFull),
    dy: Math.round(bestDy * scaleToFull),
    rotDeg: bestDeg,
    dispPct: Math.round((Math.abs(bestDx) / aw) * 1000) / 10
  };
}

function autoAlignAndComposeStereo(recompute = true){
  const smod = nextSrcMod || 'stereo';
  if(!stereoL || !stereoR){
    log('Load or snap both Left and Right images first.','err');
    return;
  }
  clearInterval(wiggleTimer); wiggleTimer = null;
  if(recompute){
    lastAlign = computeStereoAlignment(stereoL, stereoR);
    $('stereoMetrics').textContent = `ΔY:${lastAlign.dy}px · Rot:${lastAlign.rotDeg}° · Dev:${lastAlign.dispPct}%`;
  }

  const winShift = +$('stereoWindow').value || 0;
  $('swv').textContent = winShift + 'px';
  /* V1.8.2 fine-tune on top of Auto-Align: up/down, tilt, left/right */
  const adY = +(($('stAdjY') || {}).value || 0), adR = +(($('stAdjR') || {}).value || 0) / 10, adX = +(($('stAdjX') || {}).value || 0);
  if($('stAdjYV')){ $('stAdjYV').textContent = adY + 'px'; $('stAdjRV').textContent = adR.toFixed(1) + '°'; $('stAdjXV').textContent = adX + 'px'; }
  const AL = {dx: lastAlign.dx + adX, dy: lastAlign.dy + adY, rotDeg: lastAlign.rotDeg + adR};

  if(stereoR.width !== stereoL.width || stereoR.height !== stereoL.height){
    /* eyes from different sources: bring R to L's size so pixels match */
    const c = document.createElement('canvas'); c.width = stereoL.width; c.height = stereoL.height;
    c.getContext('2d').drawImage(stereoR, 0, 0, c.width, c.height); stereoR = c;
  }
  const fw = stereoL.width, fh = stereoL.height, kS = fw / 480, ws = Math.round(winShift * kS);
  const cropX = Math.min(Math.round(72 * kS), Math.abs(AL.dx) + Math.abs(ws) + Math.round(12 * kS));
  const cropY = Math.min(Math.round(54 * kS), Math.abs(AL.dy) + Math.round(10 * kS));
  const z = Math.max(1, (+$('stZoom').value || 100) / 100), pxo = (+$('stPanX').value || 0) / 100, pyo = (+$('stPanY').value || 0) / 100;
  $('stZoomV').textContent = Math.round(z * 100) + '%'; $('stPanXV').textContent = $('stPanX').value; $('stPanYV').textContent = $('stPanY').value;
  let cw0 = fw - cropX * 2, ch0 = fh - cropY * 2, ox = 0, oy = 0;
  /* V1.7.3 Dec 8: each eye gets the chosen shape (default landscape), so the card stays a horizontal 3D card even from vertical photos */
  const asp = {land: 4 / 3, sq: 1, port: 3 / 4}[($('stEyeShape') || {}).value];
  if(asp){ if(cw0 / ch0 > asp){ const nw = Math.round(ch0 * asp); ox = Math.round((cw0 - nw) / 2); cw0 = nw; } else { const nh = Math.round(cw0 / asp); oy = Math.round((ch0 - nh) / 2); ch0 = nh; } }
  /* zoom window: same size and same place in both (already aligned) eyes */
  const cw = Math.max(16, Math.round(cw0 / z)), ch = Math.max(16, Math.round(ch0 / z));
  const zx = ox + Math.round((cw0 - cw) / 2 * (1 + pxo)), zy = oy + Math.round((ch0 - ch) / 2 * (1 + pyo));

  const rectL = document.createElement('canvas'); rectL.width = cw; rectL.height = ch;
  rectL.getContext('2d').drawImage(stereoL, cropX + zx, cropY + zy, cw, ch, 0, 0, cw, ch);

  const rectR = document.createElement('canvas'); rectR.width = cw; rectR.height = ch;
  const rctx = rectR.getContext('2d');
  rctx.save();
  rctx.translate(cw/2, ch/2);
  rctx.rotate(AL.rotDeg * Math.PI / 180);
  rctx.drawImage(stereoR, cropX + zx + AL.dx + ws, cropY + zy + AL.dy, cw, ch, -cw/2, -ch/2, cw, ch);
  rctx.restore();

  const mode = $('stereoMode').value;
  if(mode === 'anaglyph'){
    const out = document.createElement('canvas'); out.width = cw; out.height = ch;
    const octx = out.getContext('2d');
    const idL = rectL.getContext('2d').getImageData(0, 0, cw, ch).data;
    const idR = rectR.getContext('2d').getImageData(0, 0, cw, ch).data;
    const outId = octx.createImageData(cw, ch);
    for(let i = 0; i < idL.length; i += 4){
      outId.data[i] = idL[i]; outId.data[i+1] = idR[i+1]; outId.data[i+2] = idR[i+2]; outId.data[i+3] = 255;
    }
    octx.putImageData(outId, 0, 0);
    sidewaysBanner = false; 
    src = {el: out, w: cw, h: ch, mod: smod}; rot = 0; draw();
    return;
  }

  if(mode === 'wiggle'){
    let toggle = false;
    sidewaysBanner = false; 
    src = {el: rectL, w: cw, h: ch, mod: smod}; rot = 0; draw();
    wiggleTimer = setInterval(() => {
      toggle = !toggle;
      src = {el: toggle ? rectR : rectL, w: cw, h: ch, mod: smod};
      draw();
    }, 180);
    return;
  }

  const eyePrintH = 376;
  const eyePrintW = Math.min(504, Math.round(eyePrintH * (cw / ch)));
  const sepPx = Math.max(16, 520 - eyePrintW);
  const padSide = 8;
  const cardW = padSide * 2 + eyePrintW * 2 + sepPx;
  const cardH = W;

  const card = document.createElement('canvas'); card.width = cardW; card.height = cardH;
  const ctx = card.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cardW, cardH);
  ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, cardW - 4, cardH - 4);
  const topY = Math.round((cardH - eyePrintH) / 2);
  ctx.drawImage(rectL, padSide, topY, eyePrintW, eyePrintH);
  ctx.drawImage(rectR, padSide + eyePrintW + sepPx, topY, eyePrintW, eyePrintH);

  const rotCard = document.createElement('canvas'); rotCard.width = cardH; rotCard.height = cardW;
  const r2 = rotCard.getContext('2d');
  r2.translate(rotCard.width / 2, rotCard.height / 2);
  r2.rotate(Math.PI / 2);
  r2.drawImage(card, -cardW / 2, -cardH / 2);

  sidewaysBanner = false; 
  src = {el: rotCard, w: rotCard.width, h: rotCard.height, mod: smod, stereoCard: true};
  rot = 0; stopCam(); draw();
}

/* ---------- V1.6.0 import a 3D photo (i3DSteroid & co): side-by-side, cross-eyed, over/under or MPO ---------- */
function stereoTrim(c){
  /* trim plain borders (white / black frames, gaps) while a row or column is nearly one colour; max 15 % per side */
  const w = c.width, h = c.height, d = c.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, w, h).data;
  const lum = i => 0.299 * d[i] + 0.587 * d[i+1] + 0.114 * d[i+2];
  const flatRow = y => { let s = 0, q = 0, n = 0; for(let x = 0; x < w; x += 2){ const v = lum((y * w + x) * 4); s += v; q += v * v; n++; } return q / n - (s / n) * (s / n) < 30; };
  const flatCol = x => { let s = 0, q = 0, n = 0; for(let y = 0; y < h; y += 2){ const v = lum((y * w + x) * 4); s += v; q += v * v; n++; } return q / n - (s / n) * (s / n) < 30; };
  let t = 0, b = h - 1, l = 0, r = w - 1; const mh = h * 0.15, mw = w * 0.15;
  while(t < mh && flatRow(t)) t++; while(h - 1 - b < mh && flatRow(b)) b--;
  while(l < mw && flatCol(l)) l++; while(w - 1 - r < mw && flatCol(r)) r--;
  if(!t && !l && b === h - 1 && r === w - 1) return c;
  const o = document.createElement('canvas'); o.width = r - l + 1; o.height = b - t + 1;
  o.getContext('2d').drawImage(c, l, t, o.width, o.height, 0, 0, o.width, o.height); return o;
}
function stereoSplit(im, type){
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, ou = type === 'ou';
  const hw = ou ? w : Math.floor(w / 2), hh = ou ? Math.floor(h / 2) : h;
  const half = (x, y) => { const c = document.createElement('canvas'); c.width = hw; c.height = hh; c.getContext('2d').drawImage(im, x, y, hw, hh, 0, 0, hw, hh); return stereoTrim(c); };
  const a = half(0, 0), b = ou ? half(0, hh) : half(w - hw, 0);
  return type === 'cross' ? [b, a] : [a, b];
}
/* MPO = several JPEGs in one file: find each JPEG start (FFD8 FF) after the first image */
function mpoSplit(buf){
  const u = new Uint8Array(buf), starts = [0];
  for(let i = 4; i < u.length - 3; i++) if(u[i] === 0xFF && u[i+1] === 0xD8 && u[i+2] === 0xFF && (u[i+3] === 0xE1 || u[i+3] === 0xE0 || u[i+3] === 0xDB) && u[i-2] === 0xFF && u[i-1] === 0xD9) starts.push(i);
  if(starts.length < 2) return null;
  return [new Blob([u.slice(starts[0], starts[1])], {type: 'image/jpeg'}), new Blob([u.slice(starts[1], starts[2] || u.length)], {type: 'image/jpeg'})];
}
async function stereoBlobImg(b){ const url = URL.createObjectURL(b); const im = new Image(); im.src = url; try{ await im.decode(); } finally { URL.revokeObjectURL(url); } return im; }
async function importStereoFile(f){
  let type = $('stereoImportType').value, pair = null;
  try{
    if(type === 'auto' && f.size < 60e6){
      const parts = mpoSplit(await f.arrayBuffer());
      if(parts){ pair = [await stereoBlobImg(parts[0]), await stereoBlobImg(parts[1])]; log('3D import: MPO with 2 images', 'ok'); }
    }
    if(!pair){
      const im = await stereoBlobImg(f), w = im.naturalWidth, h = im.naturalHeight;
      if(type === 'auto') type = h > w * 1.25 ? 'ou' : 'sbs';
      if(type !== 'ou' && w < h * 0.9) log('3D import: this looks like one normal photo, not a side-by-side pair. Splitting it anyway.', 'err');
      pair = stereoSplit(im, type);
      log('3D import: '+(type === 'cross' ? 'cross-eyed (R | L)' : type === 'ou' ? 'over / under' : 'side by side (L | R)')+' '+w+'×'+h, 'ok');
    }
  }catch(e){ log('3D import failed: '+errStr(e), 'err'); return; }
  const g = c => [c, c.naturalWidth || c.width, c.naturalHeight || c.height];
  setStereoSide('L', ...g(pair[0]), {keepAspect: true, noBuild: true});
  setStereoSide('R', ...g(pair[1]), {keepAspect: true, noBuild: true});
  /* the app that made the pair already aligned it: keep that, Auto-Align can still re-do it */
  lastAlign = {dx: 0, dy: 0, rotDeg: 0, dispPct: 0};
  $('stereoMetrics').textContent = 'Imported pair';
  autoAlignAndComposeStereo(false); scrollToStage();
}
$('btnStereoImport').addEventListener('click', () => $('fStereoSBS').click());
$('fStereoSBS').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if(f) importStereoFile(f); });
['stZoom','stPanX','stPanY'].forEach(id => $(id).addEventListener('input', () => { if(stereoL && stereoR) autoAlignAndComposeStereo(false); else { $('stZoomV').textContent = $('stZoom').value + '%'; $('stPanXV').textContent = $('stPanX').value; $('stPanYV').textContent = $('stPanY').value; } }));
$('btnStereoDither').addEventListener('click', () => {
  $('mode').value = 'stucki'; syncSoftSliderVisibility(); refreshLookBadge(); schedule();
  log('Dither set to Stucki (best detail for 3D).', 'ok');
});

$('btnSnapL').addEventListener('click', () => captureStereoSlot('L'));
$('btnSnapR').addEventListener('click', () => captureStereoSlot('R'));
$('btnClearL').addEventListener('click', () => clearStereoSlot('L'));
$('btnClearR').addEventListener('click', () => clearStereoSlot('R'));
$('btnStereoClearAll').addEventListener('click', () => clearStereoSlot('ALL'));
$('btnLoadL').addEventListener('click', () => $('fStereoL').click());
$('btnLoadR').addEventListener('click', () => $('fStereoR').click());
$('fStereoL').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  const im = new Image(); im.src = URL.createObjectURL(f); await im.decode();
  setStereoSide('L', im, im.naturalWidth, im.naturalHeight, {keepAspect: true});
});
$('fStereoR').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  const im = new Image(); im.src = URL.createObjectURL(f); await im.decode();
  setStereoSide('R', im, im.naturalWidth, im.naturalHeight, {keepAspect: true});
});
$('btnStereoChaCha').addEventListener('click', runAutoStereo);
$('btnStereoAlign').addEventListener('click', () => { autoAlignAndComposeStereo(true); scrollToStage(); });
$('btnStereoSwap').addEventListener('click', () => {
  if(!stereoL || !stereoR) return;
  const tmp = stereoL; stereoL = stereoR; stereoR = tmp;
  drawThumb('cvStereoL', stereoL); drawThumb('cvStereoR', stereoR);
  autoAlignAndComposeStereo(true);
});
$('stereoMode').addEventListener('change', () => autoAlignAndComposeStereo(false));
$('stereoWindow').addEventListener('input', () => autoAlignAndComposeStereo(false));

/* ---------- Double Exposure Engine (Silhouette default, Threshold 100, A & B X/Y/Zoom) ---------- */
function drawThumbContain(canvasId, imgCanvas){
  const cv = $(canvasId);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  if(!imgCanvas) return;
  const sc = Math.min(cv.width / imgCanvas.width, cv.height / imgCanvas.height);
  const dw = imgCanvas.width * sc, dh = imgCanvas.height * sc;
  ctx.drawImage(imgCanvas, (cv.width - dw)/2, (cv.height - dh)/2, dw, dh);
}

function rawCanvas(el, w, h){
  const sc = Math.min(1, 1600 / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
  c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
  return c;
}

function setDexpSide(slot, el, w, h){
  const norm = rawCanvas(el, w, h);
  if(!memAllow(norm.width * norm.height * 4, 'a double-exposure photo', [slot === 'A' ? dexpA : dexpB])) return;
  if(slot === 'A'){
    dexpA = norm;
    $('slotDexpA').classList.add('loaded');
    drawThumbContain('cvDexpA', norm);
  } else {
    dexpB = norm;
    $('slotDexpB').classList.add('loaded');
    drawThumbContain('cvDexpB', norm);
  }
  syncDualSlotLiveVideos();
  if(dexpA && dexpB) combineDoubleExposure(false);
}

function clearDexpSlot(slot){
  if(slot === 'A'){
    dexpA = null; $('slotDexpA').classList.remove('loaded'); drawThumbContain('cvDexpA', null);
  } else {
    dexpB = null; $('slotDexpB').classList.remove('loaded'); drawThumbContain('cvDexpB', null);
  }
  syncDualSlotLiveVideos();
  if(dexpTabOpen) startDualSlotLive();
}

async function captureDexpSlot(slot){
  const slotVid = slot === 'A' ? $('vidDexpA') : $('vidDexpB');
  if(!dualSlotStream && !stream){ dexpCamWanted = true; await startDualSlotLive(); if(dualSlotStream){ log('Camera on: frame it, then tap Snap ' + slot + ' again.', 'ok'); return; } }
  if(dualSlotStream && slotVid && slotVid.videoWidth > 0){
    const snap = grabFromSlotVideo(slotVid);
    if(snap){ setDexpSide(slot, snap, snap.width, snap.height); return; }
  }
  if(!stream){
    const ok = await startCam(false, false);
    if(!ok) return;
  }
  triggerFlash();
  const snap = grabFrameCanvas(false);
  if(snap){ setDexpSide(slot, snap, snap.width, snap.height); stopCam(); }
}

function combineDoubleExposure(andScroll){
  if(!dexpA || !dexpB){
    if(andScroll) log('Capture or load both Exposure A and Exposure B first.','err');
    return;
  }
  const mode = $('dexpMode').value;
  const mix = (+$('dexpMix').value || 65) / 100;
  const thresh = +$('dexpThresh').value || 100;

  const ax = +$('dexpAX').value || 0, ay = +$('dexpAY').value || 0, az = (+$('dexpAZ').value || 100) / 100;
  const bx = +$('dexpBX').value || 0, by = +$('dexpBY').value || 0, bz = (+$('dexpBZ').value || 100) / 100;

  $('dxmv').textContent = Math.round(mix * 100) + '%';
  $('dxtv').textContent = String(thresh);
  $('dxaxv').textContent = String(ax); $('dxayv').textContent = String(ay); $('dxazv').textContent = Math.round(az * 100) + '%';
  $('dxpxv').textContent = String(bx); $('dxpyv').textContent = String(by); $('dxpzv').textContent = Math.round(bz * 100) + '%';
  $('dexpBadge').textContent = mode === 'silhouette' ? `Silh @${thresh}` : mode === 'hilo' ? `Hi→Lo @${thresh}` : mode.toUpperCase();

  const cw = 480;
  const ch = Math.max(120, Math.min(1400, Math.round(cw * dexpA.height / dexpA.width)));

  const cA = document.createElement('canvas'); cA.width = cw; cA.height = ch;
  const actx = cA.getContext('2d');
  actx.fillStyle = '#fff'; actx.fillRect(0, 0, cw, ch);
  const as = Math.max(cw / dexpA.width, ch / dexpA.height) * az;
  const adw = dexpA.width * as, adh = dexpA.height * as;
  const adx = (cw - adw) / 2 + (ax / 100) * Math.max(40, (adw - cw) / 2 + cw * 0.25);
  const ady = (ch - adh) / 2 + (ay / 100) * Math.max(40, (adh - ch) / 2 + ch * 0.25);
  { const r = (+$('dexpAR').value || 0) * Math.PI / 180; $('dxarv').textContent = $('dexpAR').value + '°'; actx.save(); actx.translate(cw / 2, ch / 2); actx.rotate(r); actx.translate(-cw / 2, -ch / 2); actx.drawImage(dexpA, adx, ady, adw, adh); actx.restore(); }

  const cB = document.createElement('canvas'); cB.width = cw; cB.height = ch;
  const bctx = cB.getContext('2d');
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, cw, ch);
  const bs = Math.max(cw / dexpB.width, ch / dexpB.height) * bz;
  const bdw = dexpB.width * bs, bdh = dexpB.height * bs;
  const bdx = (cw - bdw) / 2 + (bx / 100) * Math.max(40, (bdw - cw) / 2 + cw * 0.25);
  const bdy = (ch - bdh) / 2 + (by / 100) * Math.max(40, (bdh - ch) / 2 + ch * 0.25);
  { const r = (+$('dexpBR').value || 0) * Math.PI / 180; $('dxbrv').textContent = $('dexpBR').value + '°'; bctx.save(); bctx.translate(cw / 2, ch / 2); bctx.rotate(r); bctx.translate(-cw / 2, -ch / 2); bctx.drawImage(dexpB, bdx, bdy, bdw, bdh); bctx.restore(); }

  const dA = actx.getImageData(0, 0, cw, ch).data;
  const dB = bctx.getImageData(0, 0, cw, ch).data;

  const out = document.createElement('canvas'); out.width = cw; out.height = ch;
  const octx = out.getContext('2d');
  const outId = octx.createImageData(cw, ch);

  for(let i = 0; i < dA.length; i += 4){
    const lumA = 0.299*dA[i] + 0.587*dA[i+1] + 0.114*dA[i+2];
    const lumB = 0.299*dB[i] + 0.587*dB[i+1] + 0.114*dB[i+2];
    let val = lumA;

    if(mode === 'silhouette'){
      const cut = lumA < thresh ? lumA : lumB;
      val = lumA * (1 - mix) + cut * mix;
    } else if(mode === 'hilo'){
      const isHiA = lumA >= thresh;
      const isLoB = lumB < thresh;
      if(isHiA && isLoB) val = lumA * (0.5 + 0.5 * mix) + lumB * (0.5 * (1 - mix));
      else if(isLoB) val = lumB * (1 - mix * 0.65) + lumA * (mix * 0.65);
      else val = lumA * (1 - mix * 0.35) + lumB * (mix * 0.35);
    } else if(mode === 'screen'){
      const s = 255 - ((255 - lumA) * (255 - lumB)) / 255;
      val = lumA * (1 - mix) + s * mix;
    } else if(mode === 'multiply'){
      val = lumA * (1 - mix) + ((lumA * lumB) / 255) * mix;
    } else if(mode === 'xor'){
      val = lumA * (1 - mix) + Math.abs(lumA - lumB) * mix;
    }

    const v = Math.max(0, Math.min(255, Math.round(val)));
    outId.data[i] = outId.data[i+1] = outId.data[i+2] = v;
    outId.data[i+3] = 255;
  }

  octx.putImageData(outId, 0, 0);
  clearInterval(wiggleTimer); wiggleTimer = null;
  sidewaysBanner = false; 
  src = {el: out, w: cw, h: ch, mod: 'dexp'}; rot = 0; stopCam(); draw();
  if(andScroll) scrollToStage();
}

$('btnSnapDexpA').addEventListener('click', () => captureDexpSlot('A'));
$('btnSnapDexpB').addEventListener('click', () => captureDexpSlot('B'));
$('btnClearDexpA').addEventListener('click', () => clearDexpSlot('A'));
$('btnClearDexpB').addEventListener('click', () => clearDexpSlot('B'));
$('btnLoadDexpA').addEventListener('click', () => $('fDexpA').click());
/* V1.7.3: take the picture on the stage (as cropped, original colours) into slot A or B */
function dexpFromCurrent(slot){
  if(!src || src.pano){ log('Double exposure: no picture on the stage yet.', 'err'); return; }
  const R = cropRect(), k = Math.min(1, 1600 / Math.max(R.w, R.h));
  const cv = drawRegionColor(Math.max(1, Math.round(R.w * k)), Math.max(1, Math.round(R.h * k)), R);
  setDexpSide(slot, cv, cv.width, cv.height);
}
$('btnCurDexpA').addEventListener('click', () => dexpFromCurrent('A'));
$('btnCurDexpB').addEventListener('click', () => dexpFromCurrent('B'));
$('btnLoadDexpB').addEventListener('click', () => $('fDexpB').click());
$('fDexpA').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  const im = new Image(); im.src = URL.createObjectURL(f); await im.decode();
  setDexpSide('A', im, im.naturalWidth, im.naturalHeight);
});
$('fDexpB').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  const im = new Image(); im.src = URL.createObjectURL(f); await im.decode();
  setDexpSide('B', im, im.naturalWidth, im.naturalHeight);
});
$('btnDexpSwap').addEventListener('click', () => {
  if(!dexpA && !dexpB) return;
  const tmp = dexpA; dexpA = dexpB; dexpB = tmp;
  $('slotDexpA').classList.toggle('loaded', !!dexpA);
  $('slotDexpB').classList.toggle('loaded', !!dexpB);
  drawThumbContain('cvDexpA', dexpA); drawThumbContain('cvDexpB', dexpB);
  if(dexpA && dexpB) combineDoubleExposure(false);
});
['dexpMode','dexpMix','dexpThresh','dexpAX','dexpAY','dexpAZ','dexpAR','dexpBX','dexpBY','dexpBZ','dexpBR'].forEach(id => {
  $(id).addEventListener('input', () => combineDoubleExposure(false));
});

/* ---------- Zine Maker Studio Logic ---------- */
let activeZineSubTab = 'p3Sticker';
$('p3Tabs').addEventListener('click', e => {
  const btn = e.target.closest('button[data-tab]');
  if(!btn) return;
  zineShowTab(btn.dataset.tab, btn.dataset.mode);
});
$('stkSets').addEventListener('click', e => { const b = e.target.closest('[data-set]'); if(!b) return; stkSet = b.dataset.set; stkMix = false; $('stkLibRow').hidden = stkSet !== 'library'; if(stkSet === 'library'){ zineShowTab('p3Sticker', 'icons'); tbFilter(); return; } if(!stkSetKeys().includes(stkIcon)) stkIcon = stkSetKeys()[0]; zineShowTab('p3Sticker', 'icons'); });
/* Optical lives in its own card now: editing it makes it the active generator; editing the Sticker card switches back */
function stickerTab(){ const b = $('p3Tabs').querySelector('button.active'); return b && b.dataset.tab !== 'p3Fav' ? b.dataset.tab : 'p3Sticker'; }
$('p3Optic').addEventListener('input', () => { activeZineSubTab = 'p3Optic'; }, true);
$('opticFade').addEventListener('input', () => { $('opticFadeV').textContent = $('opticFade').value + '%'; });
$('btnOpticDice').addEventListener('click', () => { activeZineSubTab = 'p3Optic'; opticDice(); updateZineLivePreview(); });
$('btnOpticWhole').addEventListener('click', () => { if(!opticLenCm()){ log('Optical: set a length in cm first (0 = one square, already all on the stage).', 'warn'); return; }
  let c; try{ c = opticFullCanvas(); }catch(e){ log('Whole strip: ' + errStr(e), 'err'); return; }
  const ov = document.createElement('div'); ov.className = 'optic-whole'; ov.innerHTML = '<div class="row"><b>Whole strip · ' + Math.min(opticLenCm(), 300) + ' cm, exactly as printed and exported</b><button type="button" class="pill">✕ Close</button></div>';
  const im = new Image(); im.src = c.toDataURL('image/png'); ov.appendChild(im); ov.querySelector('button').addEventListener('click', () => ov.remove()); document.body.appendChild(ov); });
$('tabZineBody').addEventListener('input', () => { if(activeZineSubTab === 'p3Optic') activeZineSubTab = stickerTab(); }, true);


function wrapCanvasText(ctx, text, maxW){
  const lines = [];
  for(const para of text.split(/\r?\n/)){
    const words = para.split(/\s+/).filter(Boolean);
    if(!words.length){ lines.push(''); continue; }
    let cur = words[0];
    for(let i = 1; i < words.length; i++){
      const test = cur + ' ' + words[i];
      if(ctx.measureText(test).width <= maxW) cur = test;
      else { lines.push(cur); cur = words[i]; }
    }
    lines.push(cur);
  }
  return lines;
}

/* V1.7.3: the old Note slip (buildZineSlipCanvas) was replaced by buildLabelCanvas */

function drawQrFinder(ctx, ox, oy, cell){
  for(let r = 0; r < 7; r++){
    for(let c = 0; c < 7; c++){
      const edge = r === 0 || r === 6 || c === 0 || c === 6;
      const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      if(edge || core) ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
    }
  }
}

function buildCipherSlipCanvas(){
  const raw = $('cipherInput').value.trim() || 'https://zinester.lab/58mm';
  const style = $('cipherStyle').value;
  const c = document.createElement('canvas'); c.width = W;
  const ctx = c.getContext('2d');

  if(style === 'rot13'){
    const rotText = raw.replace(/[a-zA-Z]/g, ch => {
      const base = ch <= 'Z' ? 65 : 97;
      return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
    });
    ctx.font = 'bold 16px monospace';
    const lines = wrapCanvasText(ctx, rotText, W - 40);
    const h = Math.max(150, 74 + lines.length * 24);
    c.height = h;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, h);
    ctx.fillStyle = '#000'; ctx.strokeRect(10, 10, W - 20, h - 20);
    ctx.font = 'bold 12px monospace'; ctx.fillText('CIPHER // ROT13', 20, 32);
    ctx.font = 'bold 16px monospace';
    lines.forEach((l, idx) => ctx.fillText(l, 20, 62 + idx * 24));
    return c;
  }

  if(style === 'barcode' && typeof FBAR !== 'undefined'){   /* Dec 9: a real Code 128 (was decorative) */
    c.height = 190; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, 190); try{ FBAR.draw(ctx, 'c128', raw.slice(0, 40), 12, 20, W - 24, 150, true); }catch(_){} return c;
  }
  if(style === 'qr' && typeof FQR !== 'undefined'){   /* Dec 9: a real QR code (was decorative) */
    c.height = W + 30; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, c.height); try{ fqrDraw(ctx, raw, 22, 10, W - 44); }catch(_){}
    ctx.fillStyle = '#000'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center'; ctx.fillText(raw.slice(0, 40), W / 2, W + 14); return c;
  }
  if(style === 'barcode'){
    const h = 190; c.height = h;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, h);
    ctx.fillStyle = '#000';
    let bx = 24;
    for(let i = 0; i < raw.length && bx < W - 36; i++){
      const code = raw.charCodeAt(i);
      for(let b = 0; b < 7 && bx < W - 28; b++){
        const bit = (code >> b) & 1;
        const wBar = bit ? 3 : 1;
        if((b + i) % 2 === 0) ctx.fillRect(bx, 22, wBar, 118);
        bx += wBar + 2;
      }
    }
    ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
    ctx.fillText(raw.slice(0, 34), W/2, 166);
    return c;
  }

  const grid = 25, cell = 11;
  const padX = Math.floor((W - grid * cell) / 2);
  const padY = 22;
  const h = padY + grid * cell + 52;
  c.height = h;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, h);
  ctx.fillStyle = '#000';

  const isFinderArea = (r, col) =>
    (r < 8 && col < 8) || (r < 8 && col >= grid - 8) || (r >= grid - 8 && col < 8);

  let state = 0x811c9dc5;
  for(let i = 0; i < raw.length; i++){
    state ^= raw.charCodeAt(i);
    state = Math.imul(state, 0x01000193) >>> 0;
  }

  for(let r = 0; r < grid; r++){
    for(let col = 0; col < grid; col++){
      if(isFinderArea(r, col)) continue;
      if(r === 6 || col === 6){
        if((r + col) % 2 === 0) ctx.fillRect(padX + col * cell, padY + r * cell, cell, cell);
        continue;
      }
      const byteCh = raw.charCodeAt((r * grid + col) % raw.length);
      state = (Math.imul(state ^ byteCh, 1664525) + 1013904223) >>> 0;
      if(((state >>> 3) ^ (r * 7 + col * 13)) & 1){
        ctx.fillRect(padX + col * cell, padY + r * cell, cell, cell);
      }
    }
  }

  drawQrFinder(ctx, padX, padY, cell);
  drawQrFinder(ctx, padX + (grid - 7) * cell, padY, cell);
  drawQrFinder(ctx, padX, padY + (grid - 7) * cell, cell);

  ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
  ctx.fillText(raw.slice(0, 36), W/2, h - 18);
  return c;
}

function opticParams(){
  const P = {
    pat: $('opticPattern').value,
    f1: +$('opticFreq').value || 18,
    f2: +$('opticFreq2').value || 19,
    ox: +$('opticOffX').value || 0,
    oy: +$('opticOffY').value || 0,
    twistDeg: +$('opticTwist').value || 0,
    warp: +$('opticWarp').value || 1.0,
    pinch: +$('opticPinch').value || 0.0,
    folds: +$('opticFolds').value || 1,
    phase: +$('opticPhase').value || 0.0,
    poster: +$('opticPoster').value || 0,
    txt: $('opticOverlayText').value.trim(),
    txtMode: $('opticTextMode').value,
    txtStyle: $('opticTextStyle').value,
    txtBlend: $('opticTextBlend').value,
    txtX: +$('opticTextX').value || 0,
    txtY: +$('opticTextY').value || 0,
    txtZoom: (+$('opticTextZoom').value || 100) / 100,
    evolve: $('opticFit').value === 'evolve' || $('opticFit').value === 'seamless', seamless: $('opticFit').value === 'seamless'
  };
  $('opv1').textContent = P.f1;
  $('opv2').textContent = P.f2;
  $('opv3').textContent = P.ox;
  $('opv4').textContent = P.oy;
  $('opv5').textContent = P.twistDeg + '°';
  $('opv6').textContent = P.warp.toFixed(1);
  $('opv7').textContent = P.pinch.toFixed(1);
  $('opv8').textContent = String(P.folds);
  $('opv9').textContent = P.phase.toFixed(1);
  $('opv10').textContent = String(P.poster);
  $('otxv').textContent = String(P.txtX);
  $('otyv').textContent = String(P.txtY);
  $('otzv').textContent = Math.round(P.txtZoom * 100) + '%';

  const twist = P.twistDeg * Math.PI / 180;
  P.cosT = Math.cos(twist); P.sinT = Math.sin(twist);
  P.foldSector = (Math.PI * 2) / Math.max(1, P.folds);
  return P;
}

function opticLenCm(){
  const v = parseFloat(String($('opticLenCm').value).replace(',', '.'));
  return (isFinite(v) && v > 0) ? Math.min(v, 500) : 0;
}

/* Draws the optical pattern (without repeating text per tile) */
function opticPatternCanvas(P, totalH, yMap, gOf){
  let {pat, f1, f2, ox, oy, warp, pinch, folds, phase, poster, cosT, sinT, foldSector} = P;
  const B = P;   /* V1.8.0 "evolve": every parameter drifts along the strip with unrelated periods, so it never repeats */
  const c = document.createElement('canvas'); c.width = W; c.height = totalH;
  const ctx = c.getContext('2d');
  const id = ctx.createImageData(W, totalH);
  const cx = W / 2, cy = 192;
  const maxR = Math.hypot(cx, cy);

  for(let yy = 0; yy < totalH; yy++){
    const y = yMap(yy);
    if(B.seamless){ const g = gOf ? gOf(yy) : yy, i = Math.floor(g / 384), t = (g - i * 384) / 384, sm = t * t * (3 - 2 * t), R = (k, n) => { const v = Math.sin((i + n) * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }, L = k => R(k, 0) + (R(k, 1) - R(k, 0)) * sm;
      f1 = B.f1 * (1 + 0.4 * L(1)); f2 = B.f2 * (1 + 0.4 * L(2)); warp = B.warp * (1 + 0.35 * L(3)); phase = B.phase + 3 * L(4); ox = B.ox + 60 * L(5); oy = B.oy + 60 * L(6);
      const tw = (B.twistDeg + 60 * L(7)) * Math.PI / 180; cosT = Math.cos(tw); sinT = Math.sin(tw); }
    else if(B.evolve){ const g = gOf ? gOf(yy) : yy;
      f1 = B.f1 * (1 + 0.35 * Math.sin(g / 1310)); f2 = B.f2 * (1 + 0.3 * Math.sin(g / 1730 + 1));
      warp = B.warp * (1 + 0.3 * Math.sin(g / 2110 + 2)); phase = B.phase + g * 0.0035;
      ox = B.ox + 40 * Math.sin(g / 1090); oy = B.oy + 40 * Math.cos(g / 1490);
      const tw = (B.twistDeg + 25 * Math.sin(g / 2570)) * Math.PI / 180; cosT = Math.cos(tw); sinT = Math.sin(tw); }
    for(let x = 0; x < W; x++){
      const dx0 = x - cx, dy0 = y - cy;
      let dx = dx0 * cosT - dy0 * sinT;
      let dy = dx0 * sinT + dy0 * cosT;
      let r = Math.hypot(dx, dy);
      let a = Math.atan2(dy, dx);

      if(Math.abs(pinch) > 0.01){
        const normR = Math.min(1.5, r / maxR);
        const factor = Math.max(0.2, 1 + pinch * (1 - normR));
        r *= factor; dx *= factor; dy *= factor;
      }
      if(folds > 1){
        let kAngle = ((a % foldSector) + foldSector) % foldSector;
        const half = foldSector * 0.5;
        if(kAngle > half) kAngle = foldSector - kAngle;
        a = kAngle;
        dx = Math.cos(a) * r; dy = Math.sin(a) * r;
      }

      let v = 0;
      if(pat === 'moire'){
        const r2 = Math.hypot(dx - ox, dy - oy);
        v = Math.sin(r * (f1 * 0.045) + phase + Math.sin(a * warp) * 1.5) * Math.sin(r2 * (f2 * 0.045) - phase * 0.5);
      } else if(pat === 'spiral'){
        const r2 = Math.hypot(dx - ox * 0.5, dy - oy * 0.5);
        const a2 = Math.atan2(dy - oy * 0.5, dx - ox * 0.5);
        v = Math.sin(a * Math.max(1, Math.round(f1 / 2)) + r * 0.14 * warp + phase)
          * Math.cos(a2 * Math.max(1, Math.round(f2 / 3)) - r2 * 0.08 - phase);
      } else if(pat === 'sunburst'){
        const r2 = Math.hypot(dx - ox, dy - oy);
        const a2 = Math.atan2(dy - oy, dx - ox);
        v = Math.sin(a * f1 + phase + Math.sin(r * 0.03) * warp * 2) * Math.cos(a2 * f2 + r2 * 0.02 - phase);
      } else if(pat === 'waves'){
        const w1 = Math.sin((dx + ox) * f1 * 0.016 + phase + Math.sin((dy + oy) * 0.045) * 3 * warp);
        const w2 = Math.cos((dy - oy) * f2 * 0.016 - phase + Math.cos((dx - ox) * 0.045) * 3 * warp);
        v = (w1 + w2) * 0.5;
      } else if(pat === 'voronoi'){
        const cellSz = Math.max(14, 140 / Math.max(4, f1));
        const gx = Math.abs(((dx + ox) % cellSz + cellSz) % cellSz - cellSz * 0.5);
        const gy = Math.abs(((dy + oy) % cellSz + cellSz) % cellSz - cellSz * 0.5);
        v = Math.cos((Math.min(gx, gy) / (cellSz * 0.5)) * Math.PI * (1 + warp) + phase);
      } else {
        const scan = Math.sin(y * (0.25 + f2 * 0.02) + phase);
        v = scan * 0.45 + Math.sin((x + ox) * f1 * 0.03 + scan * 4 * warp) * 0.55;
      }

      let normLum = (Math.max(-1, Math.min(1, v * (0.7 + warp * 0.45))) * 0.5 + 0.5) * 255;
      if(poster > 1){
        const step = 255 / poster;
        normLum = Math.round(normLum / step) * step;
      }
      const lum = Math.max(0, Math.min(255, Math.round(normLum)));
      const j = (yy * W + x) * 4;
      id.data[j] = id.data[j+1] = id.data[j+2] = lum; id.data[j+3] = 255;
    }
  }
  ctx.putImageData(id, 0, 0);
  return c;
}

/* Renders overlay text ONCE on the overall canvas using style, blend mode, X/Y offset, and zoom */
function applyOverallTextOverlay(baseCv, P){
  if(!P.txt) return baseCv;
  const w = baseCv.width, h = baseCv.height;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const ctx = out.getContext('2d');
  ctx.drawImage(baseCv, 0, 0);

  const tx = w / 2 + P.txtX;
  const ty = h / 2 + P.txtY;
  const fontPx = Math.max(10, Math.round(24 * P.txtZoom));

  const tLayer = document.createElement('canvas'); tLayer.width = w; tLayer.height = h;
  const tctx = tLayer.getContext('2d');
  tctx.textAlign = 'center';
  tctx.textBaseline = 'middle';

  if(P.txtStyle === 'serif') tctx.font = `bold ${fontPx}px Georgia, "Times New Roman", serif`;
  else tctx.font = `bold ${fontPx}px monospace`;

  if(P.txtStyle === 'boxed'){
    const metrics = tctx.measureText(P.txt);
    const bw = metrics.width + 20 * P.txtZoom;
    const bh = fontPx + 12 * P.txtZoom;
    tctx.fillStyle = '#000';
    tctx.fillRect(tx - bw / 2, ty - bh / 2, bw, bh);
    tctx.fillStyle = '#fff';
    tctx.fillText(P.txt, tx, ty);
  } else if(P.txtStyle === 'stamp'){
    tctx.lineWidth = Math.max(2, 2.5 * P.txtZoom);
    tctx.strokeStyle = '#000';
    tctx.strokeText(P.txt, tx, ty);
  } else {
    tctx.fillStyle = '#000';
    tctx.fillText(P.txt, tx, ty);
  }

  if(P.txtMode === 'warp'){
    const warped = document.createElement('canvas'); warped.width = w; warped.height = h;
    const wctx = warped.getContext('2d');
    const srcD = tctx.getImageData(0, 0, w, h).data;
    const dstId = wctx.createImageData(w, h);
    for(let y = 0; y < h; y++){
      for(let x = 0; x < w; x++){
        const dx = Math.round(Math.sin(y * (0.04 + P.f1 * 0.002) + P.phase) * 8 * P.warp);
        const dy = Math.round(Math.cos(x * (0.04 + P.f2 * 0.002) - P.phase) * 6 * P.warp);
        const sx = x - dx, sy = y - dy;
        if(sx >= 0 && sx < w && sy >= 0 && sy < h){
          const si = (sy * w + sx) * 4;
          const di = (y * w + x) * 4;
          dstId.data[di] = srcD[si]; dstId.data[di+1] = srcD[si+1]; dstId.data[di+2] = srcD[si+2]; dstId.data[di+3] = srcD[si+3];
        }
      }
    }
    wctx.putImageData(dstId, 0, 0);
    tctx.clearRect(0, 0, w, h);
    tctx.drawImage(warped, 0, 0);
  }

  ctx.save();
  ctx.globalCompositeOperation = P.txtBlend || 'source-over';
  ctx.drawImage(tLayer, 0, 0);
  ctx.restore();
  return out;
}

function opticMapping(fit, H){
  if(fit === 'tile'){
    return {yMap: g => ((g % 384) + 384) % 384};
  }
  if(fit === 'flipY'){
    return {
      yMap: g => {
        const idx = Math.floor(g / 384);
        const local = ((g % 384) + 384) % 384;
        return (idx % 2 === 1) ? (383 - local) : local;
      }
    };
  }
  if(fit === 'brick'){
    return {
      yMap: g => {
        const idx = Math.floor(g / 384);
        const local = ((g % 384) + 384) % 384;
        return (local + idx * 64) % 384;
      }
    };
  }
  if(fit === 'wave'){
    return {
      yMap: g => {
        const local = ((g % 384) + 384) % 384;
        return ((Math.round(local + Math.sin(g * 0.03) * 28) % 384) + 384) % 384;
      }
    };
  }
  /* Default (and "evolve", whose parameters drift instead): mirror tiles */
  return {
    yMap: g => {
      const t = ((g % 768) + 768) % 768;
      return t < 384 ? t : 767 - t;
    }
  };
}

function buildOpticArtCanvas(){
  const P = opticParams();
  const cm = opticLenCm();
  const fit = $('opticFit').value;
  if(!cm){
    $('opticLenInfo').textContent = '0 = single square (4.8 cm). Enter e.g. 300 for a continuous 3 m strip.';
    const pat = opticPatternCanvas(P, 384, g => g);
    return applyOverallTextOverlay(pat, P);
  }
  const H = Math.round(cm * 80), prevH = Math.min(H, 4800);   /* V1.8.1: preview = the same pixels as the print and the export (owner: the squeezed preview looked compressed); first 60 cm */
  $('opticLenInfo').textContent = `${cm} cm = ${H} rows · Mode: ${fit}` + (prevH < H ? ` · stage shows the first 60 cm exactly as printed · 🔍 shows the whole strip` : '');
  return opticFullCanvas(prevH, true);
}

/* one renderer for preview, export and print: the same rows, the same dither (V1.8.1) */
/* 🎲: random pattern and settings inside each slider's range */
function opticDice(quiet){
  const R = (a, b) => a + Math.random() * (b - a), set = (id, v) => { const e = $(id); if(e){ e.value = v; } };
  const pats = [...$('opticPattern').options].map(o => o.value); $('opticPattern').value = pats[Math.floor(Math.random() * pats.length)];
  set('opticFreq', Math.round(R(8, 40))); set('opticFreq2', Math.round(R(8, 40))); set('opticOffX', Math.round(R(-90, 90))); set('opticOffY', Math.round(R(-90, 90)));
  set('opticTwist', Math.round(R(-120, 120))); set('opticWarp', R(0.7, 2.2).toFixed(1)); set('opticPinch', R(-1.5, 1.5).toFixed(1)); set('opticFolds', Math.random() < .45 ? 1 : Math.round(R(2, 10)));
  set('opticPhase', R(0, 6.2).toFixed(1)); set('opticPoster', Math.random() < .6 ? 0 : Math.round(R(2, 8)));
  if(!quiet) log('🎲 New Optical pattern: ' + $('opticPattern').selectedOptions[0].textContent, 'ok');
}
function opticFadeRows(){ const v = +(($('opticFade') || {}).value || 0); return Math.round(v / 100 * 192); }
function opticRowsCanvas(P, y0, rows, fit, H){
  const {yMap} = opticMapping(fit, H), F = opticFadeRows(), tiled = fit !== 'evolve';
  const A = applyOverallTextOverlay(opticPatternCanvas(P, rows, r => yMap(y0 + r), r => y0 + r), P);
  if(!F || !tiled) return A;
  /* fade: the last F rows of each tile cross-fade into the next tile's start, continued backwards (seamless) */
  const yNext = g => { const i = Math.floor(g / 384), d = (i + 1) * 384 - g, s0 = yMap((i + 1) * 384), dir = Math.sign(yMap((i + 1) * 384 + 1) - s0) || 1; return s0 - d * dir; };
  const B = applyOverallTextOverlay(opticPatternCanvas(P, rows, r => yNext(y0 + r), r => y0 + r), P);
  const xa = A.getContext('2d'), da = xa.getImageData(0, 0, A.width, rows), db = B.getContext('2d').getImageData(0, 0, B.width, rows);
  for(let r = 0; r < rows; r++){ const g = y0 + r, loc = ((g % 384) + 384) % 384, t = loc >= 384 - F ? (loc - (384 - F)) / F : 0; if(!t) continue;
    const w = t * t * (3 - 2 * t); for(let x = 0, j = r * A.width * 4; x < A.width; x++, j += 4) for(let c = 0; c < 3; c++) da.data[j + c] = da.data[j + c] * (1 - w) + db.data[j + c] * w; }
  xa.putImageData(da, 0, 0); return A;
}
function opticFullCanvas(maxRows, quiet){
  const full = Math.round(Math.min(opticLenCm(), 300) * 80), H = maxRows ? Math.min(maxRows, full) : full, P = opticParams(), fit = $('opticFit').value;
  const out = document.createElement('canvas'); out.width = W; out.height = H; const ox = out.getContext('2d');
  for(let y0 = 0; y0 < H; y0 += 192){ const rows = Math.min(192, H - y0), cv = opticRowsCanvas(P, y0, rows, fit, full), mono = lumToMono(canvasLum(cv), W, rows, y0), id = ox.createImageData(W, rows);
    for(let i = 0, j = 0; i < mono.length; i++, j += 4){ const v = mono[i] ? 0 : 255; id.data[j] = id.data[j+1] = id.data[j+2] = v; id.data[j+3] = 255; } ox.putImageData(id, 0, y0); }
  if(!quiet && opticLenCm() > 300) log('Optical export capped at 300 cm (memory).', 'err');
  return out;
}


/* ---------- Zine Maker: Stickers & templates (V1.3.3). Original vector drawings, black ink on white. ---------- */
function stkRR(x, a, b, w, h, r){ x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function stkStarPath(x, n, ro, ri){ x.beginPath(); for(let i = 0; i < n * 2; i++){ const r = i % 2 ? ri : ro, a = -Math.PI / 2 + i * Math.PI / n; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); }
/* each draw(x, s): origin = centre of an s × s box, fill/stroke black */
const STK_ICONS = {
  cateyes: ['Cat eyes', (x, s) => {
    const e = s * 0.15;
    for(const k of [-1, 1]){
      const cx = k * s * 0.25, cy = -s * 0.06;
      x.fillStyle = '#000'; x.beginPath(); x.ellipse(cx, cy, e, e * 1.22, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + e * 0.34, cy - e * 0.42, e * 0.34, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(cx - e * 0.32, cy + e * 0.4, e * 0.15, 0, Math.PI * 2); x.fill();
    }
    x.strokeStyle = '#000'; x.lineWidth = s * 0.04; x.lineCap = 'round';
    x.beginPath(); x.arc(-s * 0.06, s * 0.2, s * 0.06, 0, Math.PI); x.stroke();
    x.beginPath(); x.arc(s * 0.06, s * 0.2, s * 0.06, 0, Math.PI); x.stroke();
    x.lineWidth = s * 0.025;
    for(const k of [-1, 1]) for(const d of [-1, 1]){ x.beginPath(); x.moveTo(k * s * 0.38, s * 0.16 + d * s * 0.02); x.lineTo(k * s * 0.48, s * 0.16 + d * s * 0.06); x.stroke(); }
  }],
  catface: ['Cat face', (x, s) => {
    x.strokeStyle = '#000'; x.lineWidth = s * 0.05; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(-s * 0.4, s * 0.05); x.lineTo(-s * 0.36, -s * 0.42); x.lineTo(-s * 0.12, -s * 0.24);
    x.quadraticCurveTo(0, -s * 0.28, s * 0.12, -s * 0.24); x.lineTo(s * 0.36, -s * 0.42); x.lineTo(s * 0.4, s * 0.05);
    x.bezierCurveTo(s * 0.4, s * 0.42, -s * 0.4, s * 0.42, -s * 0.4, s * 0.05); x.closePath(); x.stroke();
    x.save(); x.translate(0, s * 0.04); x.scale(0.7, 0.7); STK_ICONS.cateyes[1](x, s); x.restore();
  }],
  heart: ['Heart', (x, s) => {
    const k = s / 2.2; x.fillStyle = '#000'; x.beginPath(); x.moveTo(0, k * 0.75);
    x.bezierCurveTo(-k * 1.1, 0, -k, -k * 0.9, 0, -k * 0.35); x.bezierCurveTo(k, -k * 0.9, k * 1.1, 0, 0, k * 0.75); x.fill();
  }],
  star: ['Star', (x, s) => { x.fillStyle = '#000'; stkStarPath(x, 5, s * 0.46, s * 0.19); x.fill(); }],
  sparkle: ['Sparkle', (x, s) => {
    x.fillStyle = '#000'; const r = s * 0.45, q = s * 0.06;
    x.beginPath(); x.moveTo(0, -r); x.quadraticCurveTo(q, -q, r, 0); x.quadraticCurveTo(q, q, 0, r); x.quadraticCurveTo(-q, q, -r, 0); x.quadraticCurveTo(-q, -q, 0, -r); x.fill();
  }],
  sun: ['Sun', (x, s) => {
    x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, s * 0.2, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#000'; x.lineWidth = s * 0.06; x.lineCap = 'round';
    for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4; x.beginPath(); x.moveTo(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3); x.lineTo(Math.cos(a) * s * 0.44, Math.sin(a) * s * 0.44); x.stroke(); }
  }],
  moon: ['Moon', (x, s) => {
    x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, s * 0.4, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(s * 0.18, -s * 0.12, s * 0.34, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'source-over';
  }],
  cloud: ['Cloud', (x, s) => {
    x.fillStyle = '#000'; x.beginPath();
    for(const [a, b, r] of [[-0.24, 0.08, 0.18], [0, -0.08, 0.24], [0.25, 0.06, 0.18], [0, 0.14, 0.16]]){ x.moveTo(a * s + r * s, b * s); x.arc(a * s, b * s, r * s, 0, Math.PI * 2); }
    x.fill();
  }],
  flower: ['Flower', (x, s) => {
    x.strokeStyle = '#000'; x.lineWidth = s * 0.045;
    for(let i = 0; i < 6; i++){ x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.ellipse(0, -s * 0.25, s * 0.11, s * 0.2, 0, 0, Math.PI * 2); x.stroke(); x.restore(); }
    x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, s * 0.1, 0, Math.PI * 2); x.fill();
  }],
  smile: ['Smiley', (x, s) => {
    x.strokeStyle = '#000'; x.fillStyle = '#000'; x.lineWidth = s * 0.05; x.lineCap = 'round';
    x.beginPath(); x.arc(0, 0, s * 0.42, 0, Math.PI * 2); x.stroke();
    for(const k of [-1, 1]){ x.beginPath(); x.ellipse(k * s * 0.14, -s * 0.1, s * 0.045, s * 0.08, 0, 0, Math.PI * 2); x.fill(); }
    x.beginPath(); x.arc(0, s * 0.02, s * 0.24, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  }],
  paw: ['Paw', (x, s) => {
    x.fillStyle = '#000'; x.beginPath(); x.ellipse(0, s * 0.14, s * 0.2, s * 0.16, 0, 0, Math.PI * 2); x.fill();
    for(const [a, b] of [[-0.3, -0.06], [-0.11, -0.25], [0.11, -0.25], [0.3, -0.06]]){ x.beginPath(); x.ellipse(a * s, b * s, s * 0.08, s * 0.1, a * 0.8, 0, Math.PI * 2); x.fill(); }
  }],
  bolt: ['Bolt', (x, s) => {
    x.fillStyle = '#000'; x.beginPath();
    for(const [a, b] of [[0.08, -0.46], [-0.24, 0.06], [-0.02, 0.06], [-0.1, 0.46], [0.24, -0.08], [0.02, -0.08]]) x.lineTo(a * s, b * s);
    x.closePath(); x.fill();
  }],
  note: ['Music', (x, s) => {
    x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = s * 0.05;
    for(const a of [-0.2, 0.2]){ x.beginPath(); x.ellipse(a * s - s * 0.06, s * 0.28, s * 0.1, s * 0.075, -0.4, 0, Math.PI * 2); x.fill(); x.beginPath(); x.moveTo(a * s + s * 0.03, s * 0.27); x.lineTo(a * s + s * 0.03, -s * 0.3); x.stroke(); }
    x.beginPath(); x.moveTo(-s * 0.17, -s * 0.3); x.lineTo(s * 0.23, -s * 0.38); x.lineTo(s * 0.23, -s * 0.28); x.lineTo(-s * 0.17, -s * 0.2); x.closePath(); x.fill();
  }],
  crown: ['Crown', (x, s) => {
    x.fillStyle = '#000'; x.beginPath();
    for(const [a, b] of [[-0.4, 0.25], [-0.4, -0.2], [-0.2, 0.02], [0, -0.3], [0.2, 0.02], [0.4, -0.2], [0.4, 0.25]]) x.lineTo(a * s, b * s);
    x.closePath(); x.fill();
    for(const [a, b] of [[-0.4, -0.25], [0, -0.35], [0.4, -0.25]]){ x.beginPath(); x.arc(a * s, b * s, s * 0.05, 0, Math.PI * 2); x.fill(); }
  }],
  bubble: ['Speech', (x, s) => {
    x.strokeStyle = '#000'; x.lineWidth = s * 0.05; x.lineJoin = 'round';
    stkRR(x, -s * 0.44, -s * 0.34, s * 0.88, s * 0.56, s * 0.14); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-s * 0.2, s * 0.2); x.lineTo(-s * 0.26, s * 0.42); x.lineTo(-s * 0.02, s * 0.2); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#000'; for(const a of [-0.18, 0, 0.18]){ x.beginPath(); x.arc(a * s, -s * 0.06, s * 0.045, 0, Math.PI * 2); x.fill(); }
  }],
  mix: ['🎲 Mix', null]
};
/* ---------- V1.7.3 Sticker module: Cute (32) and Useful (32) sets. Original vector drawings, black ink, origin = centre of an s × s box. ---------- */
function sk(x, s, w){ x.strokeStyle = '#000'; x.fillStyle = '#000'; x.lineWidth = s * (w || 0.05); x.lineCap = 'round'; x.lineJoin = 'round'; }
function skC(x, cx, cy, r, mode){ x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); if(mode === 'w'){ const f = x.fillStyle; x.fillStyle = '#fff'; x.fill(); x.fillStyle = f; x.stroke(); } else if(mode) x.fill(); else x.stroke(); }
function skE(x, cx, cy, rx, ry, rot, mode){ x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2); if(mode === 'w'){ const f = x.fillStyle; x.fillStyle = '#fff'; x.fill(); x.fillStyle = f; x.stroke(); } else if(mode) x.fill(); else x.stroke(); }
function skP(x, s, pts, mode){ x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a * s, b * s) : x.moveTo(a * s, b * s)); x.closePath(); if(mode === 'w'){ const f = x.fillStyle; x.fillStyle = '#fff'; x.fill(); x.fillStyle = f; x.stroke(); } else if(mode) x.fill(); else x.stroke(); }
function skL(x, s, a, b, c, d){ x.beginPath(); x.moveTo(a * s, b * s); x.lineTo(c * s, d * s); x.stroke(); }
/* kawaii face: two dot eyes, tiny smile, optional blush */
function skFace(x, s, cy, k, blush){
  k = k || 1; const e = s * 0.035 * k;
  x.fillStyle = '#000'; skC(x, -s * 0.09 * k, s * cy, e, 1); skC(x, s * 0.09 * k, s * cy, e, 1);
  x.lineWidth = s * 0.03; x.beginPath(); x.arc(0, s * (cy + 0.02 * k), s * 0.035 * k, 0.1 * Math.PI, 0.9 * Math.PI); x.stroke();
  if(blush){ x.lineWidth = s * 0.02; for(const k2 of [-1, 1]) for(const d of [-0.02, 0.02]) skL(x, s, k2 * 0.16 * k + d - 0.01, cy + 0.05 * k, k2 * 0.16 * k + d + 0.01, cy + 0.03 * k); }
}
function skArrowUp(x, s){ sk(x, s); skP(x, s, [[0, -0.44], [0.32, -0.08], [0.12, -0.08], [0.12, 0.42], [-0.12, 0.42], [-0.12, -0.08], [-0.32, -0.08]], 1); }
const STK_NEW = {
  peace: ['Peace', (x, s) => {
    sk(x, s, 0.07); skC(x, 0, 0, s * 0.4);
    x.beginPath(); x.moveTo(0, -s * 0.4); x.lineTo(0, s * 0.4); x.moveTo(0, 0); x.lineTo(-s * 0.28, s * 0.28); x.moveTo(0, 0); x.lineTo(s * 0.28, s * 0.28); x.stroke();
  }],
  note: ['Music', (x, s) => {
    sk(x, s, 0.05);
    for(const a of [-0.2, 0.2]){ skE(x, a * s - s * 0.07, s * 0.27, s * 0.1, s * 0.075, -0.45, 1); skL(x, s, a + 0.025, 0.26, a + 0.025, -0.28 + (a > 0 ? -0.06 : 0)); }
    skP(x, s, [[-0.2, -0.31], [0.25, -0.4], [0.25, -0.29], [-0.2, -0.2]], 1);
  }],
  bubble: ['Speech', (x, s) => {
    sk(x, s, 0.05); const l = -0.43, r = 0.43, t = -0.34, b = 0.16, q = 0.14;
    x.beginPath(); x.moveTo((l + q) * s, t * s); x.lineTo((r - q) * s, t * s); x.arcTo(r * s, t * s, r * s, (t + q) * s, q * s);
    x.lineTo(r * s, (b - q) * s); x.arcTo(r * s, b * s, (r - q) * s, b * s, q * s);
    x.lineTo(-0.04 * s, b * s); x.lineTo(-0.26 * s, 0.42 * s); x.lineTo(-0.2 * s, b * s);
    x.lineTo((l + q) * s, b * s); x.arcTo(l * s, b * s, l * s, (b - q) * s, q * s); x.lineTo(l * s, (t + q) * s); x.arcTo(l * s, t * s, (l + q) * s, t * s, q * s);
    x.closePath(); x.stroke();
    for(const a of [-0.18, 0, 0.18]) skC(x, a * s, -0.09 * s, s * 0.045, 1);
  }],
  bunny: ['Bunny', (x, s) => {
    sk(x, s); skE(x, -s * 0.12, -s * 0.22, s * 0.07, s * 0.2, -0.15, 'w'); skE(x, s * 0.12, -s * 0.22, s * 0.07, s * 0.2, 0.15, 'w');
    skE(x, 0, s * 0.14, s * 0.3, s * 0.25, 0, 'w'); skFace(x, s, 0.13, 1.1, true);
  }],
  bear: ['Bear', (x, s) => {
    sk(x, s); skC(x, -s * 0.25, -s * 0.2, s * 0.11, 'w'); skC(x, s * 0.25, -s * 0.2, s * 0.11, 'w');
    skC(x, 0, s * 0.05, s * 0.33, 'w'); skE(x, 0, s * 0.15, s * 0.12, s * 0.09, 0, 'w');
    skE(x, 0, s * 0.11, s * 0.04, s * 0.03, 0, 1); skC(x, -s * 0.12, -s * 0.02, s * 0.035, 1); skC(x, s * 0.12, -s * 0.02, s * 0.035, 1);
  }],
  panda: ['Panda', (x, s) => {
    sk(x, s); skC(x, -s * 0.25, -s * 0.21, s * 0.11, 1); skC(x, s * 0.25, -s * 0.21, s * 0.11, 1);
    skC(x, 0, s * 0.05, s * 0.33, 'w');
    for(const k of [-1, 1]){ skE(x, k * s * 0.13, 0, s * 0.08, s * 0.1, k * 0.5, 1); x.fillStyle = '#fff'; skC(x, k * s * 0.12, -s * 0.01, s * 0.025, 1); x.fillStyle = '#000'; }
    skE(x, 0, s * 0.13, s * 0.04, s * 0.03, 0, 1); x.lineWidth = s * 0.03; x.beginPath(); x.arc(0, s * 0.17, s * 0.04, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  }],
  frog: ['Frog', (x, s) => {
    sk(x, s); skC(x, -s * 0.2, -s * 0.14, s * 0.12, 'w'); skC(x, s * 0.2, -s * 0.14, s * 0.12, 'w');
    skE(x, 0, s * 0.1, s * 0.4, s * 0.25, 0, 'w'); skC(x, -s * 0.2, -s * 0.14, s * 0.12, 'w'); skC(x, s * 0.2, -s * 0.14, s * 0.12, 'w');
    skC(x, -s * 0.2, -s * 0.13, s * 0.05, 1); skC(x, s * 0.2, -s * 0.13, s * 0.05, 1);
    x.beginPath(); x.arc(0, s * 0.02, s * 0.2, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke();
  }],
  ghost: ['Ghost', (x, s) => {
    sk(x, s); x.beginPath(); x.arc(0, -s * 0.08, s * 0.3, Math.PI, 0); x.lineTo(s * 0.3, s * 0.36);
    for(let i = 0; i < 3; i++){ const a = 0.3 - i * 0.2; x.quadraticCurveTo((a - 0.05) * s, s * 0.26, (a - 0.1) * s, s * 0.36); x.quadraticCurveTo((a - 0.15) * s, s * 0.46, (a - 0.2) * s, s * 0.36); }
    x.closePath(); x.stroke(); skE(x, -s * 0.1, -s * 0.06, s * 0.035, s * 0.055, 0, 1); skE(x, s * 0.1, -s * 0.06, s * 0.035, s * 0.055, 0, 1);
    skE(x, 0, s * 0.08, s * 0.04, s * 0.05, 0);
  }],
  mushroom: ['Mushroom', (x, s) => {
    sk(x, s); stkRR(x, -s * 0.15, -s * 0.02, s * 0.3, s * 0.42, s * 0.1); x.stroke();
    x.beginPath(); x.ellipse(0, -s * 0.02, s * 0.42, s * 0.34, 0, Math.PI, 0); x.closePath(); x.fill();
    x.fillStyle = '#fff'; skC(x, -s * 0.2, -s * 0.14, s * 0.06, 1); skC(x, s * 0.05, -s * 0.24, s * 0.07, 1); skC(x, s * 0.24, -s * 0.1, s * 0.05, 1); x.fillStyle = '#000';
    skFace(x, s, 0.16, 0.8);
  }],
  strawberry: ['Strawberry', (x, s) => {
    sk(x, s); x.beginPath(); x.moveTo(0, s * 0.42); x.bezierCurveTo(-s * 0.42, s * 0.1, -s * 0.36, -s * 0.24, 0, -s * 0.2); x.bezierCurveTo(s * 0.36, -s * 0.24, s * 0.42, s * 0.1, 0, s * 0.42); x.stroke();
    for(const [a, b] of [[-0.16, -0.06], [0, -0.04], [0.16, -0.06], [-0.1, 0.08], [0.1, 0.08], [0, 0.2], [-0.2, 0.06], [0.2, 0.06]]) skE(x, a * s, b * s, s * 0.016, s * 0.03, 0, 1);
    skP(x, s, [[0, -0.2], [-0.2, -0.3], [-0.06, -0.26], [0, -0.38], [0.06, -0.26], [0.2, -0.3]], 1);
  }],
  cherries: ['Cherries', (x, s) => {
    sk(x, s); x.beginPath(); x.moveTo(-s * 0.15, s * 0.12); x.quadraticCurveTo(-s * 0.08, -s * 0.2, s * 0.06, -s * 0.36); x.moveTo(s * 0.17, s * 0.16); x.quadraticCurveTo(s * 0.12, -s * 0.12, s * 0.06, -s * 0.36); x.stroke();
    skE(x, s * 0.16, -s * 0.33, s * 0.12, s * 0.05, -0.4, 1); skC(x, -s * 0.16, s * 0.24, s * 0.15, 1); skC(x, s * 0.18, s * 0.27, s * 0.15, 1);
    x.fillStyle = '#fff'; skE(x, -s * 0.21, s * 0.19, s * 0.03, s * 0.05, 0.5, 1); skE(x, s * 0.13, s * 0.22, s * 0.03, s * 0.05, 0.5, 1);
  }],
  rainbow: ['Rainbow', (x, s) => {
    sk(x, s, 0.07); for(const r of [0.38, 0.27, 0.16]){ x.beginPath(); x.arc(0, s * 0.18, s * r, Math.PI, 0); x.stroke(); }
    x.lineWidth = s * 0.045; for(const k of [-1, 1]){ for(const [a, b, r] of [[-0.08, 0, 0.07], [0.02, -0.04, 0.08], [0.1, 0.01, 0.06]]) skC(x, k * 0.3 * s + a * s, s * 0.22 + b * s, s * r, 'w'); }
  }],
  icecream: ['Ice cream', (x, s) => {
    sk(x, s); skP(x, s, [[-0.2, 0.0], [0.2, 0.0], [0, 0.44]]);
    x.lineWidth = s * 0.025; skL(x, s, -0.12, 0.04, 0.06, 0.28); skL(x, s, 0.12, 0.04, -0.06, 0.28); x.lineWidth = s * 0.05;
    x.beginPath(); x.moveTo(-s * 0.24, 0); x.arc(0, -s * 0.12, s * 0.24, Math.PI * 0.85, Math.PI * 0.15); x.lineTo(s * 0.24, 0); x.quadraticCurveTo(s * 0.12, s * 0.08, s * 0.06, 0); x.quadraticCurveTo(-s * 0.06, s * 0.1, -s * 0.24, 0); x.fillStyle = '#fff'; x.fill(); x.stroke();
    x.fillStyle = '#000'; skC(x, s * 0.02, -s * 0.38, s * 0.05, 1); skFace(x, s, -0.12, 0.8);
  }],
  donut: ['Donut', (x, s) => {
    sk(x, s); skC(x, 0, 0, s * 0.4);
    x.beginPath(); for(let i = 0; i <= 24; i++){ const a = i * Math.PI / 12, r = s * (0.32 + (i % 2 ? 0.03 : 0)); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill();
    skC(x, 0, 0, s * 0.12, 'w'); x.strokeStyle = '#fff'; x.lineWidth = s * 0.03;
    for(let i = 0; i < 9; i++){ const a = i * 0.7, r = s * (0.2 + (i % 3) * 0.035); x.beginPath(); x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a + 0.15) * (r + s * 0.03), Math.sin(a + 0.15) * (r + s * 0.03)); x.stroke(); }
  }],
  bow: ['Bow', (x, s) => {
    sk(x, s); skP(x, s, [[0, 0], [-0.42, -0.24], [-0.42, 0.22]], 1); skP(x, s, [[0, 0], [0.42, -0.24], [0.42, 0.22]], 1);
    skP(x, s, [[-0.04, 0.04], [-0.2, 0.42], [-0.08, 0.36], [0, 0.44], [0.02, 0.06]], 1); skP(x, s, [[0.04, 0.04], [0.2, 0.42], [0.08, 0.36], [0, 0.44]], 1);
    skC(x, 0, 0, s * 0.09, 'w');
  }],
  butterfly: ['Butterfly', (x, s) => {
    sk(x, s, 0.045); skE(x, -s * 0.2, -s * 0.13, s * 0.18, s * 0.16, -0.3, 'w'); skE(x, s * 0.2, -s * 0.13, s * 0.18, s * 0.16, 0.3, 'w');
    skE(x, -s * 0.15, s * 0.16, s * 0.12, s * 0.12, 0.4, 'w'); skE(x, s * 0.15, s * 0.16, s * 0.12, s * 0.12, -0.4, 'w');
    skC(x, -s * 0.2, -s * 0.13, s * 0.06, 1); skC(x, s * 0.2, -s * 0.13, s * 0.06, 1);
    skE(x, 0, 0.02 * s, s * 0.04, s * 0.26, 0, 1); x.beginPath(); x.moveTo(0, -s * 0.22); x.quadraticCurveTo(-s * 0.06, -s * 0.36, -s * 0.13, -s * 0.4); x.moveTo(0, -s * 0.22); x.quadraticCurveTo(s * 0.06, -s * 0.36, s * 0.13, -s * 0.4); x.stroke();
  }],
  cactus: ['Cactus', (x, s) => {
    sk(x, s); skP(x, s, [[-0.2, 0.22], [0.2, 0.22], [0.15, 0.44], [-0.15, 0.44]], 'w');
    x.beginPath(); x.moveTo(-s * 0.1, s * 0.22); x.lineTo(-s * 0.1, -s * 0.28); x.arc(0, -s * 0.28, s * 0.1, Math.PI, 0); x.lineTo(s * 0.1, s * 0.22);
    x.moveTo(-s * 0.1, s * 0.02); x.lineTo(-s * 0.24, s * 0.02); x.arc(-s * 0.24, -s * 0.06, s * 0.08, Math.PI / 2, Math.PI); x.lineTo(-s * 0.32, -s * 0.14);
    x.moveTo(s * 0.1, -s * 0.06); x.lineTo(s * 0.24, -s * 0.06); x.arc(s * 0.24, -s * 0.14, s * 0.08, Math.PI / 2, 0, true); x.lineTo(s * 0.32, -s * 0.22); x.stroke();
    skFace(x, s, -0.12, 0.6);
  }],
  planet: ['Planet', (x, s) => {
    sk(x, s, 0.045); x.beginPath(); x.ellipse(0, 0, s * 0.46, s * 0.12, -0.35, Math.PI, Math.PI * 2); x.stroke();
    skC(x, 0, 0, s * 0.26, 'w'); x.beginPath(); x.ellipse(0, 0, s * 0.46, s * 0.12, -0.35, 0, Math.PI); x.stroke(); skFace(x, s, -0.04, 0.9, true);
  }],
  onigiri: ['Rice ball', (x, s) => {
    sk(x, s); x.beginPath(); x.moveTo(0, -s * 0.38); x.quadraticCurveTo(s * 0.08, -s * 0.38, s * 0.38, s * 0.24); x.quadraticCurveTo(s * 0.42, s * 0.36, s * 0.3, s * 0.36);
    x.lineTo(-s * 0.3, s * 0.36); x.quadraticCurveTo(-s * 0.42, s * 0.36, -s * 0.38, s * 0.24); x.quadraticCurveTo(-s * 0.08, -s * 0.38, 0, -s * 0.38); x.stroke();
    x.fillRect(-s * 0.14, s * 0.14, s * 0.28, s * 0.22); skFace(x, s, -0.02, 0.85, true);
  }],
  /* ----- Useful ----- */
  uUp: ['Up', (x, s) => skArrowUp(x, s)],
  uRight: ['Right', (x, s) => { x.rotate(Math.PI / 2); skArrowUp(x, s); }],
  uDown: ['Down', (x, s) => { x.rotate(Math.PI); skArrowUp(x, s); }],
  uLeft: ['Left', (x, s) => { x.rotate(-Math.PI / 2); skArrowUp(x, s); }],
  uBack: ['Turn back', (x, s) => {
    sk(x, s, 0.1); x.lineCap = 'butt'; x.beginPath(); x.moveTo(s * 0.26, s * 0.4); x.lineTo(s * 0.26, -s * 0.04); x.arc(0, -s * 0.04, s * 0.26, 0, Math.PI, true); x.lineTo(-s * 0.26, s * 0.1); x.stroke();
    skP(x, s, [[-0.44, 0.06], [-0.08, 0.06], [-0.26, 0.38]], 1);
  }],
  uWarning: ['Warning', (x, s) => {
    sk(x, s, 0.07); skP(x, s, [[0, -0.4], [0.44, 0.36], [-0.44, 0.36]]);
    stkRR(x, -s * 0.045, -s * 0.18, s * 0.09, s * 0.32, s * 0.04); x.fill(); skC(x, 0, s * 0.25, s * 0.05, 1);
  }],
  uVoltage: ['Danger', (x, s) => {
    sk(x, s, 0.07); skP(x, s, [[0, -0.42], [0.46, 0.38], [-0.46, 0.38]], 1); x.fillStyle = '#fff';
    skP(x, s, [[0.06, -0.2], [-0.12, 0.08], [0.0, 0.08], [-0.06, 0.3], [0.13, 0.0], [0.01, 0.0]], 1);
  }],
  uHot: ['Hot', (x, s) => {
    sk(x, s, 0.06); x.beginPath(); x.moveTo(-s * 0.32, s * 0.02); x.lineTo(s * 0.32, s * 0.02); x.quadraticCurveTo(s * 0.3, s * 0.4, 0, s * 0.4); x.quadraticCurveTo(-s * 0.3, s * 0.4, -s * 0.32, s * 0.02); x.fill();
    for(const a of [-0.16, 0, 0.16]){ x.beginPath(); x.moveTo(a * s, -s * 0.06); x.bezierCurveTo((a - 0.08) * s, -s * 0.16, (a + 0.08) * s, -s * 0.26, a * s, -s * 0.4); x.stroke(); }
  }],
  uFragile: ['Fragile', (x, s) => {
    sk(x, s, 0.06); x.beginPath(); x.moveTo(-s * 0.22, -s * 0.42); x.lineTo(s * 0.22, -s * 0.42); x.quadraticCurveTo(s * 0.24, s * 0.02, 0, s * 0.04); x.quadraticCurveTo(-s * 0.24, s * 0.02, -s * 0.22, -s * 0.42); x.stroke();
    skL(x, s, 0, 0.04, 0, 0.38); skL(x, s, -0.18, 0.4, 0.18, 0.4);
    x.lineWidth = s * 0.035; x.beginPath(); x.moveTo(-s * 0.04, -s * 0.42); x.lineTo(s * 0.04, -s * 0.3); x.lineTo(-s * 0.03, -s * 0.22); x.lineTo(s * 0.05, -s * 0.12); x.stroke();
  }],
  uSideUp: ['This side up', (x, s) => {
    sk(x, s, 0.07); for(const a of [-0.18, 0.18]){ skL(x, s, a, 0.24, a, -0.3); skL(x, s, a - 0.12, -0.18, a, -0.32); skL(x, s, a + 0.12, -0.18, a, -0.32); }
    skL(x, s, -0.38, 0.38, 0.38, 0.38);
  }],
  uNoTouch: ['Do not touch', (x, s) => {
    sk(x, s, 0.045); stkRR(x, -s * 0.17, -s * 0.02, s * 0.32, s * 0.3, s * 0.1); x.stroke();
    for(const [a, h] of [[-0.15, 0.26], [-0.06, 0.32], [0.03, 0.3], [0.11, 0.24]]){ stkRR(x, a * s, -h * s, s * 0.07, h * s + s * 0.04, s * 0.035); x.fillStyle = '#fff'; x.fill(); x.stroke(); }
    x.fillStyle = '#000'; x.beginPath(); x.ellipse(-s * 0.2, s * 0.06, s * 0.05, s * 0.11, 0.6, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.stroke(); x.fillStyle = '#000';
    x.lineWidth = s * 0.07; skC(x, 0, 0, s * 0.44); skL(x, s, -0.31, -0.31, 0.31, 0.31);
  }],
  uNoEntry: ['No entry', (x, s) => { sk(x, s); skC(x, 0, 0, s * 0.44, 1); x.fillStyle = '#fff'; stkRR(x, -s * 0.3, -s * 0.08, s * 0.6, s * 0.16, s * 0.03); x.fill(); }],
  uExit: ['Exit', (x, s) => {
    sk(x, s, 0.06); x.beginPath(); x.moveTo(s * 0.05, -s * 0.26); x.lineTo(s * 0.05, -s * 0.4); x.lineTo(-s * 0.38, -s * 0.4); x.lineTo(-s * 0.38, s * 0.4); x.lineTo(s * 0.05, s * 0.4); x.lineTo(s * 0.05, s * 0.26); x.stroke();
    skL(x, s, -0.16, 0, 0.3, 0); skP(x, s, [[0.44, 0], [0.24, -0.14], [0.24, 0.14]], 1);
  }],
  uRecycle: ['Recycle', (x, s) => {
    sk(x, s, 0.08); x.lineCap = 'butt';
    for(let i = 0; i < 3; i++){ x.save(); x.rotate(i * Math.PI * 2 / 3); x.beginPath(); x.arc(0, 0, s * 0.32, -Math.PI * 0.45, Math.PI * 0.05); x.stroke();
      const a = Math.PI * 0.05, cx = Math.cos(a) * s * 0.32, cy = Math.sin(a) * s * 0.32;
      x.translate(cx, cy); x.rotate(a + Math.PI / 2); skP(x, s, [[0.12, 0], [-0.04, -0.12], [-0.04, 0.12]], 1); x.restore(); }
  }],
  uTrash: ['Trash', (x, s) => {
    sk(x, s, 0.055); skL(x, s, -0.34, -0.26, 0.34, -0.26); x.beginPath(); x.moveTo(-s * 0.1, -s * 0.26); x.lineTo(-s * 0.08, -s * 0.38); x.lineTo(s * 0.08, -s * 0.38); x.lineTo(s * 0.1, -s * 0.26); x.stroke();
    skP(x, s, [[-0.26, -0.2], [0.26, -0.2], [0.21, 0.42], [-0.21, 0.42]]); for(const a of [-0.1, 0, 0.1]) skL(x, s, a, -0.1, a, 0.32);
  }],
  uWifi: ['Wi-Fi', (x, s) => { sk(x, s, 0.075); for(const r of [0.44, 0.3, 0.16]){ x.beginPath(); x.arc(0, s * 0.3, s * r, -Math.PI * 0.78, -Math.PI * 0.22); x.stroke(); } skC(x, 0, s * 0.3, s * 0.06, 1); }],
  uPlug: ['Charging', (x, s) => {
    sk(x, s, 0.06); stkRR(x, -s * 0.2, -s * 0.18, s * 0.4, s * 0.3, s * 0.06); x.fill(); x.lineWidth = s * 0.07; skL(x, s, -0.09, -0.2, -0.09, -0.4); skL(x, s, 0.09, -0.2, 0.09, -0.4);
    x.lineWidth = s * 0.06; x.beginPath(); x.moveTo(0, s * 0.12); x.quadraticCurveTo(0, s * 0.3, s * 0.2, s * 0.3); x.quadraticCurveTo(s * 0.38, s * 0.3, s * 0.38, s * 0.44); x.stroke();
  }],
  uBattery: ['Low battery', (x, s) => {
    sk(x, s, 0.055); stkRR(x, -s * 0.4, -s * 0.2, s * 0.72, s * 0.4, s * 0.06); x.stroke(); x.fillRect(s * 0.32, -s * 0.09, s * 0.08, s * 0.18);
    x.fillRect(-s * 0.32, -s * 0.12, s * 0.12, s * 0.24); x.font = 'bold ' + Math.round(s * 0.2) + 'px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('!', s * 0.05, s * 0.08);
  }],
  uPill: ['Medicine', (x, s) => {
    sk(x, s, 0.05); x.save(); x.rotate(-Math.PI / 4); stkRR(x, -s * 0.36, -s * 0.13, s * 0.72, s * 0.26, s * 0.13); x.stroke();
    x.beginPath(); x.moveTo(0, -s * 0.13); x.lineTo(-s * 0.23, -s * 0.13); x.arc(-s * 0.23, 0, s * 0.13, -Math.PI / 2, Math.PI / 2, true); x.lineTo(0, s * 0.13); x.closePath(); x.fill(); x.restore();
    skC(x, s * 0.26, s * 0.27, s * 0.12); skL(x, s, 0.18, 0.35, 0.34, 0.19);
  }],
  uSnow: ['Keep cold', (x, s) => {
    sk(x, s, 0.055); for(let i = 0; i < 3; i++){ x.save(); x.rotate(i * Math.PI / 3); skL(x, s, 0, -0.42, 0, 0.42);
      for(const k of [-1, 1]){ skL(x, s, 0, k * 0.28, -0.1, k * 0.38); skL(x, s, 0, k * 0.28, 0.1, k * 0.38); } x.restore(); }
  }],
  uFood: ['Food', (x, s) => {
    sk(x, s, 0.05); skL(x, s, -0.16, -0.4, -0.16, 0.42); for(const a of [-0.26, -0.06]) skL(x, s, a, -0.4, a, -0.18);
    x.beginPath(); x.moveTo(-s * 0.26, -s * 0.18); x.quadraticCurveTo(-s * 0.16, -s * 0.06, -s * 0.06, -s * 0.18); x.stroke();
    x.beginPath(); x.moveTo(s * 0.18, s * 0.42); x.lineTo(s * 0.18, -s * 0.4); x.quadraticCurveTo(s * 0.34, -s * 0.3, s * 0.3, s * 0.02); x.lineTo(s * 0.18, s * 0.04); x.fill(); x.stroke();
  }],
  uDrop: ['Water', (x, s) => {
    sk(x, s); x.beginPath(); x.moveTo(0, -s * 0.42); x.bezierCurveTo(s * 0.1, -s * 0.22, s * 0.32, -s * 0.02, s * 0.32, s * 0.14); x.arc(0, s * 0.14, s * 0.32, 0, Math.PI); x.bezierCurveTo(-s * 0.32, -s * 0.02, -s * 0.1, -s * 0.22, 0, -s * 0.42); x.fill();
    x.strokeStyle = '#fff'; x.lineWidth = s * 0.05; x.beginPath(); x.arc(0, s * 0.14, s * 0.2, Math.PI * 0.6, Math.PI * 0.95); x.stroke();
  }],
  uClock: ['Time', (x, s) => { sk(x, s, 0.06); skC(x, 0, 0, s * 0.42); skL(x, s, 0, 0, 0, -0.26); skL(x, s, 0, 0, 0.18, 0.1); for(let i = 0; i < 12; i++){ const a = i * Math.PI / 6; skC(x, Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34, s * 0.018, 1); } }],
  uHome: ['Home', (x, s) => {
    sk(x, s, 0.06); skP(x, s, [[0, -0.42], [0.42, -0.04], [0.3, -0.04], [0.3, 0.4], [-0.3, 0.4], [-0.3, -0.04], [-0.42, -0.04]]);
    stkRR(x, -s * 0.08, s * 0.12, s * 0.16, s * 0.28, s * 0.03); x.fill();
  }],
  uMail: ['Mail', (x, s) => { sk(x, s, 0.055); x.strokeRect(-s * 0.42, -s * 0.28, s * 0.84, s * 0.56); x.beginPath(); x.moveTo(-s * 0.42, -s * 0.28); x.lineTo(0, s * 0.06); x.lineTo(s * 0.42, -s * 0.28); x.stroke(); }],
  uPhone: ['Phone', (x, s) => { sk(x, s, 0.055); stkRR(x, -s * 0.22, -s * 0.42, s * 0.44, s * 0.84, s * 0.08); x.stroke(); skL(x, s, -0.06, -0.33, 0.06, -0.33); skC(x, 0, s * 0.32, s * 0.035, 1); x.fillRect(-s * 0.15, -s * 0.26, s * 0.3, s * 0.48); }],
  uKey: ['Key', (x, s) => {
    sk(x, s, 0.07); skC(x, -s * 0.24, 0, s * 0.16); skC(x, -s * 0.24, 0, s * 0.05, 1); skL(x, s, -0.08, 0, 0.42, 0); skL(x, s, 0.3, 0, 0.3, 0.14); skL(x, s, 0.18, 0, 0.18, 0.11);
  }],
  uLock: ['Private', (x, s) => {
    sk(x, s, 0.07); x.beginPath(); x.moveTo(-s * 0.18, -s * 0.04); x.lineTo(-s * 0.18, -s * 0.18); x.arc(0, -s * 0.18, s * 0.18, Math.PI, 0); x.lineTo(s * 0.18, -s * 0.04); x.stroke();
    stkRR(x, -s * 0.3, -s * 0.06, s * 0.6, s * 0.46, s * 0.06); x.fill(); x.fillStyle = '#fff'; skC(x, 0, s * 0.11, s * 0.06, 1); x.fillRect(-s * 0.025, s * 0.12, s * 0.05, s * 0.14);
  }],
  uCut: ['Cut here', (x, s) => {
    sk(x, s, 0.05); skC(x, -s * 0.3, -s * 0.16, s * 0.1); skC(x, -s * 0.3, s * 0.16, s * 0.1); skL(x, s, -0.22, -0.1, 0.08, 0.1); skL(x, s, -0.22, 0.1, 0.08, -0.1);
    x.setLineDash([s * 0.05, s * 0.05]); x.lineWidth = s * 0.035; skL(x, s, 0.1, 0, 0.44, 0); x.setLineDash([]);
  }],
  uCheck: ['Done', (x, s) => { sk(x, s, 0.11); x.beginPath(); x.moveTo(-s * 0.36, 0); x.lineTo(-s * 0.1, s * 0.28); x.lineTo(s * 0.38, -s * 0.3); x.stroke(); }],
  uCross: ['No', (x, s) => { sk(x, s, 0.11); skL(x, s, -0.32, -0.32, 0.32, 0.32); skL(x, s, 0.32, -0.32, -0.32, 0.32); }],
  uInfo: ['Info', (x, s) => { sk(x, s, 0.06); skC(x, 0, 0, s * 0.42); skC(x, 0, -s * 0.2, s * 0.055, 1); stkRR(x, -s * 0.045, -s * 0.08, s * 0.09, s * 0.32, s * 0.03); x.fill(); }]
};
Object.assign(STK_ICONS, STK_NEW); delete STK_ICONS.mix;
/* V1.7.3 Words set: 32 word stickers in four styles (burst, badge, speech bubble, stamp) */
const STK_WORDS = ['WOW', 'YES!', 'NO', 'OK', 'LOL', 'OMG', 'YAY!', 'BOO!', 'HI!', 'BYE', 'THX', 'XOXO', 'POW!', 'BAM!', 'ZZZ', 'SHH', 'LOVE', 'MINE', 'NEW', 'SALE', 'FREE', 'DONE', 'TO DO', 'URGENT', 'TOP', 'SOLD', 'ART', 'ZINE', 'HELLO', 'PEACE', 'CUTE', 'RAD'];
STK_WORDS.forEach((wd, i) => {
  STK_ICONS['w' + i] = [wd, (x, s) => {
    const st = i % 4, fit = (max, px) => { for(; px > 8; px--){ x.font = '900 ' + px + 'px "Arial Black", Impact, Arial, sans-serif'; if(x.measureText(wd).width <= max) break; } return px; };
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.fillStyle = '#000'; x.strokeStyle = '#000';
    if(st === 0){ x.beginPath(); for(let k = 0; k < 28; k++){ const r = s * (k % 2 ? 0.34 : 0.47), a = k * Math.PI / 14; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.fillStyle = '#fff'; fit(s * 0.6, Math.round(s * 0.26)); x.fillText(wd, 0, s * 0.01); }
    else if(st === 1){ stkRR(x, -s * 0.46, -s * 0.22, s * 0.92, s * 0.44, s * 0.1); x.fill(); x.fillStyle = '#fff'; fit(s * 0.8, Math.round(s * 0.3)); x.fillText(wd, 0, s * 0.01); }
    else if(st === 2){ x.lineWidth = s * 0.05; stkRR(x, -s * 0.44, -s * 0.3, s * 0.88, s * 0.5, s * 0.12); x.fillStyle = '#fff'; x.fill(); x.stroke(); x.beginPath(); x.moveTo(-s * 0.18, s * 0.2); x.lineTo(-s * 0.3, s * 0.42); x.lineTo(-s * 0.02, s * 0.2); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(-s * 0.17, s * 0.15, s * 0.14, s * 0.04); x.fillStyle = '#000'; fit(s * 0.76, Math.round(s * 0.26)); x.fillText(wd, 0, -s * 0.05); }
    else { x.lineWidth = s * 0.05; x.beginPath(); x.arc(0, 0, s * 0.44, 0, Math.PI * 2); x.stroke(); x.lineWidth = s * 0.02; x.beginPath(); x.arc(0, 0, s * 0.37, 0, Math.PI * 2); x.stroke(); fit(s * 0.6, Math.round(s * 0.24)); x.fillText(wd, 0, s * 0.01); for(const k of [-1, 1]){ x.beginPath(); x.arc(k * s * 0.3, -s * 0.0, s * 0.018, 0, 7); } }
  }];
});
const STK_SETS = {
  cute: ['cateyes', 'catface', 'heart', 'star', 'sparkle', 'peace', 'smile', 'flower', 'sun', 'moon', 'cloud', 'rainbow', 'bunny', 'bear', 'panda', 'frog',
         'ghost', 'paw', 'mushroom', 'cactus', 'strawberry', 'cherries', 'icecream', 'donut', 'onigiri', 'bow', 'butterfly', 'planet', 'note', 'bubble', 'crown', 'bolt'],
  words: STK_WORDS.map((_, i) => 'w' + i),
  useful: ['uUp', 'uRight', 'uDown', 'uLeft', 'uBack', 'uWarning', 'uVoltage', 'uHot', 'uFragile', 'uSideUp', 'uNoTouch', 'uNoEntry', 'uExit', 'uRecycle', 'uTrash', 'uWifi',
           'uPlug', 'uBattery', 'uPill', 'uSnow', 'uFood', 'uDrop', 'uClock', 'uHome', 'uMail', 'uPhone', 'uKey', 'uLock', 'uCut', 'uCheck', 'uCross', 'uInfo']
};

let stkIcon = 'uUp', stkBase = null;
function stkIconCanvas(key, size){
  const c = document.createElement('canvas'); c.width = c.height = Math.max(8, Math.round(size));
  const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2);
  if(!STK_ICONS[key]){ if(String(key).startsWith('tb:') && typeof alLoad === 'function') alLoad().then(() => { const it = (AL.data || []).find(i => 'tb:' + i.k === key); if(it) tbEnsure(it); }).catch(() => {}); return c; }
  STK_ICONS[key][1](x, c.width); return c;
}
/* white halo around a black drawing, so a sticker stays readable on a photo */
function stkHalo(ic, pad){
  const o = document.createElement('canvas'); o.width = ic.width + pad * 2; o.height = ic.height + pad * 2;
  const sil = document.createElement('canvas'); sil.width = ic.width; sil.height = ic.height;
  const sx = sil.getContext('2d'); sx.drawImage(ic, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#fff'; sx.fillRect(0, 0, sil.width, sil.height);
  const x = o.getContext('2d');
  for(let a = 0; a < 16; a++){ const t = a * Math.PI / 8; x.drawImage(sil, pad + Math.cos(t) * pad, pad + Math.sin(t) * pad); }
  x.drawImage(ic, pad, pad); return o;
}
function stkFrame(x, w, h, kind){
  x.save(); x.fillStyle = '#000'; x.strokeStyle = '#000';
  if(kind === 'line'){ x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12); }
  else if(kind === 'double'){ x.lineWidth = 4; x.strokeRect(5, 5, w - 10, h - 10); x.lineWidth = 1.5; x.strokeRect(13, 13, w - 26, h - 26); }
  else if(kind === 'rounded'){ x.lineWidth = 4; stkRR(x, 6, 6, w - 12, h - 12, 26); x.stroke(); }
  else if(kind === 'dashed'){ x.lineWidth = 3; x.setLineDash([10, 7]); x.strokeRect(6, 6, w - 12, h - 12); x.setLineDash([]); x.font = '16px sans-serif'; x.fillStyle = '#fff'; x.fillRect(16, 0, 22, 14); x.fillStyle = '#000'; x.fillText('✂', 18, 13); }
  else if(kind === 'scallop'){
    const r = 8, st = 16;
    for(let a = r; a < w; a += st){ x.beginPath(); x.arc(a, r, r, 0, Math.PI * 2); x.arc(a, h - r, r, 0, Math.PI * 2); x.fill(); }
    for(let b = r; b < h; b += st){ x.beginPath(); x.arc(r, b, r, 0, Math.PI * 2); x.arc(w - r, b, r, 0, Math.PI * 2); x.fill(); }
  }
  else if(kind === 'dots'){ for(let a = 10; a < w - 4; a += 14){ x.beginPath(); x.arc(a, 8, 3, 0, Math.PI * 2); x.arc(a, h - 8, 3, 0, Math.PI * 2); x.fill(); } for(let b = 22; b < h - 14; b += 14){ x.beginPath(); x.arc(8, b, 3, 0, Math.PI * 2); x.arc(w - 8, b, 3, 0, Math.PI * 2); x.fill(); } }
  else if(kind === 'hearts' || kind === 'stars' || kind === 'cats'){
    const ic = stkIconCanvas(kind === 'hearts' ? 'heart' : kind === 'stars' ? 'star' : 'catface', 22);
    for(let a = 2; a < w - 20; a += 26){ x.drawImage(ic, a, 2); x.drawImage(ic, a, h - 24); }
    for(let b = 28; b < h - 46; b += 26){ x.drawImage(ic, 2, b); x.drawImage(ic, w - 24, b); }
  }
  else if(kind === 'film'){
    x.fillRect(0, 0, 24, h); x.fillRect(w - 24, 0, 24, h); x.fillStyle = '#fff';
    for(let b = 8; b < h - 10; b += 22){ stkRR(x, 7, b, 10, 12, 2); x.fill(); stkRR(x, w - 17, b, 10, 12, 2); x.fill(); }
  }
  else if(kind === 'stamp'){
    x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14); x.fillRect(0, 0, 14, h); x.fillRect(w - 14, 0, 14, h);
    x.fillStyle = '#fff';
    for(let a = 8; a < w; a += 16){ x.beginPath(); x.arc(a, 0, 5, 0, Math.PI * 2); x.arc(a, h, 5, 0, Math.PI * 2); x.fill(); }
    for(let b = 8; b < h; b += 16){ x.beginPath(); x.arc(0, b, 5, 0, Math.PI * 2); x.arc(w, b, 5, 0, Math.PI * 2); x.fill(); }
  }
  x.restore();
}
function stkPad(kind){ return kind === 'none' ? 14 : kind === 'film' ? 36 : (kind === 'hearts' || kind === 'stars' || kind === 'cats') ? 34 : 26; }
/* remember the photo that was on screen before the Zine tab replaced it */
var stkKeepBase = false;
function stkRememberPhoto(){
  if(stkKeepBase) return;
  if(!src || src.mod === 'zine' || src.mod === 'optic' || !src.el || src.pano) return;
  try{
    const sw = src.el.videoWidth || src.el.naturalWidth || src.el.width || src.w, sh = src.el.videoHeight || src.el.naturalHeight || src.el.height || src.h;
    if(!sw || !sh) return;
    const k = Math.min(1, 1600 / Math.max(sw, sh)), c = document.createElement('canvas');
    c.width = Math.round(sw * k); c.height = Math.round(sh * k); c.getContext('2d').drawImage(src.el, 0, 0, c.width, c.height);
    stkBase = c;
  }catch(_){}
}
/* V1.7.3: Icons = one big sticker (1 row) or a sheet, no Make / Frame; Useful = the templates */
let stkMode = 'icons', stkOvr = null;   /* Dec 9: Useful moved to the USEFUL mod (it renders through stkOvr) */
function stkKindEff(){ return stkOvr ? stkOvr.kind : 'sticker'; }
function stkFrameEff(){ return stkOvr ? (stkOvr.frame || 'none') : 'none'; }
function buildStickerCanvas(){
  const kind = stkKindEff(), frame = stkFrameEff(), text = stkOvr ? (stkOvr.text || '') : '';
  const n = stkOvr ? (stkOvr.n || 6) : 1, size = stkOvr ? .7 : (+$('stkPSize').value || 40) / 100, pad = stkPad(frame);
  const usePhoto = !stkOvr && kind === 'sticker' && $('stkUsePhoto').checked && stkBase;
  const c = document.createElement('canvas'); c.width = W;
  const font = (px, b) => (b ? 'bold ' : '') + px + 'px Space Mono, Courier New, monospace';
  const iconAt = stkIconAtFn();
  const inner = W - pad * 2;
  let h;
  if(usePhoto) h = Math.round(stkBase.height * W / stkBase.width);
  else if(kind === 'sticker') h = Math.round(inner * size) + pad * 2 + (text ? 44 : 0);
  else if(kind === 'sheet'){ h = pad * 2 + n * Math.round(inner / 4) + (text ? 40 : 0); }
  else if(kind === 'todo' || kind === 'lined') h = pad * 2 + 56 + n * 38;
  else if(kind === 'dots') h = pad * 2 + Math.max(4, n) * 32;
  else if(kind === 'cal') h = pad * 2 + 74 + 6 * 46;
  else if(kind === 'ticket') h = 230;
  else if(kind === 'tag') h = 240;
  else h = 200;
  c.height = Math.max(80, h);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#000'; x.strokeStyle = '#000';
  if(usePhoto){
    x.drawImage(stkBase, 0, 0, W, c.height);
    const s = Math.round(W * size), ic = stkHalo(stkIconCanvas(iconAt(0), s), Math.max(3, Math.round(s * 0.04)));
    const px = (+$('stkX').value) / 100, py = (+$('stkY').value) / 100, ang = (+$('stkRot').value || 0) * Math.PI / 180;
    /* Dec 9: rotates around its centre and always stays on the photo */
    x.save(); x.translate(ic.width / 2 + px * Math.max(0, W - ic.width), ic.height / 2 + py * Math.max(0, c.height - ic.height)); x.rotate(ang); x.drawImage(ic, -ic.width / 2, -ic.height / 2); x.restore();
    if(text){ x.font = font(22, true); x.textAlign = 'center'; const tw = x.measureText(text).width + 24; x.fillStyle = '#fff'; x.fillRect(W / 2 - tw / 2, c.height - pad - 40, tw, 32); x.fillStyle = '#000'; x.fillText(text, W / 2, c.height - pad - 17); }
  } else if(kind === 'sticker'){
    const s = Math.round(inner * (stkOvr ? size : 1)); x.drawImage(stkIconCanvas(iconAt(0), s), (W - s) / 2, pad);
    if(text){ x.font = font(24, true); x.textAlign = 'center'; x.fillText(text, W / 2, pad + s + 32); }
  } else if(kind === 'sheet'){
    let y = pad;
    if(text){ x.font = font(22, true); x.textAlign = 'center'; x.fillText(text, W / 2, y + 26); y += 40; }
    const cell = Math.round(inner / 4), s = Math.round(cell * 0.8);
    for(let r = 0; r < n; r++) for(let k = 0; k < 4; k++){ x.drawImage(stkIconCanvas(iconAt(r * 4 + k), s), pad + k * cell + (cell - s) / 2, y + r * cell + (cell - s) / 2); }
  } else if(kind === 'todo' || kind === 'lined'){
    x.font = font(24, true); x.textAlign = 'left'; x.fillText(text || (kind === 'todo' ? 'TO DO' : 'NOTES'), pad + 6, pad + 32);
    x.fillRect(pad + 6, pad + 42, inner - 12, 3);
    for(let i = 0; i < n; i++){
      const y = pad + 56 + i * 38 + 30;
      if(kind === 'todo'){ x.lineWidth = 2.5; x.strokeRect(pad + 8, y - 20, 20, 20); x.fillRect(pad + 38, y, inner - 46, 1.5); }
      else x.fillRect(pad + 6, y, inner - 12, 1.5);
    }
  } else if(kind === 'dots'){
    if(text){ x.font = font(18, true); x.textAlign = 'center'; x.fillText(text, W / 2, pad + 6); }
    for(let y = pad + 16; y < c.height - pad; y += 16) for(let a = pad + 8; a < W - pad; a += 16){ x.beginPath(); x.arc(a, y, 1.6, 0, Math.PI * 2); x.fill(); }
  } else if(kind === 'cal'){
    const d = new Date(), y0 = d.getFullYear(), m0 = d.getMonth(), first = (new Date(y0, m0, 1).getDay() + 6) % 7, days = new Date(y0, m0 + 1, 0).getDate();
    const cw = inner / 7, top = pad + 74;
    x.textAlign = 'center'; x.font = font(24, true);
    x.fillText(text || d.toLocaleString('en', {month: 'long'}).toUpperCase() + ' ' + y0, W / 2, pad + 30);
    x.font = font(14, true); ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((t, i) => x.fillText(t, pad + cw * i + cw / 2, pad + 60));
    x.lineWidth = 1.2;
    for(let i = 0; i < 42; i++){
      const r = Math.floor(i / 7), k = i % 7, dn = i - first + 1;
      x.strokeRect(pad + k * cw, top + r * 46, cw, 46);
      if(dn >= 1 && dn <= days){ x.font = font(14, dn === d.getDate()); x.textAlign = 'left'; x.fillText(String(dn), pad + k * cw + 4, top + r * 46 + 16); if(dn === d.getDate()){ x.lineWidth = 3; x.strokeRect(pad + k * cw + 2, top + r * 46 + 2, cw - 4, 42); x.lineWidth = 1.2; } }
    }
  } else if(kind === 'ticket'){
    x.textAlign = 'center'; x.font = font(16, true); x.fillText('★ FOTITAS ★', W / 2, pad + 24);
    x.font = font(40, true); x.fillText(text || 'ADMIT ONE', W / 2, pad + 84, inner - 20);
    x.setLineDash([8, 6]); x.lineWidth = 2; x.beginPath(); x.moveTo(pad, 150); x.lineTo(W - pad, 150); x.stroke(); x.setLineDash([]);
    x.font = font(14, false); const sn = 'Nº ' + String(Math.floor(Math.random() * 900000) + 100000);
    x.fillText(sn + ' · ' + new Date().toLocaleDateString(), W / 2, 182);
    x.fillStyle = '#fff'; for(const b of [150]){ x.beginPath(); x.arc(0, b, 14, 0, Math.PI * 2); x.arc(W, b, 14, 0, Math.PI * 2); x.fill(); }
  } else if(kind === 'tag'){
    stkRR(x, pad, pad, inner, 74, 14); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = font(36, true); x.fillText('HELLO', W / 2, pad + 40); x.font = font(15, true); x.fillText('my name is', W / 2, pad + 64);
    x.fillStyle = '#000'; x.font = font(text.length > 12 ? 28 : 40, true); x.fillText(text || '________', W / 2, pad + 140, inner - 12);
  }
  stkFrame(x, W, c.height, frame);
  return c;
}
function stkSync(){
  const photo = $('stkUsePhoto').checked;
  $('stkKindRow').hidden = true; $('stkFrameRow').hidden = true; $('stkIconsBox').hidden = false;
  $('stkPos').hidden = !photo;
  $('stkPhotoInfo').hidden = !(photo && !stkBase); $('stkPhotoInfo').textContent = 'Load a photo first (Camera / Library), then switch this on.';
  $('stkSizeV').textContent = $('stkSize').value + '%'; $('stkNV').textContent = $('stkN').value;
}


/* ---------- V1.7.3 Sticker module: sets, Mix, Label sheets, Favorites ---------- */
let stkSet = 'useful', stkMix = false, stkMixSeed = 1;
function stkRand(seed){ let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ t >>> 15, 1 | t); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
function stkSetKeys(){ return STK_SETS[stkSet] || STK_SETS.cute; }
function stkIconAtFn(){
  if(!stkMix) return () => stkIcon;
  const keys = stkSetKeys(), rnd = stkRand(stkMixSeed), pick = [];
  return i => { while(pick.length <= i) pick.push(keys[Math.floor(rnd() * keys.length)]); return pick[i]; };
}
function stkRenderPicker(){
  const g = $('stkIcons'); if(!g) return;
  g.innerHTML = ''; g.dataset.set = stkSet;
  stkSetKeys().forEach(k => {
    if(!STK_ICONS[k]) return; const b = document.createElement('button'); b.type = 'button'; b.dataset.icon = k; b.title = STK_ICONS[k][0];
    const cv = stkIconCanvas(k, 40); cv.style.cssText = 'width:30px;height:30px;display:block;margin:0 auto'; b.appendChild(cv);
    const t = document.createElement('span'); t.textContent = STK_ICONS[k][0]; b.appendChild(t);
    b.classList.toggle('active', !stkMix && k === stkIcon); g.appendChild(b);
  });
  $('stkMix').classList.toggle('active', stkMix);
}
$('stkIcons').addEventListener('click', e => {
  const b = e.target.closest('button[data-icon]'); if(!b) return;
  stkIcon = b.dataset.icon; stkMix = false;
  $('stkIcons').querySelectorAll('button').forEach(o => o.classList.toggle('active', o === b)); $('stkMix').classList.remove('active');
  updateZineLivePreview();
});
$('stkMix').addEventListener('click', () => {   /* each tap = a new random mix from this set */
  stkMix = true; stkMixSeed = (Math.random() * 1e9) | 0;
  $('stkIcons').querySelectorAll('button').forEach(o => o.classList.remove('active')); $('stkMix').classList.add('active');
  updateZineLivePreview();
});

/* Label: one line by default, label sheets in a grid (owner V1.7.3 review) */
const LBL_FONTS = {mono: 'bold {s}px "Space Mono","Courier New",monospace', typewriter: '{s}px "FT Special Elite","American Typewriter","Courier New",monospace',
  courier: '{s}px "FT Courier Prime","Courier New",monospace', cutive: '{s}px "FT Cutive Mono","Courier New",monospace', zmarker: '{s}px "FT Permanent Marker","Marker Felt",cursive', scrawl: '{s}px "FT Rock Salt","Bradley Hand",cursive',
  bangers: '{s}px "FT Bangers",Impact,sans-serif', glitch: '{s}px "FT Rubik Glitch",Impact,sans-serif', graffiti: '{s}px "FT Sedgwick","Marker Felt",cursive', scribble: '{s}px "FT Reenie Beanie","Bradley Hand",cursive', impact: '{s}px Impact,"Arial Black",sans-serif', implabel: '{s}px "FT Impact Label",Impact,sans-serif', implabelrev: '{s}px "FT Impact Label Reversed",Impact,sans-serif',
  sans: 'bold {s}px Arial,Helvetica,sans-serif', georgia: 'italic bold {s}px Georgia,serif', marker: 'bold {s}px "Marker Felt","Comic Sans MS",cursive', hand: '{s}px "Bradley Hand","Comic Sans MS",cursive',
  comic: 'bold {s}px "Comic Sans MS",cursive', dynamo: '700 {s}px "FT Saira XC",Impact,"Arial Narrow",sans-serif', steno: '{s}px "OCR A Std","OCR A Extended","Courier New",monospace', serif: '{s}px Georgia,"Times New Roman",serif', script: '{s}px "Snell Roundhand","Brush Script MT",cursive', chalk: 'bold {s}px "Chalkboard SE",Chalkboard,"Comic Sans MS",cursive', note: '{s}px Noteworthy,"Bradley Hand",cursive', didot: 'bold {s}px Didot,"Bodoni 72",Georgia,serif', futura: 'bold {s}px Futura,"Century Gothic",sans-serif', avenir: '{s}px "Avenir Next",Avenir,Arial,sans-serif', copper: '{s}px Copperplate,"Copperplate Gothic Light",serif', rockwell: 'bold {s}px Rockwell,"Courier New",serif', papyrus: '{s}px Papyrus,fantasy', party: '{s}px "Party LET","Comic Sans MS",cursive', symbols: '{s}px Wingdings,"Zapf Dingbats","Arial Unicode MS",sans-serif', stencil: 'bold {s}px "Stencil","Arial Black",sans-serif', round: 'bold {s}px "Arial Rounded MT Bold","Arial Rounded MT",Arial,sans-serif'};
const LBL_SUGG = ['make art, not war', 'WARNING', 'DANGER', 'PILLS\nmorning · noon · night', 'EXPIRY DATE: __ / __ / __', 'I love you !', 'OPENED ON: __ / __', 'LEFTOVERS\ndo not eat ♥',
  'PRIVATE · knock first', 'RETURN TO: ____________', 'FRAGILE · handle with care', 'HANDMADE WITH ♥', 'SPICY !!', 'FREE HUGS', 'THIS IS NOT A DRILL', 'water me on Sundays'];
function lblFit(x, lines, fontKey, size, maxW, maxH){
  let s = size;
  for(; s > 6; s--){ x.font = (LBL_FONTS[fontKey] || LBL_FONTS.mono).replace('{s}', s); const w = Math.max(...lines.map(l => x.measureText(l).width)); if(w <= maxW && lines.length * s * 1.18 <= maxH) break; }
  return s;
}
function buildLabelCanvas(){
  const text = ($('lblText').value || '').replace(/\s+$/, '') || ' ';
  const lines = text.split('\n'), cols = +$('lblCols').value || 1, rows = +$('lblRows').value || 1;
  const vert = $('lblDir').value === 'v', style = $('lblStyle').value, align = $('lblAlign').value, font = $('lblFont').value;
  const gap = cols > 1 || rows > 1 ? 8 : 0, lw = Math.floor((W - gap * (cols - 1)) / cols), lh = Math.max(40, Math.round((+$('lblH').value || 14) * 8));
  const c = document.createElement('canvas'); c.width = W; c.height = rows * lh + gap * (rows - 1);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  for(let r = 0; r < rows; r++) for(let k = 0; k < cols; k++){
    const ox = k * (lw + gap), oy = r * (lh + gap), pad = style === 'plain' ? 4 : 10;
    x.save(); x.translate(ox, oy); x.fillStyle = '#000'; x.strokeStyle = '#000';
    if(style === 'border'){ x.lineWidth = 3; x.strokeRect(2, 2, lw - 4, lh - 4); }
    else if(style === 'double'){ x.lineWidth = 3; x.strokeRect(2, 2, lw - 4, lh - 4); x.lineWidth = 1.2; x.strokeRect(7, 7, lw - 14, lh - 14); }
    else if(style === 'rounded'){ x.lineWidth = 3; stkRR(x, 2, 2, lw - 4, lh - 4, Math.min(18, lh / 3)); x.stroke(); }
    else if(style === 'banner'){ stkRR(x, 1, 1, lw - 2, lh - 2, 6); x.fill(); }
    else if(style === 'dymo' || style === 'impact'){ stkRR(x, 1, 1, lw - 2, lh - 2, Math.min(style === 'impact' ? 4 : 10, lh / 4)); x.fill(); x.fillStyle = '#fff'; for(let i = 0; i < lw * lh / 140; i++) x.fillRect(Math.random() * lw, Math.random() * lh, 1, 1); x.fillStyle = '#000'; }   /* V1.8.2: a real-looking embossed tape (grain, then letters that wobble) */
    else if(style === 'cut'){ x.lineWidth = 2; x.setLineDash([8, 6]); x.strokeRect(1, 1, lw - 2, lh - 2); x.setLineDash([]); }
    else if(style === 'tag'){ x.lineWidth = 3; x.beginPath(); x.moveTo(lh * 0.35, 2); x.lineTo(lw - 2, 2); x.lineTo(lw - 2, lh - 2); x.lineTo(lh * 0.35, lh - 2); x.lineTo(2, lh / 2); x.closePath(); x.stroke(); x.beginPath(); x.arc(lh * 0.3, lh / 2, Math.min(7, lh / 8), 0, Math.PI * 2); x.stroke(); }
    const tagPad = style === 'tag' ? lh * 0.45 : 0;
    const bw = (vert ? lh : lw) - pad * 2 - tagPad, bh = (vert ? lw : lh) - pad * 2;
    const s = lblFit(x, lines, font, +$('lblSize').value || 28, bw, bh);
    const dymo = style === 'dymo' || style === 'impact', imp = style === 'impact'; x.fillStyle = style === 'banner' || dymo ? '#fff' : '#000'; x.textBaseline = 'middle';
    x.translate(tagPad + (lw - tagPad) / 2, lh / 2); if(vert) x.rotate(-Math.PI / 2);
    x.textAlign = align; const ax = align === 'left' ? -bw / 2 : align === 'right' ? bw / 2 : 0;
    if(dymo){ x.font = fontCss(imp ? 'implabelrev' : 'dynamo', s);   /* V1.8.4: Impact Label tape uses the real font (white letters on the black tape) */ lines.forEach((l, i) => { const yy = (i - (lines.length - 1) / 2) * s * 1.18, up = l.toUpperCase(), tw = x.measureText(up).width * 1.08; let cx = align === 'left' ? -bw / 2 : align === 'right' ? bw / 2 - tw : -tw / 2;
        for(const ch of up){ const cw = x.measureText(ch).width * 1.08; x.save(); x.translate(cx + cw / 2, yy + (Math.random() - .5) * s * .08); x.rotate((Math.random() - .5) * .06); x.textAlign = 'center';
          if(imp){ x.fillStyle = '#fff'; x.fillText(ch, 0, 0); }   /* V1.8.3 Impact Label look-alike: rounded, punched, a press line through the middle */
          else x.fillText(ch, 0, 0); x.restore(); cx += cw; } }); }
    else lines.forEach((l, i) => x.fillText(l, ax, (i - (lines.length - 1) / 2) * s * 1.18));
    x.restore();
  }
  return c;
}
(function lblInit(){
  const box = $('lblSugg');
  LBL_SUGG.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = t.replace('\n', ' · '); b.dataset.t = t; box.appendChild(b); });
  box.addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if(!b) return; $('lblText').value = b.dataset.t; lblRows(); updateZineLivePreview(); });
  const lblRows = () => { $('lblText').rows = Math.min(5, Math.max(1, $('lblText').value.split('\n').length)); };
  $('lblText').addEventListener('input', lblRows);
  const vals = () => { $('lblSizeV').textContent = $('lblSize').value; $('lblColsV').textContent = $('lblCols').value; $('lblRowsV').textContent = $('lblRows').value; $('lblHV').textContent = $('lblH').value + ' mm'; };
  ['lblSize', 'lblCols', 'lblRows', 'lblH'].forEach(id => $(id).addEventListener('input', vals)); vals();
})();

/* Favorites: any Useful / Cute / Label / QR setup, kept on this device */
const FAV_KEY = 'fotitasStickerFavs', FAV_IDS = {p3Sticker: ['stkUsePhoto', 'stkX', 'stkY', 'stkPSize', 'stkRot'], p3Type: ['lblText', 'lblFont', 'lblStyle', 'lblAlign', 'lblSize', 'lblCols', 'lblRows', 'lblH', 'lblDir'], p3Cipher: ['cipherInput', 'cipherStyle']};
function favLoad(){ try{ return JSON.parse(localStorage.getItem(FAV_KEY) || '[]') || []; }catch(_){ return []; } }
function favSave(a){ try{ localStorage.setItem(FAV_KEY, JSON.stringify(a)); return true; }catch(_){ log('Favorites: this device is out of space.', 'err'); return false; } }
function favAdd(){
  const tab = activeZineSubTab; if(!FAV_IDS[tab]) return;
  const v = {}; FAV_IDS[tab].forEach(id => v[id] = $(id).type === 'checkbox' ? $(id).checked : $(id).value);
  const c = tab === 'p3Sticker' ? buildStickerCanvas() : tab === 'p3Type' ? buildLabelCanvas() : buildCipherSlipCanvas();
  const k = Math.min(1, 120 / c.width), t = document.createElement('canvas'); t.width = Math.round(c.width * k); t.height = Math.max(1, Math.round(Math.min(c.height, c.width * 1.6) * k));
  t.getContext('2d').drawImage(c, 0, 0, c.width, Math.min(c.height, c.width * 1.6), 0, 0, t.width, t.height);
  const thumb = t.toDataURL('image/png'), a = favLoad();
  if(a.some(f => f.thumb === thumb)){ fotiAsk('★ Already a favorite', 'This exact sticker is already in your favorites.', [['OK']]); return; }   /* Dec 9: no duplicates */
  let photo = null;   /* Dec 9: keep the modded sticker (photo + position + angle), not only the icon */
  if(tab === 'p3Sticker' && $('stkUsePhoto').checked && stkBase){ const k2 = Math.min(1, 600 / Math.max(stkBase.width, stkBase.height)), pc = document.createElement('canvas'); pc.width = Math.round(stkBase.width * k2); pc.height = Math.round(stkBase.height * k2); pc.getContext('2d').drawImage(stkBase, 0, 0, pc.width, pc.height); photo = pc.toDataURL('image/jpeg', .82); }
  a.unshift({tab, mode: stkMode, set: stkSet, icon: stkIcon, mix: stkMix ? stkMixSeed : 0, v, photo, thumb, t: Date.now()});
  if(favSave(a.slice(0, 60))){ log('★ Saved to favorites.', 'ok'); $('btnFavAdd').textContent = '★ Saved'; setTimeout(() => { $('btnFavAdd').textContent = '☆ Add to favorites'; }, 1200); }
}
function favRender(){
  const g = $('favGrid'), a = favLoad(); g.innerHTML = '';
  $('favEmpty').hidden = a.length > 0;
  a.forEach((f, i) => {
    const d = document.createElement('div'); d.className = 'fav-item';
    const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.title = 'Use this one';
    const im = new Image(); im.src = f.thumb; im.alt = ''; b.appendChild(im);
    const x = document.createElement('button'); x.type = 'button'; x.className = 'fav-x'; x.dataset.del = i; x.textContent = '✕'; x.title = 'Remove';
    d.appendChild(b); d.appendChild(x); g.appendChild(d);
  });
}
function zineShowTab(tab, mode){
  activeZineSubTab = tab;
  if(mode){ stkMode = mode; if(mode === 'icons' && +$('stkN').value > 4) $('stkN').value = 1; if(mode === 'useful' && +$('stkN').value < 3) $('stkN').value = 6; }
  $('p3Tabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab && (!b.dataset.mode || b.dataset.mode === stkMode)));
  $('stkSets').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.set === stkSet));
  if(tab === 'p3Sticker') stkSync();
  ['p3Type', 'p3Cipher', 'p3Sticker', 'p3Fav'].forEach(id => $(id).hidden = (id !== tab));
  $('favBar').hidden = tab === 'p3Fav';
  if(tab === 'p3Sticker' && $('stkIcons').dataset.set !== stkSet){ if(!stkMix && !stkSetKeys().includes(stkIcon)) stkIcon = stkSetKeys()[0]; stkRenderPicker(); }
  if(tab === 'p3Fav') favRender(); else updateZineLivePreview();
}
$('favGrid').addEventListener('click', e => {
  const a = favLoad(), del = e.target.closest('[data-del]');
  if(del){ a.splice(+del.dataset.del, 1); favSave(a); favRender(); return; }
  const b = e.target.closest('button[data-i]'); if(!b) return;
  const f = a[+b.dataset.i]; if(!f) return;
  Object.keys(f.v || {}).forEach(id => { const e2 = $(id); if(!e2) return; if(e2.type === 'checkbox') e2.checked = !!f.v[id]; else e2.value = f.v[id]; });
  if(f.photo){ const im = new Image(); im.onload = () => { const pc = document.createElement('canvas'); pc.width = im.width; pc.height = im.height; pc.getContext('2d').drawImage(im, 0, 0); stkBase = pc; stkKeepBase = true; updateZineLivePreview(); }; im.src = f.photo; }
  if(f.tab === 'p3Sticker'){ stkMode = 'icons'; if(f.v && ['sticker', 'sheet'].includes(f.v.stkKind)){ f.v.stkN = f.v.stkKind === 'sticker' ? 1 : f.v.stkN; delete f.v.stkKind; } stkSet = f.set || 'cute'; stkIcon = f.icon; stkMix = !!f.mix; stkMixSeed = f.mix || 1; $('stkIcons').dataset.set = ''; }
  zineShowTab(f.tab, f.tab === 'p3Sticker' ? stkMode : null);
});
$('btnFavAdd').addEventListener('click', favAdd);
stkRenderPicker();

function updateZineLivePreview(force){
  /* V1.8.3: only when Sticker / Optical is open or already on the stage. The icon library loads its drawings in the
     background and its onload used to put a sticker on the stage (owner: every session started with an arrow sticker). */
  const isOpen = id => { const c = $(id); return !!(c && c.classList.contains('open')); };
  if(!force && !isOpen('tabZineCard') && !isOpen('tabOpticCard') && !(src && /^(zine|optic)$/.test(src.mod || ''))) return;
  clearInterval(wiggleTimer);
  stkRememberPhoto(); stkSync();
  let c, long = false;
  if(activeZineSubTab === 'p3Sticker') c = buildStickerCanvas();
  else if(activeZineSubTab === 'p3Type') c = buildLabelCanvas();
  else if(activeZineSubTab === 'p3Cipher') c = buildCipherSlipCanvas();
  else { c = buildOpticArtCanvas(); long = opticLenCm() > 0; }

  sidewaysBanner = false; 
  if(stream) stopCam();
  src = {el: c, w: c.width, h: c.height, opticLong: long, mod: (long || activeZineSubTab === 'p3Optic') ? 'optic' : 'zine'};
  rot = 0;
  draw();
  if(long) $('info').textContent = 'Optical strip · '+opticLenCm()+' cm · press Print to stream it continuously';
}

[
  'lblText','lblFont','lblStyle','lblAlign','lblDir','lblSize','lblH','lblCols','lblRows',
  'cipherInput','cipherStyle',
  'opticPattern','opticOverlayText','opticTextMode','opticTextStyle','opticTextBlend',
  'opticTextX','opticTextY','opticTextZoom',
  'opticFreq','opticFreq2','opticOffX','opticOffY','opticTwist','opticWarp',
  'opticPinch','opticFolds','opticPhase','opticPoster','opticLenCm','opticFit',
  'stkUsePhoto','stkX','stkY','stkPSize','stkRot'
].forEach(id => {
  $(id).addEventListener('input', updateZineLivePreview);
  $(id).addEventListener('change', updateZineLivePreview);
});

/* ---------- Event Wiring ---------- */
$('btnLive').addEventListener('click', () => stream && !slitActive ? stopCam() : startCam(false, false));
$('btnSelfie').addEventListener('click', toggleSelfie);
$('btnShot').addEventListener('click', shot);
$('btnFlipLive').addEventListener('click', () => $('btnSelfie').click());
function capPanel(which){
  ['scan', 'booth'].forEach(k => { const open = k === which && $(k + 'Panel').hidden; $(k + 'Panel').hidden = !open; $(k === 'scan' ? 'btnScanMenu' : 'btnBoothMenu').classList.toggle('active', open); });
}
$('btnScanMenu').addEventListener('click', () => capPanel('scan'));
$('btnBoothMenu').addEventListener('click', () => capPanel('booth'));
/* V1.7.3: while Live is on, the big Print button becomes TAKE PHOTO (btnShot stays hidden by CSS; its hidden flag = live state) */
const PRINT_HTML = $('btnPrint').innerHTML;
function liveShutterSync(){
  const live = !$('btnShot').hidden, b = $('btnPrint');
  document.body.classList.toggle('live-on', live); try{ liveFxSync(); }catch(_){}
  b.classList.toggle('live-shot', live);
  b.innerHTML = live ? '<span class="star-edge">●</span><span>Take photo</span><span class="star-edge">●</span>' : PRINT_HTML;
  if(live) b.disabled = false; else updPrint();
}
new MutationObserver(liveShutterSync).observe($('btnShot'), {attributes: true, attributeFilter: ['hidden']});
$('btnPrint').addEventListener('click', e => { if(window.VID && VID.on) return; if(!$('btnShot').hidden){ e.stopImmediatePropagation(); shot(); } }, true);   /* V1.8.4: Video mode records instead */
$('btnBooth').addEventListener('click', runPhotoBooth);
$('stripChoiceBar').addEventListener('click', e => {
  const btn = e.target.closest('button[data-strips]');
  if(!btn) return;
  selectedStrips = +btn.dataset.strips || 1;
  activeStripIdx = 0; currentZoom = 100; cropCx = cropCy = 0.5;
  $('stripChoiceBar').querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
  schedule();
  scrollToStage();
});
$('posterScaleMode').addEventListener('change', schedule);
/* V1.7.3 Look & Frame tabs. Strip cuts only while its tab is open; leaving it keeps the settings for next time. */
let stripSaved = {n: 1, gap: false, act: 0};
function stripSuspend(){ if(stripSaved) return; stripSaved = {n: selectedStrips, gap: posterGap, act: activeStripIdx}; selectedStrips = 1; posterGap = false; activeStripIdx = 0; }
function stripResume(){ if(!stripSaved) return; selectedStrips = stripSaved.n; posterGap = stripSaved.gap; activeStripIdx = stripSaved.act; stripSaved = null; }
function stripCardSync(){ const on = !$('tabStripBody').hidden; if(on) stripResume(); else stripSuspend(); $('dotStrip').classList.toggle('on', on && (selectedStrips > 1 || posterGap)); schedule(); }
function lfStripRestore(){ if(selectedStrips > 1 || posterGap){ stripSaved = null; const c = $('tabStripCard'); if($('tabStripBody').hidden) c.querySelector('.tab-toggle').click(); } }
function asciiSync(){ if($('asciiTextRow')) $('asciiTextRow').hidden = $('asciiSet').value !== 'words'; $('frameThickV').textContent = $('frameThick').value; $('asciiOpts').hidden = $('mode').value !== 'ascii'; $('asciiSizeV').textContent = $('asciiSize').value; $('asciiGapV').textContent = $('asciiGap').value; $('frameSizeV').textContent = $('frameSize').value; }
['asciiSize', 'asciiGap', 'asciiText', 'frameSize', 'frameFont', 'frameAlign', 'frameThick', 'framePos'].forEach(id => { $(id).addEventListener('input', () => { asciiSync(); schedule(); }); $(id).addEventListener('change', () => { asciiSync(); schedule(); }); });
$('mode').addEventListener('change', asciiSync); $('asciiSet').addEventListener('change', () => { asciiSync(); schedule(); }); asciiSync();
$('posterRes').addEventListener('change', schedule);
$('btnPosterGap').addEventListener('click', () => {
  posterGap = !posterGap;
  $('btnPosterGap').textContent = '▯ Gap: ' + (posterGap ? 'ON (skip 4 mm/joint)' : 'OFF');
  $('btnPosterGap').classList.toggle('active', posterGap);
  schedule();
});
$('btnCam').addEventListener('click', () => $('fCam').click());
$('btnLib').addEventListener('click', () => $('fLib').click());
/* V1.7.3 Dec 8: on a 3D card, rotate / mirror act on the two eye pictures inside, so the card stays horizontal and the 3D never breaks */
function stereoEyeOp(op){
  if(!(src && src.stereoCard && stereoL && stereoR)) return false;
  const tf = c => { const o = document.createElement('canvas'), r = op === 'rot'; o.width = r ? c.height : c.width; o.height = r ? c.width : c.height; const x = o.getContext('2d');
    if(r){ x.translate(o.width, 0); x.rotate(Math.PI / 2); } else { x.translate(o.width, 0); x.scale(-1, 1); } x.drawImage(c, 0, 0); return o; };
  const L = tf(stereoL), Rr = tf(stereoR); if(op === 'flip'){ stereoL = Rr; stereoR = L; } else { stereoL = L; stereoR = Rr; }
  drawThumb('cvStereoL', stereoL); drawThumb('cvStereoR', stereoR); autoAlignAndComposeStereo(true);
  log(op === 'rot' ? '3D: both eye pictures turned (for photos taken with the phone sideways); the card stays horizontal. If the 3D looks wrong, turn again.' : '3D: mirrored and eyes swapped, the depth stays right.', 'ok'); return true;
}
$('btnRot').addEventListener('click', () => { if(stereoEyeOp('rot')) return; rot = (rot + 1) % 4; schedule(); });
$('btnRotPoster').addEventListener('click', () => { rot = (rot + 1) % 4; schedule(); });
$('btnFlip').addEventListener('click', () => { if(stereoEyeOp('flip')) return; mirror = !mirror; schedule(); });
$('stEyeShape').addEventListener('change', () => { if(stereoL && stereoR && src && src.mod === 'stereo') autoAlignAndComposeStereo(!lastAlign); });
['fCam','fLib'].forEach(id => $(id).addEventListener('change', e => { loadFile(e.target.files[0]); e.target.value = ''; }));
['mode','frame','stampOpt','br','ct','gm','th','sf','invert'].forEach(id => $(id).addEventListener('input', schedule));
['lkSharp','lkShadow','lkHigh','lkVig'].forEach(id => $(id).addEventListener('input', () => { $(id + 'V').textContent = $(id).value; schedule(); }));
$('caption').addEventListener('input', schedule);
['mode','br','ct','gm','th','invert'].forEach(id => { $(id).addEventListener('input', refreshLookBadge); $(id).addEventListener('change', refreshLookBadge); });
blank(); applyLook('portrait');

/* ---------- Camera Roll: every item is a full snapshot (source image + all settings + module inputs) ---------- */
const historyQueue = [];
const ROLL_MAX = 30;
const FORM_SKIP = new Set(['cloudPass','cloudUser','cloudRecovery','acctPass','acctName','kLockPass','delPass','delWord','searchQ',   /* V1.8.3 review: never store passwords */
  'prefHelp','bleAll','bleDry','panoRes','wsel','hexin','printerModel','crcv','rq3','rq4','bits','preset','chunk','delay','autoDisc','poll','feed','rot180',
  'heatBudget','heatSafe','scanSecs','scanDir','boothCount','boothDelay','weirdSweepDir','weirdPrint','weirdStep','weirdScanSpeed','weirdLineMs',
  'rngGhostOp','zoomSlider','panX','panY','panoLineMs','panoRest','panoRestEvery','weirdReverse']);
const MOD_LABEL = {fresco:'Mural', stereo:'3D', dexp:'Double exp', zine:'Zine', optic:'Optic', weird:'Endless', beta:'Made', scan:'Scan', booth:'Booth', collage:'Decoupage', pixel:'Pixel art', zine8:'Zine', 'zine-page':'Zine page', mirror:'Funny mirror', blend:'Face blend', artlib:'Art library'};
function collectForm(){
  const o = {};
  document.querySelectorAll('input[id],select[id],textarea[id]').forEach(el => {
    if(el.type === 'file' || el.type === 'password' || FORM_SKIP.has(el.id)) return;
    o[el.id] = el.type === 'checkbox' ? el.checked : el.value;
  });
  return o;
}
function applyForm(o){
  for(const id in o){
    const el = $(id); if(!el || el.type === 'file') continue;
    if(el.type === 'checkbox') el.checked = !!o[id]; else el.value = o[id];
  }
}
function makeThumb(){
  const vw = view.width || 1, vh = view.height || 1, sc = Math.min(192 / vw, 152 / vh, 1);
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(vw * sc)); c.height = Math.max(1, Math.round(vh * sc));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(view, 0, 0, c.width, c.height);
  return c;
}
function snapshotState(){
  if(!last) return null;
  const it = {
    t: Date.now(), ts: new Date().toTimeString().slice(0, 5), form: collectForm(),
    st: {rot, mirror, zoom: currentZoom, cx: cropCx, cy: cropCy, cvw: canvasW, cvh: canvasH, side: sidewaysBanner, strips: selectedStrips, active: activeStripIdx,
         gap: posterGap, look: currentLookKey, custom: lookCustom, zine: activeZineSubTab},
    w: last.w, h: last.h, kind: 'bitmap', src: null, frames: null, mods: null, mono: null, thumb: makeThumb()
  };
  const m = src && src.mod;
  if(src && m === 'fresco' && panoFrames.length){ it.kind = 'fresco'; it.frames = panoFrames.slice(); if(it.st) it.st.fo = panoFrames.map(f => [f._ax || 0, f._cx || 0]); }
  else if(src){ it.kind = 'image'; it.src = src; }
  else it.mono = new Uint8Array(last.mono);
  if(m === 'stereo' || m === 'para'){ if(stereoL && stereoR) it.mods = {stereoL, stereoR}; }
  if(m === 'dexp'){ if(dexpA && dexpB) it.mods = {dexpA, dexpB}; }
  if(m === 'blend' && window.__blend){ const fs = window.__blend.FB.slots; if(fs.A && fs.B) it.mods = {fbA: fs.A.c, fbB: fs.B.c}; }
  it.label = (MOD_LABEL[m] || 'Photo') + (selectedStrips > 1 ? ' ×' + selectedStrips : ''); it.autoTags = rollAutoTags(it);
  return it;
}
function saveToHistory(img, auto){
  if(!auto && window.z8IsOpen && window.z8IsOpen() && window.z8SheetCanvas){   /* V1.7.3 Dec 8: Zine Maker open = the whole zine goes to the roll */
    const sh = window.z8SheetCanvas(), th = document.createElement('canvas'), k = Math.min(192 / sh.width, 152 / sh.height); th.width = Math.round(sh.width * k); th.height = Math.round(sh.height * k); th.getContext('2d').drawImage(sh, 0, 0, th.width, th.height);
    historyQueue.unshift({t: Date.now(), ts: new Date().toTimeString().slice(0, 5), form: collectForm(), st: {rot: 0, mirror: false, zoom: 100, cx: .5, cy: .5, cvw: 1, cvh: 1, side: false, strips: 1, active: 0, gap: false, look: currentLookKey, custom: lookCustom, zine: activeZineSubTab},
      w: sh.width, h: sh.height, kind: 'image', src: {el: sh, w: sh.width, h: sh.height, mod: 'zine8'}, frames: null, mods: null, mono: null, thumb: th, label: 'Zine · 8 pages'});
    while(historyQueue.length > ROLL_MAX) historyQueue.pop(); renderHistory(); log('📖 The whole zine (folding sheet) is in the Camera Roll.', 'ok'); return;
  }
  const it = snapshotState(); if(!it) return;
  const top = historyQueue[0];
  if(auto && top && top.src && top.src === it.src && JSON.stringify(top.form) === JSON.stringify(it.form) && JSON.stringify(top.st) === JSON.stringify(it.st)) return;
  historyQueue.unshift(it);
  while(historyQueue.length > ROLL_MAX) historyQueue.pop();
  renderHistory();
}

async function loadRollItem(it){
  if(stream || slitActive) stopCam();
  clearInterval(wiggleTimer); wiggleTimer = null; clearTimeout(stitchTimer);
  if(it.kind === 'bitmap'){
    src = null; last = {mono: new Uint8Array(it.mono), w: it.w, h: it.h};
    renderBitmapToView(last, 'Roll ' + it.ts, false); scrollToStage(); return;
  }
  applyForm(it.form);
  const st = it.st;
  if(it.mods){
    if(it.mods.stereoL){ stereoL = it.mods.stereoL; stereoR = it.mods.stereoR; $('slotL').classList.add('loaded'); $('slotR').classList.add('loaded'); drawThumb('cvStereoL', stereoL); drawThumb('cvStereoR', stereoR); }
    if(it.mods.fbA && window.__blend){ if(modsOff.includes('tabBlendCard')) log('This picture was made with Face Blend: add it in the Mod Store to edit faces A and B again.', 'warn'); else window.__blend.restore(it.mods.fbA, it.mods.fbB); }
    if(it.mods.dexpA){ dexpA = it.mods.dexpA; dexpB = it.mods.dexpB; $('slotDexpA').classList.add('loaded'); $('slotDexpB').classList.add('loaded'); drawThumbContain('cvDexpA', dexpA); drawThumbContain('cvDexpB', dexpB); }
  }
  if(it.kind === 'fresco'){ panoFrames = it.frames.slice(); (st.fo || []).forEach((o, i) => { if(panoFrames[i]){ panoFrames[i]._ax = o[0]; panoFrames[i]._cx = o[1]; } }); renderPanoFrames(); stitchPanorama(false, true); }
  else { src = it.src; }
  rot = st.rot; mirror = !!st.mirror; sidewaysBanner = !!st.side;
  selectedStrips = st.strips || 1; activeStripIdx = st.active || 0;
  posterGap = !!st.gap; stripSaved = {n: 1, gap: false, act: 0}; lfStripRestore();
  $('btnPosterGap').textContent = '▯ Gap: ' + (posterGap ? 'ON (skip 4 mm/joint)' : 'OFF'); $('btnPosterGap').classList.toggle('active', posterGap);
  $('stripChoiceBar').querySelectorAll('button').forEach(b => b.classList.toggle('active', +b.dataset.strips === selectedStrips));
  currentZoom = st.zoom || 100; cropCx = st.cx == null ? .5 : st.cx; cropCy = st.cy == null ? .5 : st.cy;
  canvasW = st.cvw || 1; canvasH = st.cvh || 1;
  currentLookKey = st.look || 'portrait'; lookCustom = !!st.custom; setLookUI();
  if(st.zine){
    activeZineSubTab = st.zine === 'p3Fav' ? 'p3Sticker' : st.zine;
    if(activeZineSubTab !== 'p3Optic'){
      $('p3Tabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === activeZineSubTab && (!b.dataset.set || b.dataset.set === stkSet)));
      ['p3Type','p3Cipher','p3Sticker','p3Fav'].forEach(id => $(id).hidden = (id !== activeZineSubTab));
    }
  }
  opticParams(); $('inv').textContent = $('inten').value; $('cpv').textContent = $('coolPause').value + 's';
  lastSrcRef = src;
  draw();
  scrollToStage();
  log('Roll item restored with all its settings ('+it.label+')','ok');
}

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

/* ====================== V1.7.3 (Dec 8): Camera Roll — tags, cloud, "only on this device" warning, send to Zine Maker ====================== */
const ROLL_TAG = {blend: 'face blend', artlib: 'art library', dexp: 'double exposure', stereo: 'stereoscopic', fresco: 'mural', 'zine-page': 'zines', zine8: 'zines', pixel: 'pixel art', booth: 'strips', scan: 'scanline', weird: 'endless', collage: 'decoupage', optic: 'optical',
  sticker: 'sticker sheets', receipt: 'receipts', smear: 'time smear', ascii: 'ascii', sketch: 'sketches', haiku: 'haiku', morph: 'morph', doodle: 'doodles', mirror: 'funny mirror'};
function rollAutoTags(it){ const m = it.src && it.src.mod, t = []; if(m === 'beta' && it.src.bm) t.push(ROLL_TAG[it.src.bm] || it.src.bm); else if(m && ROLL_TAG[m]) t.push(ROLL_TAG[m]); else if(it.kind === 'fresco') t.push('mural'); else t.push('photos'); return t; }
function rollTags(it){ return [...new Set([...(it.autoTags || rollAutoTags(it)), ...(it.tags || [])])]; }
let rollFilter = 'all', rollShowCloud = false;
function rollItemCanvas(it){
  if(it.kind === 'image' && it.src && it.src.el){ const [w, h] = dim(it.src.el), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(it.src.el, 0, 0); return c; }
  if(it.kind === 'bitmap'){ const c = document.createElement('canvas'); c.width = it.w; c.height = it.h; const x = c.getContext('2d'), id = x.createImageData(it.w, it.h); for(let i = 0; i < it.mono.length; i++){ const v = it.mono[i] ? 0 : 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; } x.putImageData(id, 0, 0); return c; }
  if(it.kind === 'fresco' && it.frames && it.frames[0]) return it.frames[0];
  return it.thumb;
}
/* V1.8.5 FREE CLOUD SD (owner 2026-12-15): the Roll on the phone keeps the HD picture; the cloud keeps a small copy
   (longest side 1024 px, WebP, or JPEG where WebP cannot be made, e.g. Safari) of the SOURCE picture + a small .json with its settings,
   so it can be brought back and re-edited. 10 MB per person (server policy fotitas_v185_free_cloud_sd). HD cloud + more space = paid plan (ROADMAP). */
const CLOUD_SD_PX = 1024;
async function cloudSdBlob(cv){
  const w0 = cv.width || cv.naturalWidth, h0 = cv.height || cv.naturalHeight, k = Math.min(1, CLOUD_SD_PX / Math.max(w0, h0, 1));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, c.width, c.height);
  let b = await new Promise(r => c.toBlob(r, 'image/webp', .82)); if(!b || b.type !== 'image/webp') b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
  if(!b) throw new Error('could not make the image'); return b;
}
/* the printed look (black & white dots, print size) as a small PNG: what the cloud SHOWS (owner 2026-12-15: effects must be visible) */
function cloudMonoCanvas(m){ if(!m || !m.mono || !m.w || !m.h) return null; const c = document.createElement('canvas'); c.width = m.w; c.height = m.h; const x = c.getContext('2d'), id = x.createImageData(m.w, m.h), d = id.data;
  for(let i = 0; i < m.mono.length; i++){ const v = m.mono[i] ? 0 : 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } x.putImageData(id, 0, 0); return c; }
/* one cloud picture = <name>.png (the look, shown) + <name>.src.webp|jpg (the source, SD, for re-editing) + <name>.json (settings) */
async function cloudUploadCanvas(sc, tags, settings, preview, quiet){
  if(!CLOUD.user){ if(!quiet){ log('Sign in to your FOTITAS account (👤) to use your cloud.', 'err'); acctShow(); } return null; }
  const sd = await cloudSdBlob(sc), ext = sd.type === 'image/webp' ? '.webp' : '.jpg';
  const look = preview ? await new Promise(r => preview.toBlob(r, 'image/png')) : null;
  const sb = await cloud(), base = CLOUD.user.id + '/' + Date.now().toString(36) + cloudTagSuffix(tags), path = look ? base + '.png' : base + ext;
  const meta = settings ? new Blob([JSON.stringify(Object.assign({fotitas_cloud: 1, sd: true}, settings))], {type: 'application/json'}) : null;
  const total = sd.size + (look ? look.size : 0) + (meta ? meta.size : 0);
  if(!CLOUD.admin){ const used = sbOk(await sb.rpc('cloud_used')) || 0; if(used + total > CLOUD_LIMIT){ const e = new Error('your Free Cloud SD is full (' + mb(used) + ' of 10 MB). Delete something first.'); e.full = true; throw e; } }
  if(look){ sbOk(await sb.storage.from('cloud').upload(path, look, {contentType: 'image/png', upsert: false})); sbOk(await sb.storage.from('cloud').upload(base + '.src' + ext, sd, {contentType: sd.type, upsert: true})); }
  else sbOk(await sb.storage.from('cloud').upload(path, sd, {contentType: sd.type, upsert: false}));
  if(meta){ try{ sbOk(await sb.storage.from('cloud').upload(base + '.json', meta, {contentType: 'application/json', upsert: true})); }catch(e){ if(!quiet) log('Cloud: the picture is saved, its settings could not be (' + errStr(e) + ').', 'warn'); } }
  if(!quiet) log('☁ Free Cloud SD: ' + mb(total) + ' (look + ' + (ext === '.webp' ? 'WebP' : 'JPEG') + ' source). The HD picture stays in your Roll.', 'ok');
  return path;
}
const cloudItemSettings = it => (it && it.kind === 'image' && it.form) ? {form: it.form, st: it.st, label: it.label || '', hd: [it.w || 0, it.h || 0]} : null;
async function rollToCloud(it, btn){
  try{ if(btn){ btn.disabled = true; btn.textContent = '☁ …'; } const path = await cloudUploadCanvas(rollItemCanvas(it), rollTags(it), cloudItemSettings(it), it.mono ? cloudMonoCanvas(it) : it.thumb); if(path){ it.cloud = path; log('☁ Sent to your cloud.', 'ok'); } }
  catch(e){ log('Cloud: ' + (/row-level|policy/i.test(errStr(e)) ? 'your Free Cloud is full (10 MB).' : errStr(e)), 'err'); }
  renderHistory();
}
async function rollCloudList(box){
  try{
    const sb = await cloud(), uid = CLOUD.user.id, files = (sbOk(await sb.storage.from('cloud').list(uid, {limit: 200, sortBy: {column: 'created_at', order: 'desc'}})) || []).filter(f => f.name && f.id);
    const local = new Set(historyQueue.map(i => i.cloud).filter(Boolean)), only = files.filter(f => !local.has(uid + '/' + f.name)); if(!only.length) return;
    const urls = sbOk(await sb.storage.from('cloud').createSignedUrls(only.map(f => uid + '/' + f.name), 3600)) || [];
    const h = document.createElement('p'); h.className = 'bhint'; h.style.gridColumn = '1/-1'; h.textContent = '☁ Only in your cloud (' + only.length + ')'; box.appendChild(h);
    only.forEach((f, i) => { const u = urls[i] && urls[i].signedUrl; if(!u) return; const w = document.createElement('div'); w.className = 'hitem';
      const im = document.createElement('img'); im.src = u; im.style.cssText = 'width:100%;aspect-ratio:4/3;object-fit:contain;background:#fff'; const sy = document.createElement('span'); sy.className = 'hsync'; sy.textContent = '☁'; sy.title = 'In your cloud only';
      const ld = document.createElement('button'); ld.textContent = 'Load'; ld.addEventListener('click', async () => { try{ const b = sbOk(await sb.storage.from('cloud').download(uid + '/' + f.name)); const c = await blobToCanvas(b); if(stream || slitActive) stopCam(); src = {el: c, w: c.width, h: c.height}; rot = 0; draw(); scrollToStage(); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      w.append(im, sy, ld); box.appendChild(w); });
  }catch(e){ const t = document.createElement('p'); t.className = 'bhint'; t.textContent = 'Cloud: ' + errStr(e); box.appendChild(t); }
}
/* Dec 8 evening: small in-page choice box (no browser pop-ups: they are unreliable in Bluefy) */
function rollAsk(anchor, text, choices){   /* Dec 9: a real pop-up now */
  return fotiAsk('', text, choices.map(([l, f, c]) => [l, f, c === 'cap-start' ? 'primary' : c === 'comm-report' ? 'danger' : c]));
}
function rollAskOld(anchor, text, choices){
  document.querySelectorAll('.roll-ask').forEach(e => e.remove());
  const b = document.createElement('div'); b.className = 'roll-ask'; const t = document.createElement('p'); t.textContent = text; b.appendChild(t);
  const row = document.createElement('div'); row.className = 'row';
  choices.forEach(([label, fn, cls]) => { const k = pillBtn(label, cls || ''); k.addEventListener('click', () => { b.remove(); if(fn) fn(); }); row.appendChild(k); });
  b.appendChild(row); anchor.appendChild(b); try{ b.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }catch(_){}
}
function workInProgress(){ return !!(src || last || stream || slitActive || (window.z8IsOpen && window.z8IsOpen())); }
async function rollLoadAsked(it, anchor){
  const go = async () => { viewRaw = false; try{ liveFxSync(); }catch(_){} await loadRollItem(it); viewRaw = false; try{ liveFxSync(); }catch(_){} draw && src && draw(); };
  let inRoll = false; try{ const f0 = JSON.stringify(collectForm()); inRoll = !stream && !!src && historyQueue.some(h => h.src && (h.src === src || h.src.el === src.el) && JSON.stringify(h.form) === f0); }catch(_){}
  if(!workInProgress() || inRoll){ go(); return; }   /* Dec 9: what is on stage is already in the roll = nothing to lose */
  rollAsk(anchor, 'Load this picture? What is on the stage now will be replaced (you lose the current work).', [
    ['💾 Save mine to the roll, then load', () => { try{ saveToHistory(null, false); }catch(_){} go(); }, 'cap-start'],
    ['Load without saving', go], ['Cancel', null]]);
}
function renderHistory(){
  const box = $('histList'), bar = $('rollTags'), warn = $('rollWarn');
  box.innerHTML = ''; bar.innerHTML = '';
  let signed = false; try{ signed = !!CLOUD.user; }catch(_){}
  const unsynced = historyQueue.filter(i => !i.cloud).length;
  warn.hidden = !historyQueue.length || (signed && !unsynced);
  $('rollWarnTxt').textContent = '⚠ ' + (unsynced === historyQueue.length ? 'ONLY stored on this device.' : unsynced + ' of ' + historyQueue.length + ' only on this device.');
  $('rollCloudRow').hidden = false; $('rollCloudOn').checked = rollShowCloud && signed;
  if(!historyQueue.length && !(rollShowCloud && signed)){
    box.innerHTML = '<span style="color:var(--mut);font-size:12px">Saved or printed images appear here with ALL their settings. Tap Load to get one back exactly as it was.</span>';
    return;
  }
  const all = [...new Set(historyQueue.flatMap(rollTags))].sort();
  if(all.length){ ['all', ...all].forEach(t => { const b = pillBtn(t === 'all' ? 'All' : t); b.classList.toggle('active', rollFilter === t); b.addEventListener('click', () => { rollFilter = t; renderHistory(); }); bar.appendChild(b); }); }
  if(rollFilter !== 'all' && !all.includes(rollFilter)) rollFilter = 'all';
  historyQueue.filter(it => rollFilter === 'all' || rollTags(it).includes(rollFilter)).forEach(it => {
    const wrap = document.createElement('div'); wrap.className = 'hitem';
    const cv = document.createElement('canvas'); cv.width = it.thumb.width; cv.height = it.thumb.height;
    cv.getContext('2d').drawImage(it.thumb, 0, 0);
    const sy = document.createElement('span'); sy.className = 'hsync'; sy.textContent = it.cloud ? '☁✓' : '📱'; sy.title = it.cloud ? 'Also in your cloud' : 'Only on this device';
    const hk = document.createElement('div'); hk.className = 'hk'; hk.textContent = it.label + ' · ' + it.ts;
    const tg = document.createElement('div'); tg.className = 'htags'; tg.textContent = rollTags(it).map(t => '#' + t.replace(/ /g, '')).join(' ');
    const bt = document.createElement('div'); bt.className = 'hbtns';
    const btn = document.createElement('button'); btn.textContent = 'Load'; btn.addEventListener('click', () => rollLoadAsked(it, wrap)); bt.appendChild(btn);
    if(it.video && typeof vidPlay === 'function'){ const pv = document.createElement('button'); pv.textContent = '▶ Play'; pv.title = 'Play the video'; pv.addEventListener('click', () => vidPlay(it.video)); bt.prepend(pv); }   /* V1.8.4 videos in the Roll */
    if(signed && typeof youStar === 'function'){ const gb = document.createElement('button'); gb.textContent = '☆'; gb.title = 'Share it and put it in the gallery on your public profile'; armed(gb, 'Public?', () => youStar(rollItemCanvas(it), rollTags(it), gb)); bt.appendChild(gb); }
    if(signed && !it.cloud){ const cb = document.createElement('button'); cb.textContent = '☁ Send'; cb.title = 'Send to your cloud'; cb.addEventListener('click', () => rollToCloud(it, cb)); bt.appendChild(cb); }
    if(typeof panoOpen === 'function' && panoOpen()){ const mb = document.createElement('button'); mb.textContent = '🧩 To mural'; mb.title = 'Add as the next Mural frame';
      mb.addEventListener('click', () => { const c = rollItemCanvas(it); if(c && addPanoCanvas(c)) log('Mural frame #'+panoFrames.length+' from the roll', 'ok'); }); bt.appendChild(mb); }
    if(window.z8IsOpen && window.z8IsOpen() && window.z8Cook){ const zb = document.createElement('button'); zb.textContent = '📖 To zine'; zb.title = 'Send to the Zine Maker page';
      zb.addEventListener('click', () => rollAsk(wrap, 'Send which version to the zine page?', [
        ['✨ Edited (final print look)', async () => { if(src){ saveToHistory(null, true); log('Your current work was saved to the roll first.', 'ok'); } await loadRollItem(it); viewRaw = false; await new Promise(r => setTimeout(r, 400)); const c = (typeof cookCanvas === 'function' && cookCanvas()) || rollItemCanvas(it); window.z8Cook(c); }, 'cap-start'],
        ['Raw photo', () => window.z8Cook(rollItemCanvas(it))], ['Cancel', null]]));
      bt.appendChild(zb); }
    const x = document.createElement('button'); x.className = 'hx'; x.textContent = '✕'; x.title = 'Remove from the roll';
    x.addEventListener('click', () => rollAsk(wrap, 'Delete this picture from the roll?' + (it.cloud ? ' (the cloud copy stays)' : ' It is only on this device: it will be gone.'), [['🗑 Delete', () => { const k = historyQueue.indexOf(it); if(k >= 0) historyQueue.splice(k, 1); renderHistory(); }, 'comm-report'], ['Keep', null]]));
    wrap.append(cv, sy, hk, tg, bt, x); box.appendChild(wrap);
  });
  if(rollShowCloud && signed) rollCloudList(box);
}
$('btnClearHist').addEventListener('click', () => fotiAsk('Delete the whole roll?', 'Every picture only on this device will be gone.', [['🗑 Delete all', () => { historyQueue.length = 0; renderHistory(); }, 'danger'], ['Cancel']]));
$('rollWarnQ').addEventListener('click', () => { $('rollWarnMore').hidden = !$('rollWarnMore').hidden; });
$('rollCloudOn').addEventListener('change', () => { let ok = false; try{ ok = !!CLOUD.user; }catch(_){} if($('rollCloudOn').checked && !ok){ $('rollCloudOn').checked = false; log('Sign in to your FOTITAS account (👤) to see your cloud pictures here.', 'warn'); acctShow(); return; } rollShowCloud = $('rollCloudOn').checked; renderHistory(); });

/* ---- Roll file (.fotitas): JSON with the source images inside, so it can be exported and imported on any device ---- */
function encodeEl(el, w, h, maxSide){
  const sc = Math.min(1, Math.max(maxSide / Math.max(w, h), Math.sqrt(9e6 / (w * h))));   /* long thin images (Endless Weird) keep their detail */
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(el, 0, 0, c.width, c.height);
  return c.width * c.height <= 1.6e6 ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
}
function packMono(m){
  const b = new Uint8Array((m.length + 7) >> 3);
  for(let i = 0; i < m.length; i++) if(m[i]) b[i >> 3] |= 0x80 >> (i & 7);
  let bin = ''; for(let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(bin);
}
function unpackMono(str, n){
  const bin = atob(str), m = new Uint8Array(n);
  for(let i = 0; i < n; i++) m[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  return m;
}
async function loadImgEl(url){ const im = new Image(); im.src = url; await im.decode(); return im; }
function canvasFrom(im){ const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; c.getContext('2d').drawImage(im, 0, 0); return c; }
const dim = e => [e.naturalWidth || e.width, e.naturalHeight || e.height];

async function serializeItem(it){
  const o = {t: it.t, ts: it.ts, label: it.label, form: it.form, st: it.st, kind: it.kind, w: it.w, h: it.h, tags: it.tags || [], cloud: it.cloud || null, video: it.video || null};
  if(it.kind === 'image'){ const [w, h] = dim(it.src.el); o.src = {data: encodeEl(it.src.el, w, h, 2600), opticLong: !!it.src.opticLong, mod: it.src.mod || null, bm: it.src.bm || null}; }
  else if(it.kind === 'fresco'){ o.frames = it.frames.map(f => encodeEl(f, f.width, f.height, 3000)); }
  else o.mono = packMono(it.mono);
  if(it.mods){ o.mods = {}; for(const k in it.mods){ const [w, h] = dim(it.mods[k]); o.mods[k] = encodeEl(it.mods[k], w, h, 1600); } }
  o.thumb = it.thumb.toDataURL('image/png');
  return o;
}
async function deserializeItem(o){
  const it = {t: o.t || Date.now(), ts: o.ts || '', label: o.label || 'Photo', form: o.form || {}, st: o.st || {}, kind: o.kind, w: o.w, h: o.h, src: null, frames: null, mods: null, mono: null, thumb: null, tags: Array.isArray(o.tags) ? o.tags : [], cloud: o.cloud || null, video: o.video || null};
  if(o.kind === 'image'){ const im = await loadImgEl(o.src.data); it.src = {el: im, w: im.naturalWidth, h: im.naturalHeight}; if(o.src.opticLong) it.src.opticLong = true; if(o.src.mod) it.src.mod = o.src.mod; if(o.src.bm) it.src.bm = o.src.bm; }
  else if(o.kind === 'fresco'){ it.frames = []; for(const d of o.frames) it.frames.push(canvasFrom(await loadImgEl(d))); }
  else if(o.kind === 'bitmap'){ it.mono = unpackMono(o.mono, o.w * o.h); }
  else return null;
  if(o.mods){ it.mods = {}; for(const k in o.mods) it.mods[k] = canvasFrom(await loadImgEl(o.mods[k])); }
  it.thumb = o.thumb ? canvasFrom(await loadImgEl(o.thumb)) : document.createElement('canvas');
  return it;
}
async function exportRoll(){
  if(!historyQueue.length){ log('The roll is empty, nothing to export.', 'err'); return; }
  try{
    const parts = ['{"magic":"FOTITAS-ROLL","version":1,"app":"FOTITAS V1.7.3 BETA","created":' + JSON.stringify(new Date().toISOString()) + ',"items":['];
    for(let i = 0; i < historyQueue.length; i++){
      $('info').textContent = 'Exporting roll ' + (i + 1) + ' / ' + historyQueue.length + '…';
      parts.push((i ? ',' : '') + JSON.stringify(await serializeItem(historyQueue[i])));
      await sleep(0);
    }
    parts.push(']}');
    const blob = new Blob(parts, {type: 'application/octet-stream'});
    const d = new Date(), p2 = n => String(n).padStart(2, '0');
    const fname = `fotitas-roll-${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}.fotitas`;
    const file = new File([blob], fname, {type: 'application/octet-stream'});
    if(isTouchDevice() && navigator.canShare && navigator.canShare({files: [file]})){   /* V1.7.3: computers just download */
      try{ await navigator.share({files: [file], title: 'FOTITAS roll'}); log('Roll exported ('+historyQueue.length+' items, '+Math.round(blob.size/1024)+' KB)','ok'); return; }
      catch(e){ if(e && e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    log('Roll exported: '+fname+' ('+historyQueue.length+' items, '+Math.round(blob.size/1024)+' KB)','ok');
  }catch(e){ log('Roll export failed: '+errStr(e),'err'); }
}
async function importRollFile(f){
  if(!f) return;
  try{
    let d; try{ d = JSON.parse(await f.text()); }catch(_){ d = null; }
    if(!d || d.magic !== 'FOTITAS-ROLL' || !Array.isArray(d.items)){ log('Import failed: this is not a FOTITAS roll file.', 'err'); return; }
    let n = 0;
    for(const o of d.items){
      if(!memAllow(MEM_ITEM_EST, 'more Roll items (' + n + ' of ' + d.items.length + ' imported)')) break;
      $('info').textContent = 'Importing roll ' + (n + 1) + ' / ' + d.items.length + '…';
      const it = await deserializeItem(o); if(it){ historyQueue.push(it); n++; }
    }
    historyQueue.sort((a, b) => b.t - a.t);
    while(historyQueue.length > ROLL_MAX) historyQueue.pop();
    renderHistory();
    $('info').textContent = n + ' roll items imported.';
    log('Imported '+n+' roll items from '+f.name,'ok');
  }catch(e){ log('Roll import failed: '+errStr(e),'err'); }
}
$('btnRollExport').addEventListener('click', exportRoll);
$('btnRollImport').addEventListener('click', () => $('fRoll').click());
$('fRoll').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; importRollFile(f); });
renderHistory();

/* ---------- Printer Drivers & Non-Reentrant Session Lock ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
function crc8(arr){ const poly = $('crcv').value === '31' ? 0x31 : 0x07; let c = 0; for(const b of arr){ c ^= b; for(let i = 0; i < 8; i++) c = (c & 0x80) ? ((c << 1) ^ poly) & 0xff : (c << 1) & 0xff; } return c; }
function pkt(cmd, payload){
  const p = Uint8Array.from(payload), n = p.length, o = new Uint8Array(8 + n);
  o.set([0x22,0x21,cmd,0x00,n & 255,n >> 8]); o.set(p,6); o[6+n] = crc8(p); o[7+n] = 0xFF; return o;
}
async function wr(ch, bytes){ await BT.write(ch, bytes); }
let waiters = [], rxCount = 0;

function onNotify(id, dv){
  rxCount++;
  if(id !== 'ae02') return;
  const b = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
  if(b.length < 8 || b[0] !== 0x22 || b[1] !== 0x21) return;
  const cmd = b[2], n = b[4] | (b[5] << 8);
  const pl = b.subarray(6, 6+n);
  log('  RX cmd 0x'+cmd.toString(16)+' payload: '+hex(pl));
  if(cmd === 0xA1 && b.length >= 14){
    const st = decodeStatus(b);
    lastTemp = st.temp; lastTempAt = Date.now();
    setBatteryPct(st.battery);
    if(st.flag || st.temp >= 60) setHeatAlert(true, st.temp >= 60 ? st.temp+'°C' : 'ERR '+st.err);
    else setHeatAlert(false);
  }
  if(cmd === 0xAA && pl.length >= 1){
    if(pl[0] === 0xfc || (pl[0] !== 0x00 && pl[0] !== 0x01)) setHeatAlert(true, 'STOP');
  }
  waiters = waiters.filter(w => { if(w.cmd === cmd){ w.res(b); return false; } return true; });
}

function waitCmd(cmd, ms){
  return new Promise(res => {
    const w = {cmd, res}; waiters.push(w);
    setTimeout(() => { if(waiters.includes(w)){ waiters = waiters.filter(x => x !== w); res(null); } }, ms);
  });
}
function packRows(mono, w, h, lsb, rows){
  const rb = w >> 3, out = new Uint8Array(rb * rows);
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++)
    if(mono[y*w+x]) out[y*rb + (x >> 3)] |= lsb ? (1 << (x & 7)) : (0x80 >> (x & 7));
  return out;
}
function decodeStatus(b){ return {state:b[6], battery:b[9], temp:b[10], flag:b[12], err:b[13]}; }

async function getStatus(){
  const c1 = catChars.ae01; if(!c1) return null;
  const w = waitCmd(0xA1, 3000), p = pkt(0xA1, [0x00]);
  log('TX ae01: '+hex(p),'tx'); await wr(c1, p);
  const r = await w;
  if(!r){ log('No status answer within 3 s','err'); return null; }
  const st = decodeStatus(r);
  lastTemp = st.temp; lastTempAt = Date.now(); heatRefresh();
  setBatteryPct(st.battery);
  if(st.flag || st.temp >= 60) setHeatAlert(true, st.temp >= 60 ? st.temp+'°C' : 'ERR '+st.err);
  else setHeatAlert(false);
  log('Status: state '+st.state+', battery '+st.battery+'%, temp '+st.temp+'°C, flag '+st.flag+(st.flag ? ', error '+st.err : ' (OK)'), st.flag ? 'err' : 'ok');
  return st;
}

const catDriver = {
  name:'MXW01', widthPx:384,
  connect, disconnect,
  async printBitmap(mono, w, h, jobId){
    if(jobId !== currentPrintJobId || !isPrintingSessionActive || streamAbort){
      log('Aborting printBitmap: cancelled or stale job','err'); return;
    }
    const c1 = catChars.ae01, c3 = catChars.ae03;
    if(!(dev && dev.gatt.connected && c1 && c3)) throw new Error('Not connected (need ae01 + ae03)');
    if(w !== 384) throw new Error('Width must be 384');
    let m = mono;
    if($('rot180').checked){ m = new Uint8Array(mono.length); for(let i = 0; i < mono.length; i++) m[i] = mono[mono.length - 1 - i]; }
    const rows = Math.max(h + (+$('feed').value | 0), 90);
    const lsb = $('bits').value === 'lsb';
    const data = packRows(m, w, h, lsb, rows);
    const ctl = async (cmd, pl) => { const p = pkt(cmd, pl); log('TX ae01: '+hex(p),'tx'); await wr(c1, p); };
    const ch = Math.max(20, +$('chunk').value | 0), dl = +$('delay').value | 0;
    log('Print start ['+jobId+']: '+w+' × '+rows+' rows, '+data.length+' bytes');
    if($('heatSafe').checked && heatTick() > 75) await heatWait(55, jobId);
    heatAdd(monoDots(m, 0, m.length));
    await ctl(0xA2, [+$('inten').value & 255]);
    await sleep(50);
    const st = await getStatus();
    if(st && (st.flag || st.temp >= 60)){
      setHeatAlert(true, st.temp >= 60 ? st.temp+'°C' : 'ERR '+st.err);
      throw new Error('Printer overheated / stopped: wait for cooldown');
    }
    const r3 = parseInt($('rq3').value, 16) & 255, r4 = parseInt($('rq4').value, 16) & 255;
    const ack = waitCmd(0xA9, 3000);
    await ctl(0xA9, [rows & 255, rows >> 8, r3, r4]);
    const a = await ack;
    if(!a) throw new Error('No answer to print request: power-cycle the printer');
    if(a[6] !== 0){ setHeatAlert(true, 'BUSY/HOT'); throw new Error('Print request rejected (code '+a[6]+').'); }
    log('Print request accepted','ok');
    let n = 0;
    for(let o = 0; o < data.length; o += ch, n++){
      if(jobId !== currentPrintJobId || streamAbort) break;
      await wr(c3, data.subarray(o, o + ch));
      { const fp = frescoPace(), rowMs = fp.ms ? fp.ms * (ch / 48) : 0; if(dl || rowMs) await sleep(Math.max(dl, rowMs)); }
      if(n % 150 === 0) log('  data '+Math.round(o * 100 / data.length)+'%');
    }
    log('Data sent: '+n+' writes','ok');
    const done = waitCmd(0xAA, 45000);
    await ctl(0xAD, [0x00]);
    let polling = $('poll').checked;
    (async () => { while(polling && jobId === currentPrintJobId && !streamAbort){ await sleep(3000); if(polling) await getStatus(); } })();
    const d = await done; polling = false;
    log(d ? 'Print complete (0xAA received)' : 'No complete notice within 45 s', d ? 'ok' : 'err');
    const cp = +$('coolPause').value || 0;
    if(cp > 0 && !streamAbort){ log('Cooldown pause: '+cp+'s…','ok'); await sleep(cp * 1000); }
  }
};

function testPattern(){
  const w = 384, h = 200, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,w,h); x.fillStyle = '#000';
  x.fillRect(0,0,w,6); x.fillRect(0,h-6,w,6); x.fillRect(0,0,6,h); x.fillRect(w-6,0,6,h); x.fillRect(12,12,28,28);
  x.fillRect(12, 140, w - 24, 40);
  x.font = 'bold 110px sans-serif'; x.textBaseline = 'top'; x.fillText('F', 70, 20);
  const d = x.getImageData(0,0,w,h).data, m = new Uint8Array(w*h);
  for(let i = 0; i < m.length; i++) m[i] = d[i*4] < 128 ? 1 : 0;
  return {mono:m, w, h};
}

function m02xHeader(){ return new Uint8Array([0x1B,0x40, 0x1B,0x61,0x01, 0x1F,0x11,0x02,0x04]); }
function m02xFooter(){ return new Uint8Array([0x1B,0x64,0x04, 0x1F,0x11,0x08, 0x1F,0x11,0x0E, 0x1F,0x11,0x07, 0x1F,0x11,0x09]); }
function m02xBlock(m, w, y0, rows, srcH){
  const out = new Uint8Array(8 + rows * 48);
  out.set([0x1D,0x76,0x30,0x00, 48,0, rows & 255, rows >> 8]);
  for(let y = 0; y < rows; y++){
    const sy = y0 + y;
    if(sy >= srcH) continue;
    for(let x = 0; x < 384; x++){
      if(m[sy * w + x]) out[8 + y * 48 + (x >> 3)] |= (0x80 >> (x & 7));
    }
  }
  return out;
}
function frescoPace(){ return (src && src.pano) ? {ms: +$('panoLineMs').value || 0, rest: +$('panoRest').value || 0, rows: Math.max(40, Math.round((+$('panoRestEvery').value || 3) * 80))} : {ms: 0, rest: 0, rows: 0}; }
async function restSleep(ms){ for(let t = 0; t < ms && !streamAbort; t += 250) await sleep(Math.min(250, ms - t)); }
async function m02xWrite(bytes){
  const useWoR = m02xChar.properties.writeWithoutResponse && m02xChar.writeValueWithoutResponse;
  for(let o = 0; o < bytes.length; o += 160){
    if(streamAbort) return;
    const chunk = bytes.slice(o, o + 160);
    const t0 = performance.now();
    if(useWoR) await m02xChar.writeValueWithoutResponse(chunk);
    else await m02xChar.writeValue(chunk);
    const dt = performance.now() - t0;
    if(dt > 1500) log('Printer stalled the link for '+(dt/1000).toFixed(1)+' s (buffer full or thermal pause)','err');
    await sleep(20);
  }
}
function rot180Mono(mono){ const r = new Uint8Array(mono.length); for(let i = 0; i < mono.length; i++) r[i] = mono[mono.length - 1 - i]; return r; }

/* M02X notify meanings from sgrankin/phomemo PROTOCOL.md (one M02X, fw 1.0.3). Logged only: nothing acts on them except
   the opt-in "wait for done" switch. */
let m02xDoneWaiter = null, m02xStillPrinting = false;
function m02xNote(t, v){
  const what = {0x04: 'battery? '+v+' % (answer to 1F 11 08; compare with the printer)', 0x03: v === 0xA9 ? 'TOO HOT' : v === 0xA8 ? 'temperature normal' : 'temperature flag '+v, 0x06: v === 0x88 ? 'NO PAPER' : v === 0x89 ? 'paper OK' : 'paper '+v, 0x05: v === 0x99 ? 'COVER OPEN' : v === 0x98 ? 'cover closed' : 'cover '+v, 0x0F: v === 0x0C ? 'print complete' : 'event '+v}[t];
  log('  M02X 1a '+t.toString(16).padStart(2, '0')+' '+v.toString(16).padStart(2, '0')+(what ? ' = '+what+' (meaning from sgrankin, unverified here)' : ''), 'rx');
  if(t === 0x0F && v === 0x0C && m02xDoneWaiter){ m02xDoneWaiter(); m02xDoneWaiter = null; }
  if(t === 0x0F && v === 0x0C && m02xStillPrinting){ m02xStillPrinting = false; setPrinterNote('✅ The printer says it has finished printing.'); log('M02X: printer finished printing (1A 0F 0C)', 'ok'); }
}
async function m02xEndJob(rowsSent){
  const feedRows = Math.max(0, +$('feed').value | 0);
  for(let y = 0; y < feedRows; y += 255){
    if(streamAbort) break;
    await m02xWrite(m02xBlock(new Uint8Array(0), 384, 0, Math.min(255, feedRows - y), 0));
  }
  await m02xWrite(m02xFooter());
  log('M02X: job data sent ('+rowsSent+' rows + '+feedRows+' feed). The printer may still be printing.','ok');
  m02xStillPrinting = true; setPrinterNote('🖨 All data sent. The printer is still printing…');
  if($('m02xWaitDone') && $('m02xWaitDone').checked && !streamAbort){   /* opt-in test (off by default: default bytes and timing unchanged) */
    const t0 = performance.now(), ok = await new Promise(r => { m02xDoneWaiter = () => r(true); const lim = 30000 + rowsSent * 15, iv = setInterval(() => { if(streamAbort || performance.now() - t0 > lim){ clearInterval(iv); r(false); } }, 200); });
    m02xDoneWaiter = null;
    log(ok ? 'M02X: printer said done (1A 0F 0C) after '+((performance.now() - t0) / 1000).toFixed(1)+' s' : 'M02X: no 1A 0F 0C within the timeout', ok ? 'ok' : 'err');
    if($('autoDisc') && $('autoDisc').checked){ if(!ok) await sleep(3000); disconnect(); }
    return;
  }
  if($('autoDisc') && $('autoDisc').checked && !streamAbort){
    const wait = 3000 + rowsSent * 12 + feedRows * 12;
    log('M02X: waiting '+(wait/1000).toFixed(0)+' s for the printer to finish, then disconnecting…');
    await sleep(wait);
    disconnect();
  }
}

const phomemoDriver = {
  name:'Phomemo M02X', widthPx:384,
  connect, disconnect,
  async printBitmap(mono, w, h, jobId){
    if(jobId !== currentPrintJobId || !isPrintingSessionActive || streamAbort){
      log('Aborting printBitmap: stale or cancelled job token','err'); return;
    }
    if(!(dev && dev.gatt && dev.gatt.connected && m02xChar)) throw new Error('Phomemo M02X not connected');
    if(w !== 384) throw new Error('Width must be 384');
    const m = $('rot180').checked ? rot180Mono(mono) : mono;
    const safe = $('heatSafe').checked;
    const band = safe ? 96 : 255;
    const total = monoDots(m, 0, m.length) / heatBudget() * 100;
    log('M02X print start ['+jobId+']: '+w+' × '+h+' rows · burn '+Math.round(total)+'% · '+(safe ? ' · heat-safe' : ''));
    if(safe && heatTick() > 75) await heatWait(55, jobId);
    await m02xWrite(m02xHeader());
    const fp = frescoPace(); let sinceRest = 0;
    const bandRows = fp.rest ? Math.min(band, fp.rows) : band;
    for(let y0 = 0; y0 < h; y0 += bandRows){
      if(jobId !== currentPrintJobId || streamAbort) break;
      const tb = performance.now();
      const rows = Math.min(bandRows, h - y0);
      const dots = monoDots(m, y0 * w, (y0 + rows) * w);
      if(safe){
        const room = 100 - dots / heatBudget() * 100;
        if(heatTick() > room) await heatWait(Math.max(5, room), jobId);
        if(jobId !== currentPrintJobId || streamAbort) break;
      }
      await m02xWrite(m02xBlock(m, w, y0, rows, h));
      heatAdd(dots);
      if(fp.ms){ const want = rows * fp.ms, spent = performance.now() - tb; if(spent < want) await sleep(want - spent); }
      sinceRest += rows;
      if(fp.rest && sinceRest >= fp.rows && y0 + rows < h){
        log('Mural rest (setting: Mural → rest): '+fp.rest+' s…'); $('info').textContent = 'Resting '+fp.rest+' s to cool the head…';
        await restSleep(fp.rest * 1000); sinceRest = 0;
      }
      $('info').textContent = 'Printing… '+Math.round((y0 + rows) * 100 / h)+'% · heat '+Math.round(heat.pct)+'%';
    }
    await m02xEndJob(h);
    const cp = +$('coolPause').value || 0;
    if(cp > 0 && !streamAbort){ log('Cooldown pause: '+cp+'s…','ok'); await sleep(cp * 1000); }
  }
};

/* ---------- More printer drivers (ported from MULTI 0.2). ALL UNVERIFIED on real hardware: bytes come from public
   reverse-engineering notes (docs/PRINTER-PROTOCOLS.md). M02X and MXW01 above keep their own, owner-tested code. ----------
   Each: { id, name, widthPx, find() -> characteristics or null, listen: [[svc,char]], rx(bytes), print(mono,w,h,jobId) } */
const regState = {paused: false, dryN: 0, dryB: 0};
let regWaiters = [];
const regDry = () => !!($('bleDry') && $('bleDry').checked);
const regStop = jobId => streamAbort || jobId !== currentPrintJobId;
const regInten = () => Math.min(+$('inten').value || 0, 178);   /* 70% safety cap on the 0..255 intensity */
const regRot = m => $('rot180').checked ? rot180Mono(m) : m;
function regWait(key, ms){
  if(regDry()) return Promise.resolve(new Uint8Array(16));
  return new Promise(res => {
    const w = {key, res}; regWaiters.push(w);
    setTimeout(() => { if(regWaiters.includes(w)){ regWaiters = regWaiters.filter(x => x !== w); res(null); } }, ms);
  });
}
const regFire = (key, b) => { regWaiters = regWaiters.filter(w => { if(w.key === key){ w.res(b); return false; } return true; }); };
async function regOut(ch, bytes, tag){
  if(regDry()){
    regState.dryN++; regState.dryB += bytes.length;
    if(regState.dryN <= 8) log('DRY '+(tag||'write')+' '+bytes.length+' B: '+hex(bytes.subarray(0, 32))+(bytes.length > 32 ? ' …' : ''), 'tx');
    return;
  }
  await BT.write(ch, bytes);
}
async function regChunks(ch, bytes, size, delay, tag, jobId){
  for(let o = 0; o < bytes.length; o += size){
    if(regStop(jobId)) return;
    await regOut(ch, bytes.subarray(o, Math.min(bytes.length, o + size)), tag);
    if(delay && !regDry()) await sleep(delay);
  }
}
const regChunk = () => Math.max(20, +$('chunk').value | 0);
function regDryEnd(){ if(regDry()) log('DRY total: '+regState.dryN+' writes, '+regState.dryB+' bytes (nothing was sent)', 'ok'); regState.dryN = 0; regState.dryB = 0; }
async function regBands(m, w, h, jobId, send){   /* heat-safe banding, same estimator as the M02X path */
  const safe = $('heatSafe').checked && !regDry(), band = safe ? 96 : 255;
  for(let y0 = 0; y0 < h && !regStop(jobId); y0 += band){
    const rows = Math.min(band, h - y0), dots = monoDots(m, y0 * w, (y0 + rows) * w);
    if(safe){ const room = 100 - dots / heatBudget() * 100; if(heatTick() > room) await heatWait(Math.max(5, room), jobId); if(regStop(jobId)) break; }
    await send(y0, rows); if(!regDry()) heatAdd(dots);
    $('info').textContent = 'Printing… '+Math.round((y0 + rows) * 100 / h)+'% · heat '+Math.round(heat.pct)+'%';
  }
}
function regFit(m, w, h, W){   /* downscale a 384 px image to a narrower head (box filter, then threshold) */
  if(W === w) return {m, w, h};
  const nh = Math.max(1, Math.round(h * W / w)), o = new Uint8Array(W * nh), f = w / W;
  for(let y = 0; y < nh; y++){
    const y0 = Math.floor(y * h / nh), y1 = Math.max(y0 + 1, Math.floor((y + 1) * h / nh));
    for(let x = 0; x < W; x++){
      const x0 = Math.floor(x * f), x1 = Math.max(x0 + 1, Math.floor((x + 1) * f)); let c = 0, n = 0;
      for(let yy = y0; yy < y1; yy++) for(let xx = x0; xx < x1; xx++){ c += m[yy * w + xx]; n++; }
      o[y * W + x] = c * 2 >= n ? 1 : 0;
    }
  }
  return {m: o, w: W, h: nh};
}
function regPack(m, w, y0, rows, lsb){
  const rb = w >> 3, o = new Uint8Array(rb * rows);
  for(let y = 0; y < rows; y++) for(let x = 0; x < w; x++) if(m[(y0 + y) * w + x]) o[y * rb + (x >> 3)] |= lsb ? (1 << (x & 7)) : (0x80 >> (x & 7));
  return o;
}
const crc8p7 = arr => { let c = 0; for(const b of arr){ c ^= b; for(let i = 0; i < 8; i++) c = (c & 0x80) ? ((c << 1) ^ 7) & 255 : (c << 1) & 255; } return c; };
function p51(cmd, payload){   /* Cat GB0x: 51 78 cmd 00 lenLo lenHi payload crc8 FF (CRC-8 poly 0x07 over payload) — unverified */
  const p = Uint8Array.from(payload), n = p.length, o = new Uint8Array(8 + n);
  o.set([0x51, 0x78, cmd, 0, n & 255, n >> 8]); o.set(p, 6); o[6 + n] = crc8p7(p); o[7 + n] = 0xFF; return o;
}
function nbPkt(cmd, data){    /* Niimbot: 55 55 cmd len data xor AA AA — unverified */
  const d = Uint8Array.from(data); let x = cmd ^ d.length; for(const b of d) x ^= b;
  const o = new Uint8Array(7 + d.length); o.set([0x55, 0x55, cmd, d.length]); o.set(d, 4); o[4 + d.length] = x; o[5 + d.length] = 0xAA; o[6 + d.length] = 0xAA; return o;
}
const findFF = () => getC('ff00', 'ff02') || getC(NB_SVC, NB_CHR);
const LAT_START = [0xaa, 0x55, 0x17, 0x38, 0x44, 0x5f, 0x5f, 0x5f, 0x44, 0x38, 0x2c], LAT_END = [0xaa, 0x55, 0x17, 0, 0, 0, 0, 0, 0, 0, 0x17];
const nbWidth = n => /^(B1|B21|B203|B3S|B50)/i.test(n) ? 384 : /^B18/i.test(n) ? 192 : 96;

/* ---------- V1.7.7: TiMini "tiny" family (51 78), ported from TiMini Print Community (github.com/Dejniel/TiMini-Print,
   Apache-2.0, (c) 2026 Daniel Banecki). Equal to TiMini on tests/fixtures/timini_tiny_golden.json (t20).
   SC03h prints, feed 100 (owner). Licence: vendor/timini/LICENSE + NOTICE. ---------- */
function tinyRle(line){   /* run = colour<<7 | count (max 127); an all-white line still gets one run */
  const out = [], run = (c, k) => { while(k > 127){ out.push((c << 7) | 127); k -= 127; } if(k > 0) out.push((c << 7) | k); };
  let prev = line[0], k = 1, black = prev ? 1 : 0;
  for(let i = 1; i < line.length; i++){ const p = line[i]; if(p) black = 1; if(p === prev) k++; else { run(prev, k); prev = p; k = 1; } }
  if(black || !out.length) run(prev, k);
  return out;
}
const tinyEnergy = (m, blk) => { const e = m.energy; if(!e) return 0; const b = Math.max(1, Math.min(5, blk)); return b <= 2 ? e[0] : b >= 4 ? e[2] : e[1]; };
function tinyHead(m, blk){
  const p = [p51(0xA4, [0x30 + Math.max(1, Math.min(5, blk))])], en = tinyEnergy(m, blk);
  if(en > 0) p.push(p51(0xAF, [en & 255, (en >> 8) & 255]));
  p.push(p51(0xBE, [0]), p51(0xBD, [m.speed & 255]));
  return p;
}
function tinyRow(m, mono, w, y){
  const line = mono.subarray(y * w, (y + 1) * w), wb = (w + 7) >> 3;
  if(m.enc === 'tiny_rle'){ const r = tinyRle(line); if(r.length <= wb) return p51(0xBF, r); }
  return p51(0xA2, regPack(mono, w, y, 1, m.lsb !== false));
}
function tinyTail(m){
  const p = [p51(0xBD, [0])];
  for(let i = 0; i < Math.max(0, m.ppf | 0); i++) p.push(p51(0xA1, m.dpi === 300 ? [0x48, 0] : [0x30, 0]));
  p.push(p51(0xBD, [0]), p51(0xA3, [0]));
  return p;
}
function tinyJob(m, mono, w, h, blk){   /* whole job as one byte stream (used by tests and the dry-run total) */
  const parts = tinyHead(m, blk);
  for(let y = 0; y < h; y++){ parts.push(tinyRow(m, mono, w, y)); if((y + 1) % 200 === 0) parts.push(p51(0xBD, [m.speed & 255])); }
  parts.push(...tinyTail(m));
  const out = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let o = 0; parts.forEach(b => { out.set(b, o); o += b.length; }); return out;
}

const REG = {
  /* Phomemo M110 / M120 / M220 labels: vivier/phomemo-tools bytes as quoted in public notes; head width assumed 384 */
  m110: {name: 'Phomemo M110 (unverified)', widthPx: 384, listen: [],
    find: findFF,
    async print(mono, w, h, jobId){
      const m = regRot(mono), ch = findFF(), send = b => regChunks(ch, b, 128, 20, 'ff02', jobId);
      const dens = Math.max(1, Math.min(15, Math.ceil(regInten() / 255 * 15)));
      log('M110 print start: '+w+' × '+h+' rows, density '+dens+' (unverified byte sequence)');
      await send(new Uint8Array([0x1B, 0x4E, 0x0D, 0x03, 0x1B, 0x4E, 0x04, dens, 0x1F, 0x11, 0x0A]));
      await regBands(m, w, h, jobId, (y0, rows) => send(m02xBlock(m, w, y0, rows, h)));
      await send(new Uint8Array([0x1F, 0xF0, 0x05, 0x00, 0x1F, 0xF0, 0x03, 0x00]));
    }},
  /* Cat GB01/02/03, GT01, YT01, MX05-MX10: A4 A6 AF BD BE, A2 rows (LSB), A6; AE flow control */
  gb0x: {name: 'Cat GB0x (unverified)', widthPx: 384, listen: [['ae30', 'ae02']],
    find: () => getC('ae30', 'ae01'),
    rx(b){
      if(b.length < 8 || b[0] !== 0x51 || b[1] !== 0x78) return;
      const cmd = b[2];
      if(cmd === 0xAE){ const was = regState.paused; regState.paused = b[6] === 0x10; if(was !== regState.paused) log('GB0x flow control: '+(regState.paused ? 'PAUSE (printer buffer full)' : 'resume'), 'rx'); return; }
      regFire('gb' + cmd, b);
    },
    async print(mono, w, h, jobId){
      const m = regRot(mono), c1 = getC('ae30', 'ae01'), sz = regChunk(), dl = Math.max(0, +$('delay').value | 0);
      const tx = (cmd, pl) => { const k = p51(cmd, pl); log('TX ae01: '+hex(k), 'tx'); return regChunks(c1, k, sz, dl, 'ae01', jobId); };
      const energy = Math.max(2000, Math.min(24000, Math.round(12000 * regInten() / 82)));
      log('GB0x print start: '+w+' × '+h+', energy '+energy+' (guessed scale, unverified)');
      await tx(0xA4, [0x32]); await tx(0xA6, LAT_START); await tx(0xAF, [energy & 255, energy >> 8]); await tx(0xBD, [0x23]); await tx(0xBE, [0x01]);
      const flow = async () => { let t = 0; while(regState.paused && !regStop(jobId) && t < 3000){ await sleep(20); t += 20; } };
      await regBands(m, w, h, jobId, async (y0, rows) => {
        for(let y = y0; y < y0 + rows && !regStop(jobId); y++){ await flow(); await regChunks(c1, p51(0xA2, regPack(m, w, y, 1, true)), sz, dl, 'a2 row', jobId); }
      });
      const feed = Math.max(0, +$('feed').value | 0), blank = p51(0xA2, new Uint8Array(48));
      for(let y = 0; y < feed && !regStop(jobId); y++){ await flow(); await regChunks(c1, blank, sz, dl, 'a2 blank', jobId); }
      await tx(0xA6, LAT_END);
      if(!regDry()) await sleep(300);
    }},
  /* Cat family, TiMini per-model recipe */
  tiny: {name: 'Cat TiMini recipe (unverified)', widthPx: 384, listen: [['ae30', 'ae02']],
    find: () => getC('ae30', 'ae01'),
    rx(b){ REG.gb0x.rx(b); },   /* same 51 78 AE pause/resume notify (TiMini: 5178AE0101001070FF / ...0000FF) */
    async print(mono, w, h, jobId){
      const tm = timiniMatch((dev && dev.name) || '');
      if(!timiniReady(tm)) throw new Error('No TiMini recipe for "'+((dev && dev.name) || '')+'": pick GB0x instead');
      const m = tm.m, mm = regRot(mono), c1 = getC('ae30', 'ae01'), blk = Math.max(1, Math.min(3, Math.ceil(regInten() / 255 * 5)));   /* heat cap: TiMini darkness <= 3 */
      const size = Math.max(20, m.chunk || regChunk()), dl = Math.max(m.delay | 0, +$('delay').value | 0);   /* Delay only slows */
      log('TiMini '+tm.key+' print start: '+w+' × '+h+', blackening '+blk+' → energy '+tinyEnergy(m, blk)+', speed '+m.speed+', '+m.enc+', chunks '+size+' B / '+dl+' ms (unverified)');
      const flow = async () => { let t = 0; while(regState.paused && !regStop(jobId) && t < 3000){ await sleep(20); t += 20; } };
      const send = async (parts, tag) => {
        const all = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let o = 0; parts.forEach(b => { all.set(b, o); o += b.length; });
        for(let i = 0; i < all.length && !regStop(jobId); i += size){ await flow(); await regOut(c1, all.subarray(i, Math.min(all.length, i + size)), tag); if(dl && !regDry()) await sleep(dl); }
      };
      const head = tinyHead(m, blk); head.forEach(k => log('TX ae01: '+hex(k), 'tx')); await send(head, 'head');
      await regBands(mm, w, h, jobId, async (y0, rows) => {
        const parts = [];
        for(let y = y0; y < y0 + rows; y++){ parts.push(tinyRow(m, mm, w, y)); if((y + 1) % 200 === 0) parts.push(p51(0xBD, [m.speed & 255])); }
        await send(parts, 'rows');
      });
      const fe = $('feed'), fd = fe.value === fe.defaultValue && /^SC03h/i.test(dev.name || '') ? 100 : Math.max(0, +fe.value | 0), z = new Uint8Array(w), fp = []; for(let y = 0; y < fd; y++) fp.push(tinyRow(m, z, w, 0));
      if(fd && !regStop(jobId)) await send(fp, 'feed');
      if(!regStop(jobId)) await send(tinyTail(m), 'tail');
      if(!regDry()) await sleep(300);
    }},
  /* Niimbot D11/D110/D101 (96 px), B1/B21 (384 px), B18 (192 px): command order from the NiimBlue/niimprint libraries, from notes */
  niimbot: {name: 'Niimbot (unverified)', widthPx: 96, listen: [[NB_SVC, NB_CHR]],
    find: () => getC(NB_SVC, NB_CHR),
    rx(b){
      if(b.length < 7 || b[0] !== 0x55 || b[1] !== 0x55) return;
      log('  Niimbot RX cmd 0x'+b[2].toString(16)+' data: '+hex(b.subarray(4, 4 + b[3])), 'rx'); regFire('nb', b);
    },
    async print(mono, w0, h0, jobId){
      const n = (dev && dev.name) || '', c = getC(NB_SVC, NB_CHR), f = regFit(regRot(mono), w0, h0, nbWidth(n)), {m, w, h} = f, rb = w >> 3;
      const maxDen = /^D/i.test(n) ? 3 : 5, den = Math.max(1, Math.min(maxDen, Math.ceil(regInten() / 51)));
      log('Niimbot print start: '+w+' × '+h+' rows (scaled from '+w0+' px), density '+den+' (unverified command order)');
      const nb = async (cmd, data, wait) => {
        const k = nbPkt(cmd, data), r = wait === false ? null : regWait('nb', 1200);
        if(cmd !== 0x85) log('TX 0x'+cmd.toString(16)+': '+hex(k.subarray(0, 24)), 'tx');
        await regChunks(c, k, regChunk(), 8, 'nb 0x'+cmd.toString(16), jobId);
        const a = r ? await r : null; if(r && !a && !regDry()) log('Niimbot: no reply to 0x'+cmd.toString(16), 'err'); return a;
      };
      await nb(0x21, [den]); await nb(0x23, [1]); await nb(0x01, [1]); await nb(0x03, [1]);
      await nb(0x13, [h >> 8, h & 255, w >> 8, w & 255]); await nb(0x15, [0, 1]);
      for(let y = 0; y < h && !regStop(jobId); y++){
        const d = new Uint8Array(6 + rb); d.set([y >> 8, y & 255, 0, 0, 0, 1]); d.set(regPack(m, w, y, 1, false), 6);
        await nb(0x85, d, false);
        if((y & 15) === 0) $('info').textContent = 'Printing… '+Math.round(y * 100 / h)+'%';
      }
      await nb(0xE3, [1]);
      if(!regDry()) for(let i = 0; i < 40 && !regStop(jobId); i++){
        const r = await nb(0xA3, [1]), d = r ? r.subarray(4, 4 + r[3]) : null;
        if(d && d.length >= 4 && d[2] >= 100 && d[3] >= 100) break; await sleep(400);
      }
      await nb(0xF3, [1]);
    }},
  /* Generic BLE ESC/POS receipt printers: ESC @, GS v 0 raster (1 = black, MSB first), ESC d feed */
  escpos: {name: 'ESC/POS receipt (unverified)', widthPx: 384, listen: [],
    find: () => { for(const [a, b] of ESC_PAIRS){ const c = getC(a, b); if(c) return c; } return null; },
    async print(mono, w, h, jobId){
      const m = regRot(mono), c = REG.escpos.find(), rb = w >> 3, sz = regChunk();
      log('ESC/POS print start: '+w+' × '+h+' rows (GS v 0, unverified)');
      await regChunks(c, new Uint8Array([0x1B, 0x40]), sz, 20, 'init', jobId);
      await regBands(m, w, h, jobId, async (y0, rows) => {
        const body = regPack(m, w, y0, rows, false), all = new Uint8Array(8 + body.length);
        all.set([0x1D, 0x76, 0x30, 0x00, rb & 255, rb >> 8, rows & 255, rows >> 8]); all.set(body, 8);
        await regChunks(c, all, sz, 20, 'raster', jobId); if(!regDry()) await sleep(60);
      });
      const feed = Math.max(0, Math.min(255, Math.ceil((+$('feed').value | 0) / 24) + 1));
      await regChunks(c, new Uint8Array([0x1B, 0x64, feed]), sz, 20, 'feed', jobId);
    }}
};
/* ---------- V1.7.7 drivers (ports, see docs/PRINTER-CATALOGUE-COMPARISON.md §6). NOT printed by FOTITAS yet unless
   PRINTER_MODELS says 'owner'. M02X (phomemoDriver) and MXW01 (catDriver) above are untouched (tests/t20.js). ---------- */
const modelOf = drv => (curModel && curModel.drv === drv) ? curModel : PRINTER_MODELS.find(m => m.drv === drv);
const labelMedia = () => { const v = ($('labelMedia') && $('labelMedia').value) || 'auto'; return labelOn() ? (v === 'mark' ? 'mark' : 'gap') : 'continuous'; };   /* V1.8.3: a label size always means gap (or marks); owner 50×30 test was sent as continuous and drifted */
async function regHeatGate(m, jobId){   /* one-block drivers cannot pause mid-label: wait before the job instead */
  if($('heatSafe').checked && !regDry() && heatTick() > 75) await heatWait(55, jobId);
  if(!regDry()) heatAdd(monoDots(m, 0, m.length));
}
function regResample(m, w, h, nw){   /* nearest neighbour, both axes (keeps dithering crisp) */
  const nh = Math.max(1, Math.round(h * nw / w)), o = new Uint8Array(nw * nh);
  for(let y = 0; y < nh; y++){ const sy = Math.min(h - 1, Math.floor(y * h / nh)); for(let x = 0; x < nw; x++) o[y * nw + x] = m[sy * w + Math.min(w - 1, Math.floor(x * w / nw))]; }
  return {m: o, w: nw, h: nh};
}
/* Fit the 384 px FOTITAS bitmap to a printer head. Same dpi: centre-crop (only if the cut columns are blank, as for labels
   laid out by Paper & labels) or pad, so millimetres stay true. Other dpi: resample by the dpi ratio first. Width ends on a
   multiple of 8 not wider than the head. Narrow head with ink outside: shrink (regFit). */
function fitHead(m, w, h, mdl){
  const W = Math.max(8, Math.floor(((mdl && mdl.w) || w) / 8) * 8), dpi = (mdl && mdl.dpi) || 203;
  let s = {m, w, h};
  if(Math.abs(dpi / 203 - 1) > 0.05) s = regResample(m, w, h, Math.round(w * dpi / 203));
  if(s.w === W) return s;
  if(s.w < W){ const o = new Uint8Array(W * s.h), x0 = (W - s.w) >> 1; for(let y = 0; y < s.h; y++) o.set(s.m.subarray(y * s.w, (y + 1) * s.w), y * W + x0); return {m: o, w: W, h: s.h}; }
  const x0 = (s.w - W) >> 1;
  for(let y = 0; y < s.h; y++) for(let x = 0; x < s.w; x++) if((x < x0 || x >= x0 + W) && s.m[y * s.w + x]) return regFit(s.m, s.w, s.h, W);
  const o = new Uint8Array(W * s.h); for(let y = 0; y < s.h; y++) o.set(s.m.subarray(y * s.w + x0, y * s.w + x0 + W), y * W);
  return {m: o, w: W, h: s.h};
}
const gsv0 = (rb, rows, body) => { const o = new Uint8Array(8 + body.length); o.set([0x1D, 0x76, 0x30, 0x00, rb & 255, rb >> 8, rows & 255, rows >> 8]); o.set(body, 8); return o; };
const regPause = ms => regDry() ? null : sleep(ms);
const findFF02 = () => getC('ff00', 'ff02');

/* Phomemo M110 / M120 / M220 labels. V1.7.6 sent the label in 96-row bands, one GS v 0 each: on label media each block
   becomes its own "page", which matches the owner report (a bit printed, a long gap, a bit). Now one GS v 0 for the whole
   image, as vivier/phomemo-tools, OpenTLP phomemo-m110 and Photoboot do. Media type from Advanced → Label paper. */
REG.m110 = {name: 'Phomemo M110/M120/M220 labels', widthPx: 384, listen: [],
  find: findFF02,
  async print(mono, w, h, jobId){
    const md = modelOf('m110'), f = fitHead(regRot(mono), w, h, md), ch = findFF02(), rb = f.w >> 3, media = labelMedia();
    const send = (b, tag) => regChunks(ch, b, 128, 20, tag, jobId);
    const dens = Math.max(1, Math.min(15, Math.round(regInten() / 82)));   /* V1.8.0: default 1 (owner: 5 very dark, 2 still dark); Advanced → Intensity raises it */
    const PAGE = Math.min(1200, Math.floor(65535 / rb)), pages = Math.ceil(f.h / PAGE);   /* V1.8.3: owner log 2026-12-13: 1200 rows printed, 1360 rows (65 280 B) refused at once with 1a 0b b8 and the printer dropped; blocks of ≤ 1200 rows */
    log('M110 print start: '+f.w+' × '+f.h+' rows, paper '+media+', '+(pages > 1 ? pages+' blocks of ≤ '+PAGE+' rows (the M110 refuses bigger ones, unverified for several blocks)' : 'one raster block')+', sent at ~60 rows/s (its print speed), density '+dens+' ['+md.label+']');
    if(pages > 1) log('M110: long image printed as '+pages+' pages; expect a thin seam between them', 'err');
    await regHeatGate(f.m, jobId);
    await send(Uint8Array.of(0x1B, 0x4E, 0x0D, 0x03), 'speed'); await regPause(30);
    await send(Uint8Array.of(0x1B, 0x4E, 0x04, dens), 'density'); await regPause(30);
    await send(Uint8Array.of(0x1F, 0x11, media === 'continuous' ? 0x0B : media === 'mark' ? 0x26 : 0x0A), 'media'); await regPause(30);
    /* pace: the M110 prints ~70 rows/s and drops data when its buffer overflows (owner: stopped at ~10 cm). First 300 rows fast, then 128 B / 45 ms ≈ 59 rows/s */
    let sent = 0;
    for(let y0 = 0; y0 < f.h && !regStop(jobId); y0 += PAGE){
      const rows = Math.min(PAGE, f.h - y0), blk = gsv0(rb, rows, regPack(f.m, f.w, y0, rows, false));
      const fast = Math.max(0, Math.min(blk.length, 8 + (300 - sent) * rb));
      if(fast) await send(blk.subarray(0, fast), 'raster');
      if(fast < blk.length) await regChunks(findFF02(), blk.subarray(fast), 128, 45, 'raster (paced)', jobId);
      sent += rows;
    }
    await regPause(300);
    await send(Uint8Array.of(0x1F, 0xF0, 0x05, 0x00, 0x1F, 0xF0, 0x03, 0x00), 'end');
  }};

/* Niimbot: port of MultiMote/niimbluelib (MIT) packet generator + print tasks. The task (job format) comes from the model
   id the printer reports (0x40/8), else from its name. V1.7.6 sent the old 1-byte print start + 4-byte page size to every
   model; the B1 needs 7 + 6 bytes (owner report: B1 connects but prints nothing). */
const NB_RESP = {0xC1: 0xC2, 0x21: 0x31, 0x23: 0x33, 0x01: 0x02, 0x03: 0x04, 0x13: 0x14, 0x15: 0x16, 0xE3: 0xE4, 0xA3: 0xB3, 0xF3: 0xF4, 0x20: 0x30, 0x86: 0xD3, 0xA5: 0xB5, 0x40: 0x48, 0xDC: 0xDE, 0x1A: 0x1B, 0x59: 0x69};
const nbState = {buf: [], waiters: [], info: null};
/* NiimBlueLib PrinterErrorCode (enumerations.ts) */
const NB_ERR = {1: 'cover open', 2: 'no paper / label not detected', 3: 'battery low', 4: 'battery problem', 6: 'data error', 7: 'printer too hot', 8: 'paper out', 9: 'printer busy', 0x10: 'wrong paper', 0x11: 'could not set paper type', 0x14: 'label roll not recognised (RFID). Niimbot printers only print on Niimbot RFID-tagged labels; other paper is refused by the printer itself', 0x1C: 'check the paper'};
function nbOnBytes(b){
  for(const x of b) nbState.buf.push(x);
  const q = nbState.buf;
  for(;;){
    let i = 0; while(i + 1 < q.length && !(q[i] === 0x55 && q[i + 1] === 0x55)) i++;
    if(i) q.splice(0, i);
    if(q.length < 7) return;
    const n = q[3], len = 7 + n; if(q.length < len) return;
    const f = Uint8Array.from(q.splice(0, len));
    if(f[len - 2] !== 0xAA || f[len - 1] !== 0xAA) continue;
    log('  Niimbot RX 0x'+f[2].toString(16)+': '+hex(f.subarray(4, 4 + n)), 'rx');
    nbState.waiters = nbState.waiters.filter(w => { if(w.want.includes(f[2]) || f[2] === 0xDB || f[2] === 0x00){ w.res(f); return false; } return true; });
  }
}
function nbWait(want, ms){ return new Promise(res => { const w = {want: [].concat(want), res}; nbState.waiters.push(w); setTimeout(() => { if(nbState.waiters.includes(w)){ nbState.waiters = nbState.waiters.filter(x => x !== w); res(null); } }, ms); }); }
async function nbAsk(c, cmd, data, jobId, ms){
  let p = nbPkt(cmd, data);
  if(cmd === 0xC1){ const q = new Uint8Array(p.length + 1); q[0] = 3; q.set(p, 1); p = q; }   /* NiimbotPacket.toBytes(): Connect gets a 03 prefix */
  const want = cmd === 0x40 ? 0x40 + data[0] : NB_RESP[cmd], r = regDry() ? null : nbWait(want, ms || 2000);
  log('TX 0x'+cmd.toString(16)+': '+hex(p.subarray(0, 24)), 'tx');
  await regOut(c, p, 'nb 0x'+cmd.toString(16)); if(!regDry()) await sleep(10);
  const a = r ? await r : null;
  if(a && a[2] === 0xDB){ const why = NB_ERR[a[4]]; throw new Error('Niimbot error '+a[4]+(why ? ': '+why : '')+' (after 0x'+cmd.toString(16)+')'); }
  if(a && a[2] === 0x00) log('Niimbot: command 0x'+cmd.toString(16)+' not supported by this printer', 'err');
  return a && a[2] === want ? a.subarray(4, 4 + a[3]) : null;
}
/* Utils.countPixelsForBitmapPacket: 3 per-third counts ("split") when the row fits in the head, else the total */
function nbCounts(row, headPx, mode){
  const chunk = Math.floor(headPx / 8 / 3), split = mode !== 'total' && chunk > 0 && row.length <= chunk * 3;
  let total = 0; const parts = [0, 0, 0];
  for(let i = 0; i < row.length; i++) for(let b = 0; b < 8; b++) if(row[i] & (1 << b)){ total++; if(split && i / chunk < 3) parts[Math.floor(i / chunk)]++; }
  return {total, parts: split ? parts : [0, total & 255, (total >> 8) & 255]};
}
/* ImageEncoder.encode + PacketGenerator.writeImageDataSingleColor (rows MSB first, repeats merged, check line every 200) */
function nbImagePackets(m, w, h, headPx, mode, checkLines){
  const rb = Math.ceil(w / 8), out = [];
  let last = null;
  const flush = () => { if(!last) return;
    if(last.void) out.push(nbPkt(0x84, [last.y >> 8, last.y & 255, last.rep]));
    else { const c = nbCounts(last.row, headPx, mode);
      if(c.total <= 6){ const idx = []; for(let i = 0; i < last.row.length; i++) for(let b = 0; b < 8; b++) if(last.row[i] & (0x80 >> b)){ const p = i * 8 + b; idx.push(p >> 8, p & 255); }
        out.push(nbPkt(0x83, [last.y >> 8, last.y & 255, ...c.parts, last.rep, ...idx])); }
      else out.push(nbPkt(0x85, [last.y >> 8, last.y & 255, ...c.parts, last.rep, ...last.row])); }
    last = null; };
  for(let y = 0; y < h; y++){
    const row = regPack(m, w, y, 1, false), isVoid = !row.some(v => v);
    if(last && last.void === isVoid && last.rep < 255 && (isVoid || row.every((v, i) => v === last.row[i]))) last.rep++;
    else { flush(); last = {y, rep: 1, void: isVoid, row}; }
    if(y % 200 === 199){ flush(); if(checkLines) out.push({check: y}); }
  }
  flush();
  return out;
}
async function nbIdentify(c, jobId){
  const n = (dev && dev.name) || '';
  if(nbState.info && nbState.info.devId === (dev && dev.id)) return nbState.info;
  const info = {devId: dev && dev.id, proto: 0, model: null};
  if(!regDry()){
    try{
      const r = await nbAsk(c, 0xC1, [1], jobId, 1500), res = r ? r[0] : 0;
      if(res === 2) info.proto = 1;
      if(res === 3){ const s = await nbAsk(c, 0xA5, [1], jobId, 1500); if(s && s.length >= 13){ const v = s[11] * 100 + s[12]; info.proto = v >= 302 ? 5 : v >= 300 ? 4 : v >= 204 ? 3 : 0; } }
      const id = await nbAsk(c, 0x40, [8], jobId, 1500);
      if(id){ const mid = id.length === 1 ? id[0] << 8 : (id[0] << 8) | id[1]; info.mid = mid; info.model = PRINTER_MODELS.find(m => m.drv === 'niimbot' && m.ids && m.ids.includes(mid)) || null; log('Niimbot reports model id '+mid+(info.model ? ' = '+info.model.label : ' (not in the table)')+', protocol v'+info.proto, 'ok'); }
      /* RFID label tag (0x1A → 0x1B, 1 data byte = no tag) and loaded paper (0x59 → 0x69, 18 bytes when known), parsePaperInfoResponse */
      const rf = await nbAsk(c, 0x1A, [1], jobId, 1500);
      if(rf){ if(rf.length <= 1){ info.rfid = null; log('Niimbot: no Niimbot label roll detected (no RFID tag). This printer refuses paper without a Niimbot tag.', 'err'); setPrinterNote('⚠️ No Niimbot label roll detected: Niimbot printers only print on Niimbot labels.'); }
        else { const bl = rf[8], bar = String.fromCharCode(...rf.subarray(9, 9 + bl)); info.rfid = {barcode: bar}; log('Niimbot: label roll '+bar+' detected', 'ok'); } }
      const pi = await nbAsk(c, 0x59, [1], jobId, 1500);
      if(pi && pi.length === 18){ const u = i => (pi[i] << 8) | pi[i + 1], gapPx = u(0), totPx = u(2), gap = u(5) / 10, tot = u(7) / 10, wMm = u(11) / 10, incl = info.mid === 785;
        info.paper = {wMm, hMm: Math.round((incl ? tot - gap : tot) * 10) / 10, type: pi[4]};
        log('Niimbot: loaded labels '+info.paper.wMm+' × '+info.paper.hMm+' mm (gap '+gap+' mm, type '+pi[4]+')', 'ok'); }
      else if(pi || info.rfid){ log('Niimbot: this printer does not report the label size'+(pi ? ' ('+pi.length+' bytes)' : '')+'. Set it in Advanced → "Fit every print to one label".', 'err'); if(!labelLock) setPrinterNote('🏷 '+(info.model ? info.model.label : 'Niimbot')+(info.rfid ? ' · roll '+info.rfid.barcode : '')+': set your label size in Advanced → "Fit every print to one label", or prints may run over two labels.'); }
    }catch(e){ log('Niimbot identify: '+errStr(e), 'err'); }
  }
  if(!info.model) info.model = modelMatches(n).find(m => m.drv === 'niimbot') || MODEL_BY_ID.nb_b1;
  nbState.info = info;
  if(info.paper && info.paper.wMm > 0 && info.paper.hMm > 0) setLabelLock({wMm: info.paper.wMm, hMm: info.paper.hMm, src: 'printer', name: info.rfid && info.rfid.barcode});
  return info;
}
function nbTask(md, proto){
  const id = md.id.replace('nb_', '').toUpperCase();
  if(id === 'D11' && (proto === 1 || proto === 2)) return 'D110';
  if(id === 'D110_M' && proto === 4) return 'D110M_V4';
  return md.v || (proto >= 4 ? 'D110M_V4' : 'B1');
}
REG.niimbot = {name: 'Niimbot labels', widthPx: 96, listen: [[NB_SVC, NB_CHR]],
  find: () => getC(NB_SVC, NB_CHR),
  rx(b){ nbOnBytes(b); },
  async print(mono, w0, h0, jobId){
    const c = getC(NB_SVC, NB_CHR); nbState.buf = [];
    const info = await nbIdentify(c, jobId), md = info.model, task = nbTask(md, info.proto);
    if(md !== curModel){ curModel = md; fillVariant(); }
    const head = md.w || (md.dpi > 203 ? 567 : 384), f = fitHead(regRot(mono), w0, h0, {w: head, dpi: md.dpi}), {m, w, h} = f, cols = Math.ceil(w / 8) * 8;
    const dmax = md.dmax || 5, den = Math.max(1, Math.min(dmax, Math.round(regInten() / 82 * (dmax >= 5 ? 3 : 2)), Math.ceil(dmax * .7)));
    const lt = {gap: 1, mark: 2, continuous: 3}[labelMedia()] || 1, u16 = n => [n >> 8 & 255, n & 255];
    const ask = (cmd, data, ms) => nbAsk(c, cmd, data, jobId, ms);
    const total = /^B21/.test(task) ? 'total' : 'auto', checks = /^B21/.test(task);
    log('Niimbot print start: '+md.label+', task '+task+', '+w+' × '+h+' rows (head '+head+'), density '+den+'/'+dmax+', label type '+lt+' (NiimBlueLib port, unverified)');
    await regHeatGate(m, jobId);
    if(task === 'D110M_V4'){ await ask(0x23, [lt]); await ask(0x21, [den]); await ask(0x01, [...u16(1), 0, 0, 0, 0, 0, 1, 0]); }   /* printStart9b: pages, 4 × 0, colour 0 = single, speed 1, flag 0 */
    else { await ask(0x21, [den]); await ask(0x23, [lt]);
      await ask(0x01, task === 'B1' ? [...u16(1), 0, 0, 0, 0, 0] : task === 'H1S' ? u16(1) : [1]); }
    if(task === 'D11_V1' || task === 'D110') await ask(0x20, [1]);
    if(task === 'B21_L2B'){ for(let i = 0; i < 5; i++){ const r = await ask(0x03, [1]); if(regDry() || (r && r[0])) break; await sleep(500); } }
    else if(task !== 'D110M_V4') await ask(0x03, [1]);
    if(task === 'D110M_V4'){ await regOut(c, nbPkt(0xA3, [1]), 'nb status'); await ask(0x13, [...u16(h), ...u16(cols), ...u16(1), 0, 0, 0, 0, 0, 0, 0]); }
    else if(task === 'B1') await ask(0x13, [...u16(h), ...u16(cols), ...u16(1)]);
    else if(task === 'H1S') await ask(0x13, [...u16(h), ...u16(cols), ...u16(1), 0, 0, 0]);
    else if(task === 'D11_V1') await ask(0x13, u16(h));
    else await ask(0x13, [...u16(h), ...u16(cols)]);
    if(task === 'D11_V1' || task === 'D110') await ask(0x15, u16(1));
    const pk = nbImagePackets(m, w, h, head, total, checks);
    for(let i = 0; i < pk.length && !regStop(jobId); i++){
      if(pk[i].check !== undefined){ await ask(0x86, [...u16(pk[i].check), 1]); continue; }
      await regOut(c, pk[i], 'nb row'); if(!regDry()) await sleep(10);
      if((i & 15) === 0) $('info').textContent = 'Printing… '+Math.round(i * 100 / pk.length)+'%';
    }
    if(regStop(jobId)){ try{ await ask(0xE3, [1], 800); await ask(0xF3, [1], 800); }catch(_){} log('Niimbot: stopped, page and job closed', 'err'); return; }
    const pageIdx = task === 'D11_V1' && !regDry() ? nbWait(0xE0, 10000) : null;   /* register before E3: E0 may come first */
    if(task === 'B21_L2B'){ for(let i = 0; i < 20; i++){ const r = await ask(0xE3, [1]); if(regDry() || (r && r[0])) break; await sleep(500); } }
    else await ask(0xE3, [1]);
    if(regDry()) return;
    const until = Date.now() + 60000;
    if(task === 'B21_V1'){ while(Date.now() < until && !regStop(jobId)){ const r = await ask(0xF3, [1]); if(r && r[0]) break; await sleep(500); } log('Niimbot: print end', 'ok'); return; }
    if(task === 'D11_V1'){ const r = await pageIdx; log(r ? 'Niimbot: page done' : 'Niimbot: no page-done notice within 8 s', r ? 'ok' : 'err'); }
    else if(task !== 'B21_L2B'){ let ok = false; while(Date.now() < until && !regStop(jobId)){ await sleep(300); const s = await ask(0xA3, [1], 5000); if(s && s.length >= 4){ if(s.length >= 10 && s[6]) throw new Error('Niimbot print error '+s[6]); if(((s[0] << 8) | s[1]) >= 1){ ok = true; break; } } } log(ok ? 'Niimbot: page printed' : 'Niimbot: no "printed" status within 60 s', ok ? 'ok' : 'err'); }
    await ask(0xF3, [1]);
    if(task === 'D110M_V4') await regOut(c, nbPkt(0xDC, [1]), 'nb heartbeat');
  }};

/* Cat GB family "prefixed" dialect (LY10 / LY11 / LP100): every 51 78 packet is preceded by 0x12 (OpenTLP catprinter-tiny
   PREFIXED_PREFIX, Photoboot cat.ts). The plain GB bytes above are unchanged. */
{ const gbPrint = REG.gb0x.print, P51 = p51;
  REG.gb0x.print = async function(mono, w, h, jobId){
    if(modelOf('gb0x').v !== 'prefixed') return gbPrint.call(this, mono, w, h, jobId);
    log('GB0x: prefixed dialect (12 51 78)');
    p51 = (cmd, payload) => { const p = P51(cmd, payload), o = new Uint8Array(p.length + 1); o[0] = 0x12; o.set(p, 1); return o; };
    try{ return await gbPrint.call(this, mono, w, h, jobId); } finally { p51 = P51; }
  }; }

/* Cat YTB01 / V5C: 56 88 framing, A7 pause/resume notify (OpenTLP catprinter-v5c, MIT) */
function p56(cmd, payload){ const p = Uint8Array.from(payload), n = p.length, o = new Uint8Array(8 + n); o.set([0x56, 0x88, cmd, 0, n & 255, n >> 8]); o.set(p, 6); o[6 + n] = crc8p7(p); o[7 + n] = 0xFF; return o; }
REG.v5c = {name: 'Cat V5C / YTB01', widthPx: 384, listen: [['ae30', 'ae02']],
  find: () => getC('ae30', 'ae01'),
  rx(b){ if(b.length >= 7 && b[0] === 0x56 && b[1] === 0x88 && b[2] === 0xA7){ regState.paused = b[6] === 0x01; log('V5C flow control: '+(regState.paused ? 'PAUSE' : 'resume'), 'rx'); } },
  async print(mono, w, h, jobId){
    const m = regRot(mono), c = getC('ae30', 'ae01'), den = Math.max(1, Math.min(3, Math.round(regInten() / 82 * 2)));
    const tx = async (k, tag) => { let t = 0; while(regState.paused && !regStop(jobId)){ if(t >= 10000) throw new Error('V5C: printer stayed paused for 10 s'); await sleep(20); t += 20; } await regOut(c, k, tag); if(!regDry()) await sleep(4); };
    log('V5C print start: '+w+' × '+h+', density '+den+' (OpenTLP port, unverified)');
    await regPause(600); await tx(p56(0xAA, [0]), 'init'); await regPause(100);
    await tx(p56(0xA2, [den, 2]), 'settings'); await tx(p56(0xA3, [1]), 'begin');
    await regBands(m, w, h, jobId, async (y0, rows) => { for(let y = y0; y < y0 + rows && !regStop(jobId); y++) await tx(p56(0xA4, regPack(m, w, y, 1, true)), 'row'); });
    await tx(p56(0xA6, [0x30, 0x00]), 'end'); await tx(p56(0xA1, [0]), 'status');
  }};

/* Phomemo continuous-paper printers other than the M02X path:
   s04     M02 Pro / M02S  = s04/phomemo m02.py (hardware-tested on an M02 Pro): ESC @, 1F 11 02 04, ESC a 1, ≤255-row GS v 0, ESC d 3; waits for 1A 0F 0C
   p2      P2 / P2S        = Photoboot phomemo.ts (printed on a P2S): ESC @, 1F 11 02 density, 128-row GS v 0, ESC J feed
   mseries M03 / M200 / M250 / M260 = OpenTLP phomemo-m-series: ESC @, ESC 7 heat, GS | density, one GS v 0, ESC J
   m04     M04S / M04AS    = OpenTLP phomemo-m04: 1F 11 02 / 37 / 0B / 35 00, one GS v 0, ESC d 2 */
let phDoneWaiter = null;
REG.phomemo = {name: 'Phomemo P2 / M02 Pro / M02S / M03 / M04', widthPx: 384, listen: [['ff00', 'ff03'], ['ff00', 'ff01']],
  find: findFF02,
  rx(b){ if(b.length >= 3 && b[0] === 0x1A && b[1] === 0x0F && b[2] === 0x0C && phDoneWaiter){ phDoneWaiter(); phDoneWaiter = null; } },
  async print(mono, w, h, jobId){
    const md = modelOf('phomemo'), v = md.v || 'p2', f = fitHead(regRot(mono), w, h, md), rb = f.w >> 3, ch = findFF02();
    const send = (b, tag, sz, dl) => regChunks(ch, b, sz || 128, dl === undefined ? 20 : dl, tag, jobId);
    const lvl8 = Math.max(1, Math.min(8, Math.round(regInten() / 82 * 4))), heatT = [40, 60, 80, 100, 120, 140, 160, 200][lvl8 - 1];
    log('Phomemo print start: '+md.label+' ('+v+'), '+f.w+' × '+f.h+' rows');
    if(v === 's04' || v === 'p2'){
      const band = v === 'p2' ? 128 : 255, safe = $('heatSafe').checked && !regDry();
      await send(v === 's04' ? Uint8Array.of(0x1B, 0x40, 0x1F, 0x11, 0x02, 0x04, 0x1B, 0x61, 0x01) : Uint8Array.of(0x1B, 0x40, 0x1F, 0x11, 0x02, Math.max(1, Math.min(4, Math.round(regInten() / 82 * 3)))), 'init', 128, v === 'p2' ? 0 : 20);
      for(let y0 = 0; y0 < f.h && !regStop(jobId); y0 += band){
        const rows = Math.min(band, f.h - y0), dots = monoDots(f.m, y0 * f.w, (y0 + rows) * f.w);
        if(safe){ const room = 100 - dots / heatBudget() * 100; if(heatTick() > room) await heatWait(Math.max(5, room), jobId); }
        await send(gsv0(rb, rows, regPack(f.m, f.w, y0, rows, false)), 'raster', v === 'p2' ? 200 : 128, v === 'p2' ? 0 : 20);
        if(!regDry()) heatAdd(dots);
        $('info').textContent = 'Printing… '+Math.round((y0 + rows) * 100 / f.h)+'%';
      }
      if(v === 'p2'){ await send(Uint8Array.of(0x1B, 0x4A, 80), 'feed', 128, 0); return; }
      const done = regDry() ? null : new Promise(r => { phDoneWaiter = r; const t0 = performance.now(), lim = 15000 + f.h * 12, iv = setInterval(() => { if(regStop(jobId) || performance.now() - t0 > lim){ clearInterval(iv); r(); } }, 200); });
      await send(Uint8Array.of(0x1B, 0x64, 0x03), 'feed');
      if(done){ await done; log(phDoneWaiter ? 'Phomemo: no 1A 0F 0C within the timeout' : 'Phomemo: print complete (1A 0F 0C)', phDoneWaiter ? 'err' : 'ok'); phDoneWaiter = null; }
      return;
    }
    await regHeatGate(f.m, jobId);
    if(v === 'm04'){
      await send(Uint8Array.of(0x1F, 0x11, 0x02, Math.round(lvl8 / 8 * 15)), 'density'); await regPause(30);
      await send(Uint8Array.of(0x1F, 0x11, 0x37, Math.round(100 + (lvl8 - 1) * 50 / 3)), 'heat'); await regPause(30);
      await send(Uint8Array.of(0x1F, 0x11, 0x0B), 'continuous'); await regPause(30);
      await send(Uint8Array.of(0x1F, 0x11, 0x35, 0x00), 'raw'); await regPause(30);
      await send(gsv0(rb, f.h, regPack(f.m, f.w, 0, f.h, false)), 'raster', 256, 20);
      await regPause(300); await send(Uint8Array.of(0x1B, 0x64, 0x02), 'feed'); await regPause(30); await send(Uint8Array.of(0x1B, 0x64, 0x02), 'feed'); await regPause(500);
      return;
    }
    await send(Uint8Array.of(0x1B, 0x40), 'init'); await regPause(100);
    await send(Uint8Array.of(0x1B, 0x37, 0x07, heatT, 0x02), 'heat'); await regPause(30);
    await send(Uint8Array.of(0x1D, 0x7C, lvl8), 'density'); await regPause(50);
    await send(gsv0(rb, f.h, regPack(f.m, f.w, 0, f.h, false)), 'raster');
    await regPause(300); await send(Uint8Array.of(0x1B, 0x4A, 80), 'feed'); await regPause(800);
  }};

/* Phomemo D30 / D35 / D50 / Q30 / Q31 / Q32 narrow labels (OpenTLP phomemo-dq, MIT) */
REG.dq = {name: 'Phomemo D30 / Q30 labels', widthPx: 96, listen: [],
  find: findFF02,
  async print(mono, w, h, jobId){
    const md = modelOf('dq'), f = fitHead(regRot(mono), w, h, md), rb = f.w >> 3, ch = findFF02(), send = (b, tag) => regChunks(ch, b, 128, 20, tag, jobId);
    const lvl8 = Math.max(1, Math.min(8, Math.round(regInten() / 82 * 4)));
    log('Phomemo D/Q print start: '+md.label+', '+f.w+' × '+f.h+' rows (OpenTLP port, unverified)');
    await regHeatGate(f.m, jobId);
    await send(Uint8Array.of(0x1B, 0x37, 0x07, [40, 60, 80, 100, 120, 140, 160, 200][lvl8 - 1], 0x02), 'heat'); await regPause(30);
    await send(Uint8Array.of(0x1F, 0x11, labelMedia() === 'continuous' ? 0x0B : 0x0A), 'media'); await regPause(30);
    const body = regPack(f.m, f.w, 0, f.h, false), all = new Uint8Array(2 + 8 + body.length); all.set([0x1B, 0x40]); all.set(gsv0(rb, f.h, body), 2);
    await send(all, 'raster'); await regPause(30);
    await send(Uint8Array.of(0x1B, 0x64, 0x00), 'end');
  }};

/* PeriPage A6 / A6+ / C6 / P21 (OpenTLP peripage, MIT): enable, wake, density, position, GS v 0 header alone, then one
   write per raster row (the A6+ BLE packet boundaries a third party observed), feed, stop. */
REG.peripage = {name: 'PeriPage A6 / A6+', widthPx: 384, listen: [],
  find: findFF02,
  async print(mono, w, h, jobId){
    const md = modelOf('peripage'), f = fitHead(regRot(mono), w, h, md), rb = f.w >> 3, ch = findFF02();
    const out = async (b, tag) => { await regOut(ch, b, tag); if(!regDry()) await sleep(10); };
    const den = Math.max(0, Math.min(2, Math.round(regInten() / 82)));
    log('PeriPage print start: '+md.label+', '+f.w+' × '+f.h+' rows, density '+den+' (OpenTLP port, unverified)');
    await regHeatGate(f.m, jobId);
    await out(Uint8Array.of(0x10, 0xFF, 0xFE, 0x01), 'enable'); await out(new Uint8Array(12), 'wake');
    await out(Uint8Array.of(0x10, 0xFF, 0x10, 0x00, den), 'density'); await out(Uint8Array.of(0x1D, 0x0C), 'position');
    await out(Uint8Array.of(0x1D, 0x76, 0x30, 0x00, rb & 255, rb >> 8, f.h & 255, f.h >> 8), 'header');
    for(let y = 0; y < f.h && !regStop(jobId); y++){ await out(regPack(f.m, f.w, y, 1, false), 'row'); if((y & 31) === 0) $('info').textContent = 'Printing… '+Math.round(y * 100 / f.h)+'%'; }
    await out(Uint8Array.of(0x1B, 0x4A, 0x48), 'feed'); await out(Uint8Array.of(0x10, 0xFF, 0xFE, 0x45), 'stop');
  }};

/* LuckPrinter SDK pocket printers + Marklife P50 (Photoboot luck.ts, MIT): wake, enable (per firmware), density, GS v 0, stop, feed */
const LUCK_DIALECT = {lujiang: [[0x10, 0xFF, 0xF1, 0x03], [0x10, 0xFF, 0xF1, 0x45]], marklife: [[0x10, 0xFF, 0xF1, 0x02], [0x10, 0xFF, 0xF1, 0x45]], aiyin: [[0x10, 0xFF, 0xFE, 0x01], [0x10, 0xFF, 0xFE, 0x45]]};
REG.luck = {name: 'LuckJingle / Marklife P50 pocket', widthPx: 384, listen: [],
  find: () => getC('ff00', 'ff02') || getC('18f0', '2af1') || getC(NB_SVC, NB_CHR) || getC('49535343-fe7d-4ae5-8fa9-9fafd205e455', '49535343-8841-43f4-a8d4-ecbe34729bb3'),
  async print(mono, w, h, jobId){
    const md = modelOf('luck'), d = LUCK_DIALECT[md.v] || LUCK_DIALECT.lujiang, f = fitHead(regRot(mono), w, h, md), rb = f.w >> 3, ch = REG.luck.find();
    const send = (b, tag) => regChunks(ch, b, 128, 30, tag, jobId), den = Math.max(0, Math.min(2, Math.round(regInten() / 82)));
    log('Luck print start: '+md.label+' ('+(md.v || 'lujiang')+'), '+f.w+' × '+f.h+' rows (Photoboot port, unverified)');
    await send(new Uint8Array(12), 'wake'); await send(Uint8Array.from(d[0]), 'enable'); await send(Uint8Array.of(0x10, 0xFF, 0x10, 0x00, den), 'density'); await regPause(100);
    await regBands(f.m, f.w, f.h, jobId, (y0, rows) => send(gsv0(rb, rows, regPack(f.m, f.w, y0, rows, false)), 'raster'));
    await regPause(500); await send(Uint8Array.from(d[1]), 'stop'); await send(Uint8Array.of(0x1B, 0x4A, 80), 'feed');
  }};

/* Paperang P1 / P2 over BLE (Photoboot paperang.ts, MIT): 02 cmd 00 len16 payload crc32(seed 0x35769521) 03 */
const PAPERANG_SVC = '49535343-fe7d-4ae5-8fa9-9fafd205e455', PAPERANG_CHR = '49535343-6daa-4d02-abf6-19569aca69fe';
let crc32T = null;
function crc32s(bytes, seed){ if(!crc32T){ crc32T = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crc32T[n] = c >>> 0; } } let c = (seed ^ 0xFFFFFFFF) >>> 0; for(const b of bytes) c = (crc32T[(c ^ b) & 255] ^ (c >>> 8)) >>> 0; return (c ^ 0xFFFFFFFF) >>> 0; }
function ppgPkt(cmd, payload){ const d = Uint8Array.from(payload), o = new Uint8Array(10 + d.length), c = crc32s(d, 0x35769521); o.set([0x02, cmd, 0, d.length & 255, d.length >> 8]); o.set(d, 5); o.set([c & 255, (c >>> 8) & 255, (c >>> 16) & 255, c >>> 24, 0x03], 5 + d.length); return o; }
REG.paperang = {name: 'Paperang P1 / P2', widthPx: 384, listen: [],
  find: () => getC(PAPERANG_SVC, PAPERANG_CHR),
  async print(mono, w, h, jobId){
    const md = modelOf('paperang'), f = fitHead(regRot(mono), w, h, md), rb = f.w >> 3, ch = REG.paperang.find(), per = Math.max(1, Math.floor(500 / rb));
    const out = async (b, tag) => { await regOut(ch, b, tag); if(!regDry()) await sleep(10); };
    log('Paperang print start: '+md.label+', '+f.w+' × '+f.h+' rows (Photoboot port, unverified)');
    await out(ppgPkt(25, [[0, 75, 85, 95, 110][Math.max(1, Math.min(4, Math.round(regInten() / 82 * 3)))]]), 'heat');
    await regBands(f.m, f.w, f.h, jobId, async (y0, rows) => { for(let y = y0; y < y0 + rows && !regStop(jobId); y += per){ const r = Math.min(per, y0 + rows - y); await out(ppgPkt(0, regPack(f.m, f.w, y, r, false)), 'rows'); } });
    await out(ppgPkt(26, [80]), 'feed');
  }};

/* ESC/POS: 80 mm heads (MPT-3 / MTP-3) get the image centred at its true size; 58 mm bytes unchanged */
{ const escPrint = REG.escpos.print;
  REG.escpos.print = function(mono, w, h, jobId){ const md = modelOf('escpos'); if(!md || md.w === w) return escPrint.call(this, mono, w, h, jobId); const f = fitHead(mono, w, h, md); return escPrint.call(this, f.m, f.w, f.h, jobId); }; }

Object.keys(REG).forEach(id => {
  const d = REG[id];
  d.printBitmap = async function(mono, w, h, jobId){
    if(regStop(jobId) || !isPrintingSessionActive){ log('Aborting printBitmap: cancelled or stale job','err'); return; }
    if(!(dev && dev.gatt && dev.gatt.connected && d.find())) throw new Error(d.name+': not connected or its characteristic is missing');
    if(w !== 384) throw new Error('Width must be 384');
    if(regDry()) log('DRY RUN: nothing will be sent to the printer', 'ok');
    { const top = modelMatches((dev && dev.name) || '')[0];   /* V1.7.7: these drivers send 1B 4E 04 / 1F 11 > 14, reported to jam or brick an M02X */
      if(top && top.drv === 'm02x' && ['m110', 'dq', 'phomemo', 'peripage', 'luck'].includes(id)) throw new Error(d.name+' refused: this printer\'s name says M02 / M02X, and these bytes are reported to jam or brick it. Use the M02X driver.'); }
    regState.paused = false;
    await d.print(mono, w, h, jobId);
    regDryEnd();
    log(d.name+': job sent'+(regStop(jobId) ? ' (stopped early)' : ''), 'ok');
  };
});
function regChar(model){ const d = REG[model]; return d ? d.find() : null; }
function regRx(dv){
  const d = REG[$('printerModel').value];
  if(d && d.rx) d.rx(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength));
}
async function regListen(){   /* subscribe to the characteristics the chosen driver reads from (if discovery didn't already) */
  const d = REG[$('printerModel').value]; if(!d) return;
  for(const [s, ch] of d.listen){
    const c = getC(s, ch), key = fullU(ch);
    if(!c || regSubs.has(key) || !(c.properties.notify || c.properties.indicate)) continue;
    try{
      await BT.notify(c, dv => { log('RX '+short(c.uuid)+': '+hex(dv), 'rx'); regRx(dv); });
      regSubs.add(key); log('  notifications on for '+short(c.uuid));
    }catch(e){ log('  startNotifications '+short(c.uuid)+' failed: '+e.message, 'err'); }
  }
}
function modelReady(model){
  if(curModel && curModel.drv === 'none') return false;   /* V1.7.7: known printer without a driver: no path may print */
  if(model === 'm02x') return !!m02xChar;
  if(model === 'cat') return !!(catChars.ae01 && catChars.ae03);
  return !!regChar(model);
}
function curDriver(){
  const model = $('printerModel').value;
  return model === 'm02x' ? phomemoDriver : model === 'cat' ? catDriver : REG[model];
}

function updPrint(){
  const model = $('printerModel').value;
  const connected = !!(dev && dev.gatt && dev.gatt.connected);
  const driverReady = modelReady(model);
  const bleOk = connected && driverReady && !printing && !isPrintingSessionActive && !overheated && !(curModel && curModel.drv === 'none');   /* V1.7.7: a known printer without a driver gets no bytes until a driver is picked by hand */
  $('btnPrint').disabled = $('btnShot').hidden ? (!bleOk || !last) : false;
  $('btnSave').disabled = !last;
  $('btnSaveRoll').disabled = !last;
  $('btnTest').disabled = !bleOk;
  $('btnStat').disabled = !(model === 'cat' && connected && catChars.ae01 && !printing && !isPrintingSessionActive);
  $('btnProbe').disabled = !(model === 'cat' && connected && catChars.ae01 && catChars.ae03 && !printing && !isPrintingSessionActive);
  updateCamSign(connected);
}

async function probeSize(){
  if(printing || isPrintingSessionActive) return;
  const jobId = 'probe_' + Date.now();
  isPrintingSessionActive = true; currentPrintJobId = jobId; printing = true; streamAbort = false; updPrint();
  try{
    const c1 = catChars.ae01, c3 = catChars.ae03;
    if(!(dev && dev.gatt.connected && c1 && c3)) throw new Error('Not connected');
    const t = testPattern(), rows = t.h, img = packRows(t.mono, t.w, t.h, true, rows), exp = img.length;
    const ctl = async (cmd, pl) => { const p = pkt(cmd, pl); log('TX ae01: '+hex(p),'tx'); await wr(c1, p); };
    const ch = 20, dl = +$('delay').value | 0, cap = exp * 4;
    log('PROBE: '+rows+' rows requested');
    await ctl(0xA2, [+$('inten').value & 255]); await sleep(50);
    const ack = waitCmd(0xA9, 3000);
    await ctl(0xA9, [rows & 255, rows >> 8, parseInt($('rq3').value, 16) & 255, parseInt($('rq4').value, 16) & 255]);
    if(!(await ack)) throw new Error('No answer to print request');
    const rx0 = rxCount; let sent = 0;
    while(sent < cap && rxCount === rx0 && !streamAbort){
      const part = sent < exp ? img.subarray(sent, sent + ch) : new Uint8Array(ch);
      await wr(c3, part); sent += part.length;
      if(dl) await sleep(dl);
    }
    await ctl(0xAD, [0x00]);
    await sleep(4000);
  }catch(e){ log('Probe failed: '+errStr(e),'err'); }
  finally{
    isPrintingSessionActive = false; currentPrintJobId = null; printing = false; updPrint();
  }
}

async function doPrint(m, isReprint){
  if(isPrintingSessionActive || overheated || !m){
    log('Print request ignored: session active or overheated','err');
    return;
  }

  const jobId = 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2,4);
  isPrintingSessionActive = true;
  currentPrintJobId = jobId;
  printing = true;
  streamAbort = false;
  updPrint();

  try{
    if(!isReprint && m !== null && last === m) saveToHistory(m, true);
    const driver = curDriver();
    { const hn = $('heatNote'); if(hn) hn.hidden = true; }
    if(labelOn() && !m.labelFit && !m.color && !m.isTest){ m = labelFit(m); log('Fitted to one '+labelLock.wMm+' × '+labelLock.hMm+' mm label', 'ok'); }
    { const lv = lighterFor($('printerModel').value); if(lv > 0 && !m.color && !m.isTest) log('Lighter for this printer: '+lv+' % (tone curve, already in the preview)', 'ok'); }
    log(`Starting print job [${jobId}] via ${driver.name}…`, 'ok');
    await driver.printBitmap(m.mono, m.w, m.h, jobId);
  }catch(e){
    log('Print failed: '+errStr(e),'err');
  }finally{
    isPrintingSessionActive = false;
    currentPrintJobId = null;
    printing = false;
    updPrint();
    log(`Print job [${jobId}] finished & session unlocked.`, 'ok');
  }
}

$('btnPrint').addEventListener('click', () => {
  if(src && src.opticLong && activeZineSubTab === 'p3Optic' && opticLenCm() > 0) printOpticContinuous();
  else if(last) doPrint(last, false);
});
$('btnTest').addEventListener('click', () => { const t = testPattern(); if(t) t.isTest = true; doPrint(t, true); });   /* V1.8.2: the test card is printed as is (no lightener, no label fit) */
/* V1.7.3 Cook: the current photo with its look, frame and caption becomes a new Zine Maker picture layer */
function cookCanvas(){
  if(!src || !last) return null;
  let r = null; try{ r = renderHD(1200); }catch(_){}
  if(r && r.color) return r.color;
  const m = r && r.mono ? r : last;
  if(!m.mono && last.color) return last.color;
  const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
  const x = c.getContext('2d'), id = x.createImageData(m.w, m.h);
  for(let i = 0, j = 0; i < m.mono.length; i++, j += 4){ const v = m.mono[i] ? 0 : 255; id.data[j] = id.data[j+1] = id.data[j+2] = v; id.data[j+3] = 255; }
  x.putImageData(id, 0, 0); return c;
}
$('btnCook').addEventListener('click', () => {
  if(typeof window.z8Cook !== 'function') return;
  const c = cookCanvas();
  if(!c){ log('Cook: load or take a photo first (tap 🖼 Photo to see it).', 'err'); return; }
  window.z8Cook(c);
});
/* in Zine Maker page view, Print sends the page you see (the photo underneath stays as it was) */
$('btnPrint').addEventListener('click', e => {
  if(!document.body.classList.contains('z8-on') || document.body.classList.contains('z8-photo') || !$('btnShot').hidden || typeof window.z8PageCanvas !== 'function') return;
  e.stopImmediatePropagation();
  const keep = {src, rot, mirror, side: sidewaysBanner, zoom: currentZoom, cx: cropCx, cy: cropCy, cw: canvasW, ch: canvasH, last};
  const pc = window.z8PageCanvas();
  src = {el: pc, w: pc.width, h: pc.height, mod: 'zine-page'}; rot = 0; mirror = false; sidewaysBanner = false; draw();
  const job = last;
  src = keep.src; rot = keep.rot; mirror = keep.mirror; sidewaysBanner = keep.side; lastSrcRef = keep.src;
  currentZoom = keep.zoom; cropCx = keep.cx; cropCy = keep.cy; canvasW = keep.cw; canvasH = keep.ch;
  if(src) draw(); else last = keep.last;
  if(job) doPrint(job, false);
}, true);
$('btnProbe').addEventListener('click', probeSize);
function applyPreset(){ const v = $('preset').value.split(','); $('chunk').value = v[0]; $('delay').value = v[1]; }
$('preset').addEventListener('change', applyPreset);
if(/Bluefy/i.test(navigator.userAgent)) $('preset').value = '96,20';
applyPreset();
$('btnStat').addEventListener('click', () => getStatus());
$('inten').addEventListener('input', () => { $('inv').textContent = $('inten').value; });
$('inv').textContent = $('inten').value;
$('coolPause').addEventListener('input', () => { $('cpv').textContent = $('coolPause').value + 's'; });
$('cpv').textContent = $('coolPause').value + 's';
$('heatBudget').addEventListener('input', () => { $('hbv').textContent = $('heatBudget').value + 'k'; updBurn(); heatRefresh(); });
$('hbv').textContent = $('heatBudget').value + 'k';
$('heatHalf').addEventListener('input', () => { $('hhv').textContent = $('heatHalf').value + 's'; });
$('hhv').textContent = $('heatHalf').value + 's';
setInterval(heatRefresh, 1000);

/* ---------- Streaming print layer & Master STOP ---------- */
var streamAbort = false, opticAbort = false;

function printerReady(){
  const model = $('printerModel').value;
  const connected = !!(dev && dev.gatt && dev.gatt.connected);
  return connected && modelReady(model);
}
function sessionOpen(){
  const jobId = 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2,4);
  isPrintingSessionActive = true; currentPrintJobId = jobId; printing = true; streamAbort = false; updPrint();
  return jobId;
}
function sessionClose(){
  isPrintingSessionActive = false; currentPrintJobId = null; printing = false; updPrint();
}

function masterStop(){
  if(stream && !slitActive && !vidWrap.hidden){ try{ stopCam(); }catch(_){} }   /* V1.7.3: Stop ends the live view too */
  streamAbort = true;
  opticAbort = true;
  if(typeof weirdStream !== 'undefined' && weirdStream) weirdStream.stop = true;
  if(slitActive) finishSlitScan();
  isPrintingSessionActive = false;
  currentPrintJobId = null;
  printing = false;
  updPrint();
  log('STOP: active print / stream / scanner halted.', 'err');
}
$('btnMasterStop').addEventListener('click', masterStop);

/* ---------- V1.6.0 Live filter: the current look (mode, brightness, contrast, gamma, threshold, invert) on the live camera ----------
   Printer-width preview (384 px wide), throttled to ~8 fps so phones stay cool. Nothing is printed or stored. */
let liveFx = false, liveFxRaf = 0, liveFxT = 0, viewRaw = false, preFx = null;
try{ liveFx = localStorage.getItem('fotitaLiveFx') === 'on'; }catch(_){}
function liveFxSync(){ const b = $('btnLiveFx'); if(!b) return; const on = stream ? liveFx : !viewRaw; b.classList.toggle('on', on); b.textContent = '◐'; b.title = on ? 'Filter ON (tap to see the original)' : 'Filter OFF (tap to see the look)'; }
function liveFxStart(){
  cancelAnimationFrame(liveFxRaf);
  const cv = $('liveFxCv');
  if((!liveFx && !preFx) || !stream || vidWrap.hidden){ cv.hidden = true; return; }
  try{ cv.style.objectFit = getComputedStyle(vid).objectFit || 'cover'; }catch(_){}
  cv.style.transform = vid.style.transform || 'none';
  liveFxT = 0; liveFxRaf = requestAnimationFrame(liveFxTick);
}
function liveFxTick(t){
  const cv = $('liveFxCv');
  if((!liveFx && !preFx) || !stream || vidWrap.hidden){ cv.hidden = true; return; }
  liveFxRaf = requestAnimationFrame(liveFxTick);
  if(t - liveFxT < 120 || !vid.videoWidth) return;
  liveFxT = t;
  const w = W, h = Math.max(8, Math.round(vid.videoHeight * W / vid.videoWidth));
  if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
  const x = cv.getContext('2d', {willReadFrequently: true});
  x.imageSmoothingEnabled = true; x.drawImage(vid, 0, 0, w, h);
  if(preFx){ try{ const pf = preFx(cv); x.drawImage(pf, 0, 0, w, h); }catch(_){} }   /* Dec 9: Funny Mirror live */
  if($('mode').value === 'off' || !liveFx){ cv.hidden = false; return; }   /* Off look / filter off: colour (mirrored) video */
  const id = x.getImageData(0, 0, w, h), d = id.data, lum = new Float32Array(w * h);
  for(let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = 0.299 * d[j] + 0.587 * d[j+1] + 0.114 * d[j+2];
  const m = lumToMono(lum, w, h, 0);
  for(let i = 0, j = 0; i < m.length; i++, j += 4){ const v = m[i] ? 17 : 255; d[j] = d[j+1] = d[j+2] = v; d[j+3] = 255; }
  x.putImageData(id, 0, 0);
  cv.hidden = false;
}
$('btnLiveFx').addEventListener('click', () => {
  if(!stream){ viewRaw = !viewRaw; liveFxSync(); draw(); log(viewRaw ? 'Filter OFF: you see the original photo. Prints still use the look.' : 'Filter ON', 'ok'); return; }
  liveFx = !liveFx; try{ localStorage.setItem('fotitaLiveFx', liveFx ? 'on' : 'off'); }catch(_){}
  liveFxSync(); liveFxStart();
  log(liveFx ? 'Live filter ON: the live camera shows the look (tap Live to start the camera).' : 'Live filter OFF', 'ok');
});
liveFxSync();

/* ---------- V1.6.0 Reset: back to a fresh start. Keeps theme, profile, Roll, memory limit and printer connection. ---------- */
function appReset(){
  window.fotQuiet = Date.now() + 700;
  try{ masterStop(); }catch(_){}
  try{ if(typeof soStop === 'function' && typeof SO !== 'undefined' && SO.on) soStop(); }catch(_){}
  try{ const bs = $('btnBetaStop'); if(bs) bs.click(); }catch(_){}
  try{ stopCam(); }catch(_){}
  clearInterval(wiggleTimer); wiggleTimer = null; clearTimeout(stitchTimer);
  betaFx = null;
  /* close every tab */
  document.querySelectorAll('.tab-toggle[data-target]').forEach(btn => {
    const t = $(btn.dataset.target); if(t) t.hidden = true;
    const c = btn.closest('.tab-card'); if(c) c.classList.remove('open');
  });
  stereoTabOpen = false; dexpTabOpen = false;
  try{ stopDualSlotLive(); }catch(_){}
  /* every module control back to its default (not Advanced & Debug, profile, community) */
  const keep = el => FORM_SKIP.has(el.id) || el.closest('#advConsoleBody, #acctOverlay, #commPage, #cloudPage, #kiosk');
  document.querySelectorAll('input[id], select[id], textarea[id]').forEach(el => {
    if(el.type === 'file' || keep(el)) return;
    if(el.tagName === 'SELECT'){ let i = [...el.options].findIndex(o => o.defaultSelected); el.selectedIndex = i < 0 ? 0 : i; }
    else if(el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
    else el.value = el.defaultValue;
  });
  applyLook('portrait');
  try{ if(window.__blend){ const F = window.__blend.FB; F.slots.A = F.slots.B = null; F.outSrc = null; ['fbThumbA', 'fbThumbB'].forEach(id => { const c = $(id); if(c) c.getContext('2d').clearRect(0, 0, c.width, c.height); }); } }catch(_){}
  const quiet = new Set(['fbT', 'stereoWindow','stZoom','stPanX','stPanY','dexpMix','dexpThresh','dexpAX','dexpAY','dexpAZ','dexpAR','dexpBX','dexpBY','dexpBZ','dexpBR']);
  document.querySelectorAll('input[type=range][id]').forEach(el => { if(!keep(el) && !quiet.has(el.id)) try{ el.dispatchEvent(new Event('input', {bubbles: true})); }catch(_){} });
  try{ $('btnPosterGap').textContent = '▯ Gap: OFF'; $('btnPosterGap').classList.remove('active'); $('stripChoiceBar').querySelectorAll('button').forEach(b => b.classList.toggle('active', +b.dataset.strips === 1)); $('stripBar').hidden = true; }catch(_){}
  try{ renderPanoFrames(); }catch(_){}
  /* clear every picture the modules hold (after the controls: some of them rebuild a picture) */
  clearTimeout(cutRun.t); clearTimeout(stitchTimer); clearInterval(wiggleTimer); wiggleTimer = null;
  src = null; last = null; lastSrcRef = null; lastArgs = null; posterStrips = []; posterOverview = null;
  panoFrames = []; stereoL = stereoR = null; dexpA = dexpB = null; cutOriginal = null; cutEdits = null;
  ['slotL','slotR','slotDexpA','slotDexpB'].forEach(id => { const e = $(id); if(e) e.classList.remove('loaded'); });
  try{ drawThumb('cvStereoL', null); drawThumb('cvStereoR', null); drawThumbContain('cvDexpA', null); drawThumbContain('cvDexpB', null); }catch(_){}
  $('ghostOverlay').hidden = true;
  /* view */
  rot = 0; mirror = false; sidewaysBanner = false; selectedStrips = 1; activeStripIdx = 0; posterGap = false;
  currentZoom = 100; cropCx = cropCy = 0.5; canvasMode = false; canvasW = canvasH = 1;
  $('zoomSlider').value = 100;
  $('cutInfo').textContent = '';
  try{ cutEditSync(); }catch(_){}
  /* empty stage */
  blank(); last = null; updBurn(); updPrint(); updTabDots();
  document.querySelectorAll('.tab-dot').forEach(d => d.classList.remove('on'));
  $('info').textContent = 'Fresh start. Take or load a photo.';
  $('aboutOverlay').hidden = true;
  try{ acctSettingsSoon(); }catch(_){}
  try{ updEmptyArt(); }catch(_){}
  try{ window.scrollTo(0, 0); }catch(_){}
  try{ allModsOff(); setTimeout(() => { allModsOff(); src = null; last = null; blank(); try{ modSwSync(); updEmptyArt(); }catch(_){} }, 750); }catch(_){}
  try{ sessionClear(); }catch(_){}
  log('Reset: fresh start (theme, profile and Roll kept).', 'ok');
}
let resetArm = 0;
/* Dec 9: one pop-up for every "are you sure?" (no browser dialogs: unreliable in Bluefy) */
function fotiAsk(title, text, choices){
  $('fotiAskT').textContent = title; $('fotiAskT').hidden = !title; $('fotiAskP').textContent = text || ''; $('fotiAskP').hidden = !text;
  const box = $('fotiAskBtns'); box.innerHTML = '';
  choices.forEach(([label, fn, cls], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = 'pill ' + (cls || (i ? '' : 'primary'));
    b.addEventListener('click', () => { $('fotiAsk').hidden = true; if(fn) fn(); }); box.appendChild(b); });
  $('fotiAsk').hidden = false;
}
$('btnReset').addEventListener('click', () => { void resetArm; fotiAsk('↺ Fresh start?', 'Clears the picture and every mod setting. Your theme, profile and Camera Roll stay.', [['↺ Fresh start', appReset, 'danger'], ['Cancel']]); });
$('btnAboutReset').addEventListener('click', appReset);

function lumToMono(lum, w, h, yOff){
  const br = +$('br').value * 2.55, ct = +$('ct').value * 2.55, gm = +$('gm').value, t = +$('th').value;
  const cf = (259 * (ct + 255)) / (255 * (259 - ct));
  const g = new Float32Array(w * h);
  for(let i = 0; i < g.length; i++){
    let v = lum[i] + br;
    v = cf * (v - 128) + 128;
    v = v < 0 ? 0 : v > 255 ? 255 : v;
    g[i] = 255 * Math.pow(v / 255, 1 / gm);
  }
  const m = ditherGrayToMono(g, w, h, $('mode').value, t, +$('sf').value, yOff || 0, 1);
  if($('invert').checked) for(let i = 0; i < m.length; i++) m[i] ^= 1;
  return m;
}
function canvasLum(cv){
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  const lum = new Float32Array(cv.width * cv.height);
  for(let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = 0.299*d[j] + 0.587*d[j+1] + 0.114*d[j+2];
  return lum;
}

async function makeSink(jobId, segRows){
  if($('printerModel').value === 'm02x'){
    const flip = $('rot180').checked;
    await m02xWrite(m02xHeader());
    let total = 0; const t0 = performance.now();
    return {
      async push(mono, w, h){
        if(streamAbort) return;
        const m = flip ? rot180Mono(mono) : mono;
        for(let y0 = 0; y0 < h; y0 += 255){
          if(streamAbort) return;
          await m02xWrite(m02xBlock(m, w, y0, Math.min(255, h - y0), h));
          /* V1.8.0: never run more than ~600 rows ahead of the paper (M02X prints ~80 rows/s) */
          const ahead = total + y0 + Math.min(255, h - y0) - (performance.now() - t0) / 1000 * 70;
          if(ahead > 600 && !streamAbort) await sleep((ahead - 600) / 70 * 1000);
        }
        heatAdd(monoDots(m, 0, m.length));
        total += h;
      },
      async end(){ await m02xEndJob(total); }
    };
  }
  let parts = [], n = 0;
  const flush = async () => {
    if(!n || streamAbort) return;
    const m = new Uint8Array(n * 384); let o = 0;
    for(const p of parts){ m.set(p, o); o += p.length; }
    const h = n; parts = []; n = 0;
    await curDriver().printBitmap(m, 384, h, jobId);
  };
  return {
    async push(mono, w, h){ parts.push(mono); n += h; if(n >= segRows) await flush(); },
    async end(){ await flush(); }
  };
}

async function panicStop(){
  masterStop();
  try{
    if(dev && dev.gatt && dev.gatt.connected && m02xChar && $('printerModel').value === 'm02x'){
      const rst = new Uint8Array([0x1B,0x40]);
      for(let k = 0; k < 2; k++){
        if(m02xChar.writeValueWithoutResponse) await m02xChar.writeValueWithoutResponse(rst); else await m02xChar.writeValue(rst);
        await sleep(60);
      }
    }
  }catch(_){}
  log('EMERGENCY STOP: reset sent, disconnecting.','err');
  disconnect();
}
$('btnPanic').addEventListener('click', panicStop);

async function printOpticContinuous(){
  const cm = opticLenCm();
  if(!cm){ log('Optical: enter a total length in cm first.','err'); return; }
  if(!printerReady()){ log('Optical: connect the printer first.','err'); return; }
  if(isPrintingSessionActive || overheated){ log('Optical: printer busy or overheated.','err'); return; }
  const H = Math.round(cm * 80), fit = $('opticFit').value, P = opticParams(), model = $('printerModel').value;
  const {yMap} = opticMapping(fit, H);
  const BAND = 192;
  const jobId = sessionOpen(); opticAbort = false;
  try{
    const sink = await makeSink(jobId, Infinity);
    const starts = []; for(let y0 = 0; y0 < H; y0 += BAND) starts.push(y0);
    if(model === 'm02x' && $('rot180').checked) starts.reverse();
    log('Optical continuous: '+cm+' cm = '+H+' rows ('+fit+')','ok');
    let done = 0;
    for(const y0 of starts){
      if(opticAbort || streamAbort) break;
      const rows = Math.min(BAND, H - y0);
      const cv = opticRowsCanvas(P, y0, rows, fit, H);   /* V1.8.1: same rows as preview + export (fade included) */
      const mono = lumToMono(canvasLum(cv), W, rows, y0);
      await sink.push(mono, W, rows);
      done += rows;
      $('info').textContent = 'Optical print '+Math.round(done * 100 / H)+'% · '+(done / 80).toFixed(0)+' / '+cm+' cm';
      await sleep(0);
    }
    await sink.end();
    log(opticAbort || streamAbort ? 'Optical print stopped early ('+(done/80).toFixed(0)+' cm)' : 'Optical print complete','ok');
  }catch(e){ log('Optical print failed: '+errStr(e),'err'); }
  finally{ sessionClose(); }
}

/* ---------- Wiring & Initialization ---------- */
function restoreLabelPrefs(){ try{ const p = JSON.parse(localStorage.getItem('fotitasLabelPrefs') || '{}'); if(p.nx !== undefined){ $('labelNudgeX').value = p.nx; $('lnxv').textContent = p.nx; } if(p.ny !== undefined){ $('labelNudgeY').value = p.ny; $('lnyv').textContent = p.ny; } if(p.media && $('labelMedia')) $('labelMedia').value = p.media; if(p.size && p.size !== 'off' && p.size !== 'printer'){ const [w, h] = p.size.split('x').map(Number); $('labelSize').value = p.size; setLabelLock({wMm: w, hMm: h, src: 'manual'}); } }catch(_){} }
function saveLabelPrefs(){ try{ localStorage.setItem('fotitasLabelPrefs', JSON.stringify({media: $('labelMedia').value, size: $('labelSize').value, nx: $('labelNudgeX').value, ny: $('labelNudgeY').value})); }catch(_){} }
$('labelSize') && $('labelSize').addEventListener('change', () => { const v = $('labelSize').value; if(v === 'off') setLabelLock(null); else if(v !== 'printer'){ const [w, h] = v.split('x').map(Number); setLabelLock({wMm: w, hMm: h, src: 'manual'}); } saveLabelPrefs(); });
$('labelMedia') && $('labelMedia').addEventListener('change', saveLabelPrefs);
['labelNudgeX', 'labelNudgeY'].forEach(id => $(id) && $(id).addEventListener('input', () => { $(id === 'labelNudgeX' ? 'lnxv' : 'lnyv').textContent = $(id).value; saveLabelPrefs(); if(labelLock) setLabelLock(labelLock); }));
/* V1.8.0: label printers ask what is loaded when they connect (unless the printer reported it). Choice remembered per printer. */
const PAPER_CHOICES = [['roll', 'Continuous roll'], ['30x20', '30×20'], ['40x30', '40×30'], ['50x30', '50×30'], ['50x40', '50×40'], ['40x60', '40×60'], ['50x80', '50×80'], ['auto', 'Auto / not sure']];
function askPaper(){
  const e = $('printerNote'); if(!e || !dev) return;
  const key = 'fotitasPaper:' + (dev.name || '?'), last = (() => { try{ return localStorage.getItem(key); }catch(_){ return null; } })();
  e.innerHTML = '🏷 What is in the printer? ' + PAPER_CHOICES.map(([v, t]) => '<button type="button" class="chip" data-paper="'+v+'" style="margin:2px'+(v === last ? ';outline:2px solid #ec4899' : '')+'">'+t+'</button>').join('');
  e.hidden = false;
  e.onclick = ev => { const b = ev.target.closest('button[data-paper]'); if(!b) return; const v = b.dataset.paper; try{ localStorage.setItem(key, v); }catch(_){}
    if(v === 'roll'){ $('labelMedia').value = 'continuous'; $('labelSize').value = 'off'; setLabelLock(null); setPrinterNote('🧻 Continuous roll: prints are not cut to a label.'); }
    else if(v === 'auto'){ $('labelMedia').value = 'auto'; $('labelSize').value = 'off'; setLabelLock(null); setPrinterNote('🏷 Auto: change it any time in Advanced → Paper.'); }
    else { const [w, h] = v.split('x').map(Number); $('labelMedia').value = 'gap'; $('labelSize').value = v; setLabelLock({wMm: w, hMm: h, src: 'manual'}); }
    saveLabelPrefs(); e.onclick = null; log('Paper in the printer: '+b.textContent, 'ok'); };
}
restoreLabelPrefs();
try{ if(!localStorage.getItem('fotitasHeatDefaults179')){ localStorage.setItem('fotitasHeatDefaults179', '1');
  setTimeout(() => { if(+$('heatBudget').value === 200) $('heatBudget').value = 500; if(+$('heatHalf').value === 40) $('heatHalf').value = 20; if(+$('coolPause').value === 1){ $('coolPause').value = 0; $('cpv').textContent = '0s'; } ['heatBudget', 'heatHalf'].forEach(id => $(id).dispatchEvent(new Event('input'))); }, 1500); } }catch(_){}
$('printerModel').addEventListener('change', () => { try{ if(lastArgs) renderBitmapToView(...lastArgs); }catch(_){} });
$('printerVariant') && $('printerVariant').addEventListener('change', () => { curModel = MODEL_BY_ID[$('printerVariant').value] || curModel; fillVariant(); log('Printer model set by hand: '+(curModel ? curModel.label : '?'), 'ok'); });
$('printerModel').addEventListener('change', async () => {
  fillVariant();
  const p = printerById($('printerModel').value) || {id: 'custom', label: (REG.custom && REG.custom.name) || 'My printer profile', status: 'unverified'};
  if(dev && dev.gatt && dev.gatt.connected){
    log('Driver set by hand: '+p.label+' ['+p.status+']'+(modelReady(p.id) ? '' : ' — its characteristics are MISSING on this printer'), modelReady(p.id) ? 'ok' : 'err');
    await regListen();
  }
  fillWritable();
  updPrint();
});
$('btnConnect').addEventListener('click', connect);
$('btnSend').addEventListener('click', sendHex);
$('btnCopy').addEventListener('click', copyLog);
$('btnClear').addEventListener('click', () => { logEl.textContent = ''; });

renderPanoFrames();
syncSoftSliderVisibility();
updateCamSign(false);
log('FOTITAS V1.9.1 BETA ready ['+self.FOTITAS_CHANNEL+'] UA: '+navigator.userAgent);
log('Secure context: '+window.isSecureContext+' | Web Bluetooth: '+!!navigator.bluetooth);
autoReconnectKnown();

/* ---------- Styling (5 looks) ---------- */
function setTheme(t, quiet){
  if(t === 'zine') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
  document.querySelectorAll('#stylePanel button').forEach(b => b.classList.toggle('active', b.dataset.theme === t));
  try{ localStorage.setItem('fotitasTheme', t); }catch(_){}
  if(!quiet) log('Styling: '+t,'ok');
}
$('btnStyling').addEventListener('click', () => { $('stylePanel').hidden = !$('stylePanel').hidden; });
$('stylePanel').addEventListener('click', e => { const b = e.target.closest('button[data-theme]'); if(b) setTheme(b.dataset.theme); });
{ let t = 'zine'; try{ t = localStorage.getItem('fotitasTheme') || 'zine'; }catch(_){} setTheme(t, true); }

/* ---------- Mod Store (BETA, V1.3.4): show / hide modules. Hiding never deletes anything. ---------- */
const MODS = [
  {id: 'tabPanoCard',     icon: '🌅', name: 'Mural',            desc: 'Stitch photos into one long print', cat: 'make'},
  {id: 'tabDexpCard',     icon: '🎞', name: 'Double Exposure',  desc: 'Blend two photos', cat: 'make'},
  {id: 'tabZineCard',     icon: '🏷', name: 'Sticker',          desc: 'Useful, cute, labels, QR, favorites', cat: 'make'},
  {id: 'tabOpticCard',    icon: '🌀', name: 'Optical',          desc: 'Op-art patterns and long strips', cat: 'make'},
  {id: 'tabBookletCard',  icon: '📖', name: 'Zine Maker',       desc: '8-page mini-book from one sheet', cat: 'experience'},
  {id: 'tabCollageCard',  icon: '✂️', name: 'Decoupage',        desc: 'Cut out a person, a shape or a sticker outline', cat: 'transform'},
  {id: 'tabWeirdCard',    icon: '〰', name: 'Endless',          desc: 'Endless live scanner', cat: 'make'},
  {id: 'tabStereoCard',   icon: '👓', name: 'Stereoscopic 3D',  desc: '3D card from two shots', cat: 'experience'},
  {id: 'tabSelfoCard',    icon: '🤳', name: 'Selfomaton',       desc: 'Self-service photo booth for parties', cat: 'experience'},
  {id: 'tabPixelCard',    icon: '👾', name: 'Pixel Art',        desc: 'Draw pixel by pixel, or pixelate a photo', cat: 'transform'},
  {id: 'tabKidCard',      icon: '🧸', name: 'Kid mode',         desc: 'One giant button for little ones', cat: 'experience'},
  {id: 'tabBannerCard',   icon: '📜', name: 'Banner',           desc: 'A long sideways message with icons', cat: 'make'},
  {id: 'tabUsefulCard',   icon: '🗒', name: 'Useful',           desc: 'Quick notes, to-do, shopping, habits, week plan', cat: 'make'},
  {id: 'tabPaperCard',    icon: '📏', name: 'Paper & labels',   desc: 'What paper is in the printer: size, alignment, safe margin, darkness', cat: 'root'},
  {id: 'tabFontCard',     icon: '🔤', name: 'Fonts',            desc: 'One font for all mods, import your own', cat: 'root'},
  {id: 'tabPrinterWizCard', icon: '🔌', name: 'Connect your own printer', desc: 'Guided tests to make any printer work, shared with everyone', cat: 'root'},
  {id: 'tabStickerSheetCard', icon: '🔖', name: 'Sticker Sheet', desc: 'Grids of stickers or a collage, thermal or A4 PDF', cat: 'shape'},
  {id: 'tabReceiptCard',  icon: '🧾', name: 'Receipts',         desc: 'Your own shop receipts, with a till', cat: 'make'},
  {id: 'tabHaikuCard',    icon: '🌸', name: 'Haiku',            desc: 'Your haiku with a photo, 8 layouts', cat: 'shape'},
  {id: 'tabSmearCard',    icon: '🌊', name: 'Time Smear',       desc: 'Record once, smear time 9 ways', cat: 'make'},
  {id: 'tabMirrorCard',   icon: '🪞', name: 'Funny Mirror',     desc: 'Big head, tall, twins, kaleido', cat: 'transform'},
  {id: 'tabSketchCard',   icon: '✏️', name: 'Sketch',           desc: 'Pencil, ink, charcoal, hatching, live', cat: 'transform'},
  {id: 'tabSkinCard',     icon: '🎨', name: 'My skin',  desc: 'Your own look for the app: colours, background picture, texture, buttons, how the mods look', cat: 'root'},
  {id: 'tabStoryCard',    icon: '📚', name: 'Short story',  desc: 'Pictures with one or two lines of text each, printed as one long strip or one by one', cat: 'make'},
  {id: 'tabMaskCard',     icon: '🦌', name: 'Mask & Fawn', desc: 'Blur, dodge, burn and pixels with your finger; cut out the subject; put it on another picture', cat: 'transform'},
  {id: 'tabVideoCard',     icon: '🎬', name: 'Video', desc: '15-second videos of the live view with your mods, and the time-bending photobooth', cat: 'experience'},
  {id: 'tabUserModCard',  icon: '🧩', name: 'DIY mods',         desc: 'Make your own mod with an AI, or get one from the community (.fotitas files)', cat: 'diy'},
  {id: 'tabDoodleCard',   icon: '🖍', name: 'Doodle',           desc: 'Draw on the picture, rulers and symmetry', cat: 'transform', beta: true},
  {id: 'tabBlendCard',    icon: '🎭', name: 'Face Blend',       desc: 'Two faces become one (face model downloads when opened)', cat: 'make'}
];
const MOD_CATS = {all: 'All', make: '📷 MAKE', transform: '🔁 TRANSFORM', shape: '🖼 SHAPE', experience: '🎨 EXPERIENCES', root: '⚙️ ROOT', beta: '🧪 BETA LAB', diy: '🧩 DIY'};   /* V1.8.4: pipeline categories (docs/DECISIONS.md 2026-12-14) */
let modCat = 'all';
const MOD_MIN = ['tabZineCard', 'tabBoothCard'];
let modsOff = [];
try{ modsOff = JSON.parse(localStorage.getItem('fotitasModsOff') || '[]') || []; }catch(_){ modsOff = []; }
/* BETA mods start switched off: each one is added to the "off" list the first time this device sees it */
{ let seen = []; try{ seen = JSON.parse(localStorage.getItem('fotitasBetaSeen') || '[]') || []; }catch(_){}
  MODS.filter(m => m.beta && !seen.includes(m.id)).forEach(m => { if(!modsOff.includes(m.id)) modsOff.push(m.id); seen.push(m.id); });
  if(!seen.includes('dec9-fb')){ seen.push('dec9-fb'); modsOff = modsOff.filter(x => x !== 'tabBlendCard' && x !== 'tabAsciiCard' && x !== 'tabMorphCard'); try{ localStorage.setItem('fotitasModsOff', JSON.stringify(modsOff)); }catch(_){} }   /* Dec 9: Face Blend is a full mod now */
  try{ localStorage.setItem('fotitasBetaSeen', JSON.stringify(seen)); }catch(_){} }
function modsApply(){
  MODS.forEach(m => { const el = $(m.id); if(el){ el.hidden = modsOff.includes(m.id); el.dataset.cat = m.cat; } });
  const cats = $('modCats'); cats.innerHTML = '';
  Object.entries(MOD_CATS).forEach(([k, t]) => { const b = pillBtn(t); b.classList.toggle('active', modCat === k); b.addEventListener('click', () => { modCat = k; modsApply(); }); cats.appendChild(b); });
  if(modsOff.includes('tabPosterCard') && selectedStrips > 1){   /* a hidden poster must not keep splitting prints */
    const b = $('stripChoiceBar').querySelector('[data-strips="1"]'); if(b) b.click();
  }
  const g = $('modGrid'); g.innerHTML = '';
  let sep = false;
  { const diy = modCat === 'diy'; $('modGrid').hidden = diy; if($('msDiyBox')) $('msDiyBox').hidden = !(diy || modCat === 'all'); }
  MODS.filter(m => modCat === 'all' || (modCat === 'beta' ? m.beta : m.cat === modCat && !(m.beta && modCat !== 'beta'))).forEach(m => {
    if(m.beta && !sep && modCat === 'all'){ sep = true; const d = document.createElement('div'); d.className = 'mod-sep'; d.textContent = '🧪 BETA LAB: experiments, off until you add them. They may change or break.'; g.appendChild(d); }
    const on = KIT_EDIT ? KIT_EDIT.ids.includes(m.id) : !modsOff.includes(m.id), b = document.createElement('button');
    b.type = 'button'; b.className = 'mod-item' + (on ? '' : ' off'); b.dataset.mod = m.id; b.dataset.cat = m.cat;
    b.innerHTML = '<b>'+m.icon+' '+m.name+'<span class="mod-q" data-q="1" title="What is it?">?</span></b>'+(m.beta ? '<i class="beta-big">BETA</i>' : '')+'<span>'+m.desc+'</span><span class="mod-more" hidden></span><span class="mod-state">'+(on ? '✓ INSTALLED' : '+ ADD')+'</span>';
    g.appendChild(b);
  });
  $('modCount').textContent = (MODS.length - modsOff.length) + '/' + MODS.length;
  try{ localStorage.setItem('fotitasModsOff', JSON.stringify(modsOff)); }catch(_){}
}
$('modGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-mod]'); if(!b) return;
  const id = b.dataset.mod, m = MODS.find(x => x.id === id);
  if(e.target.closest('[data-q]')){ const mo = b.querySelector('.mod-more'); mo.textContent = (HELP[id] && HELP[id].what) || m.desc; mo.hidden = !mo.hidden; return; }
  if(KIT_EDIT){ KIT_EDIT.ids = KIT_EDIT.ids.includes(id) ? KIT_EDIT.ids.filter(x => x !== id) : KIT_EDIT.ids.concat([id]); kitSaveNow(); modsApply(); return; }   /* Dec 9b: picking a custom kit; V1.8.4 saved at every tap */
  modsOff = modsOff.includes(id) ? modsOff.filter(x => x !== id) : modsOff.concat([id]);
  log('Mod Store: '+m.name+(modsOff.includes(id) ? ' removed (hidden)' : ' installed'), 'ok');
  modsApply();
});
$('btnModAll').addEventListener('click', () => { modsOff = []; modsApply(); log('Mod Store: all modules installed', 'ok'); });
$('btnModMin').addEventListener('click', () => { modsOff = MODS.map(m => m.id).filter(id => !MOD_MIN.includes(id)); modsApply(); log('Mod Store: minimal kit', 'ok'); });
/* Dec 9b: three custom kits you name and fill yourself */
let KIT_EDIT = null, MOD_KITS = [];
try{ MOD_KITS = JSON.parse(localStorage.getItem('fotitasModKits') || '[]') || []; }catch(_){}
while(MOD_KITS.length < 3) MOD_KITS.push({name: 'Custom ' + (MOD_KITS.length + 1), ids: []});
function kitsRender(){
  const h = $('modKits'); h.innerHTML = '';
  MOD_KITS.forEach((k, i) => { const w = document.createElement('span'); w.className = 'kit-pill';
    const a = document.createElement('button'); a.type = 'button'; a.className = 'pill'; a.textContent = k.name + (k.ids.length ? '' : ' (empty)'); a.addEventListener('click', () => { if(!k.ids.length){ kitEdit(i); return; } const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
      fotiAsk('🧩 ' + k.name, T('Show only the mods of this kit? The others are hidden, not deleted.') + ' (' + k.ids.length + ')', [['✓ ' + T('Use this kit'), () => { const prev = modsOff.slice(); modsOff = MODS.map(m => m.id).filter(id => !k.ids.includes(id)); modsApply(); log('Mod Store: ' + k.name, 'ok'); void prev; }], ['✏ ' + T('Edit'), () => kitEdit(i)], [T('Cancel')]]); });
    const e = document.createElement('button'); e.type = 'button'; e.className = 'pill kit-edit'; e.textContent = '✏'; e.title = 'Edit this kit'; e.addEventListener('click', () => kitEdit(i));
    w.append(a, e); h.appendChild(w); });
}
function kitSaveNow(){ if(!KIT_EDIT) return; MOD_KITS[KIT_EDIT.i] = {name: ($('modKitName').value || '').trim() || 'Custom ' + (KIT_EDIT.i + 1), ids: KIT_EDIT.ids.slice()}; try{ localStorage.setItem('fotitasModKits', JSON.stringify(MOD_KITS)); }catch(_){} }
function kitEdit(i){ KIT_EDIT = {i, ids: MOD_KITS[i].ids.length ? MOD_KITS[i].ids.slice() : MODS.map(m => m.id).filter(id => !modsOff.includes(id)), before: MOD_KITS[i].ids.slice()};   /* V1.8.4: a new kit starts from what you have installed */ $('modKitName').value = MOD_KITS[i].name; $('modKitEdit').hidden = false; $('tabModBody').classList.add('kit-editing'); kitSaveNow(); modsApply(); try{ $('modKitEdit').scrollIntoView({block: 'center', behavior: 'smooth'}); }catch(_){} }
function kitDone(save){ if(save && KIT_EDIT) kitSaveNow(); else if(KIT_EDIT){ MOD_KITS[KIT_EDIT.i].ids = KIT_EDIT.before; try{ localStorage.setItem('fotitasModKits', JSON.stringify(MOD_KITS)); }catch(_){} }
  KIT_EDIT = null; $('modKitEdit').hidden = true; $('tabModBody').classList.remove('kit-editing'); kitsRender(); modsApply(); }
$('modKitName').addEventListener('input', kitSaveNow);
$('btnKitSave').addEventListener('click', () => kitDone(true)); $('btnKitCancel').addEventListener('click', () => kitDone(false));
kitsRender();
modsApply();

/* ====================== V1.7.3 (Dec 7): General ====================== */
/* flip camera: colourful, changes colour on every tap */
{ let fc = 0; $('btnFlipLive').addEventListener('click', () => { const b = $('btnFlipLive'); b.classList.remove('c1', 'c2', 'c3'); fc = (fc + 1) % 4; if(fc) b.classList.add('c' + fc); }); }

/* idle printer: auto-disconnect after N minutes without printing (Advanced & Debug) */
let btLastUse = Date.now();
function idleMin(){ try{ const v = localStorage.getItem('fotitasIdleMin'); return v === null ? 10 : +v; }catch(_){ return 10; } }
$('idleMin').value = String(idleMin());
$('idleMin').addEventListener('change', () => { try{ localStorage.setItem('fotitasIdleMin', $('idleMin').value); }catch(_){} btLastUse = Date.now(); log(+$('idleMin').value ? 'The printer disconnects after ' + $('idleMin').value + ' min without printing.' : 'Auto-disconnect off.', 'ok'); });
{ const _ss = setState; setState = function(c){ if(c) btLastUse = Date.now(); return _ss.apply(this, arguments); }; }
{ const _dp = doPrint; doPrint = async function(){ btLastUse = Date.now(); try{ return await _dp.apply(this, arguments); } finally { btLastUse = Date.now(); } }; }
{ const _so = sessionOpen; sessionOpen = function(){ btLastUse = Date.now(); return _so.apply(this, arguments); }; }
setInterval(() => { if(printing || (typeof slitActive !== 'undefined' && slitActive) || (typeof SO !== 'undefined' && SO.on)) btLastUse = Date.now(); }, 5000);   /* a running booth / scan / print is never idle */
setInterval(() => {
  const m = idleMin(); if(!m || printing || !(dev && dev.gatt && dev.gatt.connected)) return;
  if(Date.now() - btLastUse > m * 60000){ disconnect(); log('💤 Printer disconnected: nothing printed for ' + m + ' min (saves its battery). Tap Bluetooth to connect again. Change this in Advanced & Debug.', 'warn'); }
}, 20000);

/* UNDO / REDO for any mod: the photo + every Look / Frame / Strip / mod setting */
const UNDO = {stack: [], i: -1, busy: false, t: 0, max: 25};
function undoScope(){ return [...document.querySelectorAll('#lfGrid input[id], #lfGrid select[id], #lfGrid textarea[id], #tabGrid input[id], #tabGrid select[id], #tabGrid textarea[id]')].filter(e => !e.closest('#tabSelfoCard, #tabKidCard, #tabModCard, #tabBlendCard')); }
function undoSnap(){ const v = {}; undoScope().forEach(e => { if(e.type === 'file') return; v[e.id] = (e.type === 'checkbox' || e.type === 'radio') ? e.checked : e.value; }); return {src, look: currentLookKey, v}; }
function undoSame(a, b){ if(!a || !b || a.src !== b.src) return false; for(const k in a.v) if(a.v[k] !== b.v[k]) return false; return true; }
function undoPush(){
  if(UNDO.busy) return; const s = undoSnap(); if(undoSame(UNDO.stack[UNDO.i], s)) return;
  UNDO.stack = UNDO.stack.slice(0, UNDO.i + 1); UNDO.stack.push(s); if(UNDO.stack.length > UNDO.max) UNDO.stack.shift(); UNDO.i = UNDO.stack.length - 1; undoSync();
}
function undoLater(){ clearTimeout(UNDO.t); UNDO.t = setTimeout(undoPush, 450); }
function undoSync(){ if(document.body.classList.contains('doodling')){ $('btnUndo').disabled = false; $('btnRedo').disabled = false; return; } $('btnUndo').disabled = UNDO.i <= 0; $('btnRedo').disabled = UNDO.i >= UNDO.stack.length - 1; }
function undoGo(d){
  const n = UNDO.i + d; if(n < 0 || n >= UNDO.stack.length) return; clearTimeout(UNDO.t);
  const s = UNDO.stack[n]; UNDO.busy = true; UNDO.i = n;
  try{
    if(s.look && s.look !== currentLookKey && typeof applyLook === 'function') try{ applyLook(s.look); }catch(_){}
    undoScope().forEach(e => { if(!(e.id in s.v)) return; const cur = (e.type === 'checkbox' || e.type === 'radio') ? e.checked : e.value; if(cur === s.v[e.id]) return;
      if(e.type === 'checkbox' || e.type === 'radio') e.checked = s.v[e.id]; else e.value = s.v[e.id];
      try{ e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); }catch(_){} });
    if(s.src && s.src !== src){ src = s.src; if(src) src.keepView = true; }
    draw();
  } finally { UNDO.busy = false; undoSync(); }
}
$('btnUndo').addEventListener('click', e => { if(document.body.classList.contains('doodling')){ $('dpUndo').click(); return; } undoGo(-1); }); $('btnRedo').addEventListener('click', e => { if(document.body.classList.contains('doodling')){ $('dpRedo').click(); return; } undoGo(1); });   /* V1.8.2: ↶ ↷ undo strokes while doodling */
document.addEventListener('keydown', e => { if(!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; e.preventDefault(); undoGo(e.shiftKey ? 1 : -1); });
['input', 'change'].forEach(ev => { $('lfGrid').addEventListener(ev, undoLater); $('tabGrid').addEventListener(ev, undoLater); });
{ const _d = draw; let lastS = null; draw = function(){ const r = _d.apply(this, arguments); if(src && src !== lastS && !UNDO.busy && !stream){ lastS = src; undoLater(); } return r; }; }
undoSync();

/* ====================== Dec 9: mod ON switch ======================
   Closing a mod keeps its effect. While a closed mod is still active, its bubble shows a switch in place of its name
   (the icon stays): tap it to switch the mod off and get the photo from before the mod back. */
{ const ao = document.getElementById('acctOverlay'); if(ao){ const f = () => document.body.classList.toggle('acct-open', !ao.hidden); new MutationObserver(f).observe(ao, {attributes: true, attributeFilter: ['hidden']}); f(); } }   /* Dec 9: profile scrolls, page behind stays still */
{ const cb = document.getElementById('chalBox'), cp = document.getElementById('chalPanel'); if(cb && cp) cp.appendChild(cb); }
let lastPlainSrc = null, lastDrawnSrc = null; const modBase = new WeakMap();   /* V1.8.1: the picture shown before each mod, to go back to */
{ const _d2 = draw; draw = function(){
  if(src && !src.mod){ if(src !== lastPlainSrc) stkKeepBase = false; lastPlainSrc = src; }
  if(src && src.mod && src !== lastDrawnSrc && lastDrawnSrc && !modBase.has(src)) modBase.set(src, lastDrawnSrc.mod && modBase.get(lastDrawnSrc) && lastDrawnSrc.mod === src.mod ? modBase.get(lastDrawnSrc) : lastDrawnSrc);
  lastDrawnSrc = src;
  if(preFx && src && !src.mod && !src.pano){ try{ const el = src.el; const c0 = document.createElement('canvas'), [w0, h0] = dim(el); c0.width = w0; c0.height = h0; c0.getContext('2d').drawImage(el, 0, 0); const m = preFx(c0); src = {el: m, w: m.width, h: m.height, mod: 'mirror', base: src}; }catch(_){} }
  return _d2.apply(this, arguments); }; }
const bmOn = bm => !!(src && src.mod === 'beta' && src.bm === bm);
const fxOn = k => !!(typeof betaFx === 'function' && betaFx && betaFx.mod === k);
const MOD_ON = {
  tabPanoCard: () => !!(src && src.mod === 'fresco'), tabDexpCard: () => !!(src && src.mod === 'dexp'), tabZineCard: () => !!(src && src.mod === 'zine'),
  tabOpticCard: () => !!(src && src.mod === 'optic') || activeZineSubTab === 'p3Optic', tabCollageCard: () => !!(src && src.mod === 'collage'),
  tabPixelCard: () => !!(typeof PX !== 'undefined' && PX.on), tabWeirdCard: () => !!(src && src.mod === 'weird'), tabStereoCard: () => !!(src && src.mod === 'stereo'),
  tabStickerSheetCard: () => bmOn('sticker'), tabReceiptCard: () => bmOn('receipt'), tabSmearCard: () => bmOn('smear'), tabHaikuCard: () => bmOn('haiku'),
  tabSketchCard: () => fxOn('sketch'), tabMirrorCard: () => !!(preFx && preFx.mod === 'mirror'), tabDoodleCard: () => bmOn('doodle') || document.body.classList.contains('doodling') || !!(src && src.doodled),
  tabFrameCard: () => $('frame').value !== 'none' || $('stampOpt').value !== 'none' || !!$('caption').value.trim(),
  tabBlendCard: () => !!(src && src.mod === 'blend'), tabBannerCard: () => !!(src && src.mod === 'banner'), tabUsefulCard: () => !!(src && src.mod === 'useful'), tabPaperCard: () => !!labelLock
};
function modOff(id){
  const c = $(id);
  if(id === 'tabMaskCard'){ try{ clearTimeout(MF.t); cancelAnimationFrame(MF.raf); }catch(_){} }
  if(id === 'tabPaperCard'){   /* V1.8.3: turning Paper & labels off = back to the roll, with its defaults (asks first) */
    if(labelLock && !confirm((window.__i18n ? window.__i18n.tr('Turn off labels and go back to the continuous roll with default settings?') : 'Turn off labels and go back to the continuous roll with default settings?'))) { modSwSync(); return; }
    $('labelSize').value = 'off'; $('labelMedia').value = 'continuous'; setLabelLock(null);
    ['labelNudgeX', 'labelNudgeY'].forEach(k => { $(k).value = 0; $(k).dispatchEvent(new Event('input')); });
    Object.assign(LBL, {orient: 'P', bleed: 1, panX: .5, panY: .5}); lblSave(); try{ saveLabelPrefs(); }catch(_){}
    try{ const v = JSON.parse(localStorage.getItem('fotitasLighter') || '{}'); delete v[$('printerModel').value]; localStorage.setItem('fotitasLighter', JSON.stringify(v)); }catch(_){}
    try{ lpLoad(); }catch(_){} if(src) draw();
    if(c && c.classList.contains('open')){ const t = c.querySelector(':scope > .tab-toggle'); if(t) t.click(); }
    modSwSync(); log('Paper & labels off: continuous roll, default settings.', 'ok'); return;
  }
  if(id === 'tabPixelCard'){ if(typeof pxLiveStop === 'function' && PX.live){ pxLiveStop(); if(stream) stopCam(); } pxPower(false); }
  else if(id === 'tabMirrorCard'){ preFx = null; if(src && src.mod === 'mirror' && src.base) src = src.base; if(stream) liveFxStart(); }
  else if(id === 'tabSketchCard'){ betaFx = null; }
  else if(id === 'tabFrameCard'){ $('frame').value = 'none'; $('stampOpt').value = 'none'; $('caption').value = ''; ['frame', 'stampOpt', 'caption'].forEach(k => { $(k).dispatchEvent(new Event('input', {bubbles: true})); $(k).dispatchEvent(new Event('change', {bubbles: true})); }); }
  else if(id === 'tabOpticCard'){ if(activeZineSubTab === 'p3Optic') activeZineSubTab = stickerTab(); }
  else if(id === 'tabDoodleCard'){ try{ DP2_noKeep(); dpShow(false); dpZoom(1); }catch(_){} if(src && src.doodled && src.base){ src = src.base; src.keepView = true; } }
  if(src && src.mod && id !== 'tabPixelCard' && id !== 'tabMirrorCard' && id !== 'tabSketchCard' && id !== 'tabFrameCard'){
    const back = (lastPlainSrc && !lastPlainSrc.mod) ? lastPlainSrc : (modBase.get(src) || null);
    const made = /^(banner|useful|label|fonts|optic|receipt|haiku|story)$|^gen:|^umod:/.test(String(src.mod)); if(src.mod === 'banner') sidewaysBanner = false;   /* V1.8.2: generated pictures never stay behind */
    if(back) src = back; else if(made) src = null; else { const keep = last && last.canvas ? last.canvas : (src.el || null); src = keep ? {el: keep, w: keep.width, h: keep.height} : null; if(src) log('Kept the picture as it was (no earlier photo to go back to).', 'ok'); }   /* V1.8.1: Sticker sheet off left an empty stage */
    if(src) src.keepView = true; }
  if(src) draw(); else { last = null; try{ schedule(); }catch(_){} }
  if(c && c.classList.contains('open')){ const t = c.querySelector(':scope > .tab-toggle'); if(t) t.click(); }
  modSwSync(); log((c ? c.querySelector('.chev .tn').textContent.trim() : 'Mod') + ' off', 'ok');
}
function modSwSync(){
  Object.keys(MOD_ON).forEach(id => { const c = $(id); if(!c) return; let on = false; try{ on = MOD_ON[id](); }catch(_){} c.classList.toggle('mod-on', on); });
}
function decorateTabToggle(t){
  const c = t.closest('.tab-card'), ch = t.querySelector('.chev');
  if(ch && !ch.querySelector('.tn')){   /* icon and name in two boxes: a second line starts under the name, not under the icon */
    const first = ch.firstChild; let icon = '';
    if(first && first.nodeType === 1 && first.tagName.toLowerCase() === 'svg'){ icon = first.outerHTML; first.remove(); }
    else { const m = ch.textContent.match(/^\s*(\S+)\s+/); if(m && !/^[A-Za-z]/.test(m[1])){ icon = m[1]; ch.firstChild.textContent = ch.firstChild.textContent.replace(/^\s*\S+\s+/, ''); } }
    const rest = ch.innerHTML; ch.innerHTML = '<i class="ti">' + icon + '</i><span class="tn">' + rest + '</span>';
  }
  if(!MOD_ON[c.id]) return;
  const sw = document.createElement('span'); sw.className = 'mod-sw'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', 'true'); sw.title = 'ON: tap to switch it off'; sw.innerHTML = '<i></i><b>ON</b>';
  sw.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); modOff(c.id); });
  ch.after(sw);
}
document.querySelectorAll('#tabGrid > .tab-card > .tab-toggle, #lfGrid > .tab-card > .tab-toggle').forEach(decorateTabToggle);
document.querySelectorAll('#lfGrid > .tab-card > .tab-toggle .chev').forEach(ch => { if(ch.querySelector('.tn')) return; const first = ch.firstChild; let icon = '';
  if(first && first.nodeType === 1 && first.tagName.toLowerCase() === 'svg'){ icon = first.outerHTML; first.remove(); } else { const m = ch.textContent.match(/^\s*(\S+)\s+/); if(m){ icon = m[1]; ch.firstChild.textContent = ch.firstChild.textContent.replace(/^\s*\S+\s+/, ''); } }
  ch.innerHTML = '<i class="ti">' + icon + '</i><span class="tn">' + ch.innerHTML + '</span>'; });
setInterval(modSwSync, 600);

/* ---------- Profiles (V1.3.7): name + password, settings and Roll saved on THIS device (IndexedDB) ----------
   No server: nothing leaves the phone. The password is checked with a salted PBKDF2 hash; data is not encrypted. */
const ACCT = {db: null, user: null, saved: new Set(), syncing: false, timer: 0, setTimer: 0};
function acctDb(){
  if(ACCT.db) return Promise.resolve(ACCT.db);
  return new Promise((res, rej) => {
    if(!window.indexedDB){ rej(new Error('No IndexedDB in this browser')); return; }
    const r = indexedDB.open('fotita', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('profiles', {keyPath: 'name'}); d.createObjectStore('roll', {keyPath: ['name', 't']}).createIndex('byName', 'name'); };
    r.onsuccess = () => { ACCT.db = r.result; res(ACCT.db); };
    r.onerror = () => rej(r.error);
  });
}
function idb(store, mode, fn){
  return acctDb().then(d => new Promise((res, rej) => { const tx = d.transaction(store, mode), st = tx.objectStore(store); const out = fn(st); tx.oncomplete = () => res(out && typeof out === 'object' && 'readyState' in out ? out.result : out); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }));
}
const acctGet = name => idb('profiles', 'readonly', st => st.get(name));
const acctPut = rec => idb('profiles', 'readwrite', st => st.put(rec));
async function acctHash(pass, salt){
  const enc = new TextEncoder(), c = (window.crypto && crypto.subtle) ? crypto.subtle : null;
  if(!c) throw new Error('This browser cannot hash passwords (needs HTTPS)');
  const k = await c.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await c.deriveBits({name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256'}, k, 256);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
}
const acctKey = n => String(n || '').trim().toLowerCase();
/* V1.7.3: text and frame belong to one picture (kept in its Roll item), not to the account: a fresh start is blank */
const PER_PICTURE = ['caption', 'frame', 'stampOpt', 'stCap'];
/* V1.8.3: an account keeps only app-wide settings (Look, printer, Advanced). Mod controls stayed in it before, so signing in
   brought back a sticker, a Funny Mirror or a filter on start-up (owner report 2026-12-13). Old saved settings are filtered too. */
function acctKeep(id){ const el = $(id); if(!el || el.type === 'password' || /pass|recovery|^del/i.test(id)) return false; if(/^(fnGlobal|posterRes|posterScaleMode)$/.test(id)) return true; const card = el.closest('.tab-card'); return !card || card.id === 'tabLookCard'; }
function acctForm(f){ f = Object.assign({}, f || {}); PER_PICTURE.forEach(k => delete f[k]); Object.keys(f).forEach(k => { if(!acctKeep(k)) delete f[k]; }); return f; }
function acctSettings(){
  let theme = 'zine'; try{ theme = localStorage.getItem('fotitasTheme') || 'zine'; }catch(_){}
  return {form: acctForm(collectForm()), theme, modsOff: modsOff.slice(), printerModel: $('printerModel').value, look: currentLookKey};
}
async function acctSaveSettings(){
  if(!ACCT.user) return;
  const rec = await acctGet(ACCT.user.key); if(!rec) return;
  rec.settings = acctSettings(); rec.updated = Date.now();
  await acctPut(rec);
}
async function acctSyncRoll(){
  if(!ACCT.user || ACCT.syncing) return;
  ACCT.syncing = true;
  try{
    const name = ACCT.user.key, now = new Set(historyQueue.map(it => it.t));
    for(const it of historyQueue){
      if(ACCT.saved.has(it.t)) continue;
      const o = await serializeItem(it); o.name = name; o.t = it.t;
      await idb('roll', 'readwrite', st => st.put(o)); ACCT.saved.add(it.t);
    }
    for(const t of Array.from(ACCT.saved)) if(!now.has(t)){ await idb('roll', 'readwrite', st => st.delete([name, t])); ACCT.saved.delete(t); }
  }catch(e){ log('Profile: saving the Roll failed: '+errStr(e), 'err'); }
  ACCT.syncing = false;
  acctInfo();
}
function acctSoon(){ if(!ACCT.user) return; clearTimeout(ACCT.timer); ACCT.timer = setTimeout(acctSyncRoll, 900); }
function acctSettingsSoon(){ if(!ACCT.user) return; clearTimeout(ACCT.setTimer); ACCT.setTimer = setTimeout(() => acctSaveSettings().catch(()=>{}), 1500); }
async function acctLoad(rec){
  ACCT.user = {key: rec.name, display: rec.display || rec.name}; ACCT.saved = new Set();
  const st = rec.settings;
  if(st){
    if(st.form) applyForm(acctForm(st.form));
    if(st.theme) setTheme(st.theme, true);
    if(Array.isArray(st.modsOff)){ modsOff = st.modsOff.slice(); modsApply(); }
    if(st.printerModel && printerById(st.printerModel)) $('printerModel').value = st.printerModel;
    if(st.look && LOOKS[st.look] && typeof applyLook === 'function'){ try{ applyLook(st.look); if(st.form) applyForm(acctForm(st.form)); }catch(_){} }
  }
  const items = await idb('roll', 'readonly', s2 => s2.index('byName').getAll(rec.name));
  historyQueue.length = 0;
  for(const o of (items || [])){ if(!memAllow(MEM_ITEM_EST, 'the rest of your saved Roll')) break; try{ const it = await deserializeItem(o); if(it){ it.t = o.t; historyQueue.push(it); ACCT.saved.add(o.t); } }catch(_){} }
  historyQueue.sort((a, b) => b.t - a.t);
  renderHistory(); if(typeof schedule === 'function') schedule();
  try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().then(ok => log('Profile storage '+(ok ? 'marked persistent' : 'may be cleared by the browser if space runs low'), ok ? 'ok' : 'err')); }catch(_){}
  $('btnAccount').classList.add('on'); $('btnAccount').title = 'Signed in: '+ACCT.user.display;
  try{ allModsOff(); }catch(_){}
  log('Signed in as '+ACCT.user.display+' · '+historyQueue.length+' roll items restored', 'ok');
  acctInfo();
}
function acctInfo(){
  if(!ACCT.user) return;
  $('acctWho').textContent = 'Signed in as ' + ACCT.user.display;
  $('acctInfo').textContent = historyQueue.length + ' roll items and your settings are saved on this device. Changes save by themselves.';
}
function acctShow(){
  const on = !!ACCT.user;
  $('acctForm').hidden = on; $('acctSigned').hidden = !on; $('btnAcctSkip').textContent = on ? 'Close' : 'Continue without signing in';
  $('acctMsg').textContent = ''; acctInfo();
  $('acctOverlay').hidden = false;
}
const acctMsg = t => { $('acctMsg').textContent = t; };
async function acctSignIn(create){
  const display = $('acctName').value.trim(), key = acctKey(display), pass = $('acctPass').value;
  if(!key){ acctMsg('Type a name.'); return; }
  if(pass.length < 4){ acctMsg('Password: 4 characters or more.'); return; }
  try{
    const rec = await acctGet(key);
    if(create){
      if(rec){ acctMsg('That name is taken on this device. Sign in instead.'); return; }
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
      const nrec = {name: key, display, salt, hash: await acctHash(pass, salt), created: Date.now(), updated: Date.now(), settings: acctSettings()};
      await acctPut(nrec);
      await acctLoad(nrec); await acctSyncRoll();
      log('Profile created: '+display+' (current settings and Roll kept)', 'ok');
    } else {
      if(!rec){ acctMsg('No profile with that name on this device.'); return; }
      if(await acctHash(pass, rec.salt) !== rec.hash){ acctMsg('Wrong password.'); return; }
      await acctLoad(rec);
    }
    try{ if($('acctStay').checked) localStorage.setItem('fotitaUser', key); else localStorage.removeItem('fotitaUser'); localStorage.removeItem('fotitaGuest'); }catch(_){}
    $('acctPass').value = ''; $('acctOverlay').hidden = true;
  }catch(e){ acctMsg(errStr(e)); log('Profile error: '+errStr(e), 'err'); }
}
async function acctSignOut(){
  if(!ACCT.user) return;
  await acctSaveSettings().catch(()=>{}); await acctSyncRoll();
  log('Signed out: '+ACCT.user.display, 'ok');
  ACCT.user = null; ACCT.saved = new Set(); try{ sessionClear(); }catch(_){}
  historyQueue.length = 0; renderHistory();
  try{ localStorage.removeItem('fotitaUser'); }catch(_){}
  $('btnAccount').classList.remove('on'); $('btnAccount').title = 'Your profile';
  acctShow();
}
async function acctDelete(){
  if(!ACCT.user) return;
  const key = ACCT.user.key;
  await idb('profiles', 'readwrite', st => st.delete(key));
  for(const t of Array.from(ACCT.saved)) await idb('roll', 'readwrite', st => st.delete([key, t]));
  log('Profile deleted: '+ACCT.user.display+' (the Roll on screen is kept until you reload)', 'ok');
  ACCT.user = null; ACCT.saved = new Set(); try{ sessionClear(); }catch(_){}
  try{ localStorage.removeItem('fotitaUser'); }catch(_){}
  $('btnAccount').classList.remove('on'); acctShow();
}
  $('prefCompact').checked = localStorage.getItem('fotitasCompactMode') !== '0';
  document.body.classList.toggle('compact-mode', $('prefCompact').checked);
  $('prefCompact').addEventListener('change', e => { document.body.classList.toggle('compact-mode', e.target.checked); try{localStorage.setItem('fotitasCompactMode',e.target.checked?'1':'0');}catch(_){} });
  /* V1.8.2: three layouts; minimal = 4 icons per line, the green ON stays visible */
  { let lay = 'compact'; try{ lay = localStorage.getItem('fotitasLayout') || ($('prefCompact').checked ? 'compact' : 'normal'); }catch(_){}
    const setLay = v => { $('prefLayout').value = v; document.body.classList.toggle('minimal-mode', v === 'minimal'); $('prefCompact').checked = v !== 'normal'; document.body.classList.toggle('compact-mode', v !== 'normal'); try{ localStorage.setItem('fotitasLayout', v); localStorage.setItem('fotitasCompactMode', v !== 'normal' ? '1' : '0'); }catch(_){} };
    setLay(lay); $('prefLayout').addEventListener('change', e => setLay(e.target.value)); }
$('btnAccount').addEventListener('click', acctShow);
$('btnAcctIn').addEventListener('click', () => acctSignIn(false));
$('btnAcctNew').addEventListener('click', () => acctSignIn(true));
$('acctPass').addEventListener('keydown', e => { if(e.key === 'Enter') acctSignIn(false); });
$('btnAcctOut').addEventListener('click', acctSignOut);
$('btnAcctSaveNow').addEventListener('click', async () => { await acctSaveSettings().catch(()=>{}); await acctSyncRoll(); log('Profile saved', 'ok'); });
let acctDelArmed = 0;
$('btnAcctDel').addEventListener('click', () => {
  if(Date.now() - acctDelArmed > 4000){ acctDelArmed = Date.now(); $('btnAcctDel').textContent = 'Tap again to delete for good'; return; }
  $('btnAcctDel').textContent = 'Delete this profile'; acctDelete();
});
$('btnAcctSkip').addEventListener('click', () => { $('acctOverlay').hidden = true; if(!ACCT.user){ try{ localStorage.setItem('fotitaGuest', '1'); }catch(_){} } });
/* save on every change */
{ const _rh = renderHistory; renderHistory = function(){ _rh.apply(this, arguments); acctSoon(); }; }
document.addEventListener('change', e => { if(e.target && e.target.closest && e.target.closest('#acctOverlay')) return; acctSettingsSoon(); }, true);
document.addEventListener('click', e => { if(e.target && e.target.closest && e.target.closest('#stylePanel,#modGrid,.look-pill,[data-look]')) acctSettingsSoon(); }, true);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden' && ACCT.user){ acctSaveSettings().catch(()=>{}); acctSyncRoll(); } });
/* start: remembered profile → sign in silently; first visit → show the sign-in card */
(async () => {
  let u = null, guest = false; try{ u = localStorage.getItem('fotitaUser'); guest = !!localStorage.getItem('fotitaGuest'); }catch(_){}
  if(u){ try{ const rec = await acctGet(u); if(rec){ await acctLoad(rec); return; } }catch(e){ log('Profile: could not open saved profile: '+errStr(e), 'err'); } }
  if(!guest) acctShow();
})();

/* ====================== V1.4.0: help, Community, Collage, Selfomaton ====================== */

/* ---------- Help: a faded "?" beside each module name; the top-bar ? turns them on / off ---------- */
const HSVG = inner => '<svg viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="1.5" width="197" height="107" rx="6" fill="#fffdf6" stroke-width="1.5"/>' + inner + '</svg>';
const HELP = {
  tabLookCard: {t: 'Look', what: 'Turns your photo into a black-and-white print: choose a look (dither style) and tune brightness, contrast, gamma and the dot pattern.',
    pic: HSVG('<rect x="20" y="18" width="70" height="74"/><circle cx="55" cy="48" r="14"/><path d="M28 86l20-20 14 12 10-8 14 16"/><path d="M110 55h20"/><path d="M124 48l8 7-8 7"/><rect x="142" y="18" width="40" height="74" fill="#111"/><rect x="148" y="24" width="28" height="50" fill="#fff" stroke="none"/><path d="M150 82h24" stroke="#fff"/>'),
    ideas: ['Try 3 looks on the same photo and print them side by side.', 'Add the date as a caption for a diary page.', 'Polaroid frame + name = instant name tag.']},
  tabBoothCard: {t: 'Photomaton', what: 'A photo booth: timed shots, booth strips of 3 or 4, and a slow "scan" photo where moving people stretch and bend.',
    pic: HSVG('<rect x="80" y="8" width="40" height="94"/><rect x="86" y="14" width="28" height="22"/><rect x="86" y="42" width="28" height="22"/><rect x="86" y="70" width="28" height="22"/><circle cx="100" cy="23" r="5"/><circle cx="100" cy="51" r="5"/><circle cx="100" cy="79" r="5"/>'),
    ideas: ['Strip ×4 with friends: same pose, four moods.', 'Scan mode: move your head during the scan for a melting face.', 'Glue strips in a zine as a party diary.']},
  tabPosterCard: {t: 'Poster Strip', what: 'Splits one image into 2 to 10 strips so you can print a poster wider than the paper and tape the strips side by side.',
    pic: HSVG('<rect x="30" y="14" width="34" height="82"/><rect x="70" y="14" width="34" height="82"/><rect x="110" y="14" width="34" height="82"/><path d="M40 70c20-40 60-40 90 0" /><circle cx="87" cy="40" r="10"/><path d="M158 30l12-8M158 80l12 8" />'),
    ideas: ['Print a 5-strip portrait and hang it on a door.', 'SD mode gives big chunky pixels: great for posters.', 'Each guest prints one strip of a giant group photo.']},
  tabPanoCard: {t: 'Mural', what: 'Stitches several photos into one very long print (up to metres). Add frames from the camera or the library, reorder them, print.',
    pic: HSVG('<rect x="10" y="30" width="180" height="50"/><path d="M10 70l30-25 25 20 30-30 35 30 25-15 35 25"/><path d="M55 30v50M100 30v50M145 30v50" stroke-dasharray="4 4"/>'),
    ideas: ['Walk down a street and shoot every 5 steps.', 'Make a timeline of a day: one photo per hour.', 'SD mode if you add many photos on a phone.']},
  tabDexpCard: {t: 'Double Exposure', what: 'Blends two photos into one, like old film shot twice: a face filled with trees, a city inside a silhouette.',
    pic: HSVG('<circle cx="80" cy="55" r="34"/><circle cx="120" cy="55" r="34"/><path d="M100 30v50"/>'),
    ideas: ['Profile portrait + a forest.', 'Two friends blended into one face.', 'Your hand + the sky.']},
  tabFrameCard: {t: 'Frame', what: 'Put a border and your text around the picture: instant film, cinema stub, film, stamp, receipt, comic and more. Choose the font, size and where the text sits.',
    pic: HSVG('<rect x="55" y="12" width="90" height="86" rx="3"/><rect x="65" y="20" width="70" height="56" fill="#111"/>'),
    ideas: ['Instant film + a name for party guests.', 'Receipt frame with the date for a diary.', 'Comic frame + "POW!" on a pet photo.']},
  tabStripCard: {t: 'Strip', what: 'Cuts the picture into 2–8 long strips that you print one by one and tape side by side into a big poster. Only active while this tab is open.',
    pic: HSVG('<rect x="40" y="15" width="38" height="80"/><rect x="82" y="15" width="38" height="80"/><rect x="124" y="15" width="38" height="80"/>'),
    ideas: ['A 3-strip poster of your band.', 'Tape strips with a gap for a window effect.', 'A 6-strip portrait for the fridge.']},
  tabPixelCard: {t: 'Pixel Art', what: 'Switch it ON and the stage becomes a pixel canvas. Start from your photo (7 filters + brightness / contrast) or a blank grid, in black & white or a colour palette. Tools: ✏️ Pencil draws pixels · ⌫ Eraser puts paper back · 🪣 Fill colours a whole area · ▦ Dither paints every other pixel (checkerboard shading) · 💧 Pick takes a colour from your drawing · ✋ Move drags the view when zoomed · ⇋ Mirror copies the left half to the right · # Grid shows / hides the lines (never printed) · ↶ ↷ Undo / Redo. Size = how big the canvas is on screen, Zoom = magnify to fix single pixels.',
    pic: HSVG('<path d="M60 30h20v20H60zM80 30h20v20H80zM120 30h20v20h-20zM100 50h20v20h-20zM60 70h20v20H60zM140 70h20v20h-20zM80 90h60v20H80z" fill="#111"/>'),
    ideas: ['A 16-pixel portrait of your cat.', 'Game Boy palette selfie.', 'Mirror mode: draw half a creature, get a whole one.']},
  tabStickerSheetCard: {t: 'Sticker Sheet', what: 'Fill a sheet with stickers (circle, heart, star…) or a collage layout. Choose the grid and spacing; it tells you the exact size on the thermal roll and on an A4 PDF.',
    pic: HSVG('<circle cx="50" cy="40" r="22"/><circle cx="100" cy="40" r="22"/><circle cx="150" cy="40" r="22"/><circle cx="50" cy="90" r="22"/><circle cx="100" cy="90" r="22"/>'), ideas: ['12 tiny faces of your friends.', 'A heart sheet for valentines.', 'A 2 × 2 collage of one afternoon.']},
  tabReceiptCard: {t: 'Receipts', what: 'Make shop receipts: quantity, what, price. Presets add a line or +1. Keep receipts in the till and print the till total.',
    pic: HSVG('<path d="M60 10h80v95l-10-6-10 6-10-6-10 6-10-6-10 6-10-6-10 6z"/><path d="M72 30h56M72 45h40M72 60h56"/>'), ideas: ['A lemonade stand that prints real receipts.', 'A receipt of your day.', 'Pretend shop with the kids.']},
  tabHaikuCard: {t: 'Haiku', what: 'Write a haiku (three lines), your name and the place; pick one of 8 layouts. 🎲 fills in a classic one.', pic: HSVG('<circle cx="100" cy="45" r="32"/><path d="M60 95h80M70 108h60"/>'), ideas: ['A haiku for every walk.', 'Mail one to someone far away.']},
  tabSmearCard: {t: 'Time Smear', what: 'Records a few seconds of video, then turns time into a picture: strobe, trails, photo-finish, melt, long exposure, slices, ripple.', pic: HSVG('<path d="M20 90c30-60 60 0 90-40s40 0 70-30"/><path d="M20 70c30-60 60 0 90-40"/>'), ideas: ['A friend jumping 7 times.', 'Cars as light trails at night.']},
  tabMirrorCard: {t: 'Funny Mirror', what: 'Fairground mirrors: big head, tiny head, tall, wide, twins, kaleidoscope, wobbly.', pic: HSVG('<ellipse cx="100" cy="60" rx="45" ry="50"/><circle cx="100" cy="45" r="16"/>'), ideas: ['Everyone with a giant head.', 'Mirror twins of your cat.']},
  tabSketchCard: {t: 'Sketch', what: 'Turns the photo into a drawing: pencil, ink, charcoal, hatching, comic or contours. Live.', pic: HSVG('<path d="M40 90l30-50 30 30 30-40 30 60"/>'), ideas: ['Colouring pages for kids.', 'An ink drawing of your house.']},
  tabDoodleCard: {t: 'Doodle (BETA)', what: 'Draw on the main picture with ink, pencil, marker or spray, with rulers, symmetry and a grid.', pic: HSVG('<path d="M30 90c20-40 40-50 60-20s40 10 60-40"/>'), ideas: ['Moustaches on everyone.', 'A symmetrical mandala.']},
  tabBannerCard: {t: 'Banner', what: 'Type a message: it prints sideways along the paper, as long as it needs. Outline or filled letters, icons between the words or along the edges.', pic: HSVG('<rect x="20" y="40" width="160" height="40"/>'), ideas: ['HAPPY BIRTHDAY across the door.', 'A shop sign for a lemonade stand.']},
  tabUsefulCard: {t: 'Useful', what: 'Quick notes and templates: to-do, shopping list, habit tracker, weekly plan, thought of the day, lined and dot paper, a month calendar, tickets and name tags. Heading, date, emoji and font are yours.', pic: HSVG('<rect x="60" y="20" width="80" height="90"/>'), ideas: ['A habit tracker on the fridge.', 'The shopping list, printed.']},
  tabUserModCard: {t: 'DIY mods', what: 'Build your own effect with any AI (ChatGPT, Claude…), then import it here. 1. Download the guide (.md). 2. Give the file to your AI and tell it, in plain words, what your mod should do. 3. Save what it answers as a .fotitas file. 4. Import it here and try it. 5. Not perfect? Tell the AI what to change and import the new file. 6. Love it? Share it with the community.',
    pic: HSVG('<rect x="22" y="22" width="44" height="54" rx="6"/><path d="M32 38h24M32 50h24M32 62h14"/><path d="M78 49h24"/><path d="M96 41l8 8-8 8"/><circle cx="140" cy="49" r="22"/><path d="M130 49l7 7 14-14"/>'),
    ideas: ['"A mod that makes my photo look like a 90s fax, with a date stamp."', '"Big halftone dots and a pink-zine title I can choose."', 'Share your best one in Community → 🧩 Mods.']},
  tabPaperCard: {t: 'Paper & labels', what: 'Pick the paper (roll, label sizes, 15 mm tape): the print is cut to that size, no blank paper wasted. Real QR codes and barcodes (Code 128, EAN-13, UPC-A) that phones and scanners read. Turn, copies, gap, cut marks.', pic: HSVG('<rect x="50" y="30" width="100" height="70"/>'), ideas: ['QR label to your website.', 'Price tags for a garage sale.']},
  tabFontCard: {t: 'Fonts', what: 'Choose the font every mod uses (labels, frame caption, banner, notes). Import your own .ttf or .otf: it stays on this device. Test page prints every font.', pic: HSVG('<text x="100" y="80" font-size="60" text-anchor="middle">Aa</text>'), ideas: ['Your handwriting font everywhere.']},
  tabWizCard: {t: 'First print', what: 'Step by step: turn the printer on, find it, print a test card, check it. Use it with a new printer.', pic: HSVG('<circle cx="100" cy="60" r="40"/>'), ideas: ['Setting up a friend\'s printer.']},
  tabBlendCard: {t: 'Face Blend', what: 'Add face A and face B: the faces are found automatically, warped to the shape in between and mixed. The face model (about 19 MB) downloads the first time you open this mod.', pic: HSVG('<circle cx="70" cy="58" r="34"/><circle cx="130" cy="58" r="34"/>'), ideas: ['You and your best friend as one person.', 'Parent + child.']},
  tabKidCard: {t: 'Kid mode', what: 'A full-screen camera for small children: one giant button, a big countdown, the photo prints, then a timer before the next one. Leaving needs your password.',
    pic: HSVG('<circle cx="100" cy="55" r="38"/><circle cx="100" cy="55" r="18" fill="#111"/><path d="M70 20l10 10M130 20l-10 10"/>'),
    ideas: ['A birthday party photo corner run by the kids.', 'Rainy-day self-portraits.', 'Each kid prints one face for a family wall.']},
  tabOpticCard: {t: 'Optical', what: 'Op-art generator: moiré rings, spirals, waves and more. Set a paper length to print one long continuous strip.',
    pic: HSVG('<circle cx="100" cy="55" r="40"/><circle cx="100" cy="55" r="28"/><circle cx="100" cy="55" r="16"/><circle cx="108" cy="50" r="40"/>'),
    ideas: ['A 3 m spiral strip as a party streamer.', 'Moiré rings behind a word.', 'Kaleidoscope folds for a hypnotic poster.']},
  tabZineCard: {t: 'Sticker', what: 'Useful signs (arrows, warnings, medicine, cold food…), cute drawings, labels in any size or grid, QR codes. Keep the ones you like in ★ Favorites.',
    pic: HSVG('<path d="M30 20h60v70H30z"/><path d="M40 35h40M40 47h40M40 59h28"/><path d="M130 30c8-14 30-4 22 10l-11 14-11-14c-8-14 14-24 22-10" fill="#111"/><rect x="118" y="66" width="56" height="26" stroke-dasharray="5 4"/>'),
    ideas: ['Cat-eye stickers for everyone at a party.', 'Print a to-do list each morning.', 'Tickets for a pretend show with kids.']},
  tabBookletCard: {t: 'Zine Maker', what: 'Make an eight-page mini-book from one sheet of paper. Add up to four pictures per page, create several text boxes, move and edit each layer, then export the finished pages or folding sheet.',
    pic: HSVG('<path d="M35 18h55v74H35zM110 18h55v74h-55z"/><path d="M46 34h32M46 47h32M46 60h22M121 34h32M121 47h32M121 60h22"/><path d="M100 18v74" stroke-dasharray="3 4"/>'),
    ideas: ['Start with Load example zine, then replace the pictures and words.', 'Move each image and text layer directly on the page.', 'Export the folding sheet to make a tiny eight-page book.']},
  tabCollageCard: {t: 'Decoupage', what: 'Finds the person, animal or object in your photo and gives it a thick outline, so it is easy to cut out with scissors. Add hearts, peace signs or stars around it.',
    pic: HSVG('<path d="M100 18c18 0 26 14 24 28 14 6 18 26 14 50H62c-4-24 0-44 14-50-2-14 6-28 24-28z" stroke-width="7"/><path d="M40 30c4-7 15-2 11 5l-5 7-6-7c-4-7 6-12 10-5" fill="#111" stroke="none"/><circle cx="160" cy="32" r="10"/><path d="M160 22v20M160 32l-7 7M160 32l7 7"/>'),
    ideas: ['Collage day: everyone brings images, cut them out, glue together.', 'White outline + keep the photo = sticker look.', 'Cut out your pet and make a sticker sheet.']},
  tabWeirdCard: {t: 'Endless', what: 'A live scanner that keeps going: the camera image is printed line by line, forever, while you move things in front of it.',
    pic: HSVG('<path d="M20 30h160M20 45h160M20 60h160M20 75h160" /><path d="M20 30c30 10 60-10 90 10s60 0 70 20" stroke-width="5"/>'),
    ideas: ['Slowly turn a flower in front of the camera.', 'Dance in front of it for a long weird ribbon.', 'Leave it running at a party as live decor.']},
  tabStereoCard: {t: 'Stereoscopic 3D', what: 'Two photos taken a few cm apart become a 3D card you can see with crossed eyes or a cheap viewer.',
    pic: HSVG('<rect x="20" y="25" width="75" height="60"/><rect x="105" y="25" width="75" height="60"/><circle cx="55" cy="55" r="12"/><circle cx="142" cy="55" r="12"/>'),
    ideas: ['Step 6 cm sideways between the two shots.', 'Close objects (a hand, a cup) look the most 3D.', 'Make a set of 3D postcards.']},
  tabSelfoCard: {t: 'Selfomaton', what: 'Turns the whole app into a self-service photo booth for parties: guests see themselves full screen and press one big button. Only the host password gets you out.',
    pic: HSVG('<rect x="70" y="8" width="60" height="94" rx="8"/><circle cx="100" cy="45" r="16"/><rect x="82" y="76" width="36" height="14" rx="7" fill="#111"/>'),
    ideas: ['Party booth: Booth ×3 with the event name as caption.', 'Kids corner: cut-out sticker mode.', 'Set a 30 s wait between prints to save paper.']},
  tabModCard: {t: 'Mod Store', what: 'Choose which modules show in your app. Removing one only hides it; add it back any time.',
    pic: HSVG('<rect x="25" y="20" width="40" height="30"/><rect x="80" y="20" width="40" height="30"/><rect x="135" y="20" width="40" height="30" stroke-dasharray="5 4"/><rect x="25" y="62" width="40" height="30"/><rect x="80" y="62" width="40" height="30" stroke-dasharray="5 4"/>'),
    ideas: ['Minimal kit for a workshop with beginners.', 'Hide what you never use to keep it calm.']}
};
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

/* Look · Frame · Strip: one open at a time */
document.querySelectorAll('#lfGrid > .tab-card > .tab-toggle').forEach(t => t.addEventListener('click', () => {
  const c = t.closest('.tab-card'); if(!c.classList.contains('open')) return;
  document.querySelectorAll('#lfGrid > .tab-card.open').forEach(o => { if(o !== c){ const tt = o.querySelector(':scope > .tab-toggle'); if(tt) tt.click(); } }); }));
/* stage side margin (preview only) */
{ const sm = () => { const v = +$('stageMargin').value; $('stageMarginV').textContent = v + ' mm'; document.documentElement.style.setProperty('--stageMargin', Math.round(v * 8) + 'px'); try{ localStorage.setItem('fotitasStageMargin', v); }catch(_){} };
  try{ const v = localStorage.getItem('fotitasStageMargin'); if(v != null) $('stageMargin').value = v; }catch(_){} $('stageMargin').addEventListener('input', sm); sm(); }
$('btnAboutClose').addEventListener('click', () => { $('aboutOverlay').hidden = true; });
$('aboutOverlay').addEventListener('click', e => { if(e.target === $('aboutOverlay')) $('aboutOverlay').hidden = true; });
$('prefHelp').addEventListener('change', () => { helpOn = $('prefHelp').checked; try{ localStorage.setItem('fotitaHelp', helpOn ? 'on' : 'off'); }catch(_){} helpApply(); log('Tab help '+(helpOn ? 'on' : 'off'), 'ok'); });
$('btnHelpClose').addEventListener('click', () => { $('helpOverlay').hidden = true; });
$('helpOverlay').addEventListener('click', e => { if(e.target === $('helpOverlay')) $('helpOverlay').hidden = true; });
helpApply();

/* ---------- small shared helpers ---------- */
function monoToCanvas(m){
  const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
  const x = c.getContext('2d'), id = x.createImageData(m.w, m.h);
  for(let i = 0, j = 0; i < m.mono.length; i++, j += 4){ const v = m.mono[i] ? 17 : 255; id.data[j] = id.data[j+1] = id.data[j+2] = v; id.data[j+3] = 255; }
  x.putImageData(id, 0, 0); return c;
}
function fitCanvas(el, maxSide){
  const w = el.videoWidth || el.naturalWidth || el.width, h = el.videoHeight || el.naturalHeight || el.height;
  const k = Math.min(1, maxSide / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(el, 0, 0, c.width, c.height); return c;
}

/* ---------- Collage: subject cut-out with a thick outline (no AI model: background = colours touching the border) ---------- */
let cutOriginal = null, cutExprSel = ['heart'], cutEdits = null, cutLast = null, cutTool = 'erase', cutUndo = [];
/* Chamfer distance to the nearest "on" pixel (0 on it). */
function cutChamfer(on, w, h){
  const INF = 1e9, dist = new Float32Array(w * h), a = 1, b2 = 1.414;
  for(let i = 0; i < w * h; i++) dist[i] = on[i] ? 0 : INF;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const i = y * w + x; let v = dist[i];
    if(x > 0) v = Math.min(v, dist[i-1] + a); if(y > 0){ v = Math.min(v, dist[i-w] + a); if(x > 0) v = Math.min(v, dist[i-w-1] + b2); if(x < w - 1) v = Math.min(v, dist[i-w+1] + b2); } dist[i] = v; }
  for(let y = h - 1; y >= 0; y--) for(let x = w - 1; x >= 0; x--){ const i = y * w + x; let v = dist[i];
    if(x < w - 1) v = Math.min(v, dist[i+1] + a); if(y < h - 1){ v = Math.min(v, dist[i+w] + a); if(x < w - 1) v = Math.min(v, dist[i+w+1] + b2); if(x > 0) v = Math.min(v, dist[i+w-1] + b2); } dist[i] = v; }
  return dist;
}
/* 3×3 binary erode / dilate, n passes */
function cutMorph(m, w, h, n, grow){
  let cur = m;
  for(let k = 0; k < n; k++){
    const nx = new Uint8Array(w * h);
    for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){
      let v = grow ? 0 : 1;
      for(let dy = -1; dy <= 1 && (grow ? !v : v); dy++) for(let dx = -1; dx <= 1; dx++){
        const xx = x + dx, yy = y + dy, q = (xx < 0 || yy < 0 || xx >= w || yy >= h) ? (grow ? 0 : cur[y * w + x]) : cur[yy * w + xx];
        if(grow && q){ v = 1; break; } if(!grow && !q){ v = 0; break; }
      }
      nx[y * w + x] = v;
    }
    cur = nx;
  }
  return cur;
}
/* V1.6.0 subject finder (no AI): background colours come from the top / left / right edges; the background is flooded
   from those edges but stops at strong edges (Sobel) and at colours far from the background. Then holes are filled,
   specks removed, the edge smoothed. "Find edges" 0 = gentle … 100 = strong. */
function cutAutoMask(el, sens, ww){
  const sw = el.videoWidth || el.naturalWidth || el.width, sh = el.videoHeight || el.naturalHeight || el.height;
  const wh = Math.max(16, Math.round(sh * ww / sw)), N = ww * wh;
  const wc = document.createElement('canvas'); wc.width = ww; wc.height = wh;
  const wx = wc.getContext('2d', {willReadFrequently: true}); wx.imageSmoothingQuality = 'high'; wx.drawImage(el, 0, 0, ww, wh);
  const raw = wx.getImageData(0, 0, ww, wh).data;
  /* light 3×3 blur: camera noise must not look like edges */
  const d = new Float32Array(N * 3);
  for(let y = 0; y < wh; y++) for(let x = 0; x < ww; x++){
    let r = 0, g = 0, b = 0, n = 0;
    for(let dy = -1; dy <= 1; dy++){ const yy = y + dy; if(yy < 0 || yy >= wh) continue;
      for(let dx = -1; dx <= 1; dx++){ const xx = x + dx; if(xx < 0 || xx >= ww) continue; const j = (yy * ww + xx) * 4; r += raw[j]; g += raw[j+1]; b += raw[j+2]; n++; } }
    const i = (y * ww + x) * 3; d[i] = r / n; d[i+1] = g / n; d[i+2] = b / n;
  }
  const L = new Float32Array(N); for(let i = 0; i < N; i++) L[i] = 0.299 * d[i*3] + 0.587 * d[i*3+1] + 0.114 * d[i*3+2];
  const G = new Float32Array(N);
  for(let y = 1; y < wh - 1; y++) for(let x = 1; x < ww - 1; x++){
    const i = y * ww + x;
    const gx = (L[i-ww+1] + 2 * L[i+1] + L[i+ww+1]) - (L[i-ww-1] + 2 * L[i-1] + L[i+ww-1]);
    const gy = (L[i+ww-1] + 2 * L[i+ww] + L[i+ww+1]) - (L[i-ww-1] + 2 * L[i-ww] + L[i-ww+1]);
    G[i] = Math.sqrt(gx * gx + gy * gy) / 4;
  }
  const border = [];
  for(let x = 0; x < ww; x++) border.push(x);
  for(let y = 1; y < wh; y++){ border.push(y * ww, y * ww + ww - 1); }
  const bins = new Map();
  for(const i of border){ const k = (d[i*3] >> 5) << 6 | (d[i*3+1] >> 5) << 3 | (d[i*3+2] >> 5); const q = bins.get(k) || [0, 0, 0, 0]; q[0] += d[i*3]; q[1] += d[i*3+1]; q[2] += d[i*3+2]; q[3]++; bins.set(k, q); }
  const bg = [...bins.values()].filter(q => q[3] >= border.length * 0.03).map(q => [q[0] / q[3], q[1] / q[3], q[2] / q[3]]);
  const s = Math.max(0, Math.min(100, sens)) / 100;
  const tc = 10 + s * 50, tc2 = tc * tc, step2 = Math.pow(4 + s * 10, 2), edgeStop = 70 - s * 45;
  const cd2 = (i, c) => { const dr = d[i*3] - c[0], dg = d[i*3+1] - c[1], db = d[i*3+2] - c[2]; return 2 * dr * dr + 4 * dg * dg + 3 * db * db; };
  const isBg = i => { for(const c of bg) if(cd2(i, c) < tc2 * 3) return true; return false; };
  const back = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
  for(const i of border) if(!back[i] && isBg(i)){ back[i] = 1; q[qt++] = i; }
  while(qh < qt){
    const i = q[qh++], x = i % ww, y = (i / ww) | 0;
    const nb = [x > 0 ? i - 1 : -1, x < ww - 1 ? i + 1 : -1, y > 0 ? i - ww : -1, y < wh - 1 ? i + ww : -1];
    for(const n of nb) if(n >= 0 && !back[n] && G[n] < edgeStop){
      const dr = d[n*3] - d[i*3], dg = d[n*3+1] - d[i*3+1], db = d[n*3+2] - d[i*3+2];
      if((dr*dr + dg*dg + db*db < step2 && isBg(n)) || dr*dr + dg*dg + db*db < step2 * 0.25){ back[n] = 1; q[qt++] = n; }
    }
  }
  /* biggest piece of foreground (+ pieces at least 15% of it); holes are foreground by construction */
  let fgm = new Uint8Array(N); for(let i = 0; i < N; i++) fgm[i] = back[i] ? 0 : 1;
  fgm = cutMorph(cutMorph(fgm, ww, wh, 1, false), ww, wh, 1, true);   /* remove 1-px specks and spurs */
  const lab = new Int32Array(N).fill(-1), sizes = [];
  for(let i = 0; i < N; i++) if(fgm[i] && lab[i] < 0){
    const Lb = sizes.length; let n = 0; qh = qt = 0; q[qt++] = i; lab[i] = Lb;
    while(qh < qt){ const j = q[qh++], x = j % ww, y = (j / ww) | 0; n++;
      for(const k of [x > 0 ? j - 1 : -1, x < ww - 1 ? j + 1 : -1, y > 0 ? j - ww : -1, y < wh - 1 ? j + ww : -1]) if(k >= 0 && fgm[k] && lab[k] < 0){ lab[k] = Lb; q[qt++] = k; } }
    sizes.push(n);
  }
  const big = Math.max(0, ...sizes), keep = sizes.map(n => n >= big * 0.15 && n > N * 0.002);
  const mask = new Uint8Array(N);
  for(let i = 0; i < N; i++) if(lab[i] >= 0 && keep[lab[i]]) mask[i] = 1;
  return {mask: cutMorph(cutMorph(mask, ww, wh, 2, true), ww, wh, 2, false), ww, wh, pieces: keep.filter(Boolean).length};   /* close: fill small notches */
}
/* V1.8.0: People & faces uses the vendored MediaPipe face model (FaceBlend's), loaded on first use */
const CUT_OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const cutFaces = {el: null, faces: null, busy: false};
async function cutFindFaces(el){
  if(cutFaces.busy || cutFaces.el === el) return;
  const B = window.__blend; if(!B || !B.ensureModel){ $('cutInfo').textContent = 'Face model not available here: using skin colours.'; return; }
  cutFaces.busy = true; cutFaces.el = el; cutFaces.faces = null; $('cutInfo').textContent = '🙂 Finding faces (loads the face model the first time, ≈19 MB)…';
  try{
    const lm = await B.ensureModel(); try{ await lm.setOptions({numFaces: 6}); }catch(_){}
    const c = fitCanvas(el, 1024), r = lm.detect(c); try{ await lm.setOptions({numFaces: 1}); }catch(_){}
    cutFaces.faces = (r && r.faceLandmarks || []).map(f => CUT_OVAL.map(i => [f[i].x, f[i].y]));
    log('Decoupage: '+cutFaces.faces.length+' face(s) found', cutFaces.faces.length ? 'ok' : 'err');
    if(!cutFaces.faces.length) $('cutInfo').textContent = 'No face found: try "Subject" or draw around it by hand below.';
  }catch(e){ cutFaces.el = null; log('Decoupage face model: '+errStr(e), 'err'); $('cutInfo').textContent = 'Face model could not load: using skin colours.'; }
  finally{ cutFaces.busy = false; }
  if(cutFaces.faces && src && src.mod === 'collage' && $('cutAlgo').value === 'people') cutRun();
}
/* V1.7.3 Dec 8 Decoupage algorithms on top of the automatic subject mask */
function cutHull(pts){ pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for(const p of pts){ while(lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for(let i = pts.length - 1; i >= 0; i--){ const p = pts[i]; while(up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up); }
function cutAlgoMask(om, el, w, h, algo, geo){
  const M = w * h, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', {willReadFrequently: true});
  let minX = w, minY = h, maxX = -1, maxY = -1, pts = [];
  for(let y = 0; y < h; y++) for(let xx = 0; xx < w; xx++) if(om[y * w + xx]){ if(xx < minX) minX = xx; if(xx > maxX) maxX = xx; if(y < minY) minY = y; if(y > maxY) maxY = y;
    if(!xx || !om[y * w + xx - 1] || xx === w - 1 || !om[y * w + xx + 1]) pts.push([xx, y]); }
  if(maxX < 0){ minX = w * .2; maxX = w * .8; minY = h * .15; maxY = h * .9; }
  const read = () => { const a = x.getImageData(0, 0, w, h).data, m = new Uint8Array(M); for(let i = 0; i < M; i++) m[i] = a[i * 4 + 3] > 127 ? 1 : 0; return m; };
  x.fillStyle = '#000';
  if(algo === 'sticker'){ if(pts.length < 3) return om; const hl = cutHull(pts); x.beginPath(); hl.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.lineJoin = 'round'; x.lineWidth = Math.max(8, w * .03); x.fill(); x.strokeStyle = '#000'; x.stroke(); return read(); }
  if(algo === 'geo'){ const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, r = Math.max(maxX - minX, maxY - minY) / 2 * 1.08, s = r * 2;
    x.beginPath();
    if(geo === 'round'){ const rr = s * .2, l = cx - r, t = cy - r; x.moveTo(l + rr, t); x.arcTo(l + s, t, l + s, t + s, rr); x.arcTo(l + s, t + s, l, t + s, rr); x.arcTo(l, t + s, l, t, rr); x.arcTo(l, t, l + s, t, rr); }
    else if(geo === 'star' || geo === 'burst'){ const n = geo === 'star' ? 5 : 14, ri = geo === 'star' ? .5 : .8; for(let i = 0; i < n * 2; i++){ const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * ri : r * 1.12; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } }
    else if(geo === 'heart'){ heartPath(x, cx - r * 1.1, cy - r * 1.05, r * 2.2, r * 2.15); }
    else x.arc(cx, cy, r, 0, 7);
    x.closePath(); x.fill(); return read(); }
  if(algo === 'people' && cutFaces.el === el && cutFaces.faces){   /* V1.8.0: faces from the MediaPipe face model (any colour, up to 6 people) */
    const m = new Uint8Array(M), fo = cutFaces.faces;
    if(!fo.length) return om;
    for(const f of fo){   /* f = face-oval points normalised 0..1 */
      const P = f.map(([u, v]) => [u * w, v * h]); let x0 = w, x1 = 0, y0 = h, y1 = 0; P.forEach(([a, b]) => { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); });
      const fw = x1 - x0, fh = y1 - y0, cx = (x0 + x1) / 2;
      x.beginPath(); P.forEach(([a, b], i) => { const up = b < y0 + fh * .5 ? 1 + .35 * (1 - (b - y0) / (fh * .5)) : 1; x[i ? 'lineTo' : 'moveTo'](cx + (a - cx) * 1.12, y1 - (y1 - b) * up * 1.05); }); x.closePath(); x.fill();   /* face + hair */
      x.beginPath(); x.moveTo(cx - fw * .35, y1 - fh * .1); x.quadraticCurveTo(cx - fw * 1.35, y1 + fh * .25, cx - fw * 1.45, h); x.lineTo(cx + fw * 1.45, h); x.quadraticCurveTo(cx + fw * 1.35, y1 + fh * .25, cx + fw * .35, y1 - fh * .1); x.closePath(); x.fill();   /* neck + shoulders + body */
    }
    const shape = read(), near = cutMorph(shape, w, h, Math.max(4, Math.round(w / 40)), true);
    for(let i = 0; i < M; i++) m[i] = shape[i] || (om[i] && near[i]) ? 1 : 0;   /* the colour-based subject only where it touches a person */
    return cutMorph(cutMorph(m, w, h, 2, true), w, h, 2, false);
  }
  if(algo === 'people'){ cutFindFaces(el); /* until the face model answers: skin tones (YCbCr) grown into face + body shapes */
    const im = document.createElement('canvas'); im.width = w; im.height = h; const ix = im.getContext('2d', {willReadFrequently: true}); ix.drawImage(el, 0, 0, w, h); const d = ix.getImageData(0, 0, w, h).data;
    let sk = new Uint8Array(M); for(let i = 0; i < M; i++){ const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], cb = 128 - .169 * r - .331 * g + .5 * b, cr = 128 + .5 * r - .419 * g - .081 * b; if(cb > 77 && cb < 127 && cr > 133 && cr < 173 && r > 60) sk[i] = 1; }
    sk = cutMorph(cutMorph(sk, w, h, 2, false), w, h, 2, true);
    let fx0 = w, fy0 = h, fx1 = -1, fy1 = -1; for(let y = 0; y < h; y++) for(let xx = 0; xx < w; xx++) if(sk[y * w + xx]){ if(xx < fx0) fx0 = xx; if(xx > fx1) fx1 = xx; if(y < fy0) fy0 = y; if(y > fy1) fy1 = y; }
    const m = om.slice();
    if(fx1 > 0){ const fw = fx1 - fx0, fh = fy1 - fy0, cx = (fx0 + fx1) / 2; x.beginPath(); x.ellipse(cx, fy0 + fh * .45, fw * .62, fh * .7, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(cx - fw * 1.3, h); x.quadraticCurveTo(cx - fw * 1.2, fy1 + fh * .25, cx, fy1 + fh * .1); x.quadraticCurveTo(cx + fw * 1.2, fy1 + fh * .25, cx + fw * 1.3, h); x.closePath(); x.fill();
      const add = read(); for(let i = 0; i < M; i++) if(add[i] || sk[i]) m[i] = 1; }
    return cutMorph(cutMorph(m, w, h, 2, true), w, h, 2, false);
  }
  return om;
}
function cutoutCanvas(el, opt){
  opt = opt || {};
  const thick = opt.thick || 14, outW = opt.outW || W, shift = Math.round(opt.shift || 0), smooth = opt.smooth == null ? 2 : opt.smooth;
  const sw = el.videoWidth || el.naturalWidth || el.width, sh = el.videoHeight || el.naturalHeight || el.height;
  const oh = Math.round(sh * outW / sw), M = outW * oh;
  let om, pieces = 1;
  const E = opt.edit && opt.edit.w === outW && opt.edit.h === oh ? opt.edit : null;
  if(E && E.lasso){ om = E.lasso.slice(); }
  else if(opt.aiMask){   /* V1.8.4: the Mask & Fawn AI (MediaPipe selfie segmentation) finds the subject */
    const big2 = document.createElement('canvas'); big2.width = outW; big2.height = oh; const bx = big2.getContext('2d', {willReadFrequently: true}); bx.imageSmoothingEnabled = true;
    if(smooth > 0 && 'filter' in bx) bx.filter = 'blur(' + smooth + 'px)'; bx.drawImage(opt.aiMask, 0, 0, outW, oh); bx.filter = 'none';
    const ma = bx.getImageData(0, 0, outW, oh).data, cut = 255 * (0.25 + (opt.tol == null ? 30 : opt.tol) / 200); om = new Uint8Array(M);
    for(let i = 0; i < M; i++) om[i] = Math.max(ma[i*4], ma[i*4+3]) > cut ? 1 : 0;
  }
  else {
    const A = cutAutoMask(el, opt.tol == null ? 30 : opt.tol, 320); pieces = A.pieces;
    /* upscale with a soft edge, then threshold: smooth contour at print size */
    const mc = document.createElement('canvas'); mc.width = A.ww; mc.height = A.wh;
    const mx = mc.getContext('2d'), mid = mx.createImageData(A.ww, A.wh);
    for(let i = 0; i < A.mask.length; i++){ mid.data[i*4+3] = A.mask[i] ? 255 : 0; }
    mx.putImageData(mid, 0, 0);
    const big2 = document.createElement('canvas'); big2.width = outW; big2.height = oh;
    const bx = big2.getContext('2d', {willReadFrequently: true}); bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = 'high';
    if(smooth > 0 && 'filter' in bx) bx.filter = 'blur(' + smooth + 'px)';
    bx.drawImage(mc, 0, 0, outW, oh); bx.filter = 'none';
    const ma = bx.getImageData(0, 0, outW, oh).data; om = new Uint8Array(M);
    for(let i = 0; i < M; i++) om[i] = ma[i*4+3] > 127 ? 1 : 0;
  }
  if(!(E && E.lasso) && opt.algo && opt.algo !== 'auto' && opt.algo !== 'ai') om = cutAlgoMask(om, el, outW, oh, opt.algo, opt.geo);
  if(E && E.paint) for(let i = 0; i < M; i++){ const v = E.paint[i]; if(v === 1) om[i] = 1; else if(v === 2) om[i] = 0; }
  if(shift > 0){ const dO = cutChamfer(om, outW, oh); for(let i = 0; i < M; i++) if(dO[i] <= shift) om[i] = 1; }
  else if(shift < 0){ const inv = new Uint8Array(M); for(let i = 0; i < M; i++) inv[i] = om[i] ? 0 : 1; const dI = cutChamfer(inv, outW, oh); for(let i = 0; i < M; i++) if(dI[i] <= -shift) om[i] = 0; }
  let fg = 0; for(let i = 0; i < M; i++) fg += om[i];
  const N = M;
  /* 6. distance from the subject (chamfer) → outline ring */
  const dist = cutChamfer(om, outW, oh);
  /* 7. compose */
  const out = document.createElement('canvas'); out.width = outW; out.height = oh;
  const ox = out.getContext('2d', {willReadFrequently: true});
  ox.fillStyle = '#fff'; ox.fillRect(0, 0, outW, oh); ox.drawImage(el, 0, 0, outW, oh);
  const od = ox.getImageData(0, 0, outW, oh), p = od.data, ring = opt.color === 'white' ? 255 : 0, keepBg = opt.bg === 'keep';
  let minX = outW, minY = oh, maxX = 0, maxY = 0;
  for(let i = 0; i < M; i++){
    if(om[i]){ const x = i % outW, y = (i / outW) | 0; if(x < minX) minX = x; if(x > maxX) maxX = x; if(y < minY) minY = y; if(y > maxY) maxY = y; continue; }
    if(dist[i] <= thick){ p[i*4] = p[i*4+1] = p[i*4+2] = ring; }
    else if(!keepBg){ p[i*4] = p[i*4+1] = p[i*4+2] = 255; }
  }
  ox.putImageData(od, 0, 0);
  /* 8. expressions around the outline */
  const ex = opt.expr || [], n = opt.n == null ? 6 : opt.n;
  if(ex.length && n > 0 && fg){
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, rx = (maxX - minX) / 2 + thick + 26, ry = (maxY - minY) / 2 + thick + 26, sz = Math.round(Math.max(26, Math.min(64, outW * 0.12)));
    let placed = 0;
    for(let k = 0; k < n * 3 && placed < n; k++){
      const ang = -Math.PI / 2 + (k * 2.399963) , px = cx + Math.cos(ang) * rx, py = cy + Math.sin(ang) * ry;
      if(px < sz / 2 || px > outW - sz / 2 || py < sz / 2 || py > oh - sz / 2) continue;
      const pi = Math.round(py) * outW + Math.round(px); if(dist[pi] <= thick + sz * 0.45) continue;
      const key = ex[placed % ex.length], ic = stkHalo(stkIconCanvas(key, sz), 3);
      ox.save(); ox.translate(px, py); ox.rotate((k % 2 ? 1 : -1) * 0.25); ox.drawImage(ic, -ic.width / 2, -ic.height / 2); ox.restore(); placed++;
    }
  }
  return {canvas: out, found: fg / N, pieces, mask: om, w: outW, h: oh};
}
function cutOpts(){ return {algo: $('cutAlgo').value, geo: $('cutGeo').value, tol: +$('cutTol').value, thick: +$('cutThick').value, color: $('cutColor').value, bg: $('cutBg').value, expr: cutExprSel.slice(), n: +$('cutN').value,
  shift: +$('cutShift').value, smooth: +$('cutSmooth').value, edit: cutEdits, aiMask: $('cutAlgo').value === 'ai' && cutAI && cutOriginal && cutAI.el === cutOriginal.el ? cutAI.mask : null}; }
let cutAI = null;
function cutAIRun(){   /* V1.8.4: run the AI once per photo, then cut */
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t), el = cutOriginal.el; cutAI = {el, busy: true, mask: null};
  $('cutInfo').textContent = T('Looking for the subject… (first time: loading ≈ 6 MB)');
  (async () => { try{ const ss = await mfSegmenter(); ss.setOptions({modelSelection: 1}); let res = null; ss.onResults(r => { res = r; }); await ss.send({image: el});
      if(!res || !res.segmentationMask) throw new Error('no mask');
      const m = document.createElement('canvas'); m.width = el.width; m.height = el.height; m.getContext('2d').drawImage(res.segmentationMask, 0, 0, m.width, m.height);
      if(cutAI && cutAI.el === el){ cutAI.mask = m; cutAI.busy = false; cutRun(); } }
    catch(e){ cutAI = null; $('cutAlgo').value = 'auto'; log('Decoupage AI: ' + errStr(e) + ' (background colours used instead)', 'warn'); cutRun(); $('cutInfo').textContent = T('The AI could not run here') + ' (' + errStr(e) + '). ' + T('Background colours used instead.'); } })();
}
function cutRun(){
  const base = cutOriginal || (src && src.el ? src : null);
  if(!base || !base.el){ $('cutInfo').textContent = 'Load a photo first (Camera or Library).'; return; }
  if(!cutOriginal) cutOriginal = {el: fitCanvas(base.el, 1600)};
  if($('cutAlgo').value === 'ai' && !(cutAI && cutAI.el === cutOriginal.el && cutAI.mask)){ if(!(cutAI && cutAI.busy && cutAI.el === cutOriginal.el)) cutAIRun(); return; }
  const r = cutoutCanvas(cutOriginal.el, cutOpts());
  cutLast = r;
  const rerun = !!(src && src.mod === 'collage');
  src = {el: r.canvas, w: r.canvas.width, h: r.canvas.height, mod: 'collage', keepView: rerun};   /* V1.8.0: slider re-cuts keep the crop (owner: could not crop) */
  cutEditSync();
  if($('cutAlgo').value === 'ai' && r.found < 0.02){ $('cutInfo').textContent = 'No person found: for objects and animals pick ✂ Subject (background colours) above.'; $('dotCollage').classList.add('on'); schedule(); return; }
  $('cutInfo').textContent = r.found < 0.02 ? 'Nothing found: lower "Find edges", or draw around it by hand below.' : r.found > 0.92 ? 'Background not found: raise "Find edges", or draw around it by hand below.' : 'Cut-out ready: '+Math.round(r.found * 100)+'% of the photo kept. Adjust and it redraws.';
  $('dotCollage').classList.add('on');
  schedule();
}
$('btnCutout').addEventListener('click', () => {
  if(!src || src.mod !== 'collage'){
    cutOriginal = null; cutEdits = null;
    /* V1.8.0: crop first, then cut: only the cropped part is cut out */
    if(src && src.el && (currentZoom > 100 || (canvasMode && (canvasW < 1 || canvasH < 1)))){
      try{ const b = srcBoxFor(cropRect()), c = document.createElement('canvas'); c.width = Math.round(b.w); c.height = Math.round(b.h);
        c.getContext('2d').drawImage(src.el, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height); cutOriginal = {el: fitCanvas(c, 1600)}; currentZoom = 100; cropCx = cropCy = 0.5; canvasW = canvasH = 1;
        log('Decoupage: cutting out the cropped part only', 'ok'); }catch(e){ log('Decoupage crop: '+errStr(e), 'err'); }
    }
  }
  cutRun();
});
$('btnCutUndo').addEventListener('click', () => { if(cutOriginal){ src = {el: cutOriginal.el, w: cutOriginal.el.width, h: cutOriginal.el.height}; cutOriginal = null; cutEdits = null; cutLast = null; cutEditSync(); $('dotCollage').classList.remove('on'); schedule(); } });
['cutThick', 'cutTol', 'cutColor', 'cutBg', 'cutN', 'cutShift', 'cutSmooth'].forEach(id => $(id).addEventListener('input', () => {
  $('cutThickV').textContent = $('cutThick').value + ' px'; $('cutTolV').textContent = $('cutTol').value; $('cutNV').textContent = $('cutN').value;
  $('cutShiftV').textContent = (+$('cutShift').value > 0 ? '+' : '') + $('cutShift').value + ' px'; $('cutSmoothV').textContent = $('cutSmooth').value;
  if(src && src.mod === 'collage' && cutOriginal){ clearTimeout(cutRun.t); cutRun.t = setTimeout(cutRun, 120); }
}));
['cutAlgo', 'cutGeo'].forEach(id => $(id).addEventListener('change', () => { $('cutGeoRow').hidden = $('cutAlgo').value !== 'geo'; cutEdits = null; if(src && src.mod === 'collage' && cutOriginal) cutRun(); }));
$('cutExpr').addEventListener('click', e => {
  const b = e.target.closest('[data-e]'); if(!b) return;
  b.classList.toggle('active'); cutExprSel = [...$('cutExpr').querySelectorAll('.active')].map(x => x.dataset.e);
  if(src && src.mod === 'collage' && cutOriginal) cutRun();
});
/* V1.6.0 hand fixes: paint in / erase / draw around. Stored at print size (384 px wide) on top of the automatic edge. */
function cutEditSync(){
  const box = $('cutEditBox'); if(!box) return;
  if(!cutOriginal || !cutLast){ box.hidden = true; return; }
  box.hidden = false;
  const cv = $('cutEditCv'), w = cutLast.w, h = cutLast.h;
  if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
  const x = cv.getContext('2d', {willReadFrequently: true});
  x.drawImage(cutOriginal.el, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), d = id.data, m = cutLast.mask;
  for(let i = 0, j = 0; i < m.length; i++, j += 4){
    if(m[i]){
      /* edge pixels in accent pink so the cut line is easy to see */
      const xx = i % w, edge = (xx > 0 && !m[i-1]) || (xx < w - 1 && !m[i+1]) || (i >= w && !m[i-w]) || (i + w < m.length && !m[i+w]);
      if(edge){ d[j] = 255; d[j+1] = 40; d[j+2] = 160; }
    } else { d[j] = d[j] * 0.3 + 70; d[j+1] = d[j+1] * 0.3 + 70; d[j+2] = d[j+2] * 0.3 + 90; }
  }
  x.putImageData(id, 0, 0);
}
function cutEnsureEdits(){
  if(!cutLast) return null;
  if(!cutEdits || cutEdits.w !== cutLast.w || cutEdits.h !== cutLast.h) cutEdits = {w: cutLast.w, h: cutLast.h, paint: new Uint8Array(cutLast.w * cutLast.h), lasso: null};
  return cutEdits;
}
(function(){
  const cv = $('cutEditCv'); let drawing = false, pts = [], lastP = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height}; };
  const dab = (p) => {
    const E = cutEnsureEdits(); if(!E) return;
    const rad = (+$('cutBrush').value || 18) / 2, v = cutTool === 'erase' ? 2 : 1, x = cv.getContext('2d');
    for(let yy = Math.max(0, Math.floor(p.y - rad)); yy <= Math.min(E.h - 1, Math.ceil(p.y + rad)); yy++)
      for(let xx = Math.max(0, Math.floor(p.x - rad)); xx <= Math.min(E.w - 1, Math.ceil(p.x + rad)); xx++)
        if((xx - p.x) * (xx - p.x) + (yy - p.y) * (yy - p.y) <= rad * rad) E.paint[yy * E.w + xx] = v;
    x.fillStyle = v === 1 ? 'rgba(255,40,160,.45)' : 'rgba(20,20,40,.7)'; x.beginPath(); x.arc(p.x, p.y, rad, 0, Math.PI * 2); x.fill();
  };
  const line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3)); for(let k = 1; k <= n; k++) dab({x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n}); };
  cv.addEventListener('pointerdown', e => {
    if(!cutLast) return; e.preventDefault(); drawing = true; try{ cv.setPointerCapture(e.pointerId); }catch(_){}
    const p = pos(e); lastP = p; pts = [p];
    const E0 = cutEnsureEdits(); if(E0){ cutUndo.push(E0.paint.slice()); if(cutUndo.length > 20) cutUndo.shift(); }
    if(cutTool !== 'lasso') dab(p);
  });
  cv.addEventListener('pointermove', e => {
    if(!drawing) return; e.preventDefault(); const p = pos(e);
    if(cutTool === 'lasso'){ const x = cv.getContext('2d'); x.strokeStyle = '#ff28a0'; x.lineWidth = 3; x.beginPath(); x.moveTo(lastP.x, lastP.y); x.lineTo(p.x, p.y); x.stroke(); pts.push(p); }
    else { line(lastP, p); const t = Date.now(); if(t - (cv._lt || 0) > 300){ cv._lt = t; const keep = cutEdits; cutRun(); cutEdits = keep; } }
    lastP = p;
  });
  const end = () => {
    if(!drawing) return; drawing = false;
    if(cutTool === 'lasso'){
      if(pts.length > 8){
        const E = cutEnsureEdits(), c = document.createElement('canvas'); c.width = E.w; c.height = E.h;
        const x = c.getContext('2d'); x.fillStyle = '#000'; x.beginPath(); x.moveTo(pts[0].x, pts[0].y); pts.forEach(p => x.lineTo(p.x, p.y)); x.closePath(); x.fill();
        const a = x.getImageData(0, 0, E.w, E.h).data; E.lasso = new Uint8Array(E.w * E.h);
        for(let i = 0; i < E.lasso.length; i++) E.lasso[i] = a[i*4+3] > 127 ? 1 : 0;
        E.paint.fill(0);
        log('Collage: your own edge is set. Paint in / Erase to fine-tune, Clear fixes to go back to automatic.', 'ok');
      }
      pts = [];
    }
    cutRun();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  $('cutTools').addEventListener('click', e => {
    const b = e.target.closest('[data-tool]'); if(!b) return;
    cutTool = b.dataset.tool; $('cutTools').querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('active', x === b));
  });
  $('btnCutEditClear').addEventListener('click', () => { cutEdits = null; cutUndo = []; if(cutOriginal) cutRun(); log('Decoupage: hand fixes cleared.', 'ok'); });
  $('btnCutEditUndo').addEventListener('click', () => { const E = cutEnsureEdits(), u = cutUndo.pop(); if(E && u){ E.paint = u; cutRun(); } });
  $('cutBrush').addEventListener('input', () => { $('cutBrushV').textContent = $('cutBrush').value + ' px'; });
})();
MOD_LABEL.collage = 'Collage'; MOD_LABEL.selfomaton = 'Selfomaton';

/* ---------- Community: Art, Gifts, Gatherings, Ideas ----------
   Backend is pluggable. Today: COMM_LOCAL (IndexedDB on this phone). A server backend (shared by everyone) needs the owner's go-ahead. */
const COMM_LOCAL = {
  name: 'local',
  db(){ return new Promise((res, rej) => { const r = indexedDB.open('fotita-community', 1); r.onupgradeneeded = () => { r.result.createObjectStore('posts', {keyPath: 'id'}); r.result.createObjectStore('mine', {keyPath: 'id'}); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async tx(store, mode, fn){ const d = await this.db(); return new Promise((res, rej) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => res(q && 'readyState' in q ? q.result : q); t.onerror = () => rej(t.error); }); },
  async list(g, o){ o = o || {}; let all = (await this.tx('posts', 'readonly', s => s.getAll()) || []).filter(p => p.gallery === 'art' || p.gallery === 'gift');
    if(o.fav){ const keep = []; for(const p of all){ const m = await this.mine(p.id) || {}; if(m.liked) keep.push(p); } all = keep; }
    if(o.tag) all = all.filter(p => (p.mods || '').toLowerCase().includes(o.tag.toLowerCase()));
    if(o.since) all = all.filter(p => (p.created || 0) >= o.since);
    all.sort(o.sort === 'top' ? (a, b) => (b.likes || 0) - (a.likes || 0) || b.created - a.created : (a, b) => b.created - a.created);
    return all.slice(o.offset || 0, (o.offset || 0) + (o.limit || 24)); },
  post(p){ return this.tx('posts', 'readwrite', s => s.put(p)); },
  async get(id){ return this.tx('posts', 'readonly', s => s.get(id)); },
  async mine(id){ return this.tx('mine', 'readonly', s => s.get(id)); },
  async setMine(id, v){ return this.tx('mine', 'readwrite', s => s.put(Object.assign({id}, v))); },
  async like(id){ const m = await this.mine(id) || {}; const p = await this.get(id); if(!p) return; const on = !m.liked; p.likes = Math.max(0, (p.likes || 0) + (on ? 1 : -1)); await this.post(p); await this.setMine(id, Object.assign(m, {liked: on})); return p; },
  async report(id, why){ const m = await this.mine(id) || {}; const p = await this.get(id); if(!p) return; if(!m.reported){ p.reports = (p.reports || 0) + 1; await this.post(p); } await this.setMine(id, Object.assign(m, {reported: true, why})); return p; },
  async remove(id){ return this.tx('posts', 'readwrite', s => s.delete(id)); }
};
const COMM = {store: COMM_LOCAL, gallery: 'art', share: null, photo: null};
/* V1.7.3: a classic word filter for names and public profile text (not perfect; reports and admins do the rest) */
const BAD_WORDS = ['fuck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'nigg', 'fag', 'retard', 'rape', 'nazi', 'hitler', 'porn', 'dick', 'pussy', 'cock', 'kike', 'spic', 'chink', 'tranny', 'sex', 'nude', 'kill', 'putain', 'salope', 'connard', 'encule', 'pute', 'merde'];
function badWords(t){ const x = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[0@]/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/[4]/g, 'a').replace(/[5$]/g, 's').replace(/[^a-z]/g, ''); return BAD_WORDS.some(w => x.includes(w)); }
const IDEAS = [
  {t: 'Party photomaton', s: 'A booth guests run themselves.', steps: ['Open 🤳 Selfomaton, pick "Booth strip ×3".', 'Type the party name as caption.', 'Wait between prints: 20 s.', 'Tap Ready. Guests tap PRINT ME.', 'Stick the strips on a wall as a guest book.'], need: 'Phone on a stand, printer, 2 paper rolls'},
  {t: 'Kids gathering', s: 'Stickers and cut-outs for small artists.', steps: ['Selfomaton in "Cut-out sticker" mode.', 'Each kid takes a photo.', 'Cut along the thick outline.', 'Glue on paper, draw a world around it.', 'Print cat-eye stickers from Zine Maker for everyone.'], need: 'Scissors, glue sticks, paper, crayons'},
  {t: 'Portrait gifts', s: 'Photograph people, give them the print.', steps: ['Look: High-key portrait, Polaroid frame.', 'Ask before you shoot.', 'Write their name as the caption.', 'Print and hand it over.', 'Share to Gifts (if they agree).'], need: 'A bag for the printer, spare paper'},
  {t: 'Mandala together', s: 'One round artwork made by everyone.', steps: ['Draw a big circle on a table sheet.', 'Everyone prints a small detail (a hand, an eye, a leaf).', 'Arrange the prints in rings from the centre.', 'Repeat the same image around each ring.', 'Photograph the result: share to Gatherings.'], need: 'Big paper, tape, a centre object'},
  {t: 'Photowalk', s: 'Walk slowly, print as you go, leave a trail of pictures.', steps: ['Pick a route of about 1 hour with friends.', 'Every 10 minutes, everyone takes one photo.', 'Print on the spot and tape the print where it was taken, or keep them in a little book.', 'At the end, lay all the prints out in walking order.'], need: 'Charged phone and printer, a roll of paper, tape.'},
  {t: 'Crops', s: 'Crop hard on one picture and see what appears.', steps: ['Take one busy photo (a market, a messy desk, a crowd).', 'Use ⬚ Crop to zoom into tiny corners: 5 different crops.', 'Print all 5 side by side with the full photo.', 'Ask people to guess where each crop comes from.'], need: 'One detailed photo, curiosity.'},
  {t: 'Cheap macro', s: 'A magnifying glass (or your glasses) on the camera = macro lens.', steps: ['Hold a magnifying glass or reading glasses in front of the phone lens.', 'Get very close to a leaf, a fabric, an eye, a coin.', 'Move slowly until it is sharp, then take the photo.', 'Print with a high-contrast look: tiny worlds become huge.'], need: 'A magnifying glass or glasses, steady hands.'},
  {t: 'Festival gifting', s: 'Give strangers a little print at a festival or gathering.', steps: ['Ask: "Can I take your portrait and give you the print?"', 'Use a frame with the event name and date.', 'Print and hand it over right away.', 'Never post someone\'s face without their OK.'], need: 'Printer, extra paper rolls, a smile.'},
  {t: 'Texture hunt', s: 'Collect 12 textures and make a sample sheet.', steps: ['Photograph bark, brick, fabric, water, rust, skin of fruit…', 'Use the same look for all of them.', 'Make a sticker sheet or a 12-picture collage.', 'Swap sheets with friends.'], need: 'A neighbourhood, 30 minutes.'},
  {t: 'Postcard chain', s: 'Mail a print, ask the next person to add one and pass it on.', steps: ['Print a picture and glue it on a card.', 'Write: "add a print and send me on".', 'Mail it to a friend in another city.', 'After 5 stops, it comes back to you.'], need: 'Cards, stamps, patient friends.'},
  {t: 'Print swap', s: 'Everyone brings prints, everyone leaves with someone else\'s.', steps: ['Ask each person to bring 5 small prints.', 'Lay them all on a table.', 'Take turns picking one that is not yours.', 'Sign the back of each print.'], need: 'A table, a group, prints.'},
  {t: 'Golden-hour silhouettes', s: 'Strong backlight makes perfect thermal shapes.', steps: ['Go out 30 minutes before sunset.', 'Put people or objects between you and the sun.', 'Use a high-contrast look (Bold, Halftone).', 'Print a series of 6 silhouettes as a strip.'], need: 'Sunset, a clear horizon.'},
  {t: 'One-minute portraits', s: 'A portrait studio where every portrait takes one minute.', steps: ['Set a chair and a plain wall.', 'Kitchen timer: 1 minute per person, no retakes.', 'Print immediately, write the name and time on it.', 'Hang them in a line: the day\'s visitors.'], need: 'A chair, a wall, a timer.'},
  {t: 'Collage day', s: 'Bring images you love, print, cut, glue.', steps: ['Ask people to bring photos on their phones.', 'Library → Collage → Cut out.', 'Print with a thick outline.', 'Cut, mix, glue on one shared board.', 'Make a zine with the leftovers.'], need: 'Scissors, glue, a board or a notebook'}
];
function ideaOnePager(idea){
  const c = document.createElement('canvas'); c.width = W; c.height = 760;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#000'; x.strokeStyle = '#000';
  const mono = (px, b) => (b ? 'bold ' : '') + px + 'px Courier New, monospace';
  x.fillRect(0, 0, W, 58); x.fillStyle = '#fff'; x.font = mono(14, true); x.textAlign = 'center'; x.fillText('FOTITAS · HOW TO', W / 2, 22); x.font = mono(24, true); x.fillText(idea.t.toUpperCase(), W / 2, 48, W - 20);
  x.fillStyle = '#000'; x.textAlign = 'left'; x.font = mono(15, false);
  const wrap = (t, y, max, lh) => { const words = t.replace(/\p{Extended_Pictographic}\uFE0F?\s?/gu, '').split(' '); let line = ''; for(const w of words){ const tt = line ? line + ' ' + w : w; if(x.measureText(tt).width > max){ x.fillText(line, 22, y); y += lh; line = w; } else line = tt; } if(line){ x.fillText(line, 22, y); y += lh; } return y; };
  let y = wrap(idea.s, 88, W - 44, 20) + 8;
  idea.steps.forEach((st, i) => {
    x.beginPath(); x.arc(34, y + 4, 13, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.font = mono(16, true); x.textAlign = 'center'; x.fillText(String(i + 1), 34, y + 10);
    x.fillStyle = '#000'; x.textAlign = 'left'; x.font = mono(15, false);
    const save = 22; x.save(); x.translate(34, 0); y = wrap(st, y + 9, W - 80, 20) + 14; x.restore();
  });
  const top = y;
  x.font = mono(13, true); x.fillText('YOU NEED', 26, y + 22); x.font = mono(14, false);
  x.save(); x.translate(4, 0); y = wrap(idea.need, y + 44, W - 60, 18); x.restore();
  x.setLineDash([6, 5]); x.lineWidth = 2; x.strokeRect(14, top, W - 28, y - top + 4); x.setLineDash([]);
  y += 30; x.textAlign = 'center'; x.font = mono(13, false); x.fillText('Print · share · together', W / 2, y);
  const out = document.createElement('canvas'); out.width = W; out.height = y + 20; out.getContext('2d').drawImage(c, 0, 0); return out;
}
function commSettingsText(){
  const f = collectForm(), look = (typeof LOOK_NAMES !== 'undefined' && LOOK_NAMES[currentLookKey]) || currentLookKey || 'custom';
  const bits = ['Mode: ' + ((src && MOD_LABEL[src.mod]) || 'Photo'), 'Look: ' + look];
  if(f.br && +f.br) bits.push('Bright ' + f.br); if(f.ct && +f.ct) bits.push('Contrast ' + f.ct);
  if(f.frame && f.frame !== 'none') bits.push('Frame ' + f.frame); if(selectedStrips > 1) bits.push('Poster ×' + selectedStrips);
  return bits.join(' · ');
}
async function commOpenShare(){
  const g = COMM.gallery = 'art';
  if(!ACCT.user || (COMM.store.name === 'cloud' && !CLOUD.user)){ log(COMM.store.name === 'cloud' ? 'Sign in to your FOTITAS account (👤) to share with the community.' : 'Sign in (👤) to share with the community.', 'err'); acctShow(); return; }
  if(!(await agreeHas()) && !(await agreeAsk())){ log('Sharing needs the agreement. Nothing was shared.', 'warn'); return; }
  $('commShareTitle').textContent = 'Share to Art';
  $('commMsg').textContent = ''; $('commRules').checked = false; $('commCaption').value = '';
  COMM.mods = activeModNames(); $('commModsLine').textContent = COMM.mods ? 'Made with ' + COMM.mods + ' · ' + commDate(Date.now()) : commDate(Date.now());
  COMM.photo = null; $('commSharePreview').innerHTML = '';
  {
    if(COMM.zineDraft && COMM.zineDraft.kind === 'fotitas-zine'){
      const im=document.createElement('img');im.className='comm-img';im.src=COMM.zineDraft.pages[0];im.alt='Zine cover';$('commSharePreview').appendChild(im);
      $('commCaption').value=COMM.zineDraft.title;
    }else if(!last){ $('commMsg').textContent = 'Make something first, then come back to share it.'; }
    else { const c = monoToCanvas(last); c.className = 'comm-img'; $('commSharePreview').appendChild(c); }
  }
  $('commShareBox').hidden = false;
}
async function commPost(){
  const g = COMM.gallery;
  if(!$('commRules').checked){ $('commMsg').textContent = 'Please confirm you may share it.'; return; }
  let image, gift = null, settings = '';
  if(COMM.zineDraft && COMM.zineDraft.kind === 'fotitas-zine' && g !== 'gathering'){
    image=COMM.zineDraft.pages[0];gift=COMM.zineDraft;settings='8-page zine · flip to read';
  } else {
    if(!last){ $('commMsg').textContent = 'Nothing to share yet.'; return; }
    const c = monoToCanvas(last); image = (c.height > 2400 ? fitCanvas(c, 2400) : c).toDataURL('image/png'); settings = commSettingsText();
    /* V1.7.3: the final picture only; the original photo and settings are never uploaded */
  }
  const p = {id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), gallery: g, author: ACCT.user.display, authorKey: ACCT.user.key,
    caption: $('commCaption').value.trim(), settings, mods: COMM.mods || '', image, gift, likes: 0, reports: 0, created: Date.now()};
  $('btnCommPost').disabled = true; $('commMsg').textContent = COMM.store.name === 'cloud' ? 'Uploading…' : '';
  try{ await COMM.store.post(p); $('btnCommPost').disabled = false; log('Shared to Art.', 'ok'); COMM.zineDraft=null; $('commShareBox').hidden = true; commRender(); }
  catch(e){ $('btnCommPost').disabled = false; $('commMsg').textContent = 'Could not share: ' + errStr(e); }
}
function commOpen(){ $('commPage').hidden = false; document.body.classList.add('comm-open'); window.scrollTo(0, 0); commRender(); }
function commClose(){ $('commPage').hidden = true; document.body.classList.remove('comm-open'); }
$('btnCommunity').addEventListener('click', commOpen);
$('btnCommBack').addEventListener('click', commClose);
$('commTabs').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if(!b) return; COMM.gallery = b.dataset.g; $('commTabs').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); commRender(); });
$('commSort').addEventListener('change', commRender);
/* ====================== V1.7.3 (Dec 7): Community 2 — Art · Museum · Ideas · Favorites · Vote ====================== */
const COMM_PAGE = 24;
COMM.view = (() => { try{ if(!localStorage.getItem('fotitasCommView180')){ localStorage.setItem('fotitasCommView180', '1'); localStorage.setItem('fotitasCommView', 'tiny'); } return localStorage.getItem('fotitasCommView') || 'tiny'; }catch(_){ return 'tiny'; } })();   /* V1.8.0: tiny by default */
COMM.items = []; COMM.offset = 0; COMM.done = false; COMM.loading = false;
function commDate(t){ try{ return new Date(t).toLocaleDateString(undefined, {month: 'short', year: 'numeric'}); }catch(_){ return ''; } }
function activeModNames(){
  const out = [];
  try{ Object.keys(MOD_ON).forEach(id => { const c = $(id); if(!c || c.hidden || id === 'tabFrameCard') return; let on = false; try{ on = MOD_ON[id](); }catch(_){} if(!on) return; const m = MODS.find(x => x.id === id); out.push(m ? m.name : ((c.querySelector('.tn') || c).textContent || '').trim()); }); }catch(_){}   /* Dec 9b: every mod that is ON tags the picture */
  try{ if($('frame').value !== 'none') out.push('Frame: ' + ($('frame').selectedOptions[0] || {}).textContent); }catch(_){}
  document.querySelectorAll('#lfGrid>.tab-card, #tabGrid>.tab-card').forEach(c => {
    const d = c.querySelector('.tab-toggle .tab-dot'); if(!d || !d.classList.contains('on') || c.hidden) return;
    const t = (c.querySelector('.chev') || {}).textContent || ''; out.push(t.replace(/[\p{Extended_Pictographic}️]/gu, '').trim());
  });
  const look = (typeof LOOK_NAMES !== 'undefined' && LOOK_NAMES[currentLookKey]) || '';
  if(look && currentLookKey !== 'off') out.unshift('Look: ' + look);
  for(let i = out.length - 1; i >= 0; i--) if(out.indexOf(out[i]) !== i) out.splice(i, 1);
  if(src && src.mod && typeof MOD_LABEL !== 'undefined' && MOD_LABEL[src.mod] && !out.includes(MOD_LABEL[src.mod])) out.push(MOD_LABEL[src.mod]);
  return out.filter(Boolean).join(' · ').slice(0, 200);
}
/* Add to my Roll = the final picture only (never the settings or the original photo underneath) */
async function commToRoll(url){
  if(!memAllow(MEM_ITEM_EST, 'this picture')) return;
  const b = await (await fetch(url)).blob(), c = await blobToCanvas(b);
  if(stream) stopCam(); src = {el: c, w: c.width, h: c.height, mod: 'community'}; rot = 0; mirror = false; draw(); if(last) saveToHistory(last);
  log('Added to your Roll (the final picture only).', 'ok');
}
function commReportPicker(row, p, done){
  if(row.querySelector('.comm-why')) return;
  const box = document.createElement('div'); box.className = 'comm-why';
  const lab = document.createElement('span'); lab.textContent = 'Why?'; box.appendChild(lab);
  [['spam', 'Spam'], ['nudity', 'Nudity'], ['hate', 'Hate'], ['other', 'Other']].forEach(([k, t]) => {
    const b = pillBtn(t, 'comm-report'); b.addEventListener('click', async () => { try{ await COMM.store.report(p.id, k); done(); }catch(e){ log('Report: ' + errStr(e), 'err'); } }); box.appendChild(b);
  });
  const x = pillBtn('✕'); x.addEventListener('click', () => box.remove()); box.appendChild(x);
  row.after(box);
}
function commCard(p, mine){
  const cloudComm = COMM.store.name === 'cloud';
  const card = document.createElement('div'); card.className = 'card comm-card'; card.dataset.id = p.id;
  const isZine = !!(p.gift && p.gift.kind === 'fotitas-zine' && Array.isArray(p.gift.pages) && p.gift.pages.length === 8);
  const img = document.createElement('img'); img.loading = 'lazy'; img.src = isZine ? p.gift.pages[0] : p.image; img.alt = p.caption || 'Community picture'; img.className = 'comm-img';
  if(isZine){
    let page = 0; const nav = document.createElement('div'); nav.className = 'comm-zine-nav';
    const prev = pillBtn('←'), next = pillBtn('→'), count = document.createElement('span');
    const paint = () => { img.src = p.gift.pages[page]; count.textContent = (page + 1) + ' / 8'; };
    prev.addEventListener('click', () => { page = Math.max(0, page - 1); paint(); }); next.addEventListener('click', () => { page = Math.min(7, page + 1); paint(); });
    card.appendChild(img); nav.append(prev, count, next); card.appendChild(nav); paint();
  } else card.appendChild(img);
  const meta = document.createElement('div'); meta.className = 'comm-meta';
  meta.innerHTML = '<b></b><span class="comm-by"></span><span class="comm-settings"></span>';
  meta.querySelector('b').textContent = p.caption || '';
  const by = meta.querySelector('.comm-by'); by.textContent = 'by ' + (p.author || 'someone') + ' · ' + commDate(p.created);
  if(p.authorId && typeof profileOpen === 'function'){ by.classList.add('comm-author'); by.addEventListener('click', () => profileOpen(p.authorId)); }
  meta.querySelector('.comm-settings').textContent = p.mods ? 'Made with ' + p.mods : (p.settings || '');
  card.appendChild(meta);
  const row = document.createElement('div'); row.className = 'row comm-actions';
  /* like: update in place (no reload, the list never jumps) */
  const like = pillBtn('♥ ' + (p.likes || 0)); like.classList.toggle('active', !!mine.liked);
  like.addEventListener('click', async () => {
    if(like.disabled) return; like.disabled = true;
    try{ await COMM.store.like(p.id); mine.liked = !mine.liked; p.likes = Math.max(0, (p.likes || 0) + (mine.liked ? 1 : -1));
      if(COMM.store.cache && COMM.store.cache[p.id]) COMM.store.cache[p.id].liked = mine.liked;
      like.textContent = '♥ ' + p.likes; like.classList.toggle('active', mine.liked); }
    catch(e){ log('Like: ' + errStr(e), 'err'); if(cloudComm && !CLOUD.user) acctShow(); }
    like.disabled = false;
  });
  row.appendChild(like);
  if(!isZine && p.image){ const imp = pillBtn('⤓ Roll'); imp.title = 'Add the final picture to my Roll'; imp.addEventListener('click', () => commToRoll(p.image).catch(e => log('Roll: ' + errStr(e), 'err'))); row.appendChild(imp); }
  const own = (ACCT.user && p.authorKey === ACCT.user.key) || (CLOUD.user && p.authorId === CLOUD.user.id);
  if(!own){
    const rep = pillBtn('⚑', 'comm-report'); rep.title = 'Report';
    rep.addEventListener('click', () => commReportPicker(row, p, () => { card.remove(); log(cloudComm ? 'Reported. Hidden for you; reports go to the admins.' : 'Reported and hidden for you.', 'ok'); }));
    row.appendChild(rep);
    if(COMM.store.block && p.authorId){ const blk = pillBtn('🚫', 'comm-report'); blk.title = 'Block this person';
      armed(blk, 'Block?', async () => { try{ await COMM.store.block(p.authorId); log('Blocked ' + (p.author || 'that person') + ': you will not see their posts.', 'ok'); commRender(); }catch(e){ log('Block: ' + errStr(e), 'err'); } }); row.appendChild(blk); }
  } else {
    if(COMM.store.setGallery){ const gal = pillBtn(p.inGallery ? '★' : '☆'); gal.title = 'My gallery'; gal.classList.toggle('active', !!p.inGallery); gal.addEventListener('click', async () => { try{ await COMM.store.setGallery(p.id, !p.inGallery); p.inGallery = !p.inGallery; gal.textContent = p.inGallery ? '★' : '☆'; gal.classList.toggle('active', p.inGallery); }catch(e){ log('Gallery: ' + errStr(e), 'err'); } }); row.appendChild(gal); }
    const del = pillBtn('🗑'); del.title = 'Delete my post'; armed(del, 'Delete?', async () => { try{ await COMM.store.remove(p.id); card.remove(); }catch(e){ log('Delete: ' + errStr(e), 'err'); } }); row.appendChild(del);
  }
  card.appendChild(row);
  return card;
}
async function commLoadMore(){
  if(COMM.loading || COMM.done) return; COMM.loading = true;
  const list = $('commList'), g = COMM.gallery, tok = COMM.tok;
  try{
    const sv = $('commSort').value, since = sv === 'topw' ? Date.now() - 7 * 864e5 : sv === 'topm' ? Date.now() - 30 * 864e5 : 0;   /* V1.8.0: most liked this week / month / ever */
    const page = await COMM.store.list(g === 'favs' ? 'art' : g, {offset: COMM.offset, limit: COMM_PAGE, fav: g === 'favs', sort: sv.startsWith('top') ? 'top' : 'new', since, tag: $('commTag').value});
    if(tok !== COMM.tok || !$('commMore')){ COMM.loading = false; return; }   /* the tab changed while loading */
    COMM.offset += page.length; if(page.length < COMM_PAGE) COMM.done = true;
    for(const p of page){
      if(tok !== COMM.tok) break;
      let m = {}; try{ m = await COMM.store.mine(p.id) || {}; }catch(_){}
      if(m.reported || (p.reports || 0) >= 3) continue;
      list.insertBefore(commCard(p, m), $('commMore'));
    }
    if(!list.querySelector('.comm-card')){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = g === 'favs' ? 'Nothing here yet: tap ♥ on pictures you love.' : 'Nothing here yet. Be the first: make something and tap ＋ Share.'; list.insertBefore(e, $('commMore')); }
  }catch(e){ const t = document.createElement('p'); t.className = 'bhint'; t.textContent = 'Community unavailable: ' + errStr(e); list.insertBefore(t, $('commMore')); COMM.done = true; }
  if($('commMore')) $('commMore').hidden = COMM.done || COMM.view === 'infinite'; COMM.loading = false;
}
let commIO = null;
async function commRender(){
  COMM.tok = (COMM.tok || 0) + 1;
  if(COMM.gallery === 'chal'){ COMM.gallery = 'ideas'; COMM.ideasSub = 'chal'; }   /* V1.8.4: Ideas and Challenges share one tab */
  const g = COMM.gallery, list = $('commList'); list.innerHTML = '';
  { const sw = $('ideasSwitch'); if(sw){ sw.hidden = g !== 'ideas'; sw.querySelectorAll('[data-is]').forEach(b => b.classList.toggle('active', b.dataset.is === (COMM.ideasSub || 'ideas'))); } }
  ['adminPanel', 'votePanel', 'museumPanel', 'chalPanel'].forEach(id => $(id).hidden = true); musPreviewStop();
  $('commShareBox').hidden = true; list.hidden = false;
  $('commTabs').querySelectorAll('[data-g]').forEach(b => b.classList.toggle('active', b.dataset.g === g));
  $('commWho').textContent = ACCT.user ? '👤 ' + ACCT.user.display : 'not signed in';
  const cloudComm = COMM.store.name === 'cloud', feed = g === 'art' || g === 'favs';
  $('commTools').hidden = !feed; $('commNote').hidden = g === 'ideas' || g === 'admin';
  $('btnCommShare').hidden = g !== 'art';
  $('commNote').textContent = cloudComm ? (CLOUD.user ? 'Shared with everyone using FOTITAS (public domain, CC0). Be kind: report or block anything that is not OK.' : 'Shared with everyone using FOTITAS. Sign in (👤) to post, like, report or block.') : 'Preview: posts are saved on this phone only.';
  if(g === 'admin'){ list.hidden = true; $('adminPanel').hidden = false; return adminRender(); }
  if(g === 'chal'){ list.hidden = true; $('commNote').hidden = true; const cb = $('chalBox'); if(cb && cb.parentNode !== $('chalPanel')) $('chalPanel').appendChild(cb); if(cb) cb.hidden = false; $('chalPanel').hidden = false; return; }   /* Dec 9: challenges live in Community */
  if(g === 'cmods') return cmodsRender(list);
  if(g === 'vote'){ list.hidden = true; $('votePanel').hidden = false; if(typeof voteRender === 'function') voteRender(); return; }
  if(g === 'museum'){ list.hidden = true; $('museumPanel').hidden = false; $('musClkRow').hidden = !$('musClock').checked; musTagsRender(); musHideRender(); musPreviewStart(true); return; }
  if(g === 'ideas' && COMM.ideasSub === 'chal'){ list.hidden = true; $('commNote').hidden = true; const cb = $('chalBox'); if(cb && cb.parentNode !== $('chalPanel')) $('chalPanel').appendChild(cb); if(cb) cb.hidden = false; $('chalPanel').hidden = false; return; }
  if(g === 'ideas'){
    list.className = 'comm-list ideas-list';   /* V1.8.4: its own layout (it kept the Art "tiny" columns: text was cut) */
    IDEAS.forEach(idea => {
      const card = document.createElement('div'); card.className = 'card comm-card idea-card';
      card.innerHTML = '<p class="label"></p><p class="idea-s"></p><ol></ol><p class="bhint"></p>';
      card.querySelector('.label').textContent = idea.t; card.querySelector('.idea-s').textContent = idea.s; card.querySelector('.bhint').textContent = 'You need: ' + idea.need;
      idea.steps.forEach(st => { const li = document.createElement('li'); li.textContent = st; card.querySelector('ol').appendChild(li); });
      const b = pillBtn('🖨 Print the 1-pager');
      b.addEventListener('click', () => { const c = ideaOnePager(idea); src = {el: c, w: c.width, h: c.height, mod: 'zine'}; commClose(); schedule(); log('1-pager ready: ' + idea.t + '. Tap Print.', 'ok'); });
      card.appendChild(b); list.appendChild(card);
    });
    return;
  }
  list.className = 'comm-list comm-view-' + COMM.view;
  COMM.offset = 0; COMM.done = false; COMM.loading = false;
  const more = pillBtn('Show more'); more.id = 'commMore'; more.hidden = true; more.addEventListener('click', commLoadMore); list.appendChild(more);
  if(commIO) commIO.disconnect();
  if(COMM.view === 'infinite' && 'IntersectionObserver' in window){ commIO = new IntersectionObserver(es => { if(es.some(e => e.isIntersecting)) commLoadMore(); }, {rootMargin: '600px'}); commIO.observe(more); more.hidden = false; more.style.visibility = 'hidden'; }
  await commLoadMore();
}
$('commView').value = COMM.view;
$('commView').addEventListener('change', () => { COMM.view = $('commView').value; try{ localStorage.setItem('fotitasCommView', COMM.view); }catch(_){} commRender(); });

/* ---------- Museum: full screen, one picture every few seconds ---------- */
/* ---------- Museum (V1.8.0 rewrite): two picture layers so every change animates (owner: only the first slide moved),
   real fade / slide / slow zoom, show-only tags you switch on and off, 6 clocks with a backing, and a live mini preview. ---------- */
const MUS = {items: [], i: 0, t: 0, playing: true, hideT: 0, clk: 0, prev: {items: [], i: 0, t: 0, clk: 0}};
function musOpts(){ return {fit: $('musFit').value, fx: $('musFx').value, orient: $('musOrient').value, bw: $('musBW').checked, bg: $('musBg').value, info: $('musInfo').checked,
  clock: $('musClock').checked, clkType: $('musClkType').value, clkBack: $('musClkBack').value, speed: (+$('musSpeed').value || 5)}; }
const MUS_DARK = new Set(['#0d0d0d', 'velvet', 'wood', 'night', 'concrete']);
function musApply(root, o){
  root.dataset.fit = o.fit; root.dataset.fx = o.fx; root.dataset.orient = o.orient; root.classList.toggle('mus-bw', o.bw);
  root.dataset.bg = o.bg.startsWith('#') ? '' : o.bg; root.style.background = o.bg.startsWith('#') ? o.bg : ''; root.style.backgroundImage = o.bg === 'custom' && MUS.bgImg ? 'url(' + MUS.bgImg + ')' : '';
  const cap = root.querySelector('.mus-cap'); if(cap){ cap.style.color = MUS_DARK.has(o.bg) || (o.bg === 'custom') ? '#eee' : '#222'; cap.hidden = !o.info; }
}
/* show item p in root (cross-over between the two layers) */
function musShow(root, p, o){
  const stage = root.querySelector('.mus-stage'); if(!stage || !p) return;
  const n = new Image();
  n.onload = () => {
    const old = [...stage.querySelectorAll('img.mus-pic')];
    n.className = 'mus-pic enter-' + o.fx; stage.appendChild(n);
    void n.offsetWidth;   /* commit the start state, so the transition really runs every time */
    n.classList.remove('enter-' + o.fx); n.classList.add('on');
    if(o.fx === 'zoom'){ n.style.animationDuration = (o.speed + 1.5) + 's'; n.classList.add('kb'); }
    old.forEach(e => { e.classList.remove('on'); e.classList.add('leave-' + o.fx); setTimeout(() => e.remove(), o.fx === 'cut' ? 0 : 1300); });
  };
  n.src = p.image;
  const cap = root.querySelector('.mus-cap'); if(cap) cap.textContent = (p.caption ? '“' + p.caption + '” · ' : '') + (p.author || '') + (p.created ? ' · ' + commDate(p.created) : '');
}
/* clocks: digital, digital + seconds, quartz (ticking second hand), minimal hands, words, flip */
const MUS_WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
function musClockDraw(root, o){
  let ck = root.querySelector('.mus-clock'); if(!o.clock){ if(ck) ck.hidden = true; return; }
  if(!ck){ ck = document.createElement('div'); ck.className = 'mus-clock'; root.appendChild(ck); }
  ck.hidden = false; ck.className = 'mus-clock back-' + o.clkBack + ' type-' + o.clkType + (root.classList.contains('mus-mini') ? ' mini' : '');
  const d = new Date(), h = d.getHours(), m = d.getMinutes(), s = d.getSeconds(), pad = x => String(x).padStart(2, '0');
  if(o.clkType === 'bedside' || o.clkType === 'lcd'){ musSevenSeg(ck, o, h, m, s); return; }
  if(o.clkType === 'digital' || o.clkType === 'digsec'){ ck.textContent = pad(h) + ':' + pad(m) + (o.clkType === 'digsec' ? ':' + pad(s) : ''); return; }
  if(o.clkType === 'flip'){ ck.innerHTML = [pad(h), pad(m)].map(t => '<b>' + t[0] + '</b><b>' + t[1] + '</b>').join('<i>:</i>'); return; }
  if(o.clkType === 'words'){ const mm = Math.round(m / 5) * 5, hh = (h + (mm > 30 ? 1 : 0)) % 12, nm = {0: '', 5: 'five past', 10: 'ten past', 15: 'quarter past', 20: 'twenty past', 25: 'twenty-five past', 30: 'half past', 35: 'twenty-five to', 40: 'twenty to', 45: 'quarter to', 50: 'ten to', 55: 'five to', 60: ''}[mm];
    ck.textContent = 'it is ' + (nm ? nm + ' ' : '') + MUS_WORDS[hh] + (mm === 0 || mm === 60 ? " o'clock" : ''); return; }
  let cv = ck.querySelector('canvas.an'); if(!cv){ ck.innerHTML = ''; cv = document.createElement('canvas'); cv.className = 'an'; cv.width = cv.height = 240; ck.appendChild(cv); }
  const x = cv.getContext('2d'), R = 112, dark = o.clkBack === 'dark' || (o.clkBack === 'none' && o.bg === '#0d0d0d'), ink = dark ? '#eee' : '#111';
  x.clearRect(0, 0, 240, 240); x.save(); x.translate(120, 120); x.strokeStyle = ink; x.fillStyle = ink; x.lineCap = 'round';
  if(o.clkType === 'quartz'){ x.lineWidth = 4; x.beginPath(); x.arc(0, 0, R, 0, 7); x.stroke();
    for(let i = 0; i < 60; i++){ const a = i * Math.PI / 30, l = i % 5 ? 6 : 14; x.lineWidth = i % 5 ? 2 : 5; x.beginPath(); x.moveTo(Math.sin(a) * (R - 6), -Math.cos(a) * (R - 6)); x.lineTo(Math.sin(a) * (R - 6 - l), -Math.cos(a) * (R - 6 - l)); x.stroke(); }
    x.font = 'bold 22px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for(let i = 1; i <= 12; i++){ const a = i * Math.PI / 6; x.fillText(String(i), Math.sin(a) * (R - 36), -Math.cos(a) * (R - 36)); } }
  else { x.lineWidth = 3; x.beginPath(); x.arc(0, 0, R, 0, 7); x.stroke(); for(let i = 0; i < 12; i += 3){ const a = i * Math.PI / 6; x.beginPath(); x.arc(Math.sin(a) * (R - 14), -Math.cos(a) * (R - 14), 5, 0, 7); x.fill(); } }
  const hand = (a, len, w, col) => { x.save(); x.rotate(a); x.strokeStyle = col || ink; x.lineWidth = w; x.beginPath(); x.moveTo(0, len * .18); x.lineTo(0, -len); x.stroke(); x.restore(); };
  hand((h % 12 + m / 60) * Math.PI / 6, R * .55, 8); hand((m + s / 60) * Math.PI / 30, R * .82, 5);
  if(o.clkType === 'quartz'){ hand(s * Math.PI / 30, R * .88, 2, '#dc2626'); x.fillStyle = '#dc2626'; }
  x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill(); x.restore();
}
/* V1.8.1 hide chips: colour / black & white are measured on the picture (cached), the rest come from the "Made with" tags */
const MUS_HIDE = [['colour', '🌈 Colour pictures'], ['bw', '⚫ Black & white pictures'], ['frame', '🖼 Framed pictures'], ['zine', '📖 Zines'], ['pixel art', '👾 Pixel art'], ['mural', '🧩 Murals'], ['doodle', '🖍 Doodles'], ['receipt', '🧾 Receipts & text'], ['long', '📜 Very long strips']];
function musHideOn(){ try{ return JSON.parse(localStorage.getItem('fotitasMusHide') || '[]') || []; }catch(_){ return []; } }
const MUS_COL = new Map();
function musIsColour(p){ if(MUS_COL.has(p.image)) return MUS_COL.get(p.image); const pr = new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { try{ const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data; let sat = 0;
      for(let i = 0; i < d.length; i += 4){ const mx = Math.max(d[i], d[i+1], d[i+2]), mn = Math.min(d[i], d[i+1], d[i+2]); if(mx - mn > 40) sat++; } p._h = im.naturalHeight / Math.max(1, im.naturalWidth); res(sat > 40); }catch(_){ res(false); } };
    im.onerror = () => res(false); im.src = p.image; }); MUS_COL.set(p.image, pr); return pr; }
async function musItemsFilterAsync(all){
  const hide = new Set(musHideOn()), base = musItemsFilter(all); if(!hide.size) return base;
  const out = []; for(const p of base){ const m = (p.mods || '').toLowerCase();
    if(hide.has('frame') && /frame/.test(m)) continue; if(hide.has('zine') && (/zine/.test(m) || p.gallery === 'zine' || p.zine)) continue;
    if(hide.has('pixel art') && /pixel/.test(m)) continue; if(hide.has('mural') && /mural/.test(m)) continue; if(hide.has('doodle') && /doodle/.test(m)) continue; if(hide.has('receipt') && /receipt|haiku|label/.test(m)) continue;
    if(hide.has('colour') || hide.has('bw') || hide.has('long')){ const col = await musIsColour(p); if(hide.has('colour') && col) continue; if(hide.has('bw') && !col) continue; if(hide.has('long') && p._h > 3) continue; }
    out.push(p); } return out; }
function musHideRender(){ const box = $('musHide'); if(!box) return; const on = new Set(musHideOn()); box.innerHTML = '';
  MUS_HIDE.forEach(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill mus-hide' + (on.has(k) ? ' active' : ''); b.textContent = (on.has(k) ? '🚫 ' : '') + t;
    b.addEventListener('click', () => { on.has(k) ? on.delete(k) : on.add(k); if(k === 'colour' && on.has('colour')) on.delete('bw'); if(k === 'bw' && on.has('bw')) on.delete('colour'); try{ localStorage.setItem('fotitasMusHide', JSON.stringify([...on])); }catch(_){} musHideRender(); musPreviewStart(true); }); box.appendChild(b); }); }
function musItemsFilter(all){
  const on = musTagsOn();
  return all.filter(p => !(p.reports >= 3) && p.image && (!on.length || on.some(t => (p.mods || '').toLowerCase().includes(t.toLowerCase()))));
}
/* 7-segment bedside clock (red LED or grey LCD), drawn on a canvas */
const MUS_LCD = {red: ['#ff2b1c', '#ff3b2a'], green: ['#3dff6e', '#3dff6e'], blue: ['#36b7ff', '#36b7ff'], amber: ['#ffb000', '#ffb000'], white: ['#f4f4f4', '#ffffff']};
function musSevenSeg(ck, o, h, m, s){
  let cv = ck.querySelector('canvas.ss'); if(!cv){ ck.innerHTML = ''; cv = document.createElement('canvas'); cv.className = 'ss'; cv.width = 400; cv.height = 150; ck.appendChild(cv); }
  const col = MUS_LCD[($('musLcdCol') || {}).value || 'red'] || MUS_LCD.red, lcd = o.clkType === 'lcd', bare = o.clkBack === 'none', x = cv.getContext('2d'), on = lcd && !bare ? '#1d2a1d' : col[0], off = lcd && !bare ? 'rgba(0,0,0,.07)' : col[0] + '14', glow = col[1];   /* V1.8.2: backing or not, any colour */
  x.clearRect(0, 0, 400, 150); if(bare){} else if(lcd){ x.fillStyle = '#b9c7a3'; x.beginPath(); x.roundRect ? x.roundRect(6, 6, 388, 138, 14) : x.rect(6, 6, 388, 138); x.fill(); } else { x.fillStyle = '#0b0b0b'; x.beginPath(); x.roundRect ? x.roundRect(6, 6, 388, 138, 18) : x.rect(6, 6, 388, 138); x.fill(); }
  const SEG = {0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg'};
  const dig = (n, ox) => { const w = 62, hh = 100, t = 11, y0 = 25, seg = {a: [ox + t, y0, w - 2 * t, t], d: [ox + t, y0 + hh - t, w - 2 * t, t], g: [ox + t, y0 + hh / 2 - t / 2, w - 2 * t, t], f: [ox, y0 + t, t, hh / 2 - 1.5 * t], b: [ox + w - t, y0 + t, t, hh / 2 - 1.5 * t], e: [ox, y0 + hh / 2 + t / 2, t, hh / 2 - 1.5 * t], c: [ox + w - t, y0 + hh / 2 + t / 2, t, hh / 2 - 1.5 * t]};
    Object.entries(seg).forEach(([k, r]) => { const lit = n !== null && SEG[n].includes(k); x.fillStyle = lit ? on : off; if(lit && (!lcd || bare)){ x.shadowColor = glow; x.shadowBlur = 10; } else x.shadowBlur = 0;
      const [a, b, c, d] = r, k2 = Math.min(c, d) / 2; x.beginPath(); if(c > d){ x.moveTo(a, b + k2); x.lineTo(a + k2, b); x.lineTo(a + c - k2, b); x.lineTo(a + c, b + k2); x.lineTo(a + c - k2, b + d); x.lineTo(a + k2, b + d); } else { x.moveTo(a + k2, b); x.lineTo(a + c, b + k2); x.lineTo(a + c, b + d - k2); x.lineTo(a + k2, b + d); x.lineTo(a, b + d - k2); x.lineTo(a, b + k2); } x.closePath(); x.fill(); }); x.shadowBlur = 0; };
  const H12 = h % 12 || 12; dig(H12 >= 10 ? 1 : null, 30); dig(H12 % 10, 105); dig(Math.floor(m / 10), 215); dig(m % 10, 290);
  x.fillStyle = s % 2 ? on : off; [[190, 55], [190, 95]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); });
  x.fillStyle = on; x.font = 'bold 16px sans-serif'; x.fillText(h < 12 ? 'AM' : 'PM', 360, 40);
}
async function museumStart(){
  try{ MUS.items = await musItemsFilterAsync(await COMM.store.list('art', {offset: 0, limit: 200, sort: $('musOrder').value === 'liked' ? 'top' : 'new'})); }
  catch(e){ log('Museum: ' + errStr(e), 'err'); return; }
  if(!MUS.items.length){ log('Museum: no pictures with these tags yet.', 'err'); return; }
  if($('musOrder').value === 'random') MUS.items.sort(() => Math.random() - 0.5);
  musPreviewStop();
  MUS.i = 0; MUS.playing = true; const M = $('museum'); M.hidden = false; document.body.classList.add('museum-on');
  M.querySelectorAll('img.mus-pic').forEach(e => e.remove());
  const o = musOpts(); musApply(M, o);
  clearInterval(MUS.clk); musClockDraw(M, o); if(o.clock) MUS.clk = setInterval(() => musClockDraw(M, musOpts()), 1000);
  try{ (M.requestFullscreen || M.webkitRequestFullscreen || (() => {})).call(M); }catch(_){}
  museumShow(); museumBar();
}
function museumShow(){
  const p = MUS.items[MUS.i]; if(!p) return; const o = musOpts();
  musShow($('museum'), p, o);
  clearTimeout(MUS.t); if(MUS.playing) MUS.t = setTimeout(() => { MUS.i = (MUS.i + 1) % MUS.items.length; museumShow(); }, o.speed * 1000);
  $('musPlay').textContent = MUS.playing ? '❚❚' : '▶';
}
function museumBar(){ $('musBar').classList.add('show'); clearTimeout(MUS.hideT); MUS.hideT = setTimeout(() => $('musBar').classList.remove('show'), 3000); }
function museumStop(){ clearTimeout(MUS.t); clearInterval(MUS.clk); $('museum').hidden = true; document.body.classList.remove('museum-on'); try{ if(document.fullscreenElement) document.exitFullscreen(); else if(document.webkitFullscreenElement) document.webkitExitFullscreen(); }catch(_){} if(COMM.gallery === 'museum' && !$('commPage').hidden) musPreviewStart(); }
/* show-only tags: switches (owner: "show only should be tags you turn on / off") */
function musTagsOn(){ try{ return JSON.parse(localStorage.getItem('fotitasMusTags') || '[]') || []; }catch(_){ return []; } }
function musTagsRender(){
  const box = $('musTags'); if(!box) return; const on = new Set(musTagsOn()); box.innerHTML = '';
  const all = (typeof tagList === 'function' ? tagList() : []).filter(t => !/^Look: |^Frame$/.test(t));
  { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill mus-all' + (on.size ? '' : ' active'); b.textContent = on.size ? '✱ ALL (show everything)' : '✱ ALL ✓';
    b.addEventListener('click', () => { try{ localStorage.setItem('fotitasMusTags', '[]'); }catch(_){} musTagsRender(); musPreviewStart(true); }); box.appendChild(b); }
  all.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (on.has(t) ? ' active' : ''); b.textContent = (on.has(t) ? '✓ ' : '') + t;
    b.addEventListener('click', () => { on.has(t) ? on.delete(t) : on.add(t); try{ localStorage.setItem('fotitasMusTags', JSON.stringify([...on])); }catch(_){} musTagsRender(); musPreviewStart(true); }); box.appendChild(b); });
  const hint = $('musTagsHint'); if(hint) hint.textContent = on.size ? 'Showing only: ' + [...on].join(', ') : 'Showing everything (switch tags on to narrow it down)';
}
/* mini preview: the same view, small, with your settings, cycling through the first pictures */
function musDemo(i){ const c = document.createElement('canvas'); c.width = 384; c.height = 288; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 384, 288); x.fillStyle = '#111';
  for(let k = 0; k < 9; k++){ x.beginPath(); x.arc(40 + ((k * 97 + i * 53) % 320), 40 + ((k * 61 + i * 29) % 210), 10 + (k * 7 + i * 5) % 34, 0, 7); x.fill(); }
  x.font = 'bold 28px monospace'; x.fillText('picture ' + (i + 1), 110, 270); return {image: c.toDataURL(), caption: 'example', author: 'FOTITAS'}; }
async function musPreviewStart(refetch){
  const R = $('musMini'); if(!R || R.closest('[hidden]')) return;
  if(refetch || !MUS.prev.items.length){
    if(!MUS.prev.items.length) MUS.prev.items = [0, 1, 2].map(musDemo);   /* V1.8.1: samples at once, real pictures when they arrive */
    const tk = (MUS.prev.tk = (MUS.prev.tk || 0) + 1);
    (async () => { try{ const it = (await musItemsFilterAsync(await COMM.store.list('art', {offset: 0, limit: 40, sort: $('musOrder').value === 'liked' ? 'top' : 'new'}))).slice(0, 6); if(tk === MUS.prev.tk && it.length) MUS.prev.items = it; }catch(_){} })();
  }
  const step = () => { if(R.closest('[hidden]')){ musPreviewStop(); return; } const o = musOpts(); musApply(R, o); musShow(R, MUS.prev.items[MUS.prev.i % MUS.prev.items.length], Object.assign({}, o, {speed: Math.min(o.speed, 3)})); MUS.prev.i++; clearTimeout(MUS.prev.t); MUS.prev.t = setTimeout(step, Math.min(o.speed, 3) * 1000); };
  clearInterval(MUS.prev.clk); MUS.prev.clk = setInterval(() => musClockDraw(R, musOpts()), 1000); musClockDraw(R, musOpts());
  step();
}
function musPreviewStop(){ clearTimeout(MUS.prev.t); clearInterval(MUS.prev.clk); }
$('musBgFile').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if(!f) return; const r = new FileReader(); r.onload = () => { MUS.bgImg = r.result; try{ localStorage.setItem('fotitasMusBgImg', r.result.length < 1500000 ? r.result : ''); }catch(_){} musPreviewStart(); }; r.readAsDataURL(f); });
try{ MUS.bgImg = localStorage.getItem('fotitasMusBgImg') || ''; }catch(_){}
$('musBg').addEventListener('change', () => { if($('musBg').value === 'custom' && !MUS.bgImg) $('musBgFile').click(); });
['musSpeed', 'musOrder', 'musOrient', 'musFit', 'musNot', 'musBg', 'musFx', 'musBW', 'musInfo', 'musClock', 'musClkType', 'musClkBack'].forEach(id => { const e = $(id); if(e) e.addEventListener('change', () => { $('musClkRow').hidden = !$('musClock').checked; musPreviewStart(id === 'musOrder' || id === 'musNot'); }); });
$('btnMuseum').addEventListener('click', museumStart);
$('museum').addEventListener('pointerdown', museumBar);
$('musMini').addEventListener('click', museumStart);
$('musPrevBtn').addEventListener('click', () => { MUS.i = (MUS.i - 1 + MUS.items.length) % MUS.items.length; museumShow(); });
$('musNext').addEventListener('click', () => { MUS.i = (MUS.i + 1) % MUS.items.length; museumShow(); });
$('musPlay').addEventListener('click', () => { MUS.playing = !MUS.playing; museumShow(); });
$('musExit').addEventListener('click', museumStop);
document.addEventListener('keydown', e => { if(!$('museum').hidden){ if(e.key === 'Escape') museumStop(); if(e.key === 'ArrowRight') $('musNext').click(); if(e.key === 'ArrowLeft') $('musPrevBtn').click(); } });


/* ---------- Sharing agreement (v1), asked once before the first post ---------- */
const AGREE_V = 'v1';
function agreeKey(){ return 'fotitasAgree:' + AGREE_V + ':' + ((CLOUD.user && CLOUD.user.id) || (ACCT.user && ACCT.user.key) || 'guest'); }
async function agreeHas(){
  try{ if(localStorage.getItem(agreeKey())) return true; }catch(_){}
  if(COMM.store.name === 'cloud' && CLOUD.user){ try{ const sb = await cloud(); const r = sbOk(await sb.from('agreements').select('version').eq('user_id', CLOUD.user.id).maybeSingle()); if(r && r.version === AGREE_V){ try{ localStorage.setItem(agreeKey(), '1'); }catch(_){} return true; } }catch(_){} }
  return false;
}
function agreeAsk(){ return new Promise(res => {
  $('agreeChk').checked = false; $('btnAgree').disabled = true; $('agreeBox').hidden = false;
  const done = async ok => { $('agreeBox').hidden = true; $('btnAgree').onclick = $('btnAgreeNo').onclick = null;
    if(ok){ try{ localStorage.setItem(agreeKey(), '1'); }catch(_){}
      if(COMM.store.name === 'cloud' && CLOUD.user){ try{ const sb = await cloud(); sbOk(await sb.from('agreements').upsert({user_id: CLOUD.user.id, version: AGREE_V, accepted_at: new Date().toISOString()})); }catch(e){ log('Agreement saved on this device (server: ' + errStr(e) + ')', 'warn'); } } }
    res(ok); };
  $('btnAgree').onclick = () => done(true); $('btnAgreeNo').onclick = () => done(false);
}); }
$('agreeChk').addEventListener('change', () => { $('btnAgree').disabled = !$('agreeChk').checked; });
/* ====================== V1.7.3 (Dec 7): public profiles, follow, saved / pinned, challenges, Suggest · Vote · Poll ====================== */
function noServer(e){ return /does not exist|relation|schema cache|42P01|PGRST20/i.test(errStr(e)); }
const SERVER_SOON = 'This part of the Community is being switched on on the server. Try again soon.';
function needCloudUser(){ if(COMM.store.name !== 'cloud' || !CLOUD.user){ log('Sign in to your FOTITAS account (👤) first.', 'err'); acctShow(); return false; } return true; }
const TIER = {free: '', member: '💎 Member', contributor: '🌟 Contributor', team: '🛠 FOTITAS team'};

/* ---------- Public profile page ---------- */
const PROF = {id: null, filter: 'gallery'};
async function profileOpen(uid){
  if(COMM.store.name !== 'cloud'){ log('Profiles need the FOTITAS account server.', 'err'); return; }
  PROF.id = uid; $('profPage').hidden = false; document.body.classList.add('comm-open'); window.scrollTo(0, 0);
  $('profFilter').value = PROF.filter = 'gallery'; await profileRender();
}
async function profileRender(){
  const uid = PROF.id, me = CLOUD.user && CLOUD.user.id === uid, sb = await cloud();
  $('profHead').innerHTML = '<p class="bhint">Loading…</p>'; $('profList').innerHTML = '';
  try{
    const st = (sbOk(await sb.rpc('profile_stats', {u: uid})) || [])[0];
    if(!st) throw new Error('This profile does not exist any more.');
    const h = $('profHead'); h.innerHTML = ''; h.className = 'card prof-head tier-' + (st.tier || 'free');
    const n = document.createElement('h3'); n.textContent = st.display + (TIER[st.tier] ? '  ' : ''); h.appendChild(n);
    if(TIER[st.tier]){ const t = document.createElement('span'); t.className = 'prof-tier'; t.textContent = TIER[st.tier]; n.appendChild(t); }
    const where = [st.city, st.country].filter(Boolean).join(', ');
    const l = document.createElement('p'); l.className = 'bhint'; l.textContent = 'Since ' + commDate(st.joined) + (where ? ' · ' + where : ''); h.appendChild(l);
    if(st.bio){ const b = document.createElement('p'); b.textContent = st.bio; h.appendChild(b); }
    const s = document.createElement('div'); s.className = 'prof-stats';
    [['🖼', st.shared, 'shared'], ['🗳', st.votes, 'votes'], ['👥', st.followers, 'followers'], ['➜', st.following, 'following'], ['🎉', '—', 'gatherings (soon)']].forEach(([i, v, t]) => { const d = document.createElement('div'); d.innerHTML = '<b></b><span></span>'; d.querySelector('b').textContent = i + ' ' + v; d.querySelector('span').textContent = t; s.appendChild(d); });
    h.appendChild(s);
    const row = document.createElement('div'); row.className = 'row';
    if(!me && CLOUD.user){
      const fol = !!(sbOk(await sb.from('follows').select('followee').eq('follower', CLOUD.user.id).eq('followee', uid).maybeSingle()));
      const fb = pillBtn(fol ? '✓ Following' : '＋ Follow'); fb.addEventListener('click', async () => { try{ if(fol) sbOk(await sb.from('follows').delete().eq('follower', CLOUD.user.id).eq('followee', uid)); else sbOk(await sb.from('follows').insert({follower: CLOUD.user.id, followee: uid}), ['23505']); profileRender(); }catch(e){ log('Follow: ' + errStr(e), 'err'); } }); row.appendChild(fb);
      const sv = sbOk(await sb.from('saved_profiles').select('pinned').eq('user_id', CLOUD.user.id).eq('target', uid).maybeSingle());
      const sb1 = pillBtn(sv ? '★ Saved' : '☆ Save'); sb1.addEventListener('click', async () => { try{ if(sv) sbOk(await sb.from('saved_profiles').delete().eq('user_id', CLOUD.user.id).eq('target', uid)); else sbOk(await sb.from('saved_profiles').insert({user_id: CLOUD.user.id, target: uid})); profileRender(); }catch(e){ log('Save: ' + errStr(e), 'err'); } }); row.appendChild(sb1);
      const pin = pillBtn(sv && sv.pinned ? '📌 Pinned' : '📌 Pin'); pin.addEventListener('click', async () => { try{ sbOk(await sb.from('saved_profiles').upsert({user_id: CLOUD.user.id, target: uid, pinned: !(sv && sv.pinned)})); profileRender(); }catch(e){ log('Pin: ' + errStr(e), 'err'); } }); row.appendChild(pin);
      const rep = pillBtn('⚑ Report', 'comm-report'); rep.addEventListener('click', () => {
        if(h.querySelector('.comm-why')) return; const box = document.createElement('div'); box.className = 'comm-why'; box.appendChild(document.createTextNode('Why? '));
        [['spam', 'Spam'], ['nudity', 'Nudity'], ['hate', 'Hate'], ['impersonation', 'Fake / impersonation'], ['other', 'Other']].forEach(([k, t]) => { const b = pillBtn(t, 'comm-report'); b.addEventListener('click', async () => { try{ sbOk(await sb.from('account_reports').insert({target: uid, reporter: CLOUD.user.id, reason: k}), ['23505']); box.remove(); log('Reported. The admins will look at it.', 'ok'); }catch(e){ log('Report: ' + errStr(e), 'err'); } }); box.appendChild(b); });
        h.appendChild(box); });
      row.appendChild(rep);
    }
    if(me){ const ed = pillBtn('✏ Edit my public profile'); ed.addEventListener('click', () => { profClose(); commOpen(); $('commTabs').querySelector('[data-g="you"]').click(); }); row.appendChild(ed); }
    h.appendChild(row);
    const f = PROF.filter, posts = await COMM.store.list('art', {user: uid, gallery: f === 'gallery', sort: f === 'liked' ? 'top' : 'new', limit: 60});
    const list = $('profList');
    if(!posts.length){ list.innerHTML = '<p class="bhint">' + (f === 'gallery' ? 'No gallery yet' + (me ? ': tap ☆ To my gallery on your pictures.' : '.') : 'No pictures yet.') + '</p>'; return; }
    for(const p of posts){ let m = {}; try{ m = await COMM.store.mine(p.id) || {}; }catch(_){} list.appendChild(commCard(p, m)); }
  }catch(e){ $('profHead').innerHTML = ''; const t = document.createElement('p'); t.className = 'bhint'; t.textContent = noServer(e) ? SERVER_SOON : errStr(e); $('profHead').appendChild(t); }
}
function profClose(){ $('profPage').hidden = true; document.body.classList.remove('comm-open'); }
$('btnProfBack').addEventListener('click', () => { profClose(); if(!$('commPage').hidden || true) commOpen(); });
$('profFilter').addEventListener('change', () => { PROF.filter = $('profFilter').value; profileRender(); });

/* ---------- my PUBLIC profile (in 👤) + saved profiles ---------- */
async function pubLoad(){
  $('pubBox').hidden = !(COMM.store.name === 'cloud' && CLOUD.user); if($('pubBox').hidden) return;
  try{ const sb = await cloud(), r = sbOk(await sb.from('profiles').select('bio,city,country').eq('user_id', CLOUD.user.id).maybeSingle()) || {};
    $('pubBio').value = r.bio || ''; $('pubCity').value = r.city || ''; $('pubCountry').value = r.country || ''; $('pubMsg').textContent = ''; }
  catch(e){ $('pubMsg').textContent = noServer(e) || /column/.test(errStr(e)) ? SERVER_SOON : errStr(e); }
  savedRender();
}
$('btnPubSave').addEventListener('click', async () => {
  const v = {bio: $('pubBio').value.trim().slice(0, 200), city: $('pubCity').value.trim().slice(0, 40), country: $('pubCountry').value.trim().slice(0, 40)};
  if(badWords(v.bio + ' ' + v.city + ' ' + v.country)){ $('pubMsg').textContent = 'Please remove the rude or inappropriate words first.'; return; }
  try{ const sb = await cloud(); sbOk(await sb.from('profiles').update(v).eq('user_id', CLOUD.user.id)); $('pubMsg').textContent = 'Saved ✓'; }
  catch(e){ $('pubMsg').textContent = /column|does not exist/.test(errStr(e)) ? SERVER_SOON : errStr(e); }
});
$('btnPubView').addEventListener('click', () => { if(CLOUD.user){ $('acctOverlay').hidden = true; profileOpen(CLOUD.user.id); } });
async function savedRender(){
  const box = $('savedList'); box.innerHTML = '';
  try{ const sb = await cloud(), rows = sbOk(await sb.from('saved_profiles').select('target,pinned,created_at').eq('user_id', CLOUD.user.id).order('pinned', {ascending: false}).order('created_at', {ascending: false})) || [];
    if(!rows.length){ box.innerHTML = '<p class="bhint">No saved profiles yet: open someone\'s profile (tap their name) and tap ☆ Save.</p>'; return; }
    const names = sbOk(await sb.from('profiles').select('user_id,display').in('user_id', rows.map(r => r.target))) || [], nm = {}; names.forEach(n => nm[n.user_id] = n.display);
    rows.forEach(r => { const b = pillBtn((r.pinned ? '📌 ' : '') + (nm[r.target] || 'someone')); b.addEventListener('click', () => { $('acctOverlay').hidden = true; profileOpen(r.target); }); box.appendChild(b); });
  }catch(e){ box.innerHTML = '<p class="bhint">' + (noServer(e) ? SERVER_SOON : 'Saved profiles: ' + errStr(e)) + '</p>'; }
}
{ const _s = acctShow; acctShow = function(){ _s.apply(this, arguments); pubLoad(); chalRender(); }; }

/* ---------- Challenges (daily / weekly / monthly), switch on in 👤 ---------- */
const CHAL_DAY = [
  ['Write a haiku about what you see right now and print it', 'haiku'], ['Do a scanline of something moving', 'scan'], ['Try a pixel art of your breakfast', 'pixel'],
  ['Take a picture of a stranger and give them the print', 'live'], ['Take a picture of someone you like and gift it to them', 'live'],
  ['Photograph an animal. A pet? Give it to the owner. Outside? Leave it in a mailbox as a gift', 'live'], ['Make a zine about your day', 'zine'],
  ['Make a short zine about your surroundings right now: 8 pictures and some text', 'zine'], ['Make a double exposure of a face and a plant', 'dexp'], ['Print a sticker that says how you feel', 'icons'],
  ['Make a label for something in your fridge', 'label'], ['Photograph only shadows today', 'live'], ['Find a perfect circle outside', 'live'], ['A self-portrait without your face', 'live'],
  ['Print a tiny map of your street', 'doodle'], ['Make a receipt of your day', 'receipts'], ['Turn a selfie into ASCII', 'look:ascii'], ['Make a sketch of a chair', 'sketch'],
  ['Photograph something blue and print it in black & white', 'live'], ['Do a photobooth strip with a friend', 'booth'], ['Make a mural of a long wall', 'mural'],
  ['Make an op-art pattern and use it as a bookmark', 'optic'], ['A portrait in Instant Film frame with a one-word caption', 'frame'], ['Find letters in the city and spell your name', 'live'],
  ['Photograph your hands doing something', 'live'], ['Make a 3-strip poster of the sky', 'strip'], ['Cut out a person with Decoupage and stick them somewhere funny', 'decoupage'],
  ['Mirror your face in the funny mirror', 'mirror'], ['Stereoscopic picture of a plant', 'stereo'], ['Pixel art of your favourite object at 16 pixels across', 'pixel'],
  ['Make a "WOW" sticker and give it to someone who deserves it', 'icons'], ['Photograph the inside of a cup', 'live'], ['Something old next to something new', 'live'],
  ['A picture that sounds loud', 'live'], ['A picture that smells good', 'live'], ['Print 3 textures and stick them in your notebook', 'live'], ['Photograph a door you have never noticed', 'live'],
  ['Make a label that says "I love you" and hide it', 'label'], ['A haiku about the weather', 'haiku'], ['Scanline your own face slowly turning', 'scan'],
  ['Find a reflection and photograph only the reflection', 'live'], ['A to-do list for the perfect lazy day', 'useful'], ['A 3-picture story of your morning: wake up, breakfast, out the door', 'booth'],
  ['A double exposure of two friends', 'dexp'], ['Doodle a monster on a photo of your room', 'doodle'], ['Time smear something that spins', 'timesmear'], ['Make a cheap macro of a leaf with a magnifying glass', 'live'],
  ['Print a picture and leave it in a library book', 'live'], ['A portrait of a shop owner, gift the print', 'live'], ['Photograph your shoes in 3 different places', 'booth'],
  ['A zine titled "small things"', 'zine'], ['Make a ticket for an event that does not exist', 'useful'], ['A name tag for your plant', 'useful'], ['Sketch a building', 'sketch'],
  ['Pixel art in Game Boy colours', 'pixel'], ['A Kid mode party with a little one', 'kid'], ['Make a sticker sheet of 12 friends', 'stickersheet'], ['A receipt for a gift you gave', 'receipts'],
  ['Halftone portrait of someone laughing', 'look:halftone'], ['Scanlines look on a moving bus', 'look:lines'], ['Comic panel frame for a dramatic moment', 'frame'], ['Torn paper frame around a memory', 'frame'],
  ['Photograph only things above your head', 'live'], ['Photograph only things at your feet', 'live'], ['A picture with exactly 3 objects', 'live'], ['A picture with no straight lines', 'live'],
  ['Crop hard: find a tiny world inside a big photo', 'crop'], ['A portrait through a window', 'live'], ['Your street at night', 'live'], ['A sign that made you smile', 'live'],
  ['A double exposure of you and your city', 'dexp'], ['A zine of 8 colours you found (printed in black & white)', 'zine'], ['A haiku for someone far away, mail it', 'haiku'],
  ['A sticker that says "THX" for a neighbour', 'icons'], ['The view from where you sit right now', 'live'], ['A picture of steam, smoke or fog', 'live'], ['Pixel art of your pet', 'pixel'],
  ['A label for your keys', 'label'], ['A receipt of everything you drank today', 'receipts'], ['The oldest thing in your home', 'live'], ['A face in an object (pareidolia)', 'live'],
  ['A strip of 4 moments of the same tree', 'booth'], ['Symmetry: find it or make it with the mirror', 'mirror'], ['An ASCII portrait at the smallest letter size', 'look:ascii'],
  ['Sketch your favourite mug', 'sketch'], ['A doodle frame around a friend', 'doodle'], ['A zine of 8 hands', 'zine'], ['Photograph light on a wall', 'live'],
  ['A picture that tells a secret', 'live'], ['A picture of a queue', 'live'], ['Make a "free hugs" label and wear it', 'label'], ['A long optical strip as a party streamer', 'optic'],
  ['Blend your face with a statue (Face Blend)', 'blend'], ['Make a museum: run the Museum mode for a friend', 'museum'], ['A picture of music', 'live'], ['A stranger\'s shoes (ask first!)', 'live'],
  ['Print a picture and give it to the first person who smiles at you', 'live'], ['Make an 8-page how-to zine of something you know', 'zine'], ['One-minute portrait: no retakes', 'live'],
  ['A pixel art self-portrait in 24 pixels', 'pixel'], ['A sticker of the moon for a child', 'icons'], ['A haiku about your shoes', 'haiku'], ['Decoupage your pet into a postcard', 'decoupage']
];
const CHAL_WEEK = [['Make a zine with someone you just met', 'zine'], ['Photowalk: 1 picture every 10 minutes for an hour', 'live'], ['Gift 5 portraits to 5 people', 'live'], ['A sticker sheet for your whole family', 'stickersheet'],
  ['Make a 7-day receipt diary', 'receipts'], ['A poster of 6 strips for your wall', 'strip'], ['A pixel-art comic of 4 panels', 'pixel'], ['Teach someone FOTITAS in Kid mode', 'kid'],
  ['Postcard chain: mail one print to a friend', 'live'], ['Texture hunt: 12 textures, one sheet', 'live'], ['A zine of the same place at 8 different times', 'zine'], ['Golden-hour silhouettes, 6 of them', 'live']];
const CHAL_MONTH = [['Leave 10 prints in public places for strangers to find', 'live'], ['Make a 24-page zine (3 Zine Maker zines) and photocopy it', 'zine'], ['Run a print swap with friends', 'live'],
  ['A portrait of everyone in your building or street', 'live'], ['Fill a notebook with one print a day', 'live'], ['Organise a tiny exhibition at home with Museum mode', 'museum']];
function chalPick(list, n){ return list[((n % list.length) + list.length) % list.length]; }
function chalToday(){ const d = new Date(), day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5), wk = Math.floor((day + 3) / 7), mo = d.getFullYear() * 12 + d.getMonth();
  return {day: chalPick(CHAL_DAY, day * 37), week: chalPick(CHAL_WEEK, wk), month: chalPick(CHAL_MONTH, mo), keys: {day, wk, mo}}; }
function chalOpenCard(id){ const c = $(id); if(!c) return false; if(c.hidden){ c.hidden = false; } let p = c.parentElement; while(p && p !== document.body){ if(p.hidden && p.id !== 'commPage') p.hidden = false; if(p.tagName === 'DETAILS') p.open = true; p = p.parentElement; }
  const b = c.querySelector('.tab-body'); if(b && b.hidden){ const tg = c.querySelector('.tab-toggle'); if(tg) tg.click(); else b.hidden = false; }
  const tgt = c.querySelector(':scope > .tab-toggle') || c, go = () => { if(chalOpenCard.user) return; const r = tgt.getBoundingClientRect(); window.scrollTo({top: Math.max(0, scrollY + r.top - 70), behavior: 'auto'}); };   /* V1.8.1: .tab-card is display:contents (no box), so scroll to its button */
  chalOpenCard.user = false; const stop = () => { chalOpenCard.user = true; ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(ev => removeEventListener(ev, stop, true)); };
  setTimeout(() => ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(ev => addEventListener(ev, stop, true)), 150);
  [120, 600, 1200, 2000, 3000].forEach(t => setTimeout(go, t)); setTimeout(stop, 3200);   /* V1.8.2: keep the title on top while the mod's own action (which may scroll to the stage) finishes */   /* V1.8.0: second pass after images and the comm page settle */
  document.querySelectorAll('.flash-card').forEach(x => x.classList.remove('flash-card')); void tgt.offsetWidth; tgt.classList.add('flash-card'); setTimeout(() => tgt.classList.remove('flash-card'), 3400); return true; }
function chalGo(action){
  ['acctOverlay'].forEach(id => $(id).hidden = true); if(!$('commPage').hidden) commClose();
  const [k, v] = action.split(':');
  const cards = {haiku: 'tabHaikuCard', pixel: 'tabPixelCard', zine: 'tabBookletCard', dexp: 'tabDexpCard', icons: 'tabZineCard', label: 'tabZineCard', useful: 'tabZineCard', optic: 'tabOpticCard', mural: 'tabPanoCard',
    strip: 'tabStripCard', frame: 'tabFrameCard', decoupage: 'tabCollageCard', stereo: 'tabStereoCard', kid: 'tabKidCard', mirror: 'tabMirrorCard', receipts: 'tabReceiptCard', selfo: 'tabSelfoCard',
    sketch: 'tabSketchCard', blend: 'tabBlendCard', banner: 'tabBannerCard', useful: 'tabUsefulCard', doodle: 'tabDoodleCard', timesmear: 'tabSmearCard', stickersheet: 'tabStickerSheetCard'};
  if(k === 'look'){ applyLook(v); chalOpenCard('tabLookCard'); }
  else if(k === 'live'){ if(!stream) $('btnLive').click(); scrollToStage(); }
  else if(k === 'scan'){ $('btnScanMenu').click(); $('tabCaptureCard') && $('tabCaptureCard').scrollIntoView({block: 'start'}); }
  else if(k === 'booth'){ $('btnBoothMenu').click(); $('tabCaptureCard') && $('tabCaptureCard').scrollIntoView({block: 'start'}); }
  else if(k === 'crop'){ if(!$('btnCanvas').classList.contains('on')) $('btnCanvas').click(); scrollToStage(); }
  else if(k === 'museum'){ commOpen(); COMM.gallery = 'museum'; commRender(); }
  else if(cards[k]){ if(!chalOpenCard(cards[k])) log('That module is not installed: open the 🧩 Mod Store.', 'warn');
    if(k === 'label' || k === 'icons' || k === 'useful') setTimeout(() => zineShowTab(k === 'label' ? 'p3Type' : 'p3Sticker', k === 'label' ? null : k), 120);
    if(k === 'pixel' && typeof pxPower === 'function') setTimeout(() => pxPower(true), 150); }
  log('🎯 Challenge on! Have fun.', 'ok');
}
function chalOn(){ try{ return localStorage.getItem('fotitasChallenges') !== '0'; }catch(_){ return true; } }
function chalDone(kind, key){ try{ return localStorage.getItem('fotitasChal:' + kind + ':' + key) === '1'; }catch(_){ return false; } }
function chalRender(){
  const on = chalOn(); $('chalOn').checked = on; $('chalList').hidden = false;   /* V1.8.0: the switch is only the reminder above the picture */
  const t = chalToday(), box = $('chalList'); box.innerHTML = '';
  [['day', '☀ Today', t.day, t.keys.day], ['week', '📅 This week', t.week, t.keys.wk], ['month', '🌙 This month', t.month, t.keys.mo]].forEach(([kind, lab, c, key]) => {
    const card = document.createElement('div'); card.className = 'chal-card' + (chalDone(kind, key) ? ' done' : '');
    const h = document.createElement('p'); h.className = 'label'; h.textContent = lab; card.appendChild(h);
    const p = document.createElement('p'); p.textContent = c[0]; card.appendChild(p);
    const row = document.createElement('div'); row.className = 'row';
    const go = pillBtn('▶ ' + (typeof chActLabel === 'function' ? chActLabel(c[1]) : 'Start')); go.addEventListener('click', () => chalGo(c[1]));
    const rl = pillBtn('🎞 My roll'); rl.addEventListener('click', () => { if(!$('commPage').hidden) commClose(); const h = $('histList'); if(h){ const r = h.getBoundingClientRect(); window.scrollTo({top: scrollY + r.top - 80}); } }); row.appendChild(rl);
    const dn = pillBtn(chalDone(kind, key) ? '✓ Done' : '☐ Done'); dn.addEventListener('click', () => { try{ localStorage.setItem('fotitasChal:' + kind + ':' + key, chalDone(kind, key) ? '0' : '1'); }catch(_){} chalRender(); });
    row.prepend(go); row.append(dn); card.appendChild(row); box.appendChild(card);
  });
}
$('chalOn').addEventListener('change', () => { try{ localStorage.setItem('fotitasChallenges', $('chalOn').checked ? '1' : '0'); }catch(_){} chalRender(); });
$('chalOnAcct').addEventListener('change', () => { $('chalOn').checked = $('chalOnAcct').checked; $('chalOn').dispatchEvent(new Event('change')); });
setInterval(() => { const a = $('chalOnAcct'); if(a) a.checked = chalOn(); }, 1000);

/* ---------- Vote: Suggest · Vote · Poll ---------- */
const SUG_CAT = {ideas: '💡 Ideas', mods: '🧩 Mods', bugs: '🐞 Bug fixes', printers: '🖨 Printers', improvements: '✨ Improvements', misc: '🎲 Misc', community: '👥 Community'};
const SUG_WHAT = {ideas: 'A new idea for something to make or do with FOTITAS (an activity, a party game, a project). Tick "my settings" so people can try it in one tap.', mods: 'A new mod, or an upgrade to a mod that exists.', bugs: 'Something that does not work: say what you did, what happened and on which phone.',
  printers: 'A printer you want FOTITAS to support (name and model, a photo of its label helps).', improvements: 'Make something that exists easier, faster or nicer.', misc: 'Anything else.', community: 'Ideas for the community: galleries, challenges, events, rules.'};
const VOTE = {tab: 'vote'};
function voteRender(){
  const P = $('votePanel'); P.innerHTML = '';
  const tabs = document.createElement('div'); tabs.className = 'comm-tabs';
  [['suggest', '💡 Suggest'], ['vote', '🗳 Vote'], ['poll', '📊 Poll']].forEach(([k, t]) => { const b = pillBtn(t); b.classList.toggle('active', VOTE.tab === k); b.addEventListener('click', () => { VOTE.tab = k; voteRender(); }); tabs.appendChild(b); });
  P.appendChild(tabs);
  const body = document.createElement('div'); body.className = 'comm-list'; P.appendChild(body);
  if(COMM.store.name !== 'cloud'){ body.innerHTML = '<p class="bhint">Suggestions, votes and polls need the FOTITAS account server.</p>'; return; }
  ({suggest: voteSuggest, vote: voteList, poll: votePoll})[VOTE.tab](body).catch(e => { body.innerHTML = ''; const t = document.createElement('p'); t.className = 'bhint'; t.textContent = noServer(e) ? SERVER_SOON : errStr(e); body.appendChild(t); });
}
async function voteSuggest(body){
  const f = document.createElement('div'); f.className = 'card comm-card';
  f.innerHTML = '<p class="label">Suggest something</p><select class="s-cat"></select><p class="bhint s-what"></p><input class="s-title" maxlength="80" placeholder="Short title"><textarea class="s-body" rows="3" maxlength="500" placeholder="Explain your idea (optional)"></textarea><div class="row"></div><p class="bhint s-msg"></p>';
  Object.entries(SUG_CAT).forEach(([k, t]) => { const o = document.createElement('option'); o.value = k; o.textContent = t; f.querySelector('.s-cat').appendChild(o); });
  /* Dec 9b: what each kind is for, up to 4 pictures, and (for ideas) your current settings so people can try it */
  const sw = () => { f.querySelector('.s-what').textContent = SUG_WHAT[f.querySelector('.s-cat').value] || ''; }; f.querySelector('.s-cat').addEventListener('change', sw); sw();
  const extra = document.createElement('div'); extra.className = 's-extra';
  extra.innerHTML = '<div class="row"><button type="button" class="pill s-pic">📷 Add pictures (max 4)</button><button type="button" class="pill s-stage">＋ The picture on the stage</button></div><div class="s-thumbs"></div><label class="cute-sw"><input type="checkbox" class="s-jump"><i></i>Attach my settings (look, frame, mods on)</label><input type="file" accept="image/*" multiple hidden class="s-file">';
  f.querySelector('.s-body').after(extra);
  const pics = []; const thumbs = () => { const t = extra.querySelector('.s-thumbs'); t.innerHTML = ''; pics.forEach((c, i) => { const im = document.createElement('img'); im.src = c.toDataURL('image/jpeg', .6); im.title = 'Tap to remove'; im.addEventListener('click', () => { pics.splice(i, 1); thumbs(); }); t.appendChild(im); }); };
  const addC = c => { if(pics.length >= 4) return; const k = Math.min(1, 1024 / Math.max(c.width, c.height)), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); pics.push(o); thumbs(); };
  extra.querySelector('.s-pic').addEventListener('click', () => extra.querySelector('.s-file').click());
  extra.querySelector('.s-file').addEventListener('change', async e => { for(const fl of [...e.target.files].slice(0, 4)){ try{ addC(await blobToCanvas(fl)); }catch(_){} } e.target.value = ''; });
  extra.querySelector('.s-stage').addEventListener('click', () => { const c = typeof stagePhoto === 'function' ? stagePhoto() : null; const el = c || (src && src.el); if(el){ const o = document.createElement('canvas'); o.width = el.width || el.videoWidth; o.height = el.height || el.videoHeight; o.getContext('2d').drawImage(el, 0, 0); addC(o); } });
  const go = pillBtn('Send'); go.addEventListener('click', async () => {
    if(!needCloudUser()) return; const title = f.querySelector('.s-title').value.trim(), txt = f.querySelector('.s-body').value.trim();
    if(title.length < 3){ f.querySelector('.s-msg').textContent = 'A title of 3 letters or more, please.'; return; }
    if(badWords(title + ' ' + txt)){ f.querySelector('.s-msg').textContent = 'Please remove the rude words.'; return; }
    try{ const sb = await cloud(), images = [];
      for(let i = 0; i < pics.length; i++){ const blob = await new Promise(r => pics[i].toBlob(r, 'image/jpeg', .82)), path = CLOUD.user.id + '/sug-' + Date.now() + '-' + i + '.jpg';
        sbOk(await sb.storage.from('community').upload(path, blob, {contentType: 'image/jpeg', upsert: false})); images.push(sb.storage.from('community').getPublicUrl(path).data.publicUrl); }
      const jump = extra.querySelector('.s-jump').checked ? jumpSnap() : null;
      sbOk(await sb.from('suggestions').insert({user_id: CLOUD.user.id, author: (CLOUD.display || 'artist').slice(0, 32), category: f.querySelector('.s-cat').value, title, body: txt, images, jump}));
      f.querySelector('.s-msg').textContent = 'Thank you! It is in the Vote tab now.'; f.querySelector('.s-title').value = ''; f.querySelector('.s-body').value = ''; pics.length = 0; thumbs(); }
    catch(e){ f.querySelector('.s-msg').textContent = noServer(e) ? SERVER_SOON : errStr(e); }
  });
  f.querySelector('.row').appendChild(go); body.appendChild(f);
}
async function voteList(body){
  const sb = await cloud(), d = new Date(), start = new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
  const rows = sbOk(await sb.from('suggestions').select('id,user_id,author,category,title,body,votes,created_at,images,jump').gte('created_at', start).order('votes', {ascending: false}).limit(100)) || [];
  const mine = new Set(); if(CLOUD.user && rows.length) (sbOk(await sb.from('suggestion_votes').select('suggestion_id').eq('user_id', CLOUD.user.id).in('suggestion_id', rows.map(r => r.id))) || []).forEach(r => mine.add(r.suggestion_id));
  const h = document.createElement('p'); h.className = 'bhint'; h.textContent = 'Ideas from this month, most voted first. Vote for the ones you want built next.'; body.appendChild(h);
  if(!rows.length){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'No suggestions yet this month: be the first in 💡 Suggest.'; body.appendChild(e); return; }
  rows.forEach(r => {
    const c = document.createElement('div'); c.className = 'card comm-card';
    c.innerHTML = '<span class="sug-cat"></span><p class="label"></p><p class="s-b"></p><span class="comm-by"></span><div class="row comm-actions"></div>';
    c.querySelector('.sug-cat').textContent = SUG_CAT[r.category] || r.category; c.querySelector('.label').textContent = r.title; c.querySelector('.s-b').textContent = r.body; c.querySelector('.comm-by').textContent = 'by ' + r.author + ' · ' + commDate(r.created_at);
    if(r.images && r.images.length){ const g = document.createElement('div'); g.className = 's-thumbs'; r.images.forEach(u => { const im = document.createElement('img'); im.src = u; im.loading = 'lazy'; im.addEventListener('click', () => window.open(u, '_blank')); g.appendChild(im); }); c.querySelector('.s-b').after(g); }
    let on = mine.has(r.id), n = r.votes;
    const v = pillBtn((on ? '✓ ' : '▲ ') + n); v.classList.toggle('active', on);
    v.addEventListener('click', async () => { if(!needCloudUser()) return; try{ if(on) sbOk(await sb.from('suggestion_votes').delete().eq('suggestion_id', r.id).eq('user_id', CLOUD.user.id)); else sbOk(await sb.from('suggestion_votes').insert({suggestion_id: r.id, user_id: CLOUD.user.id}), ['23505']); on = !on; n += on ? 1 : -1; v.textContent = (on ? '✓ ' : '▲ ') + n; v.classList.toggle('active', on); }catch(e){ log('Vote: ' + errStr(e), 'err'); } });
    const row = c.querySelector('.row'); row.appendChild(v);
    if(r.jump){ const t = pillBtn('▶ Try it'); t.title = 'Open the same look, frame and mods'; t.addEventListener('click', () => jumpApply(r.jump)); row.appendChild(t); }
    if(!(CLOUD.user && r.user_id === CLOUD.user.id)){ const rep = pillBtn('⚑', 'comm-report'); rep.title = 'Report'; rep.addEventListener('click', () => {
      if(c.querySelector('.comm-why')) return; const box = document.createElement('div'); box.className = 'comm-why';
      [['spam', 'Spam'], ['nudity', 'Nudity'], ['hate', 'Hate'], ['other', 'Other']].forEach(([k, t]) => { const b = pillBtn(t, 'comm-report'); b.addEventListener('click', async () => { if(!needCloudUser()) return; try{ sbOk(await sb.from('suggestion_reports').insert({suggestion_id: r.id, user_id: CLOUD.user.id, reason: k}), ['23505']); c.remove(); }catch(e){ log('Report: ' + errStr(e), 'err'); } }); box.appendChild(b); });
      c.appendChild(box); }); row.appendChild(rep); }
    else { const del = pillBtn('🗑'); armed(del, 'Delete?', async () => { try{ sbOk(await sb.from('suggestions').delete().eq('id', r.id)); c.remove(); }catch(e){ log(errStr(e), 'err'); } }); row.appendChild(del); }
    body.appendChild(c);
  });
}
async function votePoll(body){
  const sb = await cloud(), d = new Date(), month = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const poll = sbOk(await sb.from('polls').select('id,question,options').eq('month', month).maybeSingle());
  if(!poll){
    const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'No poll this month yet.'; body.appendChild(e);
    if(CLOUD.admin){ const f = document.createElement('div'); f.className = 'card comm-card'; f.innerHTML = '<p class="label">🛡 New poll for ' + month + '</p><input class="p-q" maxlength="200" placeholder="Question"><textarea class="p-o" rows="4" placeholder="One answer per line (2 to 6)"></textarea><div class="row"></div>';
      const go = pillBtn('Publish the poll'); go.addEventListener('click', async () => { const q = f.querySelector('.p-q').value.trim(), opts = f.querySelector('.p-o').value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 6);
        if(q.length < 3 || opts.length < 2){ log('Poll: a question and 2 to 6 answers.', 'err'); return; }
        try{ sbOk(await sb.from('polls').insert({month, question: q, options: opts})); voteRender(); }catch(err){ log('Poll: ' + errStr(err), 'err'); } });
      f.querySelector('.row').appendChild(go); body.appendChild(f); }
    return;
  }
  const c = document.createElement('div'); c.className = 'card comm-card'; const q = document.createElement('p'); q.className = 'label'; q.textContent = '📊 ' + poll.question; c.appendChild(q);
  const my = CLOUD.user ? sbOk(await sb.from('poll_votes').select('choice').eq('poll_id', poll.id).eq('user_id', CLOUD.user.id).maybeSingle()) : null;
  const res = {}; let total = 0; (sbOk(await sb.rpc('poll_results', {p: poll.id})) || []).forEach(r => { res[r.choice] = +r.n; total += +r.n; });
  poll.options.forEach((o, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'poll-opt' + (my && my.choice === i ? ' active' : '');
    const pct = total ? Math.round((res[i] || 0) * 100 / total) : 0; b.style.setProperty('--p', (my ? pct : 0) + '%');
    b.textContent = o + (my ? '  ·  ' + pct + '%' : '');
    b.addEventListener('click', async () => { if(!needCloudUser()) return; try{ sbOk(await sb.from('poll_votes').upsert({poll_id: poll.id, user_id: CLOUD.user.id, choice: i})); voteRender(); }catch(e){ log('Poll: ' + errStr(e), 'err'); } });
    c.appendChild(b);
  });
  const n = document.createElement('p'); n.className = 'bhint'; n.textContent = total + ' vote' + (total === 1 ? '' : 's') + (my ? ' · you can change your vote until the end of the month' : ' · vote to see the results'); c.appendChild(n);
  body.appendChild(c);
}

$('btnAgreeRead').addEventListener('click', () => { $('agreeChk').checked = false; $('btnAgree').disabled = true; $('agreeBox').hidden = false; $('btnAgree').onclick = $('btnAgreeNo').onclick = () => { $('agreeBox').hidden = true; }; });

$('btnCommShare').addEventListener('click', commOpenShare);
$('btnCommCancel').addEventListener('click', () => { $('commShareBox').hidden = true; });
$('btnCommPost').addEventListener('click', commPost);

/* ====================== V1.5.0: email sign-in (settings on every device) + Community on Supabase ======================
   Owner approved Supabase on 2026-12-01. The key below is the PUBLIC (publishable) key: Row Level Security in
   docs/supabase/schema.sql decides what it may do. Never put the service_role / secret key in this file.
   Synced now: settings (look, form, theme, mods, printer model). The Roll stays on this device for now. */
const CLOUD_CFG = {url: 'https://licbayemstksbuuetezs.supabase.co', key: 'sb_publishable__BCxZ4KgbPk1PBvx3Ydaqg_PuF53UKt', lib: 'vendor/supabase-2.120.0.js'};
const CLOUD = {sb: null, user: null, loading: null, username: '', display: ''};
const cloudOn = () => !!(CLOUD_CFG.url && CLOUD_CFG.key);
function cloudLib(){
  if(window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
  const tries = [CLOUD_CFG.lib, '../../' + CLOUD_CFG.lib];
  return new Promise((res, rej) => {
    const next = i => {
      if(i >= tries.length){ rej(new Error('Could not load the cloud library (offline?)')); return; }
      const s = document.createElement('script'); s.src = tries[i];
      s.onload = () => (window.supabase && window.supabase.createClient) ? res(window.supabase) : next(i + 1);
      s.onerror = () => { s.remove(); next(i + 1); };
      document.head.appendChild(s);
    };
    next(0);
  });
}
async function cloud(){
  if(!cloudOn()) throw new Error('Cloud is not set up');
  if(CLOUD.sb) return CLOUD.sb;
  if(!CLOUD.loading) CLOUD.loading = cloudLib().then(lib => (CLOUD.sb = lib.createClient(CLOUD_CFG.url, CLOUD_CFG.key, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'fotitaCloudAuth'}})));
  try{ return await CLOUD.loading; }catch(e){ CLOUD.loading = null; throw e; }
}
function sbOk(r, okCodes){ if(r && r.error){ if(okCodes && okCodes.includes(r.error.code)) return null; throw new Error(r.error.message || String(r.error)); } return r ? r.data : null; }
function dataUrlBlob(u){ const i = u.indexOf(','), type = (u.slice(5, i).split(';')[0]) || 'application/octet-stream', bin = atob(u.slice(i + 1)), a = new Uint8Array(bin.length); for(let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k); return new Blob([a], {type}); }
const cloudUuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
const cloudMsg = t => { $('cloudMsg').textContent = t; };
function cloudApply(st){
  if(!st) return;
  if(st.form) applyForm(acctForm(st.form));
  if(st.theme) setTheme(st.theme, true);
  if(Array.isArray(st.modsOff)){ modsOff = st.modsOff.slice(); modsApply(); }
  if(st.printerModel && printerById(st.printerModel)) $('printerModel').value = st.printerModel;
  if(st.look && LOOKS[st.look] && typeof applyLook === 'function'){ try{ applyLook(st.look); if(st.form) applyForm(acctForm(st.form)); }catch(_){} }
  try{ allModsOff(); }catch(_){}
  if(typeof schedule === 'function') schedule();
}
async function cloudPushSettings(){
  if(!CLOUD.user) return;
  const sb = await cloud();
  sbOk(await sb.from('settings').upsert({user_id: CLOUD.user.id, data: acctSettings(), updated_at: new Date().toISOString()}));
}
/* ====================== V1.7.3: ☁ My cloud (final images only) + 🛡 Admin (moderation) ====================== */
const CLOUD_LIMIT = 10 * 1024 * 1024;   /* Free Cloud: 10 MB per person (server policy fotitas_v185_free_cloud_sd; owner 2026-12-15: keep 10 MB for now) */
function mb(n){ return (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB'; }
function blobToCanvas(blob){ return new Promise((res, rej) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(u); res(c); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Could not open the image')); }; im.src = u; }); }
function armed(btn, label, fn){ btn.addEventListener('click', async () => { if(!btn.dataset.armed){ btn.dataset.armed = '1'; const t = btn.textContent; btn.textContent = label; setTimeout(() => { delete btn.dataset.armed; btn.textContent = t; }, 2500); return; } delete btn.dataset.armed; await fn(); }); }
function pillBtn(txt, cls){ const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (cls ? ' ' + cls : ''); b.textContent = txt; return b; }

/* ---------- My cloud ---------- */
async function cloudSaveCurrent(){
  if(!last){ log('Cloud: make something first.', 'err'); return; }
  if(!CLOUD.user){ log('Sign in to your FOTITAS account (👤) to use your cloud.', 'err'); acctShow(); return; }
  try{
    const it = snapshotState(); const re = it && it.kind === 'image' && it.src && it.src.el;   /* re-editable: the source picture + its settings */
    const cv = re ? it.src.el : exportCanvas(false).sc;
    const path = await cloudUploadCanvas(cv, it ? rollTags(it) : [], re ? cloudItemSettings(it) : null, re ? cloudMonoCanvas(last) : null);
    if(path && !$('cloudPage').hidden) cloudRender();
  }catch(e){ log('Cloud: ' + (/row-level|policy/i.test(errStr(e)) ? 'your Free Cloud is full (10 MB).' : errStr(e)), 'err'); }
}
async function cloudRender(){
  const list = $('cloudList'); list.innerHTML = ''; list.className = 'comm-list cloud-list comm-view-' + ($('cloudView') ? $('cloudView').value : 'small');   /* V1.8.4: same views as Community → Art */
  if(!CLOUD.user){ $('cloudUse').textContent = 'Sign in to your FOTITAS account (👤) to keep your images here.'; return; }
  $('cloudUse').textContent = 'Loading…';
  try{
    const sb = await cloud(), uid = CLOUD.user.id;
    const all = (sbOk(await sb.storage.from('cloud').list(uid, {limit: 1000, sortBy: {column: 'created_at', order: 'desc'}})) || []).filter(f => f.name && f.id);
    const files = all.filter(f => !/\.json$|\.src\.[a-z]+$/i.test(f.name)), metas = new Set(all.filter(f => /\.json$|\.src\.[a-z]+$/i.test(f.name)).map(f => f.name));
    const used = all.reduce((s, f) => s + ((f.metadata && f.metadata.size) || 0), 0);
    $('cloudUse').textContent = files.length + ' image' + (files.length === 1 ? '' : 's') + ' · ' + mb(used) + (CLOUD.admin ? ' · admin: no limit' : ' of 10 MB · Free Cloud');
    $('cloudMeter').style.setProperty('--p', CLOUD.admin ? 0 : Math.min(1, used / CLOUD_LIMIT));
    if(!files.length){ list.innerHTML = '<p class="bhint">Nothing here yet. Export (box with ↑) → ☁ Save to my cloud.</p>'; return; }
    const paths = files.map(f => uid + '/' + f.name);
    const signed = sbOk(await sb.storage.from('cloud').createSignedUrls(paths, 3600)) || [];
    files.forEach((f, i) => {
      const url = signed[i] && signed[i].signedUrl, path = paths[i], stem = f.name.replace(/\.[a-z]+$/i, ''), metaName = metas.has(stem + '.json') ? stem + '.json' : null, srcName = ['.src.webp', '.src.jpg'].map(e => stem + e).find(n => metas.has(n)) || null;
      const card = document.createElement('div'); card.className = 'card comm-card cloud-card';
      const img = document.createElement('img'); img.className = 'comm-img'; img.alt = 'Saved image'; if(url) img.src = url; card.appendChild(img);
      const meta = document.createElement('p'); meta.className = 'bhint'; meta.textContent = new Date(f.created_at).toLocaleString() + ' · ' + mb((f.metadata && f.metadata.size) || 0); card.appendChild(meta);
      const row = document.createElement('div'); row.className = 'row comm-actions';
      const toRoll = pillBtn('→ Roll'); toRoll.addEventListener('click', async () => {
        try{ const b = sbOk(await sb.storage.from('cloud').download(srcName && metaName ? uid + '/' + srcName : path)); const c = await blobToCanvas(b);   /* the source when there is one: re-editable */
          let set = null; if(metaName){ try{ set = JSON.parse(await sbOk(await sb.storage.from('cloud').download(uid + '/' + metaName)).text()); }catch(_){ set = null; } }
          if(set && set.fotitas_cloud && set.form){ await loadRollItem({kind: 'image', src: {el: c, w: c.width, h: c.height}, form: set.form, st: set.st, label: set.label, w: c.width, h: c.height}); }   /* re-editable, with its settings */
          else { if(stream) stopCam(); src = {el: c, w: c.width, h: c.height, mod: 'cloud'}; rot = 0; mirror = false; draw(); }
          if(last) saveToHistory(last);
          log('☁ → Roll: added (and on the stage)' + (set ? ' with its settings' : '') + '.', 'ok'); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      const dl = pillBtn('↓'); dl.title = 'Download'; dl.addEventListener('click', async () => {
        try{ const b = sbOk(await sb.storage.from('cloud').download(path)); const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'fotitas-cloud-' + f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      const del = pillBtn('🗑'); del.title = 'Delete'; armed(del, 'Delete?', async () => { try{ sbOk(await sb.storage.from('cloud').remove([path, metaName && uid + '/' + metaName, srcName && uid + '/' + srcName].filter(Boolean))); cloudRender(); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      const getC = async () => blobToCanvas(sbOk(await sb.storage.from('cloud').download(path)));
      const toComm = pillBtn('🌍'); toComm.title = 'Share to Community (Art)'; toComm.addEventListener('click', async () => {   /* V1.8.4 */
        try{ const c = await getC(); if(stream) stopCam(); src = {el: c, w: c.width, h: c.height, mod: 'cloud'}; rot = 0; mirror = false; draw(); cloudClose(); commOpen(); $('commTabs').querySelector('[data-g="art"]').click(); setTimeout(() => { const b = $('btnCommShare'); if(b && !b.hidden) b.click(); }, 200); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      const toGal = pillBtn('★'); toGal.title = 'Put it in the gallery on your public profile'; armed(toGal, 'Public?', async () => { try{ const c = await getC(); if(typeof youStar === 'function') await youStar(c, ['cloud'], toGal); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      row.append(toRoll, toComm, toGal, dl, del); card.appendChild(row); list.appendChild(card);
    });
  }catch(e){ $('cloudUse').textContent = 'Could not load your cloud: ' + errStr(e); }
}
function cloudOpen(){ if(!$('commPage').hidden) commClose(); $('cloudPage').hidden = false; document.body.classList.add('comm-open'); window.scrollTo(0, 0); cloudRender(); }
function cloudClose(){ $('cloudPage').hidden = true; document.body.classList.remove('comm-open'); }
$('btnCloud').addEventListener('click', cloudOpen);
$('btnCloudPageBack').addEventListener('click', cloudClose);
{ const cv = $('cloudView'); try{ cv.value = localStorage.getItem('fotitasCloudView') || 'small'; }catch(_){} cv.addEventListener('change', () => { try{ localStorage.setItem('fotitasCloudView', cv.value); }catch(_){} cloudRender(); }); }
$('btnExportCloud').addEventListener('click', () => { $('exportMenu').hidden = true; cloudSaveCurrent(); });

/* ---------- Ban notice + admin check at sign-in ---------- */
async function cloudRoles(){
  CLOUD.admin = false; $('commAdminTab').hidden = true;
  if(!CLOUD.user) return;
  try{
    const sb = await cloud();
    CLOUD.admin = !!sbOk(await sb.rpc('is_admin'));
    $('commAdminTab').hidden = !CLOUD.admin;
    const ban = sbOk(await sb.from('bans').select('message,reason,created_at').eq('user_id', CLOUD.user.id).maybeSingle());
    if(ban){ $('banMsg').textContent = ban.message || 'An admin has stopped this account from posting to the Community.'; $('banNotice').hidden = false; }
    try{ const w = sbOk(await sb.from('warnings').select('id,message').eq('user_id', CLOUD.user.id).eq('seen', false));
      if(w && w.length){ $('banTitle').textContent = '⚠ Warning from the FOTITAS team'; $('banMsg').textContent = w.map(x => x.message).join('\n\n'); $('banNotice').hidden = false;
        await sb.from('warnings').update({seen: true}).in('id', w.map(x => x.id)); } }catch(_){}
  }catch(e){ log('Account roles: ' + errStr(e), 'err'); }
}
$('btnBanOk').addEventListener('click', () => { $('banNotice').hidden = true; });

/* ---------- Admin ---------- */
const ADM = {tab: 'review', sort: 'new', open: null};
function admUrl(p){ return p ? CLOUD.sb.storage.from('community').getPublicUrl(p).data.publicUrl : ''; }
function admPostCard(p, reasons, redraw){
  const card = document.createElement('div'); card.className = 'card comm-card adm-card' + (p.hidden ? ' adm-hidden' : '');
  const img = document.createElement('img'); img.className = 'comm-img'; img.loading = 'lazy'; img.alt = p.caption || p.gallery; img.src = admUrl(p.image_path); card.appendChild(img);
  const meta = document.createElement('div'); meta.className = 'comm-meta';
  const t = document.createElement('b'); t.textContent = p.caption || '(no caption)'; meta.appendChild(t);
  const by = document.createElement('span'); by.className = 'comm-by'; by.textContent = p.author + ' · ' + p.gallery + ' · ' + new Date(p.created_at).toLocaleString(); meta.appendChild(by);
  const st = document.createElement('span'); st.className = 'comm-settings'; st.textContent = '♥ ' + p.likes + ' · ⚑ ' + p.reports + (p.hidden ? ' · HIDDEN' : '') + (reasons && reasons.length ? ' · reasons: ' + reasons.join(', ') : ''); meta.appendChild(st);
  card.appendChild(meta);
  const row = document.createElement('div'); row.className = 'row comm-actions';
  const sb = CLOUD.sb;
  if(p.reports > 0 || p.hidden){ const u = pillBtn('✓ Unreport'); u.title = 'Clear the reports and put it back live'; u.addEventListener('click', async () => { try{ sbOk(await sb.rpc('admin_unflag', {p: p.id})); redraw(); }catch(e){ log('Admin: ' + errStr(e), 'err'); } }); row.appendChild(u); }
  const h = pillBtn(p.hidden ? '👁 Show' : '🙈 Hide'); h.addEventListener('click', async () => { try{ sbOk(await sb.rpc('admin_hide', {p: p.id, h: !p.hidden})); redraw(); }catch(e){ log('Admin: ' + errStr(e), 'err'); } }); row.appendChild(h);
  const d = pillBtn('🗑 Delete + warn', 'comm-report'); d.title = 'Delete the picture and send its author a warning'; armed(d, 'Delete + warn?', async () => {
    try{ let r = await sb.rpc('admin_delete_warn', {p: p.id, msg: 'One of your posts was removed because it broke the community rules (' + ((reasons && reasons[0]) || 'reported') + ').'});
      if(r.error && /admin_delete_warn|function/i.test(r.error.message || '')) r = await sb.rpc('admin_delete_post', {p: p.id});
      const paths = sbOk(r); const list = String(paths || '').split(',').filter(Boolean);
      if(list.length){ try{ sbOk(await sb.storage.from('community').remove(list)); }catch(e){ log('Admin: post deleted, file cleanup failed: ' + errStr(e), 'err'); } }
      redraw(); }catch(e){ log('Admin: ' + errStr(e), 'err'); } }); row.appendChild(d);
  if(!(CLOUD.user && p.user_id === CLOUD.user.id)){ const b = pillBtn('⛔ Ban ' + p.author, 'comm-report'); b.addEventListener('click', () => admBanForm(card, p.user_id, p.author, redraw)); row.appendChild(b); }
  card.appendChild(row); return card;
}
function admBanForm(card, uid, name, redraw){
  if(card.querySelector('.adm-ban')) return;
  const f = document.createElement('div'); f.className = 'adm-ban';
  f.innerHTML = '<p class="label"></p><p class="bhint">Banning deletes the account and every picture it shared. It cannot be undone. Admins cannot be banned.</p><div class="row"></div>';
  f.querySelector('.label').textContent = '⛔ Ban ' + name + '?';
  f.querySelector('.adm-msg').value = 'Your account can no longer post to the FOTITAS Community because a post broke the rules. Contact the team if you think this is a mistake.';
  const go = pillBtn('⛔ Yes, ban', 'comm-report'), no = pillBtn('Cancel');
  /* asked twice: this form, then "Tap again" on the button */
  armed(go, 'Tap again: delete ' + name + ' for good', async () => {
    try{ const paths = String(sbOk(await CLOUD.sb.rpc('admin_ban_delete', {u: uid})) || '').split(',').filter(Boolean);
      if(paths.length){ try{ sbOk(await CLOUD.sb.storage.from('community').remove(paths)); }catch(e){ log('Admin: account deleted, file cleanup failed: ' + errStr(e), 'err'); } }
      log('Banned: ' + name + ' and their pictures are deleted.', 'ok'); redraw(); }catch(e){ log('Admin: ' + errStr(e), 'err'); } });
  no.addEventListener('click', () => f.remove());
  f.querySelector('.row').append(go, no); card.appendChild(f);
}
async function admPosts(filter){
  const sb = await cloud();
  let q = sb.from('posts').select('id,user_id,gallery,author,caption,image_path,gift_path,likes,reports,hidden,created_at');
  if(filter === 'flag') q = q.or('reports.gt.0,hidden.eq.true').order('reports', {ascending: false});
  if(filter && filter.user) q = q.eq('user_id', filter.user);
  return sbOk(await q.order('created_at', {ascending: false}).limit(80)) || [];
}

/* V1.8.2 admin 📈 Stats: counts from the tables the Community already has (no new tracking, nothing about what people photograph) */
async function admStats(box){
  box.innerHTML = '<p class="bhint">Counting…</p>'; const sb = CLOUD.sb, now = Date.now(), iso = d => new Date(now - d * 864e5).toISOString();
  const T = [['profiles', '👥 Accounts', 'created_at'], ['posts', '🎨 Shared pictures', 'created_at'], ['likes', '♥ Likes', 'created_at'], ['suggestions', '💡 Suggestions', 'created_at'],
    ['printer_reports', '🖨 Printer reports', 'created_at'], ['community_mods', '🧩 Community mods', 'created_at'], ['user_challenges', '🎯 Challenges done', 'created_at']];
  const cnt = async (t, col, since) => { try{ let q = sb.from(t).select('*', {count: 'exact', head: true}); if(since) q = q.gte(col, since); const r = await q; if(r.error) throw r.error; return r.count || 0; }catch(e){ return null; } };
  const rows = await Promise.all(T.map(async ([t, label, col]) => [label, await cnt(t, col), await cnt(t, col, iso(1)), await cnt(t, col, iso(7)), await cnt(t, col, iso(30))]));
  const tbl = document.createElement('table'); tbl.className = 'adm-stats'; tbl.innerHTML = '<thead><tr><th></th><th>All</th><th>24 h</th><th>7 d</th><th>30 d</th></tr></thead><tbody></tbody>';
  rows.forEach(r => { const tr = document.createElement('tr'); r.forEach((v, i) => { const td = document.createElement(i ? 'td' : 'th'); td.textContent = v === null ? '–' : v; tr.appendChild(td); }); tbl.querySelector('tbody').appendChild(tr); });
  box.innerHTML = ''; box.appendChild(tbl);
  /* posts per day, last 14 days */
  try{ const r = sbOk(await sb.from('posts').select('created_at').gte('created_at', iso(14)).limit(5000)) || [], days = Array(14).fill(0);
    r.forEach(p => { const d = Math.floor((now - new Date(p.created_at)) / 864e5); if(d >= 0 && d < 14) days[13 - d]++; });
    const c = document.createElement('canvas'); c.width = 340; c.height = 110; c.className = 'adm-chart'; const x = c.getContext('2d'), mx = Math.max(1, ...days);
    x.fillStyle = getComputedStyle(document.body).color || '#111'; x.font = '10px monospace'; days.forEach((v, i) => { const h = Math.round(v / mx * 80); x.fillRect(8 + i * 23, 90 - h, 16, h); x.fillText(String(v), 8 + i * 23, 86 - h); });
    x.fillText('shared pictures per day · last 14 days', 8, 106); box.appendChild(c); }catch(_){}
  const n = document.createElement('p'); n.className = 'bhint'; n.textContent = '“–” = that table is not on the server yet (run its SQL in docs/supabase). Counts only: no tracking of what people do in the app.'; box.appendChild(n);
}
async function adminRender(){
  const box = $('adminBody'); box.innerHTML = '<p class="bhint">Loading…</p>';
  $('adminTabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.a === ADM.tab));
  $('admSortRow').hidden = ADM.tab !== 'accounts';
  try{
    if(!CLOUD.admin) throw new Error('Admins only');
    const redraw = () => adminRender();
    if(ADM.tab === 'stats') return admStats(box);
    if(ADM.tab === 'review' || ADM.tab === 'flag'){
      const posts = await admPosts(ADM.tab === 'flag' ? 'flag' : null); box.innerHTML = '';
      let reasons = {};
      if(ADM.tab === 'flag' && posts.length){ (sbOk(await CLOUD.sb.from('reports').select('post_id,reason').in('post_id', posts.map(p => p.id))) || []).forEach(r => (reasons[r.post_id] = reasons[r.post_id] || []).push(r.reason)); }
      if(!posts.length){ box.innerHTML = '<p class="bhint">' + (ADM.tab === 'flag' ? 'Nothing flagged. 🎉' : 'No posts yet.') + '</p>'; return; }
      posts.forEach(p => box.appendChild(admPostCard(p, reasons[p.id], redraw)));
      return;
    }
    const rows = sbOk(await CLOUD.sb.rpc('admin_accounts')) || []; box.innerHTML = '';
    const k = {reports: (a, b) => ((b.post_reports || 0) + (b.account_reports || 0)) - ((a.post_reports || 0) + (a.account_reports || 0)), new: (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at), old: (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),
      big: (a, b) => b.cloud_bytes - a.cloud_bytes, d1: (a, b) => b.posts_24h - a.posts_24h, d7: (a, b) => b.posts_7d - a.posts_7d, d30: (a, b) => b.posts_30d - a.posts_30d}[ADM.sort];
    rows.sort(k).forEach(a => {
      const card = document.createElement('div'); card.className = 'card comm-card adm-acct';
      const h = document.createElement('p'); h.className = 'label'; h.textContent = a.display + (a.is_admin ? ' 🛡' : '') + (a.banned ? ' ⛔ banned' : ''); card.appendChild(h);
      const m = document.createElement('p'); m.className = 'bhint';
      m.textContent = 'Joined ' + new Date(a.created_at).toLocaleDateString() + ' · last seen ' + (a.last_sign_in_at ? new Date(a.last_sign_in_at).toLocaleDateString() : '—') +
        ' · ' + a.posts + ' posts (24 h ' + a.posts_24h + ', week ' + a.posts_7d + ', month ' + a.posts_30d + ') · storage ' + mb(a.cloud_bytes) +
        (a.warnings != null ? ' · ⚠ ' + a.warnings + ' warnings · ⚑ ' + (a.post_reports || 0) + ' post reports · 👤⚑ ' + (a.account_reports || 0) + ' account reports' : '');
      card.appendChild(m);
      const row = document.createElement('div'); row.className = 'row comm-actions';
      const see = pillBtn(ADM.open === a.user_id ? 'Hide posts' : 'See posts'); see.addEventListener('click', () => { ADM.open = ADM.open === a.user_id ? null : a.user_id; adminRender(); }); row.appendChild(see);
      if(!a.is_admin){
        const b = pillBtn('⛔ Ban', 'comm-report'); b.addEventListener('click', () => admBanForm(card, a.user_id, a.display, redraw)); row.appendChild(b);
      }
      card.appendChild(row); box.appendChild(card);
      if(ADM.open === a.user_id){
        const sub = document.createElement('div'); sub.className = 'adm-sub'; sub.textContent = 'Loading posts…'; card.appendChild(sub);
        admPosts({user: a.user_id}).then(ps => { sub.textContent = ps.length ? '' : 'No posts.'; ps.forEach(p => sub.appendChild(admPostCard(p, null, redraw))); }).catch(e => { sub.textContent = errStr(e); });
      }
    });
  }catch(e){ box.innerHTML = ''; const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'Admin: ' + errStr(e); box.appendChild(p); }
}
$('adminTabs').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if(!b) return; ADM.tab = b.dataset.a; ADM.open = null; adminRender(); });
$('admSort').addEventListener('change', () => { ADM.sort = $('admSort').value; adminRender(); });

/* link the signed-in Supabase user to a local profile 'cloud:<id>' (no password: the email code is the lock) */
async function cloudStart(user, wantDisplay, quiet){
  const sb = await cloud();
  CLOUD.user = user; CLOUD.username = (user.user_metadata && user.user_metadata.username) || String(user.email || '').split('@')[0];
  const prof = sbOk(await sb.from('profiles').select('display').eq('user_id', user.id).maybeSingle());
  let display = prof && prof.display;
  if(!display){ display = (wantDisplay || CLOUD.username || 'artist').slice(0, 32); sbOk(await sb.from('profiles').upsert({user_id: user.id, display})); }
  CLOUD.display = display;
  const key = 'cloud:' + user.id;
  let rec = await acctGet(key); const fresh = !rec;
  if(!rec) rec = {name: key, display, cloud: true, created: Date.now(), updated: 0, settings: acctSettings()};
  rec.display = display; rec.cloud = true;
  const row = sbOk(await sb.from('settings').select('data,updated_at').eq('user_id', user.id).maybeSingle());
  const rT = row ? Date.parse(row.updated_at) : 0, pulled = !!(row && rT > (rec.updated || 0));
  if(pulled){ rec.settings = row.data; rec.updated = rT; }
  await acctPut(rec);
  if(!ACCT.user || ACCT.user.key !== key){
    const keepRoll = fresh ? historyQueue.slice() : null;
    await acctLoad(rec);
    if(keepRoll && !historyQueue.length && keepRoll.length){ historyQueue.push(...keepRoll); renderHistory(); }
  } else if(pulled){ cloudApply(rec.settings); }
  ACCT.user.cloud = true;
  if(!row || !pulled) await cloudPushSettings().catch(e => log('Cloud: settings upload failed: '+errStr(e), 'err'));
  try{ localStorage.setItem('fotitaUser', key); localStorage.removeItem('fotitaGuest'); }catch(_){}
  if(!quiet) log('Signed in as '+display+(pulled ? ' · settings loaded from your account' : ' · settings saved to your account'), 'ok');
  await cloudRoles();
  acctInfo(); if(!$('commPage').hidden) commRender();
}
/* V1.5.2: username + password. Supabase needs an email, so the account email is <username>@CLOUD_USER_DOMAIN
   (never mailed: "Confirm email" must be OFF in Supabase). An optional real recovery email is kept private in public.recovery. */
const CLOUD_USER_DOMAIN = 'users.baobab-caboy.github.io';
const cloudUname = () => $('cloudUser').value.trim().toLowerCase();
let cloudCreating = false;
async function cloudAuth(create){
  const u = cloudUname(), pass = $('cloudPass').value, rec = $('cloudRecovery').value.trim();
  if(create && !cloudCreating){ cloudCreating = true; $('cloudRecovery').hidden = false; $('btnCloudNew').textContent = 'Create it'; cloudMsg('Choose a username (shown on your posts) and a password. Add an email only if you want help getting back in later.'); return; }
  if(!/^[a-z0-9_.-]{3,20}$/.test(u)){ cloudMsg('Username: 3 to 20 letters, numbers, dots, dashes or _'); return; }
  if(pass.length < 8){ cloudMsg('Password: 8 characters or more.'); return; }
  if(create && !$('cloudAge').checked){ cloudMsg(T_('You must be 14 or older to create an account. You can still use the whole app on this device without one.')); return; }   /* V1.9.1 owner decision 2026-12-17: accounts 14+ only (terms v2.1 §2) */
  if(create && rec && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rec)){ cloudMsg('That recovery email looks wrong (or leave it empty).'); return; }
  const b = create ? $('btnCloudNew') : $('btnCloudIn'); b.disabled = true; cloudMsg(create ? 'Creating…' : 'Signing in…');
  try{
    const sb = await cloud(), email = u + '@' + CLOUD_USER_DOMAIN;
    let d;
    if(create){
      if(badWords(u)) throw new Error('Please choose another username.');
      try{ const bn = (await sb.from('banned_names').select('display').eq('display', u.toLowerCase()).maybeSingle()).data; if(bn) throw new Error('That username cannot be used.'); }catch(e){ if(/cannot be used/.test(e.message)) throw e; }
      const r = await sb.auth.signUp({email, password: pass, options: {data: {username: u}}});
      if(r.error && /already|registered|exists/i.test(r.error.message)) throw new Error('That username is taken.');
      d = sbOk(r);
      if(!d || !d.session) throw new Error('Account made, but Supabase is waiting for an email confirmation. Owner: turn off "Confirm email" in Supabase → Authentication → Sign In / Providers → Email.');
    } else {
      const r = await sb.auth.signInWithPassword({email, password: pass});
      if(r.error && /invalid login|credentials/i.test(r.error.message)) throw new Error('Wrong username or password.');
      d = sbOk(r);
    }
    const user = (d && d.user) || (d && d.session && d.session.user);
    if(!user) throw new Error('No user returned');
    await cloudStart(user, u);
    if(create && rec){ try{ sbOk(await sb.from('recovery').upsert({user_id: user.id, email: rec})); }catch(e){ log('Recovery email not saved: '+errStr(e), 'err'); } }
    $('cloudPass').value = ''; $('cloudRecovery').value = ''; $('cloudRecovery').hidden = true; $('cloudAge').checked = false; cloudCreating = false; $('btnCloudNew').textContent = 'Create account'; cloudMsg('');
    $('acctOverlay').hidden = true;
  }catch(e){ cloudMsg(errStr(e).replace(/^Error:\s*/, '')); log('Account: '+errStr(e), 'err'); }
  b.disabled = false;
}
async function cloudSignOut(){
  if(!CLOUD.user) return;
  try{ const sb = await cloud(); await sb.auth.signOut(); }catch(_){}
  CLOUD.user = null; CLOUD.admin = false; $('commAdminTab').hidden = true; if(COMM.gallery === 'admin') COMM.gallery = 'art';
  log('Signed out of your FOTITAS account', 'ok');
}
async function cloudDeleteAccount(){
  if(!CLOUD.user) return;
  const sb = await cloud(), uid = CLOUD.user.id;
  try{   /* V1.8.4 owner decision: your Community posts stay after you delete your account (docs/supabase/v184_keep_posts.sql); their images are kept */
    const keep = new Set(), rows = sbOk(await sb.from('posts').select('image_path,gift_path').eq('user_id', uid).limit(5000)) || []; rows.forEach(r => { if(r.image_path) keep.add(r.image_path); if(r.gift_path) keep.add(r.gift_path); });   /* review: if this query fails we remove nothing (the catch below) */
    const files = (sbOk(await sb.storage.from('community').list(uid, {limit: 1000})) || []).map(f => uid + '/' + f.name).filter(f => !keep.has(f));
    if(files.length) sbOk(await sb.storage.from('community').remove(files));
  }catch(e){ log('Cloud: could not remove all your images: '+errStr(e), 'err'); }
  sbOk(await sb.rpc('delete_me'));
  const key = 'cloud:' + uid;
  try{ await idb('profiles', 'readwrite', st => st.delete(key)); for(const t of Array.from(ACCT.saved)) await idb('roll', 'readwrite', st => st.delete([key, t])); }catch(_){}
  try{ await sb.auth.signOut(); }catch(_){}
  CLOUD.user = null; ACCT.user = null; ACCT.saved = new Set(); try{ sessionClear(); }catch(_){}
  try{ localStorage.removeItem('fotitaUser'); }catch(_){}
  $('btnAccount').classList.remove('on');
  log('Cloud account deleted (settings, likes and private images removed; your Community posts stay).', 'ok');
  acctShow();
}
/* Community on the server: same interface as COMM_LOCAL + block() */
const COMM_CLOUD = {
  name: 'cloud', cache: {},
  url(path){ return CLOUD.sb.storage.from('community').getPublicUrl(path).data.publicUrl; },
  needUser(){ if(!CLOUD.user) throw new Error('Sign in to your FOTITAS account (👤) first'); },
  cols: 'id,user_id,gallery,author,caption,settings,image_path,gift_path,likes,reports,created_at,mods,in_gallery',
  async query(build){
    const sb = await cloud(); let r = await build(sb.from('posts').select(this.cols));
    if(r.error && /mods|in_gallery/.test(r.error.message || '')){ this.cols = this.cols.replace(',mods,in_gallery', ''); r = await build(sb.from('posts').select(this.cols)); }
    return sbOk(r) || [];
  },
  async list(g, o){
    o = o || {}; const sb = await cloud(), off = o.offset || 0, lim = o.limit || 24;
    let ids = null;
    if(o.fav){ this.needUser(); ids = (sbOk(await sb.from('likes').select('post_id').eq('user_id', CLOUD.user.id)) || []).map(r => r.post_id); if(!ids.length) return []; }
    const rows = await this.query(q => { q = o.user ? q.eq('user_id', o.user) : q.in('gallery', ['art', 'gift']); if(ids) q = q.in('id', ids); if(o.gallery) q = q.eq('in_gallery', true);
      if(o.tag) q = q.ilike('mods', '%' + o.tag.replace(/[%_]/g, '') + '%');   /* Dec 9b: tag filter */
      if(o.since) q = q.gte('created_at', new Date(o.since).toISOString());
      if(o.sort === 'top') q = q.order('likes', {ascending: false}); return q.order('created_at', {ascending: false}).range(off, off + lim - 1); });
    const liked = new Set(), reported = new Set(), blocked = new Set();
    if(CLOUD.user){
      const uid = CLOUD.user.id, ids = rows.map(r => r.id);
      (sbOk(await sb.from('blocks').select('blocked').eq('user_id', uid)) || []).forEach(r => blocked.add(r.blocked));
      if(ids.length){
        (sbOk(await sb.from('likes').select('post_id').eq('user_id', uid).in('post_id', ids)) || []).forEach(r => liked.add(r.post_id));
        (sbOk(await sb.from('reports').select('post_id').eq('user_id', uid).in('post_id', ids)) || []).forEach(r => reported.add(r.post_id));
      }
    }
    this.cache = {};
    return rows.filter(r => !blocked.has(r.user_id)).map(r => {
      const p = {id: r.id, gallery: r.gallery, author: r.author, authorKey: r.user_id ? 'cloud:' + r.user_id : '', authorId: r.user_id || null,   /* V1.8.4: user_id null = account deleted, post kept */ caption: r.caption, settings: r.settings,
        image: this.url(r.image_path), giftUrl: r.gift_path && String(r.settings || '').startsWith('8-page zine') ? this.url(r.gift_path) : null, gift: null, likes: r.likes || 0, reports: 0,
        mods: r.mods || '', inGallery: !!r.in_gallery,
        created: Date.parse(r.created_at), paths: [r.image_path, r.gift_path].filter(Boolean)};
      this.cache[r.id] = {post: p, liked: liked.has(r.id), reported: reported.has(r.id)};
      return p;
    });
  },
  async mine(id){ const c = this.cache[id]; return c ? {liked: c.liked, reported: c.reported} : {}; },
  async get(id){ const c = this.cache[id]; return c ? c.post : null; },
  async like(id){
    this.needUser(); const sb = await cloud(), uid = CLOUD.user.id, c = this.cache[id] || {};
    if(c.liked) sbOk(await sb.from('likes').delete().eq('post_id', id).eq('user_id', uid));
    else sbOk(await sb.from('likes').insert({post_id: id, user_id: uid}), ['23505']);
  },
  async report(id, why){ this.needUser(); const sb = await cloud(); sbOk(await sb.from('reports').insert({post_id: id, user_id: CLOUD.user.id, reason: why || 'other'}), ['23505']); if(this.cache[id]) this.cache[id].reported = true; },
  async setGallery(id, on){ this.needUser(); const sb = await cloud(); sbOk(await sb.from('posts').update({in_gallery: !!on}).eq('id', id).eq('user_id', CLOUD.user.id)); },
  async block(authorId){ this.needUser(); const sb = await cloud(); sbOk(await sb.from('blocks').insert({user_id: CLOUD.user.id, blocked: authorId}), ['23505']); },
  async remove(id){
    this.needUser(); const sb = await cloud(), c = this.cache[id];
    sbOk(await sb.from('posts').delete().eq('id', id));
    if(c && c.post.paths.length){ try{ sbOk(await sb.storage.from('community').remove(c.post.paths)); }catch(e){ log('Post deleted; image cleanup failed: '+errStr(e), 'err'); } }
  },
  async post(p){
    this.needUser(); const sb = await cloud(), uid = CLOUD.user.id, id = cloudUuid(), bucket = sb.storage.from('community');
    const blob = dataUrlBlob(p.image), ext = blob.type === 'image/jpeg' ? 'jpg' : 'png', imgPath = uid + '/' + id + '.' + ext;
    sbOk(await bucket.upload(imgPath, blob, {contentType: blob.type, upsert: false}));
    let giftPath = null;
    if(p.gift){
      const gp = uid + '/' + id + '.fotitas.json';
      try{ sbOk(await bucket.upload(gp, new Blob([JSON.stringify(p.gift)], {type: 'application/json'}), {contentType: 'application/json', upsert: false})); giftPath = gp; }
      catch(e){ log('Gift file too big or refused, posting the picture only: '+errStr(e), 'err'); }
    }
    try{
      const row = {id, user_id: uid, gallery: 'art', author: (CLOUD.display || p.author || 'artist').slice(0, 32), caption: (p.caption || '').slice(0, 120), settings: (p.settings || '').slice(0, 300), image_path: imgPath, gift_path: giftPath, mods: (p.mods || '').slice(0, 200)};
      let r = await sb.from('posts').insert(row);
      if(r.error && /mods/.test(r.error.message || '')){ delete row.mods; r = await sb.from('posts').insert(row); }   /* server not updated yet */
      sbOk(r);
    }
    catch(e){ try{ await bucket.remove([imgPath, giftPath].filter(Boolean)); }catch(_){} throw e; }
    return id;
  }
};
/* hook into the device profiles */
{ const _save = acctSaveSettings; acctSaveSettings = async function(){ await _save.apply(this, arguments); if(ACCT.user && ACCT.user.cloud && CLOUD.user) await cloudPushSettings().catch(e => log('Cloud: settings not synced: '+errStr(e), 'err')); }; }
{ const _load = acctLoad; acctLoad = async function(rec){ await _load.apply(this, arguments); if(rec && rec.cloud && ACCT.user) ACCT.user.cloud = true; }; }
{ const _info = acctInfo; acctInfo = function(){ _info.apply(this, arguments); if(ACCT.user && ACCT.user.cloud) $('acctInfo').textContent = (CLOUD.user ? 'FOTITAS account @' + CLOUD.username + ': your settings sync to every device you sign in on. ' : 'FOTITAS account (offline or signed out: changes sync next time). ') + historyQueue.length + ' roll items are saved on this device only for now.'; $('cloudDelRow').hidden = !(ACCT.user && ACCT.user.cloud && CLOUD.user); }; }
{ const _show = acctShow; acctShow = function(){ _show.apply(this, arguments); $('cloudDelRow').hidden = true; if(!ACCT.user && !$('acctOverlay').dataset.flowOpen){ ACF.mode = 'home'; ACF.step = 0; } acctFlow(); if(false)
  if(cloudOn()) $('acctFoot').textContent = 'A FOTITAS account keeps your settings on our server (Supabase) so they load on any device; your username and community posts are public; the recovery email is private. A profile on this phone only stays in this browser (nothing uploaded). Your Roll stays on this device: use Roll → Export as a backup.'; }; }
$('btnAccount').addEventListener('click', () => acctShow());
$('btnAcctOut').addEventListener('click', () => { cloudSignOut(); });
$('btnCloudIn').addEventListener('click', () => cloudAuth(false));
$('btnCloudNew').addEventListener('click', () => cloudAuth(true));
$('cloudPass').addEventListener('keydown', e => { if(e.key === 'Enter') cloudAuth(cloudCreating); });
$('btnCloudForgot').addEventListener('click', () => cloudMsg('Automatic reset by email is coming. For now, contact the FOTITAS team with your username and the recovery email you saved; we reset it by hand.'));
/* V1.8.3: delete my account: password + the word DELETE (accounts have no real email to send a code to) */
$('btnCloudDel').addEventListener('click', () => { $('acctDelBox').hidden = false; $('btnCloudDel').hidden = true; $('delPass').value = ''; $('delWord').value = ''; $('delMsg').textContent = ''; $('delPass').focus(); });
$('btnDelCancel').addEventListener('click', () => { $('acctDelBox').hidden = true; $('btnCloudDel').hidden = false; });
$('btnDelGo').addEventListener('click', async () => {
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  if($('delWord').value.trim().toUpperCase() !== 'DELETE'){ $('delMsg').textContent = T('Type DELETE to confirm.'); return; }
  if(!CLOUD.user){ $('delMsg').textContent = T('Sign in first.'); return; }
  $('btnDelGo').disabled = true; $('delMsg').textContent = T('Checking your password…');
  try{ const sb = await cloud(), r = await sb.auth.signInWithPassword({email: CLOUD.username + '@' + CLOUD_USER_DOMAIN, password: $('delPass').value});
    if(r.error) throw new Error(T('Wrong password.'));
    await cloudDeleteAccount(); $('acctDelBox').hidden = true; $('btnCloudDel').hidden = false; }
  catch(e){ $('delMsg').textContent = errStr(e).replace(/^Error:\s*/, ''); }
  $('btnDelGo').disabled = false;
});
if(cloudOn()){
  COMM.store = COMM_CLOUD;
  $('cloudBox').hidden = false;
  /* resume: an existing Supabase session (also after tapping a magic link) */
  setTimeout(async () => {
    let remembered = null; try{ remembered = localStorage.getItem('fotitaUser'); }catch(_){}
    let hasAuth = false; try{ hasAuth = !!localStorage.getItem('fotitaCloudAuth') || /access_token|code=/.test(location.hash + location.search); }catch(_){}
    if(!hasAuth && !(remembered && remembered.startsWith('cloud:'))) return;
    try{
      const sb = await cloud(), d = sbOk(await sb.auth.getSession()), user = d && d.session && d.session.user;
      if(user){ await cloudStart(user, '', true); log('Email account: '+CLOUD.display+' (settings synced)', 'ok'); }
      else if(remembered && remembered.startsWith('cloud:')) log('Email sign-in expired: tap 👤 to sign in again. Your settings here are kept.', 'err');
    }catch(e){ log('Cloud: '+errStr(e)+' (working offline with the settings on this device)', 'err'); }
  }, 600);
}

/* ---------- Selfomaton: self-service photo booth (kiosk) ---------- */
const SO = {on: false, stream: null, busy: false, coolUntil: 0, savedCaption: null, wake: null, timer: 0};
function soSync(){ $('soCountV').textContent = $('soCount').value + ' s'; $('soGapV').textContent = $('soGap').value + ' s'; $('soCoolV').textContent = $('soCool').value + ' s'; $('soScanV').textContent = $('soScan').value + ' s'; }
['soCount', 'soGap', 'soCool', 'soScan'].forEach(id => $(id).addEventListener('input', soSync)); soSync();
async function soStart(){
  if(!ACCT.user && !CLOUD.user){ $('soMsg').textContent = 'Sign in first (👤): your password is what lets you leave the Selfomaton.'; acctShow(); return; }
  if(!printerReady() && !$('soNoPrinterOk').checked){ $('soMsg').textContent = 'Connect the printer first (or tick "Allow photos with no printer").'; return; }
  if(stream || slitActive) stopCam();
  try{
    SO.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: $('soCam').value}, width: {ideal: 1280}, height: {ideal: 960}}, audio: false});
  }catch(e){ $('soMsg').textContent = 'Camera refused: ' + errStr(e); return; }
  const v = $('kVideo'); v.srcObject = SO.stream; v.classList.toggle('mirror', $('soCam').value === 'user');
  try{ await v.play(); }catch(_){}
  SO.on = true; SO.busy = false; SO.coolUntil = 0;
  SO.savedCaption = $('caption').value; if($('soTitle').value.trim()) $('caption').value = $('soTitle').value.trim();
  $('kTitle').textContent = $('soTitle').value.trim();
  $('kiosk').hidden = false; document.body.classList.add('kiosk-on'); $('kResult').hidden = true; $('kLock').hidden = true;
  soStatus('Tap the button to take your photo', true);
  try{ if(navigator.wakeLock) SO.wake = await navigator.wakeLock.request('screen'); }catch(_){}
  SO.timer = setInterval(soTick, 500);
  log('Selfomaton started ('+$('soMode').value+') by '+((ACCT.user && ACCT.user.display) || CLOUD.username || 'host'), 'ok');
}
function soStatus(t, ready){ $('kStatus').textContent = t; $('btnKGo').disabled = !ready; $('kiosk').classList.toggle('k-busy', !ready); }
function soTick(){
  if(!SO.on || SO.busy) return;
  const left = Math.ceil((SO.coolUntil - Date.now()) / 1000);
  if(SO.kid) $('btnKGo').style.setProperty('--kp', left > 0 ? Math.max(0, 1 - left / (+$('soCool').value || 1)) : 1);
  if(left > 0){ soStatus(SO.kid ? '⏳' : 'Next photo in ' + left + ' s', false); $('btnKGo').textContent = left + ''; }
  else if($('btnKGo').disabled){ $('btnKGo').textContent = SO.kid ? '📸' : 'PRINT ME'; soStatus(SO.kid ? '👆' : 'Tap the button to take your photo', true); }
}
async function soCountdown(n){ const c = $('kCount'); for(let i = n; i > 0; i--){ c.textContent = i; c.hidden = false; await sleep(1000); } c.textContent = '📸'; await sleep(250); c.hidden = true; }
/* Dec 9b kid effects: mirror, kaleidoscope and a live scanline (rows fill top to bottom over ~3 s, again and again) */
function kidFrameNow(final){
  let f = soFrame();
  if(KID.scan){ const w = f.width, h = f.height; if(!KID.scanBuf || KID.scanBuf.width !== w){ KID.scanBuf = document.createElement('canvas'); KID.scanBuf.width = w; KID.scanBuf.height = h; KID.scanBuf.getContext('2d').drawImage(f, 0, 0); KID.scanY = 0; KID.scanT = performance.now(); }
    const now = performance.now(), rows = Math.max(1, Math.round((now - (KID.scanT || now)) / 3000 * h)); KID.scanT = now; const bx = KID.scanBuf.getContext('2d');
    for(let r = 0; r < rows; r++){ const y = KID.scanY % h; bx.drawImage(f, 0, y, w, 1, 0, y, w, 1); KID.scanY++; }
    const o = document.createElement('canvas'); o.width = w; o.height = h; const ox = o.getContext('2d'); ox.drawImage(KID.scanBuf, 0, 0);
    if(!final){ ox.fillStyle = '#ff2e63'; ox.fillRect(0, KID.scanY % h, w, 4); } f = o; }
  if(window.__beta){ if(KID.silly) f = window.__beta.funnyMirror(f, KID.silly, 55, 35); else if(KID.kal) f = window.__beta.funnyMirror(f, KID.kal, 60, 50); }
  return f;
}
function soFrame(){
  const v = $('kVideo'), w = v.videoWidth || 640, h = v.videoHeight || 480, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); if($('soCam').value === 'user'){ x.translate(w, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0, w, h); return c;
}
function soFlash(){ const k = $('kiosk'); k.classList.add('flash'); setTimeout(() => k.classList.remove('flash'), 180); }
async function soStrip(n){
  const shots = [];
  for(let i = 0; i < n; i++){ soStatus('Photo ' + (i + 1) + ' of ' + n, false); await soCountdown(i === 0 ? +$('soCount').value || 1 : +$('soGap').value); shots.push(soFrame()); soFlash(); }
  const fw = 960, fh = 720, gap = 30, c = document.createElement('canvas'); c.width = fw + gap * 2; c.height = n * fh + (n + 1) * gap;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  shots.forEach((s, i) => { const k = Math.max(fw / s.width, fh / s.height), sw = fw / k, sh = fh / k; x.drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, gap, gap + i * (fh + gap), fw, fh); });
  return c;
}
async function soScan(){
  const v = $('kVideo'), w = v.videoWidth || 640, h = v.videoHeight || 480, sc = $('kScan'); sc.width = w; sc.height = h; sc.hidden = false;
  const x = sc.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  await soCountdown(+$('soCount').value || 1);
  const dur = (+$('soScan').value || 4) * 1000, t0 = performance.now(); let y0 = 0;
  soStatus('Scanning… keep moving!', false);
  while(y0 < h){
    const y1 = Math.min(h, Math.ceil((performance.now() - t0) / dur * h));
    if(y1 > y0){ x.save(); if($('soCam').value === 'user'){ x.translate(w, 0); x.scale(-1, 1); } x.drawImage(v, 0, y0, w, y1 - y0, 0, y0, w, y1 - y0); x.restore(); y0 = y1; }
    x.fillStyle = '#ff3b30'; x.fillRect(0, Math.min(h - 3, y0), w, 3);
    await new Promise(r => requestAnimationFrame(r));
  }
  const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(sc, 0, 0);
  sc.hidden = true; return out;
}
async function soGo(){
  if(!SO.on || SO.busy || Date.now() < SO.coolUntil) return;
  SO.busy = true; $('btnKGo').disabled = true;
  try{
    const mode = $('soMode').value; let c;
    if(mode === 'booth3' || mode === 'booth4') c = await soStrip(mode === 'booth3' ? 3 : 4);
    else if(mode === 'scan') c = await soScan();
    else { soStatus('Smile!', false); await soCountdown(+$('soCount').value); c = SO.kid ? kidFrameNow(true) : soFrame(); soFlash(); if(mode === 'cutout') c = cutoutCanvas(c, Object.assign(cutOpts(), {outW: Math.min(960, c.width), edit: null})).canvas; }
    src = {el: c, w: c.width, h: c.height, mod: 'selfomaton'}; cancelAnimationFrame(raf); draw();
    if($('soShowResult').checked && last){ $('kResult').src = monoToCanvas(last).toDataURL('image/png'); $('kResult').hidden = false; }
    if(printerReady() && !SO.kidNoPrint){ soStatus(SO.kid ? '🖨️' : 'Printing…', false); if(SO.kid) $('kPrinting').hidden = false; try{ await doPrint(last); } finally { $('kPrinting').hidden = true; } }
    else soStatus('Saved (no printer connected)', false);
    if($('soShowResult').checked) await sleep(4000);
    $('kResult').hidden = true;
    SO.coolUntil = Date.now() + (+$('soCool').value) * 1000;
  }catch(e){ log('Selfomaton: '+errStr(e), 'err'); soStatus('Oops, try again', true); }
  SO.busy = false; soTick();
}
function soStop(){
  SO.on = false; clearInterval(SO.timer);
  if(SO.stream){ SO.stream.getTracks().forEach(t => t.stop()); SO.stream = null; }
  try{ if(SO.wake) SO.wake.release(); }catch(_){} SO.wake = null;
  if(SO.savedCaption != null){ $('caption').value = SO.savedCaption; SO.savedCaption = null; }
  $('kiosk').hidden = true; document.body.classList.remove('kiosk-on');
  if(typeof kidEnd === 'function') kidEnd();
  schedule();
  log('Selfomaton stopped', 'ok');
}
$('btnSoReady').addEventListener('click', soStart);
$('btnKGo').addEventListener('click', soGo);
$('btnKExit').addEventListener('click', () => { $('kLockWho').textContent = ACCT.user ? ACCT.user.display : (CLOUD.user ? (CLOUD.display || 'your account') : 'the host'); $('kLockUser').value = CLOUD.username || (ACCT.user && ACCT.user.display) || ''; $('kLockPass').value = ''; $('kLockMsg').textContent = ''; $('kLock').hidden = false; });
$('btnKStay').addEventListener('click', () => { $('kLock').hidden = true; });
$('btnKExit').addEventListener('click', () => { const known = !!(($('kLockUser').value || '').trim()) || !!ACCT.user; $('kLockUser').hidden = known; setTimeout(() => { try{ $('kLockPass').focus(); }catch(_){} }, 50); });   /* Dec 9: only the password */
async function soUnlock(){
  /* V1.7.3 fix (owner report Dec 8): the FOTITAS account (cloud) password also unlocks, not only a device profile */
  const pw = $('kLockPass').value; $('kLockMsg').textContent = 'Checking…';
  let ok = false;
  try{ const rec = ACCT.user && await acctGet(ACCT.user.key); if(rec && await acctHash(pw, rec.salt) === rec.hash) ok = true; }catch(_){}
  /* Dec 8 fix: the username is typed (or pre-filled), so the account password works even when the app had no cloud session loaded */
  let why = '';
  if(!ok && pw){
    const u = ($('kLockUser').value || '').trim().toLowerCase(), emails = [];
    const typed = u ? (u.includes('@') ? u : u + '@' + CLOUD_USER_DOMAIN) : '';
    if(CLOUD.user && CLOUD.user.email){ if(!typed || typed === CLOUD.user.email.toLowerCase()) emails.push(CLOUD.user.email); else why = 'other account'; }
    else if(typed) emails.push(typed);   /* no cloud session on this device: the typed host account signs in */
    for(const email of [...new Set(emails)]){
      try{ const sb = await cloud(), r = await sb.auth.signInWithPassword({email, password: pw}); if(!r.error){ ok = true; break; } why = r.error.message || ''; }
      catch(e){ why = errStr(e); }
    }
  }
  if(!ok && !ACCT.user && !CLOUD.user && !pw) ok = true;   /* no account at all: nothing to check against */
  if(ok){ $('kLock').hidden = true; $('kLockMsg').textContent = ''; soStop(); }
  else $('kLockMsg').textContent = why === 'other account' ? 'Only the host account signed in on this device can unlock.' : /fetch|network|load failed/i.test(why) ? 'No internet: the account password needs a connection. Try again when online.' : 'Wrong username or password.';
}
$('btnKUnlock').addEventListener('click', soUnlock);
$('kLockPass').addEventListener('keydown', e => { if(e.key === 'Enter') soUnlock(); });
/* ---------- V1.7.3 Pixel Art mod (round 2): on/off switch, edits on the stage, look forced Off while on ---------- */
/* Palettes from the Lospec community favourites (index 0 = the lightest = paper). */
const PX_PAL = {
  bw: ['#ffffff', '#000000'],
  gray4: ['#ffffff', '#aaaaaa', '#555555', '#000000'],
  gameboy: ['#e0f8d0', '#88c070', '#346856', '#081820'],
  icecream: ['#fff6d3', '#f9a875', '#eb6b6f', '#7c3f58'],
  cga: ['#ffffff', '#55ffff', '#ff55ff', '#000000'],
  oil6: ['#fbf5ef', '#f2d3ab', '#c69fa5', '#8b6d9c', '#494d7e', '#272744'],
  nyx8: ['#f6d6bd', '#c3a38a', '#997577', '#816271', '#4e495f', '#20394f', '#0f2a3f', '#08141e'],
  slso8: ['#ffecd6', '#ffd4a3', '#ffaa5e', '#d08159', '#8d697a', '#544e68', '#203c56', '#0d2b45'],
  pastel: ['#ffffff', '#ffb3ba', '#ffdfba', '#ffffba', '#baffc9', '#bae1ff', '#d7baff', '#2b2b2b'],
  pico8: ['#fff1e8', '#ffccaa', '#ffec27', '#ffa300', '#ff77a8', '#ff004d', '#c2c3c7', '#29adff', '#00e436', '#83769c', '#ab5236', '#008751', '#7e2553', '#5f574f', '#1d2b53', '#000000'],
  sweetie16: ['#f4f4f4', '#ffcd75', '#a7f070', '#73eff7', '#ef7d57', '#41a6f6', '#94b0c2', '#38b764', '#b13e53', '#3b5dc9', '#566c86', '#257179', '#5d275d', '#29366f', '#333c57', '#1a1c2c'],
  endesga32: ['#ffffff', '#ead4aa', '#fee761', '#e4a672', '#feae34', '#2ce8f5', '#c0cbdc', '#e8b796', '#f6757a', '#63c74d', '#d77643', '#f77622', '#0099db', '#8b9bb4', '#c28569', '#b86f50',
              '#e43b44', '#b55088', '#3e8948', '#be4a2f', '#5a6988', '#124e89', '#733e39', '#a22633', '#265c42', '#68386c', '#3a4466', '#193c3e', '#3e2731', '#262b44', '#ff0044', '#181425']
};
const PX = {cols: 192, rows: 192, d: new Int16Array(192 * 192), col: 1, tool: 'pen', mirror: false, grid: true, undo: [], redo: [], drawing: false, last: null, on: false, base: null, prevSrc: null, prevLook: null, pan: null};
function pxPal(){ return $('pxColor').checked ? (PX_PAL[$('pxPal').value] || PX_PAL.pico8) : PX_PAL.bw; }
function pxHex(h){ const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function pxLum(h){ const [r, g, b] = pxHex(h); return 0.299 * r + 0.587 * g + 0.114 * b; }
function pxDarkest(pal){ let k = 0; pal.forEach((h, i) => { if(pxLum(h) < pxLum(pal[k])) k = i; }); return k; }
function pxNearest(r, g, b, pal){ let best = 0, bd = 1e9; pal.forEach((h, i) => { const [R, G, B] = pxHex(h), d = (r - R) ** 2 * 0.3 + (g - G) ** 2 * 0.59 + (b - B) ** 2 * 0.11; if(d < bd){ bd = d; best = i; } }); return best; }
function pxPush(){ PX.undo.push(PX.d.slice()); if(PX.undo.length > 40) PX.undo.shift(); PX.redo = []; }
function pxCellPx(){ return Math.max(2, Math.min(24, Math.floor(1600 / Math.max(PX.cols, PX.rows)))); }
function pxRender(){
  const z = pxCellPx(), cv = $('pxCv'), pal = pxPal();
  if(cv.width !== PX.cols * z || cv.height !== PX.rows * z){ cv.width = PX.cols * z; cv.height = PX.rows * z; }
  const x = cv.getContext('2d');
  for(let i = 0; i < PX.d.length; i++){ x.fillStyle = pal[PX.d[i]] || pal[0]; x.fillRect((i % PX.cols) * z, Math.floor(i / PX.cols) * z, z, z); }
  if(PX.grid && z >= 6){
    x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 1; x.beginPath();
    for(let c = 1; c < PX.cols; c++){ x.moveTo(c * z + .5, 0); x.lineTo(c * z + .5, cv.height); }
    for(let r = 1; r < PX.rows; r++){ x.moveTo(0, r * z + .5); x.lineTo(cv.width, r * z + .5); }
    x.stroke();
  }
  if(PX.mirror){ x.strokeStyle = 'rgba(230,40,90,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cv.width / 2, 0); x.lineTo(cv.width / 2, cv.height); x.stroke(); }
  $('pxInfo').textContent = PX.cols + ' × ' + PX.rows + ' pixels · each prints ' + Math.max(1, Math.floor(W / PX.cols)) + ' dots wide';
  pxView();
}
function pxView(){
  const v = +$('pxSize').value, mag = +$('pxMag').value;
  document.body.style.setProperty('--pxh', v + 'vh'); $('pxCv').style.height = 'calc(' + v + 'vh * ' + mag + ')';
  $('pxSizeV').textContent = v + '%'; $('pxMagV').textContent = mag + '×';
}
function pxSwatches(){
  const box = $('pxPalette'), pal = pxPal(); box.innerHTML = '';
  if(PX.col >= pal.length) PX.col = pxDarkest(pal);
  pal.forEach((h, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.style.background = h; b.title = i === 0 ? h + ' (paper)' : h; b.classList.toggle('active', i === PX.col); box.appendChild(b); });
  $('pxPalRow').hidden = !$('pxColor').checked;
  $('pxModeBW').classList.toggle('active', !$('pxColor').checked); $('pxModeCol').classList.toggle('active', $('pxColor').checked);
}
function pxCanvasOut(){
  const pal = pxPal(), k = Math.max(1, Math.floor(W / PX.cols)), c = document.createElement('canvas');
  c.width = PX.cols * k; c.height = PX.rows * k;
  const x = c.getContext('2d');
  for(let i = 0; i < PX.d.length; i++){ x.fillStyle = pal[PX.d[i]] || pal[0]; x.fillRect((i % PX.cols) * k, Math.floor(i / PX.cols) * k, k, k); }
  return c;
}
function pxSync(){
  if(!PX.on) return;
  const c = pxCanvasOut(); sidewaysBanner = false; rot = 0; mirror = false;
  src = {el: c, w: c.width, h: c.height, mod: 'pixel'}; draw(); updTabDots();
}
function pxNew(cols, rows){ PX.cols = cols; PX.rows = rows; PX.d = new Int16Array(cols * rows); PX.undo = []; PX.redo = []; pxRender(); }
function pxGrabPhoto(){
  if(PX.live && PX.base) return PX.base;
  const s0 = PX.on ? PX.prevSrc : src;
  if(s0 && s0.mod !== 'pixel' && !s0.pano){
    const keep = src; src = s0; const R = cropRect(), k = Math.min(1, 900 / Math.max(R.w, R.h));
    PX.base = drawRegionColor(Math.max(1, Math.round(R.w * k)), Math.max(1, Math.round(R.h * k)), R); src = keep;
  }
  return PX.base;
}
function pxFromPhoto(quiet){
  const base = pxGrabPhoto();
  if(!base){ if(!quiet) log('Pixel Art: load or take a photo first.', 'err'); return false; }
  if(!PX.live) pxPush();
  const cols = +$('pxCols').value, rows = Math.max(4, Math.min(cols * 3, Math.round(cols * base.height / base.width)));
  const cv = document.createElement('canvas'); cv.width = cols; cv.height = rows;
  { const x = cv.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(base, 0, 0, cols, rows); }
  const src0 = cv.getContext('2d').getImageData(0, 0, cols, rows).data, pal = pxPal(), f = $('pxFilter').value;
  const br = +$('pxBr').value * 1.28, ct = 1 + (+$('pxCt').value) / 100, n = cols * rows;
  const rgb = new Float32Array(n * 3);
  for(let i = 0; i < n; i++) for(let c = 0; c < 3; c++){ let v = src0[i * 4 + c]; v = (v - 128) * ct + 128 + br; if(f === 'bold') v = (v - 128) * 1.6 + 128; rgb[i * 3 + c] = Math.max(0, Math.min(255, v)); }
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], two = pal.length === 2;
  const pick = (r, g, b) => two ? ((0.299 * r + 0.587 * g + 0.114 * b) < 128 ? 1 : 0) : pxNearest(r, g, b, pal);
  PX.cols = cols; PX.rows = rows; PX.d = new Int16Array(n);
  if(f === 'fs'){
    for(let y = 0; y < rows; y++) for(let x = 0; x < cols; x++){
      const i = y * cols + x, r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2], k = pick(r, g, b), [R, G, B] = pxHex(pal[k]);
      PX.d[i] = k; const e = [r - R, g - G, b - B];
      [[1, 0, 7], [-1, 1, 3], [0, 1, 5], [1, 1, 1]].forEach(([dx, dy, w]) => { const xx = x + dx, yy = y + dy; if(xx < 0 || xx >= cols || yy >= rows) return; const j = (yy * cols + xx) * 3; for(let c = 0; c < 3; c++) rgb[j + c] += e[c] * w / 16; });
    }
  } else if(f === 'outline'){
    const L = i => 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2], dk = pxDarkest(pal);
    for(let y = 0; y < rows; y++) for(let x = 0; x < cols; x++){
      const at = (a, b) => L(Math.max(0, Math.min(rows - 1, b)) * cols + Math.max(0, Math.min(cols - 1, a)));
      const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      PX.d[y * cols + x] = Math.hypot(gx, gy) > 140 ? dk : 0;
    }
  } else {
    let seed = 1234567; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for(let i = 0; i < n; i++){
      let r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
      if(f === 'dither'){ const o = (BY[(Math.floor(i / cols) % 4) * 4 + (i % cols) % 4] / 16 - 0.47) * (two ? 200 : 64); r += o; g += o; b += o; }
      else if(f === 'noise'){ const o = (rnd() - 0.5) * (two ? 220 : 80); r += o; g += o; b += o; }
      else if(f === 'poster'){ const q = v => Math.round(v / 85) * 85; r = q(r); g = q(g); b = q(b); }
      PX.d[i] = pick(r, g, b);
    }
  }
  PX.col = pxDarkest(pal); pxSwatches(); pxRender(); pxSync();
  return true;
}
function pxCell(e){ const r = $('pxCv').getBoundingClientRect(); const c = Math.floor((e.clientX - r.left) / r.width * PX.cols), w = Math.floor((e.clientY - r.top) / r.height * PX.rows); return (c < 0 || w < 0 || c >= PX.cols || w >= PX.rows) ? null : [c, w]; }
function pxPaint(c, r){
  const put = (cc, rr) => { if(PX.tool === 'dither' && (cc + rr) % 2) return; PX.d[rr * PX.cols + cc] = PX.tool === 'eraser' ? 0 : PX.col; };
  put(c, r); if(PX.mirror) put(PX.cols - 1 - c, r);
}
function pxLine(a, b){ let [x0, y0] = a; const [x1, y1] = b, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let er = dx + dy;
  for(;;){ pxPaint(x0, y0); if(x0 === x1 && y0 === y1) break; const e2 = 2 * er; if(e2 >= dy){ er += dy; x0 += sx; } if(e2 <= dx){ er += dx; y0 += sy; } } }
function pxFill(c, r){
  const t = PX.d[r * PX.cols + c], v = PX.col; if(t === v) return;
  const st = [[c, r]];
  while(st.length){ const [a, b] = st.pop(); if(a < 0 || b < 0 || a >= PX.cols || b >= PX.rows || PX.d[b * PX.cols + a] !== t) continue; PX.d[b * PX.cols + a] = v; st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
}
$('pxCv').addEventListener('pointerdown', e => {
  e.preventDefault();
  if(PX.tool === 'pan'){ const w = $('pxWrap'); PX.pan = {x: e.clientX, y: e.clientY, sl: w.scrollLeft, st: w.scrollTop}; try{ $('pxCv').setPointerCapture(e.pointerId); }catch(_){} return; }
  const p = pxCell(e); if(!p) return;
  if(PX.tool === 'pick'){ PX.col = PX.d[p[1] * PX.cols + p[0]]; PX.tool = 'pen'; pxTools(); pxSwatches(); return; }
  pxPush();
  if(PX.tool === 'fill'){ pxFill(p[0], p[1]); if(PX.mirror) pxFill(PX.cols - 1 - p[0], p[1]); pxRender(); pxSync(); return; }
  PX.drawing = true; PX.last = p; pxPaint(p[0], p[1]); pxRender();
  try{ $('pxCv').setPointerCapture(e.pointerId); }catch(_){}
});
$('pxCv').addEventListener('pointermove', e => {
  if(PX.pan){ const w = $('pxWrap'); w.scrollLeft = PX.pan.sl - (e.clientX - PX.pan.x); w.scrollTop = PX.pan.st - (e.clientY - PX.pan.y); return; }
  if(!PX.drawing) return; const p = pxCell(e); if(!p) return; pxLine(PX.last, p); PX.last = p; pxRender();
});
['pointerup', 'pointercancel'].forEach(ev => $('pxCv').addEventListener(ev, () => { PX.pan = null; if(PX.drawing){ PX.drawing = false; pxSync(); } }));
function pxTools(){ $('pxTools').querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === PX.tool)); $('pxMirror').classList.toggle('active', PX.mirror); $('pxGrid').classList.toggle('active', PX.grid); }
$('pxTools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if(b){ PX.tool = b.dataset.tool; pxTools(); } });
$('pxMirror').addEventListener('click', () => { PX.mirror = !PX.mirror; pxTools(); pxRender(); });
$('pxGrid').addEventListener('click', () => { PX.grid = !PX.grid; pxTools(); pxRender(); });
$('pxUndo').addEventListener('click', () => { if(!PX.undo.length) return; PX.redo.push(PX.d.slice()); PX.d = PX.undo.pop(); pxRender(); pxSync(); });
$('pxRedo').addEventListener('click', () => { if(!PX.redo.length) return; PX.undo.push(PX.d.slice()); PX.d = PX.redo.pop(); pxRender(); pxSync(); });
$('pxPalette').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if(!b) return; PX.col = +b.dataset.i; if(PX.tool === 'eraser' || PX.tool === 'pick' || PX.tool === 'pan') PX.tool = 'pen'; pxTools(); pxSwatches(); });
function pxSetColour(on){
  $('pxColor').checked = on; const pal = pxPal();
  if(PX.base && PX.on) pxFromPhoto(true); else { PX.d = PX.d.map(v => v >= pal.length ? pxDarkest(pal) : v); PX.col = pxDarkest(pal); pxSwatches(); pxRender(); pxSync(); }
  pxSwatches();
}
$('pxModeBW').addEventListener('click', () => pxSetColour(false));
$('pxModeCol').addEventListener('click', () => pxSetColour(true));
$('pxPal').addEventListener('change', () => { if(PX.base) pxFromPhoto(true); else { pxSwatches(); pxRender(); pxSync(); } });
['pxSize', 'pxMag'].forEach(id => $(id).addEventListener('input', pxView));
['pxBr', 'pxCt'].forEach(id => $(id).addEventListener('input', () => { $(id + 'V').textContent = $(id).value; }));
['pxBr', 'pxCt', 'pxFilter', 'pxCols'].forEach(id => $(id).addEventListener('change', () => { if(PX.live) return; if(pxGrabPhoto()) pxFromPhoto(true); }));
{ let pxT = 0; ['pxBr', 'pxCt'].forEach(id => $(id).addEventListener('input', () => { if(PX.live) return; clearTimeout(pxT); pxT = setTimeout(() => { if(pxGrabPhoto()) pxFromPhoto(true); }, 150); })); }   /* Dec 9: options apply while sliding; live picks them up every frame */
$('pxNew').addEventListener('click', () => { const n = +$('pxCols').value; PX.base = null; pxNew(n, n); if(!PX.on) pxPower(true); pxSync(); });
$('pxFromPhoto').addEventListener('click', () => { if(!PX.on){ PX.base = null; PX.d.fill(0); pxPower(true); } else pxFromPhoto(false); });
$('pxClear').addEventListener('click', () => { pxPush(); PX.d.fill(0); pxRender(); pxSync(); });
/* on / off: while on, the stage shows the pixel editor and the look is Off (so no second filter runs on the pixels) */
const pxHome = document.createComment('px canvas');
function pxPower(on){
  if(on === PX.on) return;
  PX.on = on; $('pxOn').checked = on; document.body.classList.toggle('px-on', on);
  $('pxOnLabel').textContent = on ? 'Pixel Art is ON (the stage is your canvas)' : 'Pixel Art is OFF';
  if(on){
    if(stream) stopCam();
    PX.prevSrc = src && src.mod !== 'pixel' ? src : null; PX.prevLook = currentLookKey;
    if(typeof applyLook === 'function') applyLook('off');
    $('pxWrap').parentNode.insertBefore(pxHome, $('pxWrap')); $('pxStageHost').prepend($('pxWrap')); $('pxStageHost').appendChild($('pxViewRow'));
    if(!PX.d.some(v => v) && !pxFromPhoto(true)) pxRender();
    pxSync(); scrollToStage();
  } else {
    pxHome.parentNode.insertBefore($('pxWrap'), pxHome); pxHome.parentNode.insertBefore($('pxViewRow'), pxHome.nextSibling);
    if(PX.prevLook && typeof applyLook === 'function') applyLook(PX.prevLook);
    src = PX.prevSrc; PX.prevSrc = null; if(src) draw(); else { last = null; schedule(); } updTabDots();
  }
}
$('pxOn').addEventListener('change', () => pxPower($('pxOn').checked));
/* V1.7.3 Dec 8: on/off next to the title; first opening starts from the photo; closing the mod switches it off; live camera in pixels */
$('pxOn').closest('label').addEventListener('click', e => e.stopPropagation());
document.querySelector('[data-target="tabPixelBody"]').addEventListener('click', () => {
  const open = !$('tabPixelBody').hidden;
  if(open && !PX.on){ PX.everOn = true; pxPower(true); }   /* V1.8.4: every opening turns it on (was only the first: no way back after OFF) */
  if(!open && PX.live){ pxLiveStop(); if(stream) stopCam(); PX.base = null; }   /* Dec 9: closing keeps Pixel Art ON */
});
function pxLiveStop(){ PX.live = false; clearInterval(PX.liveT); PX.liveT = 0; PX.gap = 0; $('pxLive').classList.remove('on'); $('pxLive').textContent = '● Live'; $('pxLiveTools').hidden = true; }
$('pxLive').addEventListener('click', async () => {
  if(PX.live){ pxLiveStop(); if(stream) stopCam(); PX.base = null; return; }
  if(PX.starting) return; PX.starting = true;
  try{ if(!PX.on) pxPower(true);
  const ok = await startCam(false, false); if(!ok) return;
  } finally { PX.starting = false; }
  document.body.classList.add('px-on');
  PX.live = true; $('pxLive').classList.add('on'); $('pxLive').textContent = '■ Stop live'; $('pxLiveTools').hidden = false;
  /* Dec 9: a camera flip restarts the stream: wait for it instead of stopping live */
  PX.liveT = setInterval(() => { if(!stream || !vid.videoWidth){ if((PX.gap = (PX.gap || 0) + 1) > 25) pxLiveStop(); return; } PX.gap = 0; const c = grabFrameCanvas(false); if(!c) return; PX.base = c; pxFromPhoto(true); }, 160);
});
$('pxLiveFlip').addEventListener('click', async () => { if(!PX.live) return; facing = facing === 'user' ? 'environment' : 'user'; PX.gap = 0; await startCam(false, false); });
$('pxLiveShot').addEventListener('click', () => { if(!PX.live) return; triggerFlash && triggerFlash(); pxLiveStop(); if(stream) stopCam(); pxPush(); pxSync(); PX.base = null; log('👾 Got it: now draw on it, or tap Live again.', 'ok'); });
{ const _sc = stopCam; stopCam = function(){ const r = _sc.apply(this, arguments); if(PX.live && !PX.flipping) pxLiveStop(); return r; }; }
pxSwatches(); pxTools(); pxRender();

/* ---------- V1.7.3 Kid mode: the Selfomaton, made for a three-year-old ---------- */
SO.kid = false;
const KID = {frame: 'kidFaces', theme: 'kidFaces', silly: null, kal: null, scan: false, scanBuf: null, scanY: 0, look: null, raf: 0, t: 0};
function kidStart(){
  if(!printerReady() && !$('kidNoPrinter').checked){ $('kidMsg').textContent = 'Connect the printer first (🔵 above), or tick "Allow photos with no printer".'; return; }
  const keep = {}; ['soMode', 'soCam', 'soCount', 'soCool', 'soTitle'].forEach(id => keep[id] = $(id).value); keep.show = $('soShowResult').checked; keep.noPr = $('soNoPrinterOk').checked;
  SO.kidKeep = keep;
  $('soMode').value = 'selfie'; $('soCam').value = $('kidCam').value; $('soCount').value = 3; $('soCool').value = $('kidWait').value; $('soTitle').value = '';
  $('soShowResult').checked = true; $('soNoPrinterOk').checked = $('kidNoPrinter').checked;
  keep.look = currentLookKey; keep.mode = $('mode').value;
  if($('kidLook').value && LOOKS[$('kidLook').value]) applyLook($('kidLook').value);
  keep.frame = $('frame').value; if(KID.frame !== 'keep'){ $('frame').value = KID.frame; $('frame').dispatchEvent(new Event('input', {bubbles: true})); $('frame').dispatchEvent(new Event('change', {bubbles: true})); }
  SO.kid = true; SO.kidNoPrint = false; KID.silly = null; KID.kal = null; KID.scan = false; KID.scanBuf = null; KID.frame = KID.theme; $('kiosk').classList.add('kid'); kidTheme();
  $('btnKGo').innerHTML = '<span class="star-edge">✦</span><span>PHOTO</span><span class="star-edge">★</span>'; $('btnKGo').classList.add('zinester-print', 'kid-print');
  soStart().then(() => {
    if(!SO.on){ kidEnd(); $('kidMsg').textContent = $('soMsg').textContent; return; }
    soStatus('👆', true); kidFxStart(); kidTheme();
  });
}
/* kid preview: the camera with the look already on (dots), inside the kid frame, ~8 fps */
function kidFxStart(){ $('kFxWrap').hidden = false; $('kTools').hidden = false; cancelAnimationFrame(KID.raf); KID.t = 0; KID.raf = requestAnimationFrame(kidFxTick); }
function kidFxStop(){ cancelAnimationFrame(KID.raf); $('kFxWrap').hidden = true; $('kTools').hidden = true; }
function kidFxTick(t){
  if(!SO.on || !SO.kid){ kidFxStop(); return; }
  KID.raf = requestAnimationFrame(kidFxTick);
  const v = $('kVideo'); if(t - KID.t < 125 || !v.videoWidth) return; KID.t = t;
  let f = kidFrameNow();
  const w = 384, h = Math.max(8, Math.round(f.height * w / f.width)), pad = KID.frame === 'keep' ? 0 : 40, W2 = w + pad * 2, H2 = h + pad * 2;
  const cv = $('kFx'); if(cv.width !== W2 || cv.height !== H2){ cv.width = W2; cv.height = H2; }
  const x = cv.getContext('2d', {willReadFrequently: true}); x.fillStyle = '#fff'; x.fillRect(0, 0, W2, H2); x.drawImage(f, pad, pad, w, h);
  const id = x.getImageData(pad, pad, w, h), d = id.data, lum = new Float32Array(w * h);
  for(let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2];
  const m = lumToMono(lum, w, h, 0); for(let i = 0, j = 0; i < m.length; i++, j += 4){ const q = m[i] ? 17 : 255; d[j] = d[j + 1] = d[j + 2] = q; d[j + 3] = 255; }
  x.putImageData(id, pad, pad);
  if(pad) try{ drawFrameDeco(x, KID.frame, W2, H2, pad, pad, w, h, 4, 1); }catch(_){}
}
const KID_LOOKS = ['cutest', 'portrait', 'halftone', 'lines', 'gameboy', 'blueprint'], KID_DOTS = ['stucki', 'atk', 'fs', 'halftone', 'lines'], KID_FRAMES = ['kidFaces', 'kidMonsters', 'kidClouds', 'kidCrown', 'kidBubbles'], KID_SILLY = [null, 'bulge', 'splitL', 'tall', 'quad', 'wave'];
const kidNext = (list, cur) => list[(list.indexOf(cur) + 1) % list.length];
/* Dec 9: each kid frame is a whole world: background, button, colours and title change with it */
const KID_TITLES = {kidFaces: '😬 SILLY FACES 😜', kidMonsters: '👾 MONSTER PARTY 👹', kidClouds: '☁ DREAMY CLOUDS 🌙', kidCrown: '👑 ROYAL PHOTO 👑', kidBubbles: '🫧 WOW BUBBLES 🫧', keep: '📸 PHOTO TIME'};
function kidTheme(){ const k = $('kiosk'); [...k.classList].filter(c => c.startsWith('kt-')).forEach(c => k.classList.remove(c)); if(SO.kid){ k.classList.add('kt-' + KID.theme); $('kTitle').textContent = KID_TITLES[KID.theme] || ''; } }   /* Dec 9b: the world is the grown-up's choice */
document.querySelectorAll('#kTools [data-kt]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.kt; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  if(k === 'look'){ KID.look = kidNext(KID_LOOKS, KID.look || currentLookKey); if(LOOKS[KID.look]) applyLook(KID.look); }
  else if(k === 'dots'){ const md = $('mode'), nx = kidNext(KID_DOTS, md.value); if([...md.options].some(o => o.value === nx)){ md.value = nx; md.dispatchEvent(new Event('input', {bubbles: true})); md.dispatchEvent(new Event('change', {bubbles: true})); } }
  else if(k === 'frame'){ KID.frame = kidNext(KID_FRAMES, KID.frame); $('frame').value = KID.frame; $('frame').dispatchEvent(new Event('input', {bubbles: true})); document.querySelectorAll('#kidFrames [data-kf]').forEach(x => x.classList.toggle('active', x.dataset.kf === KID.frame)); }
  else if(k === 'silly'){ KID.silly = kidNext(KID_SILLY, KID.silly); KID.kal = null; }
  else if(k === 'kal'){ KID.kal = kidNext([null, 'k6', 'k8', 'k12', 'tunnelO'], KID.kal); KID.silly = null; }
  else if(k === 'scan'){ KID.scan = !KID.scan; KID.scanBuf = null; KID.scanY = 0; }
  else if(k === 'flip'){ $('soCam').value = $('soCam').value === 'user' ? 'environment' : 'user'; (async () => { try{ if(SO.stream) SO.stream.getTracks().forEach(t => t.stop()); SO.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: $('soCam').value}, width: {ideal: 1280}, height: {ideal: 960}}, audio: false}); const v = $('kVideo'); v.srcObject = SO.stream; v.classList.toggle('mirror', $('soCam').value === 'user'); try{ await v.play(); }catch(_){} }catch(e){ log('Kid: flip camera failed: ' + errStr(e), 'err'); } })(); }
  b.classList.toggle('on', (k === 'scan' && KID.scan) || (k === 'silly' && !!KID.silly) || (k === 'kal' && !!KID.kal));
  document.querySelectorAll('#kTools [data-kt]').forEach(o => { const q = o.dataset.kt; if(q === 'silly') o.classList.toggle('on', !!KID.silly); if(q === 'kal') o.classList.toggle('on', !!KID.kal); });
}));
$('btnKidBt').addEventListener('click', () => { $('btnConnect').click(); });
setInterval(() => { const b = $('btnKidBt'); if(b) b.textContent = printerReady() ? '✅ Printer connected' : '🔵 Connect the printer'; }, 1000);
function kidEnd(){
  if(!SO.kid) return; kidFxStop();
  SO.kid = false; $('kiosk').classList.remove('kid'); kidTheme(); $('btnKGo').classList.remove('zinester-print', 'kid-print'); $('btnKGo').textContent = 'PRINT ME';
  const k = SO.kidKeep; if(k && k.frame != null && $('frame').value !== k.frame){ $('frame').value = k.frame; $('frame').dispatchEvent(new Event('input', {bubbles: true})); $('frame').dispatchEvent(new Event('change', {bubbles: true})); }
  if(k && k.look && LOOKS[k.look] && currentLookKey !== k.look) try{ applyLook(k.look); }catch(_){}
  if(k && k.mode && $('mode').value !== k.mode){ $('mode').value = k.mode; $('mode').dispatchEvent(new Event('input', {bubbles: true})); }
  if(k){ ['soMode', 'soCam', 'soCount', 'soCool', 'soTitle'].forEach(id => $(id).value = k[id]); $('soShowResult').checked = k.show; $('soNoPrinterOk').checked = k.noPr; soSync(); }
}

[['kidFaces', '😬 Faces'], ['kidMonsters', '👾 Monsters'], ['kidClouds', '☁ Clouds'], ['kidCrown', '👑 Crown'], ['kidBubbles', '🫧 WOW']].forEach(([k, t]) => {
  const b = pillBtn(t); b.dataset.kf = k; b.classList.toggle('active', k === KID.theme); b.addEventListener('click', () => { KID.theme = k; KID.frame = k; kidTheme(); document.querySelectorAll('#kidFrames [data-kf]').forEach(x => x.classList.toggle('active', x.dataset.kf === k)); }); $('kidFrames').appendChild(b); });
$('btnKidStart').addEventListener('click', kidStart);
$('kidWait').addEventListener('input', () => { $('kidWaitV').textContent = $('kidWait').value + ' s'; });

updTabDots();
/* ---------- Empty-stage art: shown when nothing is loaded, live or scanning ---------- */
function updEmptyArt(){
  const empty = !src && !last && $('vidWrap').hidden && $('slitCv').hidden && !slitActive;
  $('emptyArt').hidden = !empty;
}
updEmptyArt(); setInterval(updEmptyArt, 300);

/* ---------- Double-click (or double-tap on a slider) a control = back to its default ---------- */
(function(){
  const SEL = 'input[type=range],input[type=number],select';
  function reset(el){
    if(el.disabled) return false;
    if(el.tagName === 'SELECT'){ let i = [...el.options].findIndex(o => o.defaultSelected); if(i < 0) i = 0; if(el.selectedIndex === i) return false; el.selectedIndex = i; }
    else { const dv = el.defaultValue; if(el.value === dv) return false; el.value = dv; }
    el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true}));
    log('Reset to default: ' + (el.getAttribute('aria-label') || el.id || 'control'));
    return true;
  }
  document.addEventListener('dblclick', e => { const el = e.target.closest && e.target.closest(SEL); if(el) reset(el); });
  let lt = 0, lel = null, sx = 0;
  document.addEventListener('pointerdown', e => { sx = e.clientX; });
  document.addEventListener('pointerup', e => {
    const el = e.target.closest && e.target.closest('input[type=range]');
    if(!el || Math.abs(e.clientX - sx) > 4){ lt = 0; lel = null; return; }
    const t = Date.now();
    if(lel === el && t - lt < 350){ reset(el); lt = 0; lel = null; } else { lt = t; lel = el; }
  });
})();
/* ====================== V1.4.1: memory limit (Advanced & Debug) ======================
   Rough count of everything kept in memory (decoded pixels = w × h × 4 bytes, plus a fixed share for the app).
   Safe / Balanced cap it so the app does not run out of memory and crash (iPhone first); Off = no cap, with a warning. */
const MEM_MODES = {safe: {cap: 200e6, name: 'Safe'}, balanced: {cap: 400e6, name: 'Balanced'}, off: {cap: Infinity, name: 'Off'}};
const MEM_APP_BASE = 40e6;   /* the app itself: code, UI, fonts, logo (estimate) */
const MEM_ITEM_EST = 12e6;   /* typical imported Roll item (2600 px photo + thumb) */
let memMode = 'balanced';
try{ const m = localStorage.getItem('fotitaMemLimit'); if(MEM_MODES[m]) memMode = m; }catch(_){}
function memUsed(skip){
  const seen = new Set((skip || []).filter(Boolean)); let b = MEM_APP_BASE;
  const add = o => {
    if(!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
    if(ArrayBuffer.isView(o)){ b += o.byteLength; return; }
    if('el' in o && !o.tagName){ add(o.el); (o.mips || []).forEach(add); return; }   /* a source {el, w, h, mips} */
    const w = o.naturalWidth || o.videoWidth || o.width || 0, h = o.naturalHeight || o.videoHeight || o.height || 0;
    if(typeof w === 'number' && typeof h === 'number' && w > 0 && h > 0) b += w * h * 4;
  };
  try{ document.querySelectorAll('canvas').forEach(add); }catch(_){}
  add(src);
  if(last && typeof last === 'object') for(const k in last){ const v = last[k]; if(v && typeof v === 'object') add(v); }
  try{ panoFrames.forEach(add); }catch(_){}
  for(const it of historyQueue){ add(it.src); (it.frames || []).forEach(add); if(it.mods) Object.values(it.mods).forEach(add); add(it.thumb); add(it.mono); }
  [stereoL, stereoR, dexpA, dexpB].forEach(add);
  try{ if(cutOriginal) add(cutOriginal.el); }catch(_){}
  return b;
}
const memCap = () => MEM_MODES[memMode].cap;
function memRoom(skip){ return memMode === 'off' ? Infinity : Math.max(0, memCap() - memUsed(skip)); }
/* objects that a new photo replaces: the current source, unless a Roll item still holds it */
function memSkipSrc(){ if(!src || historyQueue.some(it => it.src === src)) return []; return [src, src.el].concat(src.mips || []); }
/* scale that lets a w×h photo fit (1 = as is, 0 = refuse: under ~800 px long side would be useless) */
function memFitImage(w, h, skip){
  const room = memRoom(skip), need = w * h * 4;
  if(need <= room) return 1;
  const k = Math.sqrt(room / need) * 0.95;
  return k * Math.max(w, h) >= 800 ? k : 0;
}
function memDenied(what){
  log('Memory limit (' + MEM_MODES[memMode].name + ', ' + Math.round(memCap() / 1e6) + ' MB) reached: ' + what + ' was not loaded. Clear some Roll items or Mural frames, or change the limit in ⚙️ Advanced & Debug.', 'err');
  $('info').textContent = 'Memory full: clear some Roll items or Mural frames (or change the limit in Advanced & Debug).';
  memRefresh();
}
function memAllow(bytes, what, skip){
  if(memMode === 'off' || bytes <= memRoom(skip)) return true;
  memDenied(what); return false;
}
function memRefresh(){
  const used = memUsed(), cap = memCap(), off = memMode === 'off';
  const pct = off ? 0 : Math.min(100, used / cap * 100);
  $('memFill').style.width = (off ? Math.min(100, used / 1e9 * 100) : pct).toFixed(1) + '%';
  $('memBar').classList.toggle('full', !off && pct >= 90);
  $('memTxt').textContent = '≈ ' + Math.round(used / 1e6) + ' MB used' + (off ? ' · no limit' : ' of ' + Math.round(cap / 1e6) + ' MB (' + Math.round(pct) + ' %)')
    + (!off && used > cap ? ' · over the limit: new photos are blocked until you free some space' : '');
  $('memWarn').hidden = !off;
  document.querySelectorAll('#memModes button').forEach(b => { const on = b.dataset.mem === memMode; b.classList.toggle('active', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
}
function setMemMode(m){
  if(!MEM_MODES[m]) return;
  memMode = m;
  try{ localStorage.setItem('fotitaMemLimit', m); }catch(_){}
  memRefresh();
  if(m === 'off') log('Memory limit OFF: no cap on photos. Stability may be affected: the app can slow down, reload or crash.', 'warn');
  else log('Memory limit: ' + MEM_MODES[m].name + ' (' + Math.round(memCap() / 1e6) + ' MB)', 'ok');
}
document.querySelectorAll('#memModes button').forEach(b => b.addEventListener('click', () => setMemMode(b.dataset.mem)));
$('btnToggleConsole').addEventListener('click', () => { if(!$('advConsoleBody').hidden) memRefresh(); });
setInterval(() => { if(!$('advConsoleBody').hidden) memRefresh(); }, 3000);
memRefresh();

