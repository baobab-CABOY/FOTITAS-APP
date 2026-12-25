'use strict';
/* INSIDE AN OPEN MOD: the same few tabs, in the same order, for every mod (owner, 2026-12-24: "coherent UI and flow").
   A mod lists its controls per tab in mod.js:   tabs: {Photos: 'btnA fileList', Style: 'mode ~chips', Adjust: '=Picture A sizeA turnA'}
     name    the control with that id, together with its label          ^name   the whole row the control sits in
     ~name   the first element with that class                          =Some_text   a small title
   The controls are moved, never copied: ids and listeners stay. What a mod forgets to list lands in More, so nothing can get lost (tests/t35.js checks). Loaded last. */
const PANEL_TABS = ['Start', 'Photos', 'Pages', 'Text', 'Paint', 'Edit', 'Style', 'Subject', 'Background', 'Adjust', 'Where', 'Finish', 'More'];
function modPanel(m){
  const card = $(m.card), body = card && card.querySelector(':scope > .tab-body'); if(!body || body.querySelector('.mk-tabs')) return;
  body.classList.add('mk'); if(!m.tabs) return;
  const root = m.root ? body.querySelector(m.root) : body, el = (t, c, x) => { const e = document.createElement(t); if(c) e.className = c; if(x) e.textContent = x; return e; };
  const only = p => p.querySelectorAll('input, select, textarea, button').length === 1, row = e => { const l = e.closest('label'); if(l && root.contains(l)) return l; const p = e.parentElement; return p && p !== root && root.contains(p) && !/^(mk-|BODY)/.test(p.className) && only(p) && p.children.length > 1 ? p : e; }, pages = [], bar = el('div', 'mk-tabs'); bar.setAttribute('role', 'tablist');
  const show = i => { pages.forEach((p, k) => { p.box.hidden = k !== i; p.tab.classList.toggle('active', k === i); p.tab.setAttribute('aria-selected', String(k === i)); }); body.scrollTop = 0; };
  const add = name => { const box = el('div', 'mk-page'), tab = el('button', '', name), i = pages.length; tab.type = 'button'; tab.dataset.tab = name; tab.setAttribute('role', 'tab'); tab.addEventListener('click', () => show(i)); bar.append(tab); pages.push({box, tab, name}); return box; };
  const put = (box, e) => { const small = e.matches('label.sl, label.chk, label.cute-sw, label.sl *') && !e.querySelector('textarea'), g = box.lastElementChild; if(!small){ box.append(e); return; } if(g && g.classList.contains('mk-grid')) g.append(e); else { const n = el('div', 'mk-grid'); n.append(e); box.append(n); } };
  const missing = [];
  Object.entries(m.tabs).forEach(([name, list]) => { const box = add(name);
    list.trim().split(/\s+/).forEach(k => { if(k[0] === '='){ box.append(el('p', 'label', k.slice(1).replace(/_/g, ' '))); return; }
      const e = k[0] === '~' ? root.querySelector('.' + k.slice(1)) : $(k.replace('^', '')); if(!e || !root.contains(e)){ missing.push(k); return; }
      put(box, k[0] === '^' ? e.parentElement : k[0] === '~' ? e : row(e)); }); });
  const stay = (m.stay || '').split(' ');
  /* what is left: controls go to More; loose words and file pickers stay, out of sight */
  const rest = el('div', 'mk-rest'), help = body.querySelector(':scope > .qhelp'); rest.hidden = true;
  const left = [...root.children].filter(e => e !== help), forgotten = [];
  left.forEach(e => { rest.append(e); }); rest.querySelectorAll('input, select, textarea, button').forEach(e => { if(e.type === 'file' || e.closest('.own-zoom, [data-stay]') || stay.some(id => id && (e.id === id || e.closest('#' + id)))) return; forgotten.push(e); });
  if(forgotten.length){ let more = pages.find(p => p.name === 'More'); const box = more ? more.box : add('More'); forgotten.forEach(e => put(box, row(e))); }
  root.append(bar, ...pages.map(p => p.box), rest); if(help) bar.prepend(help);
  m.panel = {pages, show, missing, forgotten: forgotten.map(e => e.id || e.textContent.trim().slice(0, 20))}; show(0); if(pages.length < 2) bar.classList.add('one'); }
/* open the tab that holds a control (search, tour, "take me there") */
function modReveal(e){ const p = e && e.closest && e.closest('.mk-page'), c = p && p.closest('.tab-card'), m = c && MODHOST.card[c.id]; if(m && m.panel) m.panel.show(m.panel.pages.findIndex(x => x.box === p)); }
MODHOST.all.forEach(m => { try{ modPanel(m); }catch(e){ log(m.name + ' panel: ' + (e && e.message || e), 'err'); } });
{ const s = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function(){ if(this.closest && this.closest('.mk-page[hidden]')) modReveal(this); return s ? s.apply(this, arguments) : undefined; }; }
/* opened, looked, nothing done, closed: such a mod goes OFF by itself (idle() in mod.js). With something done, closing never switches a mod off. */
MODHOST.all.forEach(m => { const t = m.idle && $(m.card) && $(m.card).querySelector(':scope > .tab-toggle'); if(t) t.addEventListener('click', () => setTimeout(() => { if(!$(m.card).classList.contains('open') && m.on && m.on() && m.idle()){ modOff(m.card); if(m.steps) STK.drop(m.id); modSwSync(); } }, 80)); });
/* Look: Auto sits beside Adjust, always in sight (owner, 2026-12-25) */
{ const t = document.querySelector('#tabLookCard .mk-tabs [data-tab=Adjust]'); if(t) t.after($('lkAuto')); }
