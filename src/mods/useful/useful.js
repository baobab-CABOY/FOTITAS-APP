/* ---------------- USEFUL: Quick Note + templates (to-do, shopping, habits, week, thought of the day…) ---------------- */
const UN_THOUGHTS = ['Small steps still count.', 'Drink some water. Then begin.', 'Make it before you make it perfect.', 'Be kind to your future self.', 'One thing at a time.', 'Rest is part of the work.',
  'Today is a good day to print something.', 'Look up: the sky is free.', 'Ask a question you are scared to ask.', 'Done is a lovely word.', 'You are allowed to start again.', 'Notice three nice things today.'];
const UN_DEFAULT = {note: ['', ''], todo: ['To do', 'Call grandma\nBuy stamps\nWater the plants'], shop: ['Shopping', 'Bread\nMilk\nApples\nCoffee'], habit: ['Habits', 'Water 💧\nWalk\nRead\nSleep early'],
  week: ['This week', ''], thought: ['Thought of the day', ''], lined: ['Notes', ''], dots: ['', ''], cal: ['', ''], ticket: ['ADMIT ONE', ''], tag: ['', '']};
function unFont(px, b){ return fontCss($d('unFont').value, px, b); }
function buildUseful(){
  const tpl = $d('unTpl').value, head = $d('unHead').value.trim(), body = $d('unBody').value, emoji = $d('unEmoji').value.trim(), withDate = $d('unDate').checked, sz = +$d('unSize').value, n = +$d('unRows').value;
  const OLD = {lined: 'lined', dots: 'dots', cal: 'cal', ticket: 'ticket', tag: 'tag'};
  if(OLD[tpl]){ stkOvr = {kind: OLD[tpl], frame: $d('unFrame').value, text: head, n}; try{ return buildStickerCanvas(); } finally { stkOvr = null; } }
  const items = body.split('\n').map(s => s.trim()).filter(Boolean), pad = 16, c = document.createElement('canvas'); c.width = W; c.height = 2400;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#000'; x.strokeStyle = '#000'; x.textBaseline = 'alphabetic';
  let y = pad;
  const hs = Math.round(sz * 1.25);
  if(head || emoji){ x.font = unFont(hs, true); x.textAlign = 'left'; let tx = pad; if(emoji){ x.fillText(emoji, tx, y + hs); tx += x.measureText(emoji).width + 8; } x.fillText(head, tx, y + hs, W - tx - pad); y += hs + 10; }
  if(withDate){ x.font = unFont(Math.round(sz * .6)); x.textAlign = 'left'; x.fillText(new Date().toLocaleDateString(undefined, {weekday: 'long', day: 'numeric', month: 'long'}), pad, y + sz * .6); y += sz * .6 + 8; }
  if(head || emoji || withDate){ x.fillRect(pad, y, W - pad * 2, 3); y += 14; }
  const lh = Math.round(sz * 1.5);
  if(tpl === 'todo' || tpl === 'shop' || tpl === 'note'){
    const rows = Math.max(items.length, tpl === 'note' ? 0 : n);
    if(tpl === 'note'){ x.font = unFont(sz); x.textAlign = 'left'; body.split('\n').forEach(line => { (line ? wrapCanvasText(x, line, W - pad * 2) : ['']).forEach(l => { x.fillText(l, pad, y + sz); y += lh; }); }); if(!body.trim()) for(let i = 0; i < n; i++){ x.fillRect(pad, y + lh - 4, W - pad * 2, 1.5); y += lh; } }
    else for(let i = 0; i < rows; i++){ const b = Math.round(sz * .8); x.lineWidth = 2.5; x.strokeRect(pad + 2, y + (lh - b) / 2, b, b); x.font = unFont(sz); x.textAlign = 'left';
      if(items[i]) x.fillText(items[i], pad + b + 12, y + lh / 2 + sz * .35, W - pad * 2 - b - (tpl === 'shop' ? 60 : 14)); else x.fillRect(pad + b + 12, y + lh - 6, W - pad * 2 - b - 12, 1.5);
      if(tpl === 'shop'){ x.fillRect(W - pad - 44, y + lh - 6, 44, 1.5); } y += lh; }
  } else if(tpl === 'habit'){
    const rows = Math.max(items.length, n), days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], nameW = Math.round(W * .38), cw = Math.floor((W - pad * 2 - nameW) / 7);
    x.font = unFont(Math.round(sz * .7), true); x.textAlign = 'center'; days.forEach((d, i) => x.fillText(d, pad + nameW + cw * i + cw / 2, y + sz * .7)); y += sz * .7 + 8;
    for(let r = 0; r < rows; r++){ x.font = unFont(Math.round(sz * .8)); x.textAlign = 'left'; x.fillText(items[r] || '', pad, y + lh / 2 + sz * .3, nameW - 8); if(!items[r]) x.fillRect(pad, y + lh - 6, nameW - 10, 1.5);
      x.lineWidth = 2; for(let i = 0; i < 7; i++){ const b = Math.min(cw - 6, lh - 8); x.beginPath(); x.arc(pad + nameW + cw * i + cw / 2, y + lh / 2, b / 2, 0, Math.PI * 2); x.stroke(); } y += lh; }
  } else if(tpl === 'week'){
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], bh = Math.max(lh * 1.6, n * 10 + 40);
    days.forEach((d, i) => { x.lineWidth = 2; x.strokeRect(pad, y, W - pad * 2, bh - 6); x.font = unFont(Math.round(sz * .75), true); x.textAlign = 'left'; x.fillText(d.toUpperCase(), pad + 8, y + sz * .75 + 6);
      if(items[i]){ x.font = unFont(Math.round(sz * .7)); x.fillText(items[i], pad + 8, y + sz * .75 + 12 + sz * .7, W - pad * 2 - 16); } y += bh; });
  } else if(tpl === 'thought'){
    const t = body.trim() || UN_THOUGHTS[Math.floor(Math.random() * UN_THOUGHTS.length)], bs = Math.round(sz * 1.3); x.font = unFont(bs, true); x.textAlign = 'center';
    y += 10; x.font = unFont(bs * 2.2); x.fillText('“', W / 2, y + bs * 1.4); y += bs * 1.6; x.font = unFont(bs, true);
    wrapCanvasText(x, t, W - pad * 3).forEach(l => { x.fillText(l, W / 2, y + bs); y += bs * 1.35; }); y += 10; x.fillRect(W / 2 - 30, y, 60, 3); y += 14;
  }
  const out = document.createElement('canvas'); out.width = W; out.height = Math.max(60, Math.ceil(y + pad)); out.getContext('2d').drawImage(c, 0, 0);
  const fr = $d('unFrame').value; if(fr && fr !== 'none') try{ const o2 = document.createElement('canvas'), p2 = stkPad(fr); o2.width = W; o2.height = out.height + p2 * 2; const ox = o2.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, W, o2.height); ox.drawImage(out, p2, p2, W - p2 * 2, out.height * (W - p2 * 2) / W); stkFrame(ox, W, o2.height, fr); return o2; }catch(_){}
  return out;
}
const unApply = () => { if(!$d('tabUsefulCard') || $d('tabUsefulBody').hidden) return; toStage(buildUseful(), 'useful'); };
function unTplSet(){
  const t = $d('unTpl').value, d = UN_DEFAULT[t] || ['', ''];
  $d('unHead').value = d[0]; $d('unBody').value = d[1];
  const old = ['lined', 'dots', 'cal', 'ticket', 'tag'].includes(t);
  $d('unBodyRow').hidden = old || t === 'dots'; $d('unEmojiRow').hidden = old; $d('unDateRow').hidden = old; $d('unSizeRow').hidden = old; $d('unFontRow').hidden = false;
  $d('unBody').placeholder = t === 'thought' ? 'Your thought (empty = a surprise)' : t === 'week' ? 'One line per day (optional)' : t === 'note' ? 'Write anything…' : 'One item per line';
  $d('unRowsRow').hidden = t === 'thought' || t === 'cal' || t === 'ticket' || t === 'tag';
}
/* HD: drawn again, bigger (src/core/hd-canvas.js) */
buildUseful = hdFn(buildUseful);
