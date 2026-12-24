/* 6. 📅 Calendar with a photo */
defineGen({id: 'calendar', icon: '📅', name: 'Calendar', desc: 'A month with your photo', photo: true,
  controls: [{k: 'month', t: 'select', l: 'Month', o: [['0', 'This month'], ['1', 'Next month'], ['2', 'In 2 months'], ['-1', 'Last month']], v: '0'}, {k: 'mon', t: 'check', l: 'Week starts on Monday', v: true}, {k: 'today', t: 'check', l: 'Circle today', v: true}, {k: 'pic', t: 'check', l: 'Photo on top', v: true}, {k: 'note', t: 'text', l: 'Note at the bottom', ph: 'Mum’s birthday on the 14th', max: 50}],
  render(o, ph){ const now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth() + (+o.month), 1), days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), first = (d0.getDay() + (o.mon ? 6 : 0)) % 7, rows = Math.ceil((first + days) / 7);
    const W = 384, pH = o.pic && ph ? 240 : 0, cw = (W - 16) / 7, ch = 40, H = pH + 74 + 26 + rows * ch + (o.note ? 40 : 14), c = genCv(W, H), x = c.getContext('2d'); let y = 0;
    if(pH){ genCover(x, ph, 0, 0, W, pH); y = pH; }
    x.font = genFont(30); x.textAlign = 'center'; x.fillText(d0.toLocaleDateString(LOC(), {month: 'long', year: 'numeric'}).toUpperCase(), W / 2, y + 48); y += 70;
    const names = [...Array(7)].map((_, i) => new Date(2024, 0, (o.mon ? 1 : 7) + i).toLocaleDateString(LOC(), {weekday: 'narrow'})); x.font = genFont(14); names.forEach((t, i) => x.fillText(t, 8 + cw * i + cw / 2, y + 14)); y += 26;
    x.lineWidth = 1; for(let dd = 1; dd <= days; dd++){ const p = first + dd - 1, X = 8 + (p % 7) * cw, Y = y + Math.floor(p / 7) * ch; x.strokeRect(X, Y, cw, ch); x.font = genFont(15); x.textAlign = 'left'; x.fillText(String(dd), X + 5, Y + 17);
      if(o.today && dd === now.getDate() && d0.getMonth() === now.getMonth() && d0.getFullYear() === now.getFullYear()){ x.lineWidth = 3; x.beginPath(); x.arc(X + cw / 2, Y + ch / 2, ch / 2 - 3, 0, 7); x.stroke(); x.lineWidth = 1; } }
    if(o.note){ x.font = genFont(14, 'normal'); x.textAlign = 'center'; x.fillText(o.note, W / 2, H - 14); } return c; }});

