'use strict';
/* ---------- Transport layer: src/engine/transport/web.js (task 2.3). Never write to a characteristic directly: BT.write. ---------- */
const BT = window.FOTITAS_BLE.createLegacyBT();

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
  {id: 'pp_a6p', label: 'PeriPage A6+ / C6+ (304 dpi)', drv: 'peripage', names: ['PeriPage+', 'PeriPage A6+', 'PPG A6+', 'PeriPage C6+', 'PPG C6+'], w: 576, dpi: 300, ev: 'printed', note: 'same bytes as the official iPhone app (BLE capture, elkusbry/peripage-tool)'},
  {id: 'pp_a6', label: 'PeriPage A6 / C6', drv: 'peripage', names: ['PeriPage A6', 'PeriPage C6', 'PPG A6 SD'], w: 384, dpi: 203, ev: 'printed', note: 'BLE protocol of aaa4xu/peripage'},
  {id: 'pp_p21', label: 'PeriPage P21', drv: 'peripage', v: 'p21', names: ['PPG P21', 'PeriPage P21'], w: 384, dpi: 203, ev: 'printed', note: 'BLE protocol of Techbrunch/peripage-p21'},
  {id: 'pp_hd', label: 'PeriPage A6 HD (304 dpi)', drv: 'peripage', names: ['PPG A6 HD', 'PPG A6 UD', 'PPG A6 UHD'], w: 384, dpi: 300, ev: 'reported'},
  {id: 'pp_p21hd', label: 'PeriPage P21 HD (304 dpi)', drv: 'peripage', v: 'p21', names: ['PPG P21 HD', 'PPG P21 UD', 'PPG P21 UHD'], w: 384, dpi: 300, ev: 'reported'},
  {id: 'pp_p21p', label: 'PeriPage P21+', drv: 'peripage', v: 'z', names: ['PPG P21+', 'PeriPage P21+'], w: 576, dpi: 300, ev: 'new', note: 'compressed format, from the Android app only'},
  {id: 'pp_p10', label: 'PeriPage P10 / P10 Pro (12 mm tape)', drv: 'peripage', v: 'p10', names: ['PPG P10', 'PeriPage P10'], w: 96, dpi: 203, ev: 'reported', note: 'fpetru104/PeripageP10Pro-webprinter-app'},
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
[['v5c', 'Cat YTB01 (V5C)'], ['phomemo', 'Phomemo P2 / M02 Pro / M02S / M03 / M04'], ['dq', 'Phomemo D30 / Q30 labels'], ['peripage', 'PeriPage'], ['luck', 'LuckJingle / Marklife P50'], ['paperang', 'Paperang P1 / P2']]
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
const labelSensor = () => LABEL_DRIVERS.includes($('printerModel').value), labelOn = () => !!labelLock && (labelSensor() || !!labelLock.any);
const labelPan = () => labelOn() && !canvasMode && canvasW > .999 && canvasH > .999 && $('frame').value === 'none' && !getStampText() && !$('caption').value.trim();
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
  else askPaper();   /* src/app/paper.js: every printer */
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
    await BT.write(w.c, bytes);
    log('  write ok');
  }catch(e){ log('Write failed: '+e.name+': '+e.message,'err'); }
}

function disconnect(){
  if(dev && dev.gatt && dev.gatt.connected){ log('Disconnecting…'); BT.disconnect(dev); }
  setState(false);
}

async function copyLog(){
  const text = logEl.innerText;
  try{ await navigator.clipboard.writeText(text); log('Log copied.','ok'); return; }catch(e){}
  const r = document.createRange(); r.selectNodeContents(logEl);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  log('Clipboard blocked: log selected, use Copy from the iOS menu.','err');
}

