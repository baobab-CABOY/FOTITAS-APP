'use strict';
/* THE PRINT PAL (owner, 2026-12-31: "that is how the explanation can go, much tinier, just above where you should look, pointing at things and having feelings").
   One short sentence, once, right above the thing it is about. RV.tip(id, element, words, mood). The next touch anywhere puts it away, and still does what it was for: the pal is never in the way. */
{ const NS = 'http://www.w3.org/2000/svg', KEY = 'fotitasTips'; let seen = {}; try{ seen = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }catch(_){}
  const s = (t, a, ...k) => { const e = document.createElementNS(NS, t); for(const n in a) e.setAttribute(n, a[n]); e.append(...k); return e; };
  const P = (d, a) => s('path', Object.assign({d, fill: 'none', stroke: '#14206b', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, a));
  const C = (cx, cy, r, a) => s('circle', Object.assign({cx, cy, r, fill: '#14206b'}, a));
  const EYES = {happy: () => [C(22, 36, 3.2), C(37, 36, 3.2)], wow: () => [C(22, 35, 4.6), C(37, 35, 4.6), C(23.5, 33.5, 1.5, {fill: '#fff'}), C(38.5, 33.5, 1.5, {fill: '#fff'})], proud: () => [P('M18 37q4-5 8 0'), P('M33 37q4-5 8 0')], sleepy: () => [P('M18 36q4 4 8 0'), P('M33 36q4 4 8 0')], wink: () => [C(22, 36, 3.2), P('M33 36h8')], hot: () => [P('M19 33l6 3-6 3'), P('M41 33l-6 3 6 3')], sad: () => [C(22, 37, 3), C(37, 37, 3), P('M17 31l6-2M42 31l-6-2')]};
  const MOUTH = {happy: 'M24 43q5.500 6 11 0', wow: 'M29.500 42a3 3.500 0 1 0 .1 0', proud: 'M23 43q6.500 8 13 0', sleepy: 'M27 45h5', wink: 'M25 43q6 5 10-1', hot: 'M25 46q2-4 4.500 0t5 0', sad: 'M25 47q5-5 9 0'};
  RV.pal = function(mood = 'happy'){ const g = s('svg', {viewBox: '0 0 72 72', 'aria-hidden': 'true', class: 'rv-pal m-' + mood});
    g.append(P('M22 62v6M37 62v6', {'stroke-width': 4}), s('path', {d: 'M30 16L50 10A20 22 0 0 1 58 52L36 60Z', fill: '#fff', stroke: '#14206b', 'stroke-width': 3, 'stroke-linejoin': 'round'}), s('path', {d: 'M22 18Q30 4 50 5Q60 6 62 14L54 20Q48 12 34 17Z', fill: '#ff4896', stroke: '#14206b', 'stroke-width': 3, 'stroke-linejoin': 'round'}),
      C(30, 39, 22, {fill: '#fff', stroke: '#14206b', 'stroke-width': 3}), C(30, 39, 17.500, {fill: 'none', stroke: '#c9cfee', 'stroke-width': 1.5}), C(16.500, 42, 3, {fill: '#ffb3d3'}), C(43, 42, 3, {fill: '#ffb3d3'}), ...EYES[mood](), P(MOUTH[mood], mood === 'wow' ? {fill: '#14206b'} : {}), s('g', {class: 'rv-arm'}, P('M50 46q10 2 12 12', {'stroke-width': 4}), C(62, 60, 4, {fill: '#fff', stroke: '#14206b', 'stroke-width': 3})));
    if(mood === 'hot') g.append(s('path', {d: 'M8 20q-5 7 0 9t3-4z', fill: '#2846e1'})); return g; };
  let box = null, target = null, cur = '';
  const hide = () => { if(box) box.remove(); box = null; target = null; cur = ''; };
  const place = () => { if(!box || !target) return; const r = target.getBoundingClientRect(); if(!r.width || !target.isConnected || document.querySelector('.foti-ask:not([hidden])')){ box.style.visibility = 'hidden'; return; }
    const w = Math.min(innerWidth, 520), ox = (innerWidth - w) / 2, bw = Math.min(box.offsetWidth, w - 20), cx = r.left + r.width / 2, left = Math.max(ox + 10, Math.min(ox + w - bw - 10, cx - bw / 2)), below = r.top - box.offsetHeight - 10 < 4; box.classList.toggle('below', below);
    box.style.left = left + 'px'; box.style.top = (below ? r.bottom + 10 : r.top - box.offsetHeight - 10) + 'px'; box.style.setProperty('--tipx', Math.max(18, Math.min(bw - 18, cx - left)) + 'px'); box.style.visibility = ''; };
  RV.tip = function(id, el, words, mood){ if(cur === id && box) return true; if(!el || seen[id]) return false; hide(); cur = id; target = el; box = document.createElement('div'); box.setAttribute('role', 'status'); box.className = 'rv-tip'; box._t = Date.now(); box.append(RV.pal(mood), Object.assign(document.createElement('span'), {textContent: words})); document.body.append(box); place(); return true; };
  RV.tipDone = function(id){ if(!id || seen[id]){ if(cur === id) hide(); return; } seen[id] = 1; try{ localStorage.setItem(KEY, JSON.stringify(seen)); }catch(_){} if(cur === id) hide(); };
  RV.tipHide = hide; RV.tipPlace = place; RV.tipSeen = id => !!seen[id]; RV.tipsAgain = () => { seen = {}; try{ localStorage.removeItem(KEY); }catch(_){} };
  addEventListener('pointerdown', () => { if(box && Date.now() - box._t > 500) RV.tipDone(cur); }, true); addEventListener('resize', place); addEventListener('scroll', place, true);
}
