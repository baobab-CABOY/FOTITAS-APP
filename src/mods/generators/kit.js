/* ===================== V1.8.1 BETA: 10 new mods + 🧪 Shader Lab (from the critical review, docs/CRITICAL-REVIEW.md) =====================
   One small builder: each mod = controls + render(options, photo) → canvas, sent to the stage as src.mod = 'gen:<id>'.
   Everything is drawn at the printer's 384 dots, so what you see is what prints. */
const GEN = {};
const T_ = s => (window.__i18n ? window.__i18n.tr(s) : s), LOC = () => (window.__i18n ? window.__i18n.lang : 'en');   /* canvas text follows the app language */
const genFont = (px, w) => (typeof FONT_GLOBAL !== 'undefined' && FONT_GLOBAL && LBL_FONTS[FONT_GLOBAL]) ? LBL_FONTS[FONT_GLOBAL].replace('{s}', px) : (w || 'bold') + ' ' + px + 'px "Space Mono", ui-monospace, monospace';
const genCv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; x.strokeStyle = '#000'; return c; };
function genPhoto(){ try{ if(src && !src.mod && src.el) return __beta.current(); }catch(_){} return lastPlainSrc && lastPlainSrc.el ? lastPlainSrc.el : null; }
function genCover(x, img, dx, dy, dw, dh){ if(!img) return false; const s = Math.max(dw / img.width, dh / img.height), sw = dw / s, sh = dh / s; x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, dx, dy, dw, dh); return true; }
function genWrap(x, text, cx, y, maxW, lh, align){ const words = String(text).split(/\s+/), lines = []; let cur = '';
  words.forEach(wd => { const t = cur ? cur + ' ' + wd : wd; if(x.measureText(t).width > maxW && cur){ lines.push(cur); cur = wd; } else cur = t; }); if(cur) lines.push(cur);
  x.textAlign = align || 'center'; lines.forEach((l, i) => x.fillText(l, cx, y + i * lh)); return lines.length; }
const genRnd = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function genShuffle(a, r){ a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor((r ? r() : Math.random()) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function defineGen(def){
  GEN[def.id] = def; const cardId = 'tab' + def.id[0].toUpperCase() + def.id.slice(1) + 'GenCard';
  const card = document.createElement('div'); card.className = 'card tab-card'; card.id = cardId;
  card.innerHTML = '<button type="button" class="tab-toggle" data-target="' + cardId + 'Body"><span class="chev">' + def.icon + ' ' + def.name + '</span></button><div class="tab-body" id="' + cardId + 'Body" hidden><p class="bhint"></p><div class="gen-ctl"></div><div class="row gen-btns"></div></div>';
  card.querySelector('.bhint').textContent = def.hint || def.desc;
  const box = card.querySelector('.gen-ctl');
  (def.controls || []).forEach(c => { const id = 'g_' + def.id + '_' + c.k; let el;
    if(c.t === 'select'){ el = document.createElement('label'); el.className = 'sl'; el.innerHTML = '<span></span><select id="' + id + '"></select>'; c.o.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; el.querySelector('select').appendChild(o); }); el.querySelector('select').value = c.v; }
    else if(c.t === 'range'){ el = document.createElement('label'); el.className = 'sl'; el.innerHTML = '<span></span> <b></b><input type="range" id="' + id + '">'; const i = el.querySelector('input'); i.min = c.min; i.max = c.max; i.step = c.step || 1; i.value = c.v; el.querySelector('b').textContent = c.v; i.addEventListener('input', () => el.querySelector('b').textContent = i.value); }
    else if(c.t === 'check'){ el = document.createElement('label'); el.className = 'chk'; el.innerHTML = '<input type="checkbox" id="' + id + '"> <span></span>'; el.querySelector('input').checked = !!c.v; }
    else if(c.t === 'area'){ el = document.createElement('label'); el.className = 'sl'; el.innerHTML = '<span></span><textarea id="' + id + '" rows="3"></textarea>'; el.querySelector('textarea').value = c.v || ''; el.querySelector('textarea').placeholder = c.ph || ''; }
    else { el = document.createElement('label'); el.className = 'sl'; el.innerHTML = '<span></span><input id="' + id + '">'; el.querySelector('input').value = c.v || ''; el.querySelector('input').placeholder = c.ph || ''; el.querySelector('input').maxLength = c.max || 60; }
    el.querySelector('span').textContent = c.l; box.appendChild(el); });
  const opts = () => { const o = {}; (def.controls || []).forEach(c => { const e = $('g_' + def.id + '_' + c.k); if(!e) return; o[c.k] = c.t === 'check' ? e.checked : c.t === 'range' ? +e.value : e.value; }); return o; };
  def.opts = opts;
  const run = (quiet) => { let c; try{ c = def.render(opts(), def.photo ? genPhoto() : null); }catch(e){ log(def.name + ': ' + errStr(e), 'err'); return; } if(!c) return;
    try{ if(stream) stopCam(); }catch(_){} sidewaysBanner = false; rot = 0; mirror = false; src = {el: c, w: c.width, h: c.height, mod: 'gen:' + def.id, bypass: !!def.bypass}; draw(); try{ updTabDots(); }catch(_){} if(!quiet){ scrollToStage(); log(def.icon + ' ' + def.name + ' (' + c.width + '×' + c.height + ')', 'ok'); } };
  def.run = run;
  const btns = card.querySelector('.gen-btns'); const go = pillBtn(def.go || '▶ Make it'); go.classList.add('cap-start'); go.addEventListener('click', () => run(false)); btns.appendChild(go);
  (def.extra || []).forEach(([t, fn]) => { const b = pillBtn(t); b.addEventListener('click', () => { fn(def); run(false); }); btns.appendChild(b); });
  let tm = 0; box.addEventListener('input', () => { if(!(src && src.mod === 'gen:' + def.id)) return; clearTimeout(tm); tm = setTimeout(() => run(true), 120); });
  box.addEventListener('change', () => { if(!(src && src.mod === 'gen:' + def.id)) return; clearTimeout(tm); tm = setTimeout(() => run(true), 60); });
  const anchor = $('tabMirrorCard'); anchor.parentNode.insertBefore(card, anchor);
  MOD_ON[cardId] = () => !!(src && src.mod === 'gen:' + def.id);
  { const tg = card.querySelector('.tab-toggle'); wireTabToggle(tg); try{ decorateTabToggle(tg); }catch(_){} }   /* V1.8.2: the cards could not be opened (wired at startup only) */
  card.querySelector('.tab-toggle').addEventListener('click', () => setTimeout(() => { if(card.classList.contains('open') && def.autorun !== false && !(src && src.mod === 'gen:' + def.id)) run(true); }, 30));
  MODS.push({id: cardId, icon: def.icon, name: def.name, desc: def.desc, cat: 'make', beta: true});
  MOD_ON[cardId] = () => !!(src && src.mod === 'gen:' + def.id);
  return def;
}

