/* 2. 📔 Journal card: date, mood, a prompt, lines, three good things */
const JOURNAL_PROMPTS = ['What made me smile today?', 'What do I need right now?', 'One thing I let go of today', 'Where did I feel calm today?', 'Who helped me, even a little?', 'What am I proud of this week?', 'What would I tell a friend in my place?', 'Something I noticed for the first time', 'What gave me energy? What took it?', 'A small thing I can do tomorrow', 'What does my body feel like right now?', 'A sound, a smell, a colour from today'];
defineGen({id: 'journal', icon: '📔', name: 'Journal card', desc: 'Date, mood, a prompt, lines to write on', photo: true,
  controls: [{k: 'mood', t: 'range', l: 'Mood (1 low · 5 great)', min: 0, max: 5, v: 0}, {k: 'prompt', t: 'select', l: 'Prompt', o: [['rand', '🎲 Surprise me'], ...JOURNAL_PROMPTS.map((p, i) => [String(i), p]), ['own', 'My own (below)']], v: 'rand'},
    {k: 'own', t: 'text', l: 'My own prompt', ph: 'Write your question', max: 80}, {k: 'lines', t: 'range', l: 'Lines to write on', min: 0, max: 14, v: 6}, {k: 'good', t: 'check', l: 'Three good things', v: true}, {k: 'pic', t: 'check', l: 'Photo on top', v: true}],
  render(o, ph){ const W = 384, ph0 = o.pic && ph ? 220 : 0, H = 90 + ph0 + 70 + 56 + o.lines * 30 + (o.good ? 120 : 0) + 20, c = genCv(W, H), x = c.getContext('2d'); let y = 16;
    const d = new Date(); x.font = genFont(22); x.textAlign = 'left'; x.fillText(d.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}), 14, y + 20); y += 34;
    x.lineWidth = 2; x.beginPath(); x.moveTo(14, y); x.lineTo(W - 14, y); x.stroke(); y += 12;
    if(ph0){ genCover(x, ph, 14, y, W - 28, ph0 - 10); x.strokeRect(14, y, W - 28, ph0 - 10); y += ph0; }
    x.font = genFont(14); x.textAlign = 'left'; x.fillText(T_('MOOD'), 14, y + 30);
    for(let i = 1; i <= 5; i++){ const cx = 90 + (i - 1) * 60, cy = y + 24, r = 20; x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, r, 0, 7); if(o.mood === i){ x.fill(); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; } x.stroke();
      x.beginPath(); x.arc(cx - 7, cy - 5, 2.5, 0, 7); x.arc(cx + 7, cy - 5, 2.5, 0, 7); x.fill(); const cur = (i - 3) * 4; x.beginPath(); x.moveTo(cx - 9, cy + 8 - cur / 2); x.quadraticCurveTo(cx, cy + 8 + cur, cx + 9, cy + 8 - cur / 2); x.stroke(); x.strokeStyle = '#000'; x.fillStyle = '#000'; }
    y += 66; const pr = o.prompt === 'own' ? (o.own || '…') : o.prompt === 'rand' ? JOURNAL_PROMPTS[Math.floor(Math.random() * JOURNAL_PROMPTS.length)] : JOURNAL_PROMPTS[+o.prompt];
    x.font = genFont(18); const n = genWrap(x, T_(pr), W / 2, y + 12, W - 40, 22); y += n * 22 + 14;
    x.lineWidth = 1; x.setLineDash([2, 4]); for(let i = 0; i < o.lines; i++){ y += 30; x.beginPath(); x.moveTo(14, y); x.lineTo(W - 14, y); x.stroke(); } x.setLineDash([]);
    if(o.good){ y += 26; x.font = genFont(15); x.textAlign = 'left'; x.fillText(T_('THREE GOOD THINGS'), 14, y); for(let i = 1; i <= 3; i++){ y += 30; x.fillText(i + '.', 14, y); x.setLineDash([2, 4]); x.beginPath(); x.moveTo(40, y + 2); x.lineTo(W - 14, y + 2); x.stroke(); x.setLineDash([]); } }
    return c; }});

