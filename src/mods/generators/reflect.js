/* 3. 🔮 Reflection cards: draw a card, a gentle question (own wording), a symbol */
const REFLECT = {self: ['What do I need to hear today?', 'Which part of me wants more space?', 'What am I carrying that is not mine?', 'When did I last feel like myself?', 'What would rest look like today?', 'What am I ready to begin?', 'What story about me is no longer true?', 'Where in my body do I feel this?'],
  courage: ['What would I do if I were a little braver?', 'Which small step can I take today?', 'What am I avoiding, and why?', 'Who can I ask for help?', 'What fear is trying to protect me?', 'What did I survive that I forget to honour?', 'What would I say if no one judged me?', 'Where can I say no?'],
  connect: ['Who do I miss? What would I tell them?', 'Who made my week better?', 'What do I want to give today?', 'Who sees me as I am?', 'What could I share with someone today?', 'Where do I belong?', 'Who would I like to thank?', 'What do I want my friends to know?'],
  gratitude: ['A tiny thing I love about today', 'Something my body did for me', 'A place that held me', 'A gift I did not notice at first', 'A sound I love', 'Someone who taught me something', 'A mistake that helped me', 'A colour that makes me happy']};
const REFLECT_NAMES = {self: 'SELF', courage: 'COURAGE', connect: 'CONNECTION', gratitude: 'GRATITUDE'};
function genSymbol(x, kind, cx, cy, r){ x.lineWidth = 3; x.beginPath();
  if(kind === 'self'){ x.arc(cx, cy, r, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, r * .45, 0, 7); x.fill(); for(let i = 0; i < 12; i++){ const a = i * Math.PI / 6; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 1.15, cy + Math.sin(a) * r * 1.15); x.lineTo(cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r * 1.4); x.stroke(); } }
  else if(kind === 'courage'){ x.moveTo(cx, cy - r * 1.3); x.lineTo(cx + r * .9, cy + r * .9); x.lineTo(cx - r * .9, cy + r * .9); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(cx, cy - r * .3); x.lineTo(cx + r * .4, cy + r * .5); x.lineTo(cx - r * .4, cy + r * .5); x.closePath(); x.fill(); }
  else if(kind === 'connect'){ x.arc(cx - r * .45, cy, r * .8, 0, 7); x.stroke(); x.beginPath(); x.arc(cx + r * .45, cy, r * .8, 0, 7); x.stroke(); }
  else { x.arc(cx, cy + r * .2, r, Math.PI, 0); x.stroke(); for(let i = 0; i < 7; i++){ const a = Math.PI + i * Math.PI / 6; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 1.2, cy + r * .2 + Math.sin(a) * r * 1.2); x.lineTo(cx + Math.cos(a) * r * 1.5, cy + r * .2 + Math.sin(a) * r * 1.5); x.stroke(); } x.beginPath(); x.moveTo(cx - r * 1.6, cy + r * .2); x.lineTo(cx + r * 1.6, cy + r * .2); x.stroke(); } }
defineGen({id: 'reflect', icon: '🔮', name: 'Reflection cards', desc: 'Draw a card: a gentle question to sit with', photo: true, go: '🃏 Draw a card',
  hint: 'A card with one question to think about, write about, or share in a circle. Not a fortune: just a prompt.',
  controls: [{k: 'deck', t: 'select', l: 'Deck', o: [['all', 'All decks'], ['self', 'Self'], ['courage', 'Courage'], ['connect', 'Connection'], ['gratitude', 'Gratitude']], v: 'all'}, {k: 'pic', t: 'check', l: 'Use my photo as the card art', v: false}],
  render(o, ph){ const decks = o.deck === 'all' ? Object.keys(REFLECT) : [o.deck], dk = decks[Math.floor(Math.random() * decks.length)], q = REFLECT[dk][Math.floor(Math.random() * REFLECT[dk].length)];
    const W = 384, H = 560, c = genCv(W, H), x = c.getContext('2d'); x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20); x.lineWidth = 1.5; x.strokeRect(20, 20, W - 40, H - 40);
    [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 8, 0, 7); x.fill(); });
    x.font = genFont(16); x.textAlign = 'center'; x.fillText('✦ ' + T_(REFLECT_NAMES[dk]) + ' ✦', W / 2, 54);
    if(o.pic && ph){ genCover(x, ph, 50, 76, W - 100, 230); x.strokeRect(50, 76, W - 100, 230); } else genSymbol(x, dk, W / 2, 190, 62);
    x.font = genFont(24); genWrap(x, T_(q), W / 2, 360, W - 70, 30); x.font = genFont(11, 'normal'); x.fillText(T_('FOTITAS · reflection card'), W / 2, H - 34); return c; }});

