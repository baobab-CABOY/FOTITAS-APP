/* ---------------- sticker packs + your own PNG stickers ---------------- */
const EMO = (label, ch) => [label, (x, s) => { x.font = Math.round(s * .82) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.fillText(ch, 0, s * .04); }];
const PACKS = {
  kawaii: [['Mochi cat', '🐱'], ['Dango', '🍡'], ['Sakura', '🌸'], ['Strawberry', '🍓'], ['Cupcake', '🧁'], ['Bunny', '🐰'], ['Ribbon', '🎀'], ['Star', '⭐'], ['Onigiri', '🍙'], ['Panda', '🐼'], ['Boba', '🧋'], ['Chick', '🐥']],
  birthday: [['Cake', '🎂'], ['Balloon', '🎈'], ['Gift', '🎁'], ['Party', '🎉'], ['Party face', '🥳'], ['Candle', '🕯️'], ['Slice', '🍰'], ['Confetti', '🎊'], ['Crown', '👑'], ['Hat', '🎩']],
  school: [['Pencil', '✏️'], ['Books', '📚'], ['Ruler', '📐'], ['Backpack', '🎒'], ['Crayon', '🖍️'], ['Apple', '🍎'], ['Microscope', '🔬'], ['Globe', '🌍'], ['Calculator', '🧮'], ['A+', '🅰️'], ['Bell', '🔔'], ['Bus', '🚌']],
  plants: [['Sprout', '🌱'], ['Cactus', '🌵'], ['Herb', '🌿'], ['Clover', '🍀'], ['Tulip', '🌷'], ['Pot plant', '🪴'], ['Sunflower', '🌻'], ['Leaf', '🍃'], ['Mushroom', '🍄'], ['Tree', '🌳'], ['Maple', '🍁'], ['Rose', '🌹']],
  retro: [['Tape', '📼'], ['Radio', '📻'], ['Phone', '☎️'], ['Floppy', '💾'], ['Joystick', '🕹️'], ['TV', '📺'], ['Film', '🎞️'], ['Peace', '✌️'], ['Camera', '📷'], ['Disco', '🪩'], ['Roller', '🛼'], ['Vinyl', '💿']]
};
const BUB = {
  bRound: ['Speech', (x, s) => { const r = s * .42; x.lineWidth = s * .05; x.strokeStyle = '#000'; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, -s * .06, r, r * .72, 0, 0, Math.PI * 2); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-r * .35, r * .5); x.lineTo(-r * .7, r * 1.05); x.lineTo(-r * .02, r * .6); x.fill(); x.stroke(); x.fillRect(-r * .3, r * .48, r * .3, s * .06); }],
  bThink: ['Thought', (x, s) => { const r = s * .36; x.lineWidth = s * .045; x.strokeStyle = '#000'; x.fillStyle = '#fff'; for(let a = 0; a < 8; a++){ const t = a * Math.PI / 4; x.beginPath(); x.arc(Math.cos(t) * r * .8, Math.sin(t) * r * .5 - s * .08, r * .38, 0, Math.PI * 2); x.fill(); x.stroke(); } x.beginPath(); x.ellipse(0, -s * .08, r * .85, r * .55, 0, 0, Math.PI * 2); x.fill(); [[.25, .62, .08], [.1, .78, .05]].forEach(([a, b, c]) => { x.beginPath(); x.arc(-s * a, s * (b - .3), s * c, 0, Math.PI * 2); x.fill(); x.stroke(); }); }],
  bShout: ['Shout', (x, s) => { x.lineWidth = s * .045; x.strokeStyle = '#000'; x.fillStyle = '#fff'; x.beginPath(); for(let i = 0; i < 24; i++){ const t = i * Math.PI / 12, r = (i % 2 ? .3 : .46) * s; x.lineTo(Math.cos(t) * r, Math.sin(t) * r * .8); } x.closePath(); x.fill(); x.stroke(); }],
  bBox: ['Caption box', (x, s) => { x.lineWidth = s * .05; x.strokeStyle = '#000'; x.fillStyle = '#fff'; x.fillRect(-s * .44, -s * .3, s * .88, s * .5); x.strokeRect(-s * .44, -s * .3, s * .88, s * .5); x.beginPath(); x.moveTo(s * .1, s * .2); x.lineTo(s * .22, s * .42); x.lineTo(s * .28, s * .2); x.fill(); x.stroke(); }],
  bWhisper: ['Whisper', (x, s) => { x.lineWidth = s * .04; x.setLineDash([s * .07, s * .05]); x.strokeStyle = '#000'; x.beginPath(); x.ellipse(0, -s * .06, s * .42, s * .3, 0, 0, Math.PI * 2); x.stroke(); x.setLineDash([]); }],
  brdWave: ['Wavy border', (x, s) => { x.lineWidth = s * .05; x.strokeStyle = '#000'; x.beginPath(); for(let i = -s * .46; i <= s * .46; i += 2) x.lineTo(i, Math.sin(i / s * 18) * s * .06); x.stroke(); }],
  brdDots: ['Dotted border', (x, s) => { x.strokeStyle = '#000'; x.lineCap = 'round'; x.lineWidth = s * .09; for(let i = -4; i <= 4; i++){ x.beginPath(); x.moveTo(i * s * .11, 0); x.lineTo(i * s * .11 + .01, 0); x.stroke(); } }],
  brdZig: ['Zigzag border', (x, s) => { x.lineWidth = s * .05; x.strokeStyle = '#000'; x.beginPath(); for(let i = 0; i <= 10; i++) x.lineTo(-s * .45 + i * s * .09, i % 2 ? -s * .07 : s * .07); x.stroke(); }],
  brdLaurel: ['Laurel', (x, s) => { x.fillStyle = '#000'; for(const k of [-1, 1]) for(let i = 0; i < 6; i++){ const t = Math.PI * (.55 + i * .07); x.save(); x.translate(k * Math.cos(t) * s * .34, Math.sin(t) * s * .34 - s * .1); x.rotate(k * (t - Math.PI / 2)); x.lineCap = 'round'; x.strokeStyle = '#000'; x.lineWidth = s * .09; x.beginPath(); x.moveTo(0, -s * .06); x.lineTo(0, s * .06); x.stroke(); x.restore(); } }]
};
Object.entries(PACKS).forEach(([set, list]) => { STK_SETS[set] = list.map((l, i) => { const k = 'p_' + set + i; STK_ICONS[k] = EMO(l[0], l[1]); return k; }); });
STK_ICONS.k_balloon = EMO('Balloon', '🎈'); STK_ICONS.k_gift = EMO('Gift', '🎁'); STK_ICONS.k_party = EMO('Party', '🎉'); STK_ICONS.k_cake = EMO('Cake', '🎂');
Object.entries(BUB).forEach(([k, v]) => STK_ICONS[k] = v); STK_SETS.bubbles = Object.keys(BUB);
let MINE = []; try{ MINE = JSON.parse(localStorage.getItem('fotitasMyStickers') || '[]') || []; }catch(_){}
const mineImgs = {};
function mineSync(){
  STK_SETS.mine = MINE.map((m, i) => { const k = 'my_' + m.id; if(!mineImgs[k]){ const im = new Image(); im.onload = () => { if(stkSet === 'mine') stkRenderPicker(); }; im.src = m.url; mineImgs[k] = im; }
    STK_ICONS[k] = [m.name || 'Mine ' + (i + 1), (x, s) => { const im = mineImgs[k]; if(!im || !im.complete || !im.width) return; const f = Math.min(s / im.width, s / im.height) * .92; x.drawImage(im, -im.width * f / 2, -im.height * f / 2, im.width * f, im.height * f); }]; return k; });
}
mineSync();
{ const sets = $d('stkSets'); if(sets){ [['kawaii', '🍡 Kawaii'], ['birthday', '🎂 Birthday'], ['school', '✏️ School'], ['plants', '🌱 Plants'], ['retro', '📼 Retro'], ['bubbles', '💬 Bubbles & borders'], ['mine', '📁 Mine']].forEach(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.set = k; b.textContent = t; sets.appendChild(b); }); }
  const row = $d('stkMix') && $d('stkMix').parentNode; if(row){ const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.id = 'stkPng'; b.textContent = '＋ My PNG'; b.title = 'Add your own sticker (PNG with a transparent background works best)'; row.appendChild(b);
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/png,image/*'; f.multiple = true; f.hidden = true; f.id = 'fStkPng'; row.appendChild(f);
    b.addEventListener('click', () => f.click());
    f.addEventListener('change', async () => { for(const file of [...f.files]){ const url = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); }); const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        const k = Math.min(1, 320 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        MINE.push({id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: file.name.replace(/\.\w+$/, '').slice(0, 20), url: c.toDataURL('image/png')}); }
      MINE = MINE.slice(-40); try{ localStorage.setItem('fotitasMyStickers', JSON.stringify(MINE)); }catch(_){ log('My stickers: this device is out of space.', 'err'); }
      mineSync(); stkSet = 'mine'; stkIcon = STK_SETS.mine[STK_SETS.mine.length - 1] || stkIcon; f.value = ''; zineShowTab('p3Sticker', 'icons'); stkRenderPicker(); updateZineLivePreview(); }); }
}

