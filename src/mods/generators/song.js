/* 8. 🎵 Song card: "now playing" style card for a song you love (generic design, no brand) */
defineGen({id: 'song', icon: '🎵', name: 'Song card', desc: 'A “now playing” card for a song you love', photo: true,
  controls: [{k: 'title', t: 'text', l: 'Song', v: 'Our song', max: 40}, {k: 'artist', t: 'text', l: 'Artist', v: 'Someone we love', max: 40}, {k: 'pos', t: 'range', l: 'Where in the song', min: 0, max: 100, v: 38}, {k: 'len', t: 'text', l: 'Length (m:ss)', v: '3:24', max: 5}, {k: 'heart', t: 'check', l: '♥ liked', v: true}, {k: 'code', t: 'check', l: 'Sound-wave strip', v: true}],
  render(o, ph){ const W = 384, H = 384 + 210 + (o.code ? 60 : 0), c = genCv(W, H), x = c.getContext('2d'); const S = W - 48; if(ph) genCover(x, ph, 24, 24, S, S); else { x.lineWidth = 2; x.strokeRect(24, 24, S, S); genSymbol(x, 'self', W / 2, 24 + S / 2, 60); }
    let y = 24 + S + 34; x.textAlign = 'left'; x.font = genFont(22); x.fillText(T_(o.title || ''), 24, y, W - 90); x.font = genFont(16, 'normal'); x.fillText(T_(o.artist || ''), 24, y + 26, W - 90);
    if(o.heart){ const hx = W - 44, hy = y - 6; x.beginPath(); x.moveTo(hx, hy + 8); x.bezierCurveTo(hx - 16, hy - 6, hx - 6, hy - 18, hx, hy - 6); x.bezierCurveTo(hx + 6, hy - 18, hx + 16, hy - 6, hx, hy + 8); x.fill(); }
    y += 52; const [mm, ss] = String(o.len || '3:00').split(':').map(Number), tot = (mm || 0) * 60 + (ss || 0), cur = Math.round(tot * o.pos / 100), f = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    x.lineWidth = 4; x.lineCap = 'round'; x.strokeStyle = '#bbb'; x.beginPath(); x.moveTo(24, y); x.lineTo(W - 24, y); x.stroke(); x.strokeStyle = '#000'; x.beginPath(); x.moveTo(24, y); x.lineTo(24 + (W - 48) * o.pos / 100, y); x.stroke(); x.beginPath(); x.arc(24 + (W - 48) * o.pos / 100, y, 7, 0, 7); x.fill();
    x.font = genFont(12, 'normal'); x.fillText(f(cur), 24, y + 22); x.textAlign = 'right'; x.fillText('-' + f(Math.max(0, tot - cur)), W - 24, y + 22);
    y += 62; const cx = W / 2; x.beginPath(); x.arc(cx, y, 26, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(cx - 9, y - 11, 6, 22); x.fillRect(cx + 3, y - 11, 6, 22); x.fillStyle = '#000';
    const tri = (X, dir) => { x.beginPath(); x.moveTo(X, y - 11); x.lineTo(X + dir * 16, y); x.lineTo(X, y + 11); x.fill(); x.fillRect(X + dir * 16 - (dir > 0 ? 0 : 4), y - 11, 4, 22); }; tri(cx - 90, -1); tri(cx + 90, 1);
    if(o.code){ y += 50; const r = genRnd([...(o.title + o.artist)].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 2147483646 + 1); for(let i = 0; i < 48; i++){ const h = 6 + r() * 34; x.fillRect(32 + i * 6.6, y + 20 - h / 2, 4, h); } }
    return c; }});

