/* 7. 💌 Postcard: front (photo + greeting) and back (message, address, stamp) */
defineGen({id: 'postcard', icon: '💌', name: 'Postcard', desc: 'Front and back of a postcard', photo: true,
  controls: [{k: 'side', t: 'select', l: 'Side', o: [['front', 'Front: photo + greeting'], ['back', 'Back: message + address'], ['both', 'Both, one after the other']], v: 'front'}, {k: 'place', t: 'text', l: 'Greetings from…', v: 'Montréal', max: 24}, {k: 'msg', t: 'area', l: 'Message (optional, else lines to write)', ph: 'Thinking of you…'}],
  render(o, ph){ const W = 384, Hc = 560, front = () => { const c = genCv(W, Hc), x = c.getContext('2d'); genCover(x, ph, 12, 12, W - 24, Hc - 24); x.fillStyle = '#fff'; x.fillRect(12, Hc - 130, W - 24, 100); x.fillStyle = '#000';
        x.font = genFont(16); x.textAlign = 'center'; x.fillText(T_('GREETINGS FROM'), W / 2, Hc - 100); x.font = genFont(40); let s = 40; while(x.measureText((o.place || '').toUpperCase()).width > W - 50 && s > 16){ s -= 2; x.font = genFont(s); } x.fillText((o.place || '').toUpperCase(), W / 2, Hc - 54); x.lineWidth = 3; x.strokeRect(12, 12, W - 24, Hc - 24); return c; };
    const back = () => { const c = genCv(W, Hc), x = c.getContext('2d'); x.lineWidth = 2; x.strokeRect(8, 8, W - 16, Hc - 16); const sx = W - 112, sy = 22; x.setLineDash([4, 3]); x.strokeRect(sx, sy, 90, 110); x.setLineDash([]);
        if(ph) genCover(x, ph, sx + 8, sy + 8, 74, 94); x.font = genFont(10, 'normal'); x.textAlign = 'center'; x.fillText(T_('FOTITAS POST'), sx + 45, sy + 124);
        x.beginPath(); x.moveTo(20, 280); x.lineTo(W - 20, 280); x.stroke(); x.textAlign = 'left'; x.font = genFont(15, 'normal');
        if(o.msg){ genWrap(x, o.msg, 22, 40, W - 150, 20, 'left'); } else { x.setLineDash([2, 4]); for(let i = 0; i < 6; i++){ x.beginPath(); x.moveTo(22, 60 + i * 34); x.lineTo(W - 130, 60 + i * 34); x.stroke(); } x.setLineDash([]); }
        x.font = genFont(13); x.fillText(T_('TO:'), 22, 316); for(let i = 0; i < 5; i++){ x.beginPath(); x.moveTo(22, 350 + i * 40); x.lineTo(W - 22, 350 + i * 40); x.stroke(); } return c; };
    if(!ph && o.side !== 'back'){ log('Postcard: take or open a photo first.', 'warn'); return null; }
    if(o.side === 'front') return front(); if(o.side === 'back') return back();
    const a = front(), b = back(), c = genCv(W, Hc * 2 + 40), x = c.getContext('2d'); x.drawImage(a, 0, 0); x.setLineDash([6, 6]); x.beginPath(); x.moveTo(0, Hc + 20); x.lineTo(W, Hc + 20); x.stroke(); x.setLineDash([]); x.font = genFont(12); x.textAlign = 'center'; x.fillText(T_('✂ cut & glue back to back'), W / 2, Hc + 14); x.drawImage(b, 0, Hc + 40); return c; }});

