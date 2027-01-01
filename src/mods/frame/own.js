'use strict';
/* FRAME MAKER in the app: "Make your own frame" in the Frame mod. The maker itself is in maker/ (about 6.5 MB), loaded the first time a person opens it or uses one of their frames.
   A frame of a person is the value "fx:<id>" of the Frame menu; the frame itself is in fotitas.frames.v1 on this phone. The old frames are not touched.
   composeWithFrame() stays the only door to the finished picture: SD, HD, colour, strips and every paper width pass here. */
const FRAME_MAKER_V = '4af51949cf';   /* hash of maker/, written by scripts/verify-split.mjs --stamp: an old copy is never mixed with a new one */
{
  const KEY = 'fotitas.frames.v1', DIR = 'src/mods/frame/maker/', FILES = ['words', 'engine', 'glyphs', 'patterns', 'art-frames', 'art-strips', 'art-pieces', 'rolls', 'art-studio', 'blocks', 'objects', 'living', 'more', 'frames', 'ideas', 'maker'];
  const T = s => (window.__i18n ? window.__i18n.tr(s) : s), el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt) e.textContent = txt; return e; };
  const url = f => new URL(DIR + f + '?v=' + FRAME_MAKER_V, document.baseURI).href, sel = $('frame');
  const read = () => { try{ return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; }catch(_){ return {}; } };
  let kept = null;   /* the frames of this person, by id */
  const mine = () => { if(!kept) kept = new Map((read().mine || []).filter(m => m && m.id && m.f).map(m => ['fx:' + m.id, m.f])); return kept; };

  /* ---- load once ---- */
  let loading = null;
  const load = () => loading || (loading = (async () => {
    const css = el('link'); css.rel = 'stylesheet'; css.href = url('maker.css'); document.head.append(css);
    await Promise.all(FILES.map(f => new Promise((ok, no) => { const s = el('script'); s.async = false; s.src = url(f + '.js'); s.onload = ok; s.onerror = () => no(new Error('cannot load ' + f)); document.head.append(s); })));
    FotFrames.addApp(STK_ICONS); FotFrames.names = n => T(n) + ' ' + (1 + Math.floor(Math.random() * 99)); await FotFrames.fonts();
  })().catch(e => { loading = null; throw e; }));
  const ready = () => !!(window.FotFrames && FotFrames.mount && FotFrames.APP.heart);

  /* ---- the menu ---- */
  const group = el('optgroup'); group.dataset.noi18n = '';
  function menu(){ const v = sel.value; group.label = T('My frames'); group.replaceChildren(...[...mine()].map(([k, f]) => { const o = el('option', '', f.name || T('My frame')); o.value = k; return o; })); if(mine().size) sel.append(group); else group.remove(); sel.value = v; if(sel.selectedIndex < 0) sel.value = 'none'; }
  const choose = v => { sel.value = v; if(sel.selectedIndex < 0) sel.value = 'none'; ['input', 'change'].forEach(t => sel.dispatchEvent(new Event(t, {bubbles: true}))); };

  /* ---- the picture: dots are made at the size they get inside the frame, never made smaller afterwards ---- */
  const from = new WeakMap();   /* gray → its region, dots → how they were made */
  { const g = computeGrayForSize; computeGrayForSize = function(w, h, R){ const a = g.apply(this, arguments); if(a && sel.value.startsWith('fx:')) from.set(a, {...R}); return a; }; }
  { const d = ditherGrayToMono; ditherGrayToMono = function(g, w, h, mode, t, sf, y, k){ const m = d.apply(this, arguments), R = from.get(g); if(R && !(k > 1)) from.set(m, {R, mode, t, sf}); return m; }; }
  const toCanvas = (mono, w, h) => { const c = el('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); for(let i = 0, j = 0; i < mono.length; i++, j += 4){ im.data[j] = im.data[j + 1] = im.data[j + 2] = mono[i] ? 0 : 255; im.data[j + 3] = 255; } x.putImageData(im, 0, 0); return c; };
  function dotsAt(mono, pw, ph, w, h){   /* the same photo, w × h, cut in the middle when the frame has another shape */
    const k = Math.max(w / pw, h / ph), cw = Math.max(w, Math.round(pw * k)), ch = Math.max(h, Math.round(ph * k)), r = from.get(mono); let m;
    if(r && r.R) m = ditherGrayToMono(computeGrayForSize(cw, ch, r.R), cw, ch, r.mode, r.t, r.sf, 0, 1);
    else { const c = el('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d', {willReadFrequently: true}); x.imageSmoothingQuality = 'high'; x.drawImage(toCanvas(mono, pw, ph), 0, 0, cw, ch); const d = x.getImageData(0, 0, cw, ch).data, g = new Float32Array(cw * ch); for(let i = 0; i < g.length; i++) g[i] = d[i * 4]; m = ditherGrayToMono(g, cw, ch, 'fs', 128, 1, 0, 1); }
    const all = toCanvas(m, cw, ch); if(cw === w && ch === h) return all; const c = el('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(all, -((cw - w) >> 1), -((ch - h) >> 1)); return c;
  }
  const FONT = {typewriter: 'type', impact: 'impact', georgia: 'italic', marker: 'marker', hand: 'hand', comic: 'comic', sans: 'sans', mono: 'mono', round: 'sans', stencil: 'narrow'};
  function withWords(f){   /* the Text tab of the Frame mod writes on these frames too, unless the frame has its own words */
    const t = getStampText() || $('caption').value.trim(); if(!t || f.text) return f; const p = $('framePos').value;
    return FotFrames.clean(Object.assign({}, f, {text: {t, font: FONT[$('frameFont').value] || 'mono', size: Math.max(3, +$('frameSize').value / 3.84), pos: p === 'sides' ? 'left' : p, style: 'plain'}})); }
  { const old = composeWithFrame; composeWithFrame = function(photoMono, pw, ph, targetW, photoCv){
      const v = sel.value; if(!v.startsWith('fx:')) return old.apply(this, arguments);
      const f = mine().get(v); if(f && !ready()) load().then(schedule, () => log('The frame could not load: no frame on this picture', 'err'));
      if(!f || !ready()){ const box = sel.value; sel.value = 'none'; try{ return old.apply(this, arguments); } finally { sel.value = box; } }
      const width = targetW || W, max = Math.round(PRINT_MAX_ROWS * Math.max(1, width / W)), F = window.FotFrames;
      let c = F.compose(withWords(f), {width, aspect: ph / pw, print: !photoCv, photo: photoCv ? (w, h) => { const q = el('canvas'); q.width = w; q.height = h; F.cover(q.getContext('2d'), photoCv, {x: 0, y: 0, w, h}, .5, .5); return q; } : (w, h) => dotsAt(photoMono, pw, ph, w, h)});
      if(c.height > max){ const q = el('canvas'); q.width = c.width; q.height = max; q.getContext('2d').drawImage(c, 0, 0); c = q; }
      if(photoCv) return {canvas: c};
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, out = new Uint8Array(c.width * c.height), inv = $('invert').checked ? 1 : 0; for(let i = 0; i < out.length; i++) out[i] = (d[i * 4] < 128 ? 1 : 0) ^ inv;
      return {mono: out, w: c.width, h: c.height}; }; }

  /* ---- the screen ---- */
  let over = null, ui = null, was = null;
  const sample = () => { const c = el('canvas'); c.width = 400; c.height = 500; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 400, 500); g.addColorStop(0, '#eee'); g.addColorStop(1, '#777'); x.fillStyle = g; x.fillRect(0, 0, 400, 500); x.fillStyle = '#222'; x.beginPath(); x.arc(200, 230, 110, 0, 7); x.fill(); return c; };
  const photo = () => { try{ if(!src) return sample(); const R = cropRect(), side = sidewaysBanner, w = side ? R.h : R.w, h = side ? R.w : R.h, k = Math.min(1, 900 / Math.max(w, h)); return drawRegionColor(Math.max(8, Math.round(w * k)), Math.max(8, Math.round(h * k)), R); }catch(_){ return sample(); } };
  const store = {get: read, set(v){ try{ localStorage.setItem(KEY, JSON.stringify(v)); }catch(_){ log('Frames: no space left on this phone', 'err'); if(over) note('This phone has no space left for frames. Delete some under Mine.'); } kept = null; }};
  const note = t => { const n = over.querySelector('.ffm-wait') || over.appendChild(el('p', 'ffm-wait')); n.textContent = t; n.hidden = false; };
  function close(){ if(!over) return; if(ui) ui.destroy(); ui = null; over.remove(); over = null; document.body.classList.remove('ffm-open'); kept = null; menu(); if(was && was.isConnected) was.focus({preventScroll: true}); schedule(); }
  async function open(){
    if(over) return; was = document.activeElement; over = el('div', 'ffm-over'); over.id = 'frameMaker'; over.setAttribute('role', 'dialog'); over.setAttribute('aria-modal', 'true'); over.setAttribute('aria-label', T('Frame maker')); const box = el('div'); over.append(box); document.body.append(over); document.body.classList.add('ffm-open'); note('Opening the frame maker…');
    const mineOver = over; try{ await load(); }catch(e){ log('Frame maker: ' + e.message, 'err'); if(over === mineOver){ note('The frame maker could not load. Check the internet and try again.'); const b = el('button', 'pill', 'Close'); b.type = 'button'; b.addEventListener('click', close); over.append(b); } return; }
    if(over !== mineOver) return; over.querySelector('.ffm-wait').hidden = true;
    ui = FotFrames.mount(box, {app: true, tr: T, scroller: over, photos: {cat: photo()}, storage: store, open: sel.value.startsWith('fx:') ? sel.value.slice(3) : '',
      icons: new URL('assets/tabler-thermal.json', document.baseURI).href, onClose: close, onDelete: id => { if(sel.value === 'fx:' + id) choose('none'); },
      onUse: ({id}) => { close(); choose('fx:' + id); }});
  }
  /* Escape closes, ⌘Z undoes inside the maker and not in the app behind it */
  window.addEventListener('keydown', e => { if(!over) return; if(e.key === 'Escape'){ e.stopImmediatePropagation(); e.preventDefault(); close(); } else if((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z'){ e.stopImmediatePropagation(); if(ui) ui.keys(e); } }, true);
  $('btnFrameMaker').addEventListener('click', open); menu();
  window.frameMaker = {open, close, load, ready, menu};
}
