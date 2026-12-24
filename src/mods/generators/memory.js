/* 10. 🃏 Memory game: pairs of cards from symbols or your roll */
const MEM_SYM = ['☀', '☾', '★', '♥', '♣', '♠', '♦', '✿', '☂', '☕', '♫', '⚓', '✈', '☎', '✂', '⌛', '☘', '❄'];
defineGen({id: 'memory', icon: '🃏', name: 'Memory game', desc: 'Pairs to cut out: symbols or your own photos', go: '🎲 Shuffle',
  controls: [{k: 'pairs', t: 'select', l: 'Pairs', o: [['6', '6 pairs'], ['8', '8 pairs'], ['10', '10 pairs'], ['12', '12 pairs']], v: '8'}, {k: 'from', t: 'select', l: 'Pictures', o: [['sym', 'Symbols'], ['roll', 'My roll (latest pictures)']], v: 'sym'}],
  render(o){ const n = +o.pairs, cols = 4, rows = Math.ceil(n * 2 / cols), W = 384, cs = 92, H = rows * (cs + 4) + 40, c = genCv(W, H), x = c.getContext('2d');
    const rollPics = o.from === 'roll' ? historyQueue.slice(0, n).map(it => it.thumb).filter(Boolean) : []; if(o.from === 'roll' && rollPics.length < n) log('Memory: only ' + rollPics.length + ' pictures in your roll, symbols fill the rest.', 'warn');
    const items = genShuffle([...Array(n)].flatMap((_, i) => [i, i])); x.setLineDash([5, 4]); x.lineWidth = 1.5;
    items.forEach((v, k) => { const X = 4 + (k % cols) * (cs + 4), Y = 4 + Math.floor(k / cols) * (cs + 4); x.strokeRect(X, Y, cs, cs);
      if(rollPics[v]) genCover(x, rollPics[v], X + 6, Y + 6, cs - 12, cs - 12); else { x.font = '54px serif'; x.textAlign = 'center'; x.fillText(MEM_SYM[v % MEM_SYM.length], X + cs / 2, Y + cs / 2 + 19); } });
    x.setLineDash([]); x.font = genFont(12, 'normal'); x.textAlign = 'center'; x.fillText(T_('✂ cut on the dotted lines · turn them over · find the pairs'), W / 2, H - 14); return c; }});

