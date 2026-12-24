'use strict';
/* THE MOD HOST: everything that is the same for all mods, written once (docs/MODS.md, plan: docs/ROADMAP.md stage 5).
   A mod = one folder src/mods/<id>/ with mod.js (this file's defineMod: who it is, its card, how it switches off) and its code.
   Loaded first, before the mods and before legacy/: defineMod only stores the mod and puts its card on the page. Nothing of the mod runs yet.
   The host never names a mod. It does: the list for the Mod Store, ON test, OFF, Reset, help, and the tabs inside an open mod (src/core/mods/panel.js). */
const MODHOST = {all: [], card: Object.create(null)};
const MOD_FAMILIES = ['look', 'make', 'transform', 'shape', 'experience', 'root', 'diy', 'store'];
/* {id, card, icon, name, desc, family, panel, on?, off?, idle?, reset?, hd?, hdLive?, tabs?, help?, sizes, beta?, ownPicture?, home?, root?, stay?}: every field is explained in docs/MODS.md §2 */
function defineMod(d){
  if(!/^[a-z][a-z0-9-]*$/.test(d.id || '') || !/^tab\w+Card$/.test(d.card || '')) throw new Error('defineMod: bad id or card: ' + d.id);
  if(MODHOST.card[d.card] || MODHOST.all.some(m => m.id === d.id)) throw new Error('defineMod: twice: ' + d.id);
  if(!MOD_FAMILIES.includes(d.family)) throw new Error('defineMod: ' + d.id + ' has no family');
  const grid = document.getElementById(d.home || 'tabGrid'); if(grid) grid.insertAdjacentHTML('beforeend', d.panel);   /* our own markup, from this repo, never a person's */
  const m = Object.assign({sizes: ['sd'], ownPicture: true}, d); delete m.panel; MODHOST.all.push(m); MODHOST.card[m.card] = m; return m; }
/* what the Mod Store, the tiles and the help window read */
const modList = () => MODHOST.all.filter(m => m.family !== 'look' && m.family !== 'store').map(m => ({id: m.card, icon: m.icon, name: m.name, desc: m.desc, cat: m.family, ...(m.beta ? {beta: true} : {})}));
const modOnMap = () => { const o = {}; MODHOST.all.forEach(m => { if(m.on) o[m.card] = m.on; }); return o; };
const modHelp = () => { const o = {}; MODHOST.all.forEach(m => { if(m.help) o[m.card] = m.help(); }); return o; };

/* OFF, the same for every mod: 1. the mod undoes what only it knows (its off()); 2. its picture leaves, the one from before comes back; 3. the card closes. Closing is not OFF. */
function modOff(cardId){
  const c = $(cardId), m = MODHOST.card[cardId] || {};
  if(m.off && m.off() === 'done') return;   /* 'done' = the mod did everything itself, or the person said no */
  if(src && src.mod && m.ownPicture !== false) modPictureBack();
  if(src) draw(); else { last = null; try{ schedule(); }catch(_){} }
  if(c && c.classList.contains('open')){ const t = c.querySelector(':scope > .tab-toggle'); if(t) t.click(); }
  modSwSync(); log((c ? c.querySelector('.chev .tn').textContent.trim() : 'Mod') + ' off', 'ok'); }
/* the picture from before a mod: the last plain photo, or what the mod started from; a drawn picture (banner, receipt…) has none and leaves an empty stage */
const MOD_DRAWN = /^(banner|useful|label|fonts|optic|receipt|haiku|story)$|^gen:|^umod:/;
function modPictureBack(){
  const back = (lastPlainSrc && !lastPlainSrc.mod) ? lastPlainSrc : (modBase.get(src) || null), drawn = MOD_DRAWN.test(String(src.mod)); if(src.mod === 'banner') sidewaysBanner = false;
  if(back) src = back; else if(drawn) src = null;
  else { const keep = last && last.canvas ? last.canvas : (src.el || null); src = keep ? {el: keep, w: keep.width, h: keep.height} : null; if(src) log('Kept the picture as it was (no earlier photo to go back to).', 'ok'); }
  if(src) src.keepView = true; }
/* Reset and every start of the app: every mod forgets its work. A broken mod never stops the others. */
function modResetAll(){ window.fotQuiet = Math.max(window.fotQuiet || 0, Date.now() + 400); MODHOST.all.forEach(m => { if(m.reset) try{ m.reset(); }catch(e){ log(m.name + ': ' + (e && e.message || e), 'err'); } }); }
