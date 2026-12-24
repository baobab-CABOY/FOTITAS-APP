'use strict';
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
  tabStripCard: {t: 'Strip', what: 'Cuts the picture into 2–8 long strips that you print one by one and tape side by side into a big poster. Closing it keeps the strips; the ON button puts the whole picture back.',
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

/* stage side margin (preview only) */
{ const sm = () => { const v = +$('stageMargin').value; $('stageMarginV').textContent = v + ' mm'; document.documentElement.style.setProperty('--stageMargin', Math.round(v * 8) + 'px'); try{ localStorage.setItem('fotitasStageMargin', v); }catch(_){} };
  try{ const v = localStorage.getItem('fotitasStageMargin'); if(v != null) $('stageMargin').value = v; }catch(_){} $('stageMargin').addEventListener('input', sm); sm(); }
$('btnAboutClose').addEventListener('click', () => { $('aboutOverlay').hidden = true; });
$('aboutOverlay').addEventListener('click', e => { if(e.target === $('aboutOverlay')) $('aboutOverlay').hidden = true; });
$('prefHelp').addEventListener('change', () => { helpOn = $('prefHelp').checked; try{ localStorage.setItem('fotitaHelp', helpOn ? 'on' : 'off'); }catch(_){} helpApply(); log('Tab help '+(helpOn ? 'on' : 'off'), 'ok'); });
$('btnHelpClose').addEventListener('click', () => { $('helpOverlay').hidden = true; });
$('helpOverlay').addEventListener('click', e => { if(e.target === $('helpOverlay')) $('helpOverlay').hidden = true; });
helpApply();

