/* 4. 🪪 Name badges for gatherings */
defineGen({id: 'badge', icon: '🪪', name: 'Name badges', desc: '"Hello, my name is" badges for events', photo: true,
  controls: [{k: 'name', t: 'text', l: 'Name', v: 'Your name', max: 24}, {k: 'line', t: 'text', l: 'Second line', ph: 'they/them · ask me about plants', max: 40}, {k: 'style', t: 'select', l: 'Style', o: [['hello', 'HELLO my name is'], ['minimal', 'Minimal'], ['photo', 'With my photo'], ['round', 'Round sticker']], v: 'hello'},
    {k: 'emoji', t: 'text', l: 'Emoji (optional)', ph: '🌻', max: 4}],
  render(o, ph){ const W = 384, H = o.style === 'round' ? 384 : 260, c = genCv(W, H), x = c.getContext('2d'); x.textAlign = 'center';
    const nm = o.name || '…'; const fit = (t, px, maxW) => { let s = px; x.font = genFont(s); while(x.measureText(t).width > maxW && s > 14){ s -= 2; x.font = genFont(s); } return s; };
    if(o.style === 'hello'){ x.fillRect(0, 0, W, 86); x.fillStyle = '#fff'; x.font = genFont(40); x.fillText(T_('HELLO'), W / 2, 46); x.font = genFont(16); x.fillText(T_('my name is'), W / 2, 74); x.fillStyle = '#000';
      fit(nm, 60, W - 30); x.fillText(nm, W / 2, 168); x.font = genFont(16, 'normal'); x.fillText(o.line || '', W / 2, 214); x.fillRect(0, H - 22, W, 22); }
    else if(o.style === 'photo'){ const s = 150; if(ph){ genCover(x, ph, 16, (H - s) / 2, s, s); } else x.strokeRect(16, (H - s) / 2, s, s); x.textAlign = 'left'; fit(nm, 44, W - s - 50); x.fillText(nm, s + 32, H / 2); x.font = genFont(14, 'normal'); genWrap(x, o.line || '', s + 32, H / 2 + 30, W - s - 46, 18, 'left'); x.lineWidth = 4; x.strokeRect(4, 4, W - 8, H - 8); }
    else if(o.style === 'round'){ x.lineWidth = 6; x.beginPath(); x.arc(W / 2, H / 2, 180, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(W / 2, H / 2, 166, 0, 7); x.stroke(); if(o.emoji){ x.font = '64px sans-serif'; x.fillText(o.emoji, W / 2, 130); } fit(nm, 54, 280); x.fillText(nm, W / 2, 220); x.font = genFont(15, 'normal'); genWrap(x, o.line || '', W / 2, 260, 250, 18); }
    else { x.lineWidth = 3; x.strokeRect(8, 8, W - 16, H - 16); fit(nm, 64, W - 40); x.fillText(nm, W / 2, 140); x.font = genFont(16, 'normal'); x.fillText(o.line || '', W / 2, 190); }
    if(o.emoji && o.style !== 'round'){ x.font = '44px sans-serif'; x.textAlign = 'right'; x.fillText(o.emoji, W - 20, H - 34); }
    return c; }});

