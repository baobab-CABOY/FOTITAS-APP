/* FOTITAS frames: the new frames, as data. Ids are permanent. Each is made only of the building blocks, so all of them can be changed in the maker. */
(function (F) {
  'use strict';
  const L = []; let fam = '';
  const add = (id, name, f) => L.push(Object.assign({ id, name, family: fam }, f));
  const C = (shape, edge, amt, size, seed, inset) => ({ shape: shape || 'auto', edge: edge || 'clean', amt: amt === undefined ? 40 : amt, size: size === undefined ? 40 : size, seed: seed || 1, inset: inset || 0 });
  const l = (id, w, off, times, on) => ({ id, w, off: off || 0, times: times || 1, on: on || 'cut' });
  const b = (ids, size, gap, o) => Object.assign({ ids: ids.split(' '), size, gap: gap === undefined ? 15 : gap }, o);
  const s = (id, x, y, z, r, flip) => ({ id, x, y, s: z, r: r || 0, flip: !!flip });
  const co = (id, size, inn, which, on) => ({ id, size, in: inn === undefined ? 1 : inn, which: which || 'all', on: on || 'paper' });
  const sc = (ids, n, size, where, seed) => ({ ids: ids.split(' '), n, size, where: where || 'edge', seed: seed || 1 });
  const t = (t, font, size, pos, style) => ({ t, font: font || 'type', size: size || 7, pos: pos || 'bottom', style: style || 'plain' });
  const p = (id, scale, flip) => ({ id, scale: scale || 100, flip: !!flip });

  fam = 'From the studio';
  /* the drawings of the FOTITAS studio. The loved ones first. "private" ones (Krea) are missing when their file is left out */
  const T = (id, name, o) => add('studio-' + id, name, Object.assign({ art: { id: 'st-' + id } }, o));
  T('f1', 'Sleepy cats'); T('f2', 'Jungle at night'); T('f3', 'Open wide'); T('f4', 'Tarot arch'); T('f6', 'Octopus'); T('f8', 'Doodle creatures'); T('f9', 'Montréal staircases'); T('f10', 'Skeleton and roses'); T('f11', 'Waves and clouds'); T('f13', 'Punk collage'); T('leo4', 'Whale'); T('leo15', 'Mushroom circle'); T('leo14', 'Moths and moons'); T('leo5', 'Raccoon theatre'); T('leo1', 'Dragon border'); T('f5', 'Op art'); T('f7', 'Cat on the TV'); T('f12', 'Big friendly monster'); T('f14', 'Astronaut');
  add('studio-jungle-over', 'Jungle, over the photo', { fit: 'above', art: { id: 'st-f2' } }); add('studio-wires-over', 'Whale, over the photo', { fit: 'above', art: { id: 'st-leo4' } });

  fam = 'Living edges';
  const lv = (id, size, o) => Object.assign({ id, size }, o), Y = (id, name, o) => add('living-' + id, name, Object.assign({ pad: 'auto', cut: C('rect') }, o));
  Y('monsters', 'Monster crowd', { living: [lv('monsters', 19, { over: 30, seed: 4 })] }); Y('peekcats', 'Cats at the window', { living: [lv('peekcats', 23, { sides: 'b', over: 35, seed: 3 })], lines: [l('solid', 1)] }); Y('teeth', 'Monster mouth', { living: [lv('teeth', 21, { over: 40 })] }); Y('tentacles', 'Something in the water', { cut: C('oval'), living: [lv('tentacles', 27, { over: 45, seed: 8 })], lines: [l('double', 1.4, .8)] }); Y('swirls', 'Cloud temple', { living: [lv('swirlclouds', 17, { over: 35, seed: 2 })] }); Y('storm', 'Storm at sea', { living: [lv('waves', 24, { sides: 'b', over: 40 }), lv('swirlclouds', 17, { sides: 't', over: 35 })], lines: [l('solid', .8)] }); Y('jungle', 'Deep jungle', { living: [lv('jungle', 22, { over: 40, amt: 65, seed: 5 })] }); Y('meadow', 'Lying in flowers', { living: [lv('meadow', 28, { sides: 'b', over: 55, amt: 70 })], cut: C('round'), lines: [l('solid', .8)] }); Y('mushrooms', 'Mushroom village', { living: [lv('mushrooms', 26, { sides: 'b', over: 40, amt: 60, seed: 6 })], cut: C('arch'), lines: [l('ink', 1.2, .4)] }); Y('melt', 'Melting checkers', { pad: 17, cut: C('rect', 'wave', 60, 95), living: [lv('melt', 17)], lines: [l('white', 2, .8), l('solid', 1, 1.8)] }); Y('fur', 'Inside a yeti', { living: [lv('fur', 17, { over: 45, amt: 60 })] }); Y('eyes', 'Eyes in the dark', { living: [lv('eyes', 19, { over: 35, amt: 60, seed: 3 })] }); Y('crystals', 'Crystal cave', { living: [lv('crystals', 20, { over: 40, seed: 2 })] }); Y('flames', 'On fire', { living: [lv('flames', 27, { sides: 'b', over: 55 })], lines: [l('solid', 1)] }); Y('drips', 'Fresh paint', { living: [lv('drips', 19, { over: 50, seed: 4 })] }); Y('branches', 'Winter branches', { cut: C('circle'), pad: 13, living: [lv('branches', 26, { amt: 60, seed: 2 })], lines: [l('double', 1, .8)] }); Y('city', 'Night city', { living: [lv('city', 25, { sides: 'b', over: 35, amt: 60 })], lines: [l('solid', 1)], corners: [co('g:crescent-moon', 15, 2, 'tr')] }); Y('ghosts', 'Ghost crowd', { living: [lv('ghosts', 20, { over: 35, seed: 5 })] }); Y('roses', 'Tattoo roses', { living: [lv('roses', 19, { over: 30, amt: 60, seed: 3 })], lines: [l('solid', 1)] }); Y('icing', 'Birthday icing', { living: [lv('icing', 18, { over: 40, amt: 60 }), lv('candles', 20, { sides: 't', over: 20, amt: 60 })] }); Y('glass', 'Stained glass', { pad: 17, cut: C('gothic'), living: [lv('glass', 19, { amt: 50, seed: 4 })], lines: [l('white', 1.6, .8), l('solid', 1.4, 2)] }); Y('curtain', 'Red curtain', { pad: [14, 12, 5, 12], living: [lv('curtain', 26)], lines: [] }); Y('planets', 'Solar system', { pad: 16, cut: C('circle'), living: [lv('planets', 18, { amt: 60, seed: 7 })], paper: p('stardust'), lines: [l('white', 1, 1)] }); Y('hearts', 'Heart balloons', { living: [lv('hearts', 32, { sides: 'b', over: 60, amt: 80, seed: 2 })], cut: C('round'), lines: [l('solid', .9)] }); Y('books', 'Reading corner', { living: [lv('books', 25, { sides: 'b', over: 25, amt: 60, seed: 3 })], lines: [l('double', .9, .4)] }); Y('feathers', 'Feather boa', { cut: C('oval'), pad: 15, living: [lv('feathers', 21, { amt: 60 })], lines: [l('white', 2, .8), l('solid', .9, 1.9)] }); Y('lino', 'Linocut night', { pad: 15, cut: C('pebble'), living: [lv('lino', 21, { amt: 55, seed: 4 })], lines: [l('white', 1.6, .9)] }); Y('bubbles', 'Bubble bath', { living: [lv('bubblesrise', 30, { sides: 'b', over: 60, amt: 75, seed: 2 })], cut: C('round'), lines: [l('solid', .9)] });

  fam = 'Rolls and app icons';
  add('roll-duo', 'Two rolls and a photo', { pad: [6, 6, 27, 6], cut: C('round'), lines: [l('solid', 1.2)], stickers: [s('p:roll-pompa', 25, 88, 34), s('p:roll-nuage', 75, 88, 35, 0, 1)] }); add('roll-peek', 'Peeking roll', { fit: 'above', stickers: [s('p:roll-boucle', 81, 86, 45)], lines: [l('solid', 1.4, -1.4)], halo: 1 }); add('roll-crowd', 'Roll party', { pad: [5, 5, 24, 5], lines: [l('double', 1)], stickers: [s('p:roll-bobine', 13, 90, 25), s('p:roll-zigzag', 34, 90, 27), s('p:roll-cascade', 58, 90, 27), s('p:roll-punko', 84, 90, 29)], text: t('stop scrolling, start rolling', 'marker', 6, 'top') }); add('roll-corners', 'Four rolls', { pad: 12, cut: C('circle'), lines: [l('solid', 1.4, .6), l('dots', .8, 3)], stickers: [s('p:roll-nono', 13, 12, 27), s('p:roll-hibou', 87, 12, 27), s('p:roll-ziggy', 13, 88, 27), s('p:roll-cornet', 87, 88, 27)] });
  add('app-cute', 'App icons, cute', { pad: 13, cut: C('round'), lines: [l('solid', 1, .4)], borders: [b('a:catface a:strawberry a:bunny a:mushroom a:peace a:ghost a:onigiri a:cherries', 10, 12)] }); add('app-words', 'WOW YAY LOVE', { pad: 13, cut: C('rect', 'scissors', 30, 40), lines: [l('ink', 1.2, .4)], borders: [b('a:w0 a:w6 a:w16 a:w31 a:w29', 13, 6, { turn: 'jolly' })] }); add('app-warning', 'Handle with care', { pad: 13, lines: [l('caution', 1.6, 1.8)], borders: [b('a:uFragile a:uSideUp a:uWarning a:uHot', 8.5, 60)] }); add('app-eyes', 'Cat eyes everywhere', { pad: 12, paper: p('polka', 60), cut: C('blob'), lines: [l('white', 2.4, 1), l('solid', 1, 2.4)], scatter: { ids: ['a:cateyes', 'a:catface', 'a:paw'], n: 16, size: 13, where: 'corners', seed: 4 } });

  fam = 'Paper and scissors';
  add('live-edge', 'Live edge wood', { pad: 13, cut: C('rect', 'live', 80, 90, 3), lines: [l('white', 1.6, .8), l('rings', 1.8, 1), l('bark', 3.4, 6)] });
  add('live-slice', 'Tree slice', { pad: 14, ratio: '1:1', cut: C('blob', 'live', 45, 60, 6), lines: [l('rings', 2.2, .4), l('bark', 3, 8)] });
  add('cut-around', 'Cut around with scissors', { pad: 9, cut: C('rect', 'scissors', 80, 88, 4), lines: [l('white', 3, 1.5), l('solid', .6, 4)] });
  add('cut-here', 'Cut here', { pad: 9, lines: [l('dashed', .7, 4.5)], stickers: [s('g:scissors', 5, 17, 11, 180)] });
  add('torn-soft', 'Torn paper, white lip', { pad: 9, cut: C('rect', 'torn', 65, 60, 2), lines: [l('tornlip', 4)] });
  add('torn-black', 'Torn on black', { pad: 10, paper: p('black'), cut: C('rect', 'torn', 85, 70, 9), lines: [l('white', 3.4, 1)] });
  add('ripped', 'Ripped from a wall', { pad: 11, cut: C('crooked', 'ripped', 100, 45, 5), lines: [l('tornlip', 6)], stickers: [s('s:staple', 13, 7, 9, 18), s('s:staple', 86, 94, 9, -12)] });
  add('layered-paper', 'Paper canyon', { pad: 17, cut: C('blob', 'wave', 30, 100, 2), lines: [l('layers', 4.4, .5)] });
  add('deckle', 'Grandma\'s photo', { pad: 6, cut: C('rect', 'deckle', 30, 6, 2, 0), lines: [l('white', 3.4, 0), l('solid', .5, 2)] });
  add('pinking', 'Zigzag scissors', { pad: 7, cut: C('rect', 'pinking', 34, 12), lines: [l('solid', 1.2, 2.4)] });
  add('burnt', 'Pirate map', { pad: 8, cut: C('rect', 'burnt', 100, 70, 7), lines: [l('ink', 1.6), l('stipple', 1.6, .5)] });
  add('crumpled', 'Crumpled ball', { pad: 13, paper: p('crumple'), cut: C('crooked', 'scissors', 60, 70, 8), lines: [l('white', 2, 1), l('solid', .7, 2.2)] });
  add('taped-note', 'Four bits of tape', { pad: 9, lines: [l('solid', .5)], corners: [co('tape', 26, 2)] });
  add('gaffer', 'Gaffer tape', { pad: 9, cut: C('crooked'), corners: [co('tapeblack', 27, 2)] });
  add('album-corners', 'Photo album', { pad: 11, corners: [co('photo', 13, 9.2)], lines: [l('dashed', .4, 6)], text: t('a very good day', 'hand', 7) });
  add('paperclip', 'Paper clip', { pad: [13, 7, 7, 7], lines: [l('shadow', 1.4, .2)], stickers: [s('s:clip', 20, 8, 22, 8)] });
  add('pinned', 'Pinned to the board', { pad: [12, 9, 9, 9], paper: p('crumple'), cut: C('crooked'), lines: [l('white', 4, 1.6), l('shadow', 1.4, 3.4)], stickers: [s('s:pin', 50, 7, 11)] });
  add('folded', 'Dog-eared', { pad: 5, lines: [l('solid', 1)], corners: [co('fold', 24, 4.5, 'br')] });
  add('school-page', 'Torn school page', { pad: [13, 8, 14, 13], paper: p('lined'), cut: C('rect', 'tornends', 40, 40), lines: [l('white', 1.4, .6)], stickers: [s('s:tape', 52, 8, 30, -4)] });
  add('notebook-side', 'Out of the notebook', { pad: [4, 4, 4, 9], cut: C('rect', 'spiral', 62, 28), lines: [l('solid', .8)] });
  add('receipt-ends', 'Till roll', { pad: [5, 4, 5, 4], cut: C('rect', 'receipt', 42, 12), lines: [l('solid', 1)] });
  add('perforated', 'Tear along the dots', { pad: 7, cut: C('rect', 'stamp', 30, 14), lines: [l('solid', .6, 1.2)] });
  add('bitten', 'Someone was hungry', { pad: 6, cut: C('round', 'bigbite', 100, 92, 5), lines: [l('solid', 1.4)] });
  add('jagged-saw', 'Saw blade', { pad: 8, cut: C('circle', 'saw', 50, 22), ratio: '1:1', lines: [l('solid', 1.4, 1)] });

  fam = 'Shapes';
  add('heart-soft', 'Big heart', { pad: 7, cut: C('heart'), lines: [l('solid', 2, 1), l('dashed', .8, 4)] });
  add('heart-lace', 'Lace valentine', { pad: 11, cut: C('heart'), lines: [l('solid', 1, .5), l('lace', 5, 2)] });
  add('flower-cut', 'Six petals', { pad: 6, cut: C('flower'), lines: [l('double', 1.6, 1)] });
  add('daisy-cut', 'Daisy chain', { pad: 9, cut: C('daisy'), lines: [l('echo', 1.4, .8)] });
  add('cloud-dream', 'In the clouds', { pad: 7, cut: C('cloud'), lines: [l('solid', 1.6, .8), l('dots', .9, 4)], stickers: [s('g:star', 91, 11, 10, 12), s('g:crescent-moon', 9, 12, 12, -12)] });
  add('arch-double', 'Chapel arch', { pad: 9, cut: C('arch'), lines: [l('triple', 2, 2.5)] });
  add('gothic-window', 'Gothic window', { pad: 9, cut: C('gothic'), paper: p('bricks', 80), lines: [l('white', 3, 1), l('solid', 1.4, 2.6)] });
  add('arched-panes', 'Attic window', { pad: 7, cut: C('windowpane'), lines: [l('solid', .7, .2)] });
  add('onion-dome', 'Onion dome', { pad: 9, cut: C('onion'), lines: [l('solid', 1.2, .8), l('pearls', 2, 4.5)] });
  add('egg', 'Fresh egg', { pad: 9, cut: C('egg'), lines: [l('ink', 1.4, 1)], scatter: sc('g:feather', 6, 9, 'corners', 3) });
  add('blob-memphis', 'Eighties blob', { pad: 9, paper: p('memphis'), cut: C('blob'), lines: [l('white', 3.6, 1.6), l('solid', 1.2, 3.6)] });
  add('amoeba', 'Lava lamp', { pad: 9, cut: C('amoeba'), lines: [l('echo', 2.6, 1)] });
  add('pebble', 'River stone', { pad: 8, cut: C('pebble'), lines: [l('stipple', 4, 0), l('solid', 1)] });
  add('gem', 'Diamond ring', { pad: 9, cut: C('gem'), lines: [l('solid', 1.8, 1), l('rays', 2.4, 4)] });
  add('comic-pow', 'POW!', { pad: 8, paper: p('halfdots'), cut: C('pow'), lines: [l('white', 3.4, 1.5), l('solid', 1.6, 3.6)], text: t('POW!', 'comic', 17, 'over-bottom', 'outline') });
  add('bottlecap', 'Bottle cap', { pad: 7, cut: C('badge'), lines: [l('solid', 1.4, 1.6), l('ticks', 1.6, 3.4)] });
  add('ticket-cut', 'Raffle ticket', { pad: 6, cut: C('ticket'), lines: [l('solid', 1.2, 0), l('dashed', .5, -3)] });
  add('plaque', 'Brass plaque', { pad: 7, cut: C('plaque'), lines: [l('double', 1.8, 1)], corners: [co('screw', 7, 1)] });
  add('deco-steps', 'Skyscraper', { pad: 9, cut: C('deco'), lines: [l('triple', 1.7, 2.2), l('solid', .5, 5.4)] });
  add('fancy-label', 'Apothecary label', { pad: 6, cut: C('bracket'), lines: [l('solid', 1.4, .6), l('solid', .4, 2.8)] });
  add('house', 'Home sweet home', { pad: [6, 6, 11, 6], cut: C('house'), lines: [l('solid', 1.8, .4)], stickers: [s('g:evergreen-tree', 5.5, 82, 13), s('g:deciduous-tree', 94, 83, 12)] });
  add('ghost', 'Friendly ghost', { pad: 7, cut: C('ghost'), lines: [l('solid', 1.8, .4)], scatter: sc('g:bat s:sparkle g:crescent-moon', 7, 9, 'corners', 4) });
  add('cat-head', 'Cat head', { pad: 9, cut: C('cat'), lines: [l('solid', 2.4, .6)], stickers: [s('g:paw-prints', 12, 92, 13, -20)] });
  add('bear-head', 'Bear head', { pad: 7, cut: C('bear'), lines: [l('solid', 2.4, .6), l('stitch', .7, 3.4)] });
  add('bunny-head', 'Bunny head', { pad: 8, cut: C('bunny'), lines: [l('solid', 1.6, .4)], stickers: [s('g:carrot', 11, 14, 16, -20), s('s:bow', 80, 38, 22, 18)] });
  add('paw', 'Paw print', { pad: 6, cut: C('paw'), lines: [l('solid', 1.4, .6)] });
  add('butterfly', 'Butterfly', { pad: 6, cut: C('butterfly'), lines: [l('solid', 1.8, .4), l('dots', .7, 3)] });
  add('fish', 'Big fish', { pad: 8, cut: C('fish'), lines: [l('solid', 1.6, .4)], stickers: [s('g:water-wave', 11, 14, 14)] });
  add('mushroom-cut', 'Toadstool', { pad: 7, cut: C('mushroom'), lines: [l('ink', 1.6, .4)], stickers: [s('g:snail', 13, 91, 14), s('g:herb', 88, 90, 15)] });
  add('apple-cut', 'For the teacher', { pad: 8, cut: C('apple'), lines: [l('brush', 3, 1)] });
  add('moon-cut', 'Moon sliver', { pad: 7, cut: C('moon'), paper: p('stardust'), lines: [l('white', 1.6, .8)] });
  add('drop-cut', 'Rain drop', { pad: 10, cut: C('drop'), paper: p('waves', 80), lines: [l('white', 3.6, 1.6), l('solid', 1, 3.6)] });
  add('lips-cut', 'Kiss', { pad: 6, cut: C('lips'), lines: [l('solid', 2.6, 1)] });
  add('eye-cut', 'All-seeing eye', { pad: 14, cut: C('eye'), lines: [l('solid', 1.6, .4), l('rays', 4, 3)] });
  add('keyhole', 'Through the keyhole', { pad: 14, paper: p('black'), cut: C('keyhole'), lines: [l('white', 1, 1.6)] });
  add('binoculars', 'Birdwatching', { pad: [22, 4, 22, 4], paper: p('black'), cut: C('binocular'), lines: [l('white', .6, 1.4)] });
  add('bottle-cut', 'Message in a bottle', { pad: [7, 22, 5, 22], cut: C('bottle'), lines: [l('solid', 1.6, .4)], stickers: [s('p:marsh', 50, 96, 96)] });
  add('puzzle-cut', 'Missing piece', { pad: 8, cut: C('puzzle'), lines: [l('shadow', 2)] });
  add('speech', 'Speech bubble', { pad: 6, cut: C('bubble'), lines: [l('solid', 2)] });
  add('thought', 'Daydream', { pad: 7, cut: C('thought'), lines: [l('solid', 1.4, .5)] });
  add('hill', 'Mountain cut', { pad: [20, 5, 5, 5], cut: C('hill'), lines: [l('ink', 1.2)], stickers: [s('g:sun-with-face', 18, 11, 17), s('g:cloud', 82, 10, 16)] });

  fam = 'Windows and tiles';
  add('triptych', 'Triptych', { pad: 5, cut: C('triptych'), lines: [l('solid', .9, .2)] });
  add('diptych', 'Two halves', { pad: 5, cut: C('diptych'), lines: [l('solid', 1.4)] });
  add('four-panes', 'Four panes', { pad: 8, cut: C('four'), lines: [l('solid', .7, .2), l('solid', 2, -5, 1, 'paper')] });
  add('nine-tiles', 'Nine tiles', { pad: 4, cut: C('nine') });
  add('candy-tiles', 'Candy tiles', { pad: 5, cut: C('tilesround') });
  add('mosaic', 'Bathroom mosaic', { pad: 4, cut: C('mosaic', 'crumb', 14, 20) });
  add('honeycomb', 'Honeycomb', { pad: 6, cut: C('honeycomb'), stickers: [s('g:honeybee', 88, 10, 15, 20), s('g:honeybee', 12, 90, 12, -25, 1)] });
  add('peepholes', 'Peep holes', { pad: 5, cut: C('polka') });
  add('blinds', 'Through the blinds', { pad: 7, cut: C('blinds'), lines: [l('solid', 1.6, -4, 1, 'paper')] });
  add('stripes-cut', 'Vertical strips', { pad: 4, cut: C('columns') });
  add('staggered', 'Skyline strips', { pad: 5, cut: C('staircase') });
  add('broken-glass', 'Broken glass', { pad: 5, cut: C('shards'), lines: [l('solid', .5, .4)] });
  add('comic-page', 'Comic page', { pad: 5, cut: C('comicpage'), lines: [l('ink', 1)] });
  add('bento', 'Bento box', { pad: 6, cut: C('bento'), lines: [l('solid', 1.4, -1.4, 1, 'paper')] });
  add('booth-strip', 'Tall booth strip', { pad: [6, 24, 6, 24], cut: C('strips4'), lines: [l('solid', .6)] });

  fam = 'Cute';
  add('bow-corner', 'Little bow', { pad: 8, cut: C('round'), lines: [l('solid', 1.2, .4), l('dots', .7, 3)], stickers: [s('s:bow', 50, 5.5, 27)] });
  add('coquette', 'Bows and pearls', { pad: 10, lines: [l('pearls', 2.4, 3)], corners: [co('s:bow', 21, -1)] });
  add('hearts-mixed', 'Every kind of heart', { pad: 13, cut: C('round'), borders: [b('s:heart s:heartline s:heartdots s:heartface', 9.5, 18)], lines: [l('solid', .9, .4)] });
  add('kitties', 'Kitties all around', { pad: 13, cut: C('round'), lines: [l('solid', 1, .4)], borders: [b('s:catface g:paw-prints', 10, 22)] });
  add('strawberry', 'Strawberry picnic', { pad: 13, paper: p('gingham', 70), cut: C('round', 'scallop', 22, 14), lines: [l('white', 2.6, 1), l('solid', .8, 2.4)], corners: [co('s:berry', 22, 0)] });
  add('cherry-scallop', 'Cherry scallops', { pad: 12, cut: C('rect', 'scallop', 30, 28), lines: [l('solid', 1.4, .4)], stickers: [s('s:cherry', 12, 10, 21, -10), s('s:cherry', 88, 91, 21, 12)] });
  add('sleepy-sky', 'Sleepy sky', { pad: [18, 7, 9, 7], cut: C('round'), lines: [l('solid', .9)], stickers: [s('s:cloudface', 20, 9, 30), s('s:cloudface', 80, 12, 25), s('s:starface', 51, 7, 14), s('s:starface', 9, 93, 13, -14), s('g:crescent-moon', 92, 92, 13)] });
  add('teddy', 'Teddy party', { pad: [6, 6, 17, 6], cut: C('round'), lines: [l('solid', 1.2)], borders: [b('g:teddy-bear g:balloon g:teddy-bear g:wrapped-gift', 15, 5, { sides: 'b' })] });
  add('chicks', 'Baby chicks', { pad: [6, 6, 15, 6], lines: [l('wobble', 1)], borders: [b('g:hatching-chick g:duck g:baby-chick', 13, 12, { sides: 'b' })] });
  add('smileys', 'Smile!', { pad: 13, borders: [b('s:smile', 10, 8)] });
  add('daisies', 'Daisy meadow', { pad: 13, lines: [l('solid', .8, .4)], borders: [b('s:daisy', 11, -4)] });
  add('doodle-flowers', 'Doodle flowers', { pad: 12, cut: C('round'), lines: [l('sketch', 1.4, .6)], scatter: sc('s:flower s:daisy s:heart s:sparkle', 30, 11, 'edge', 5) });
  add('star-friends', 'Star friends', { pad: 12, paper: p('polka', 60), cut: C('round'), lines: [l('white', 2.4, 1), l('solid', .9, 2)], corners: [co('s:starface', 22, -1)] });
  add('washi-strips', 'Washi tape', { pad: 10, lines: [l('white', 2)], stickers: [s('s:tapestripe', 18, 9, 38, -38), s('s:tapedots', 82, 9, 38, 38), s('s:tapehearts', 18, 91, 38, 38), s('s:tapecheck', 82, 91, 38, -38)] });
  add('gift', 'Wrapped gift', { pad: 11, paper: p('polka', 75), lines: [l('white', 2.4, 1), l('solid', 1, 2.4)], borders: [], stickers: [s('s:bow', 50, 6, 36)] });
  add('sweets', 'Sweet shop', { pad: 13, lines: [l('candy', 1.7, 1.8)], corners: [co('g:lollipop', 17, 0), ], scatter: sc('g:candy g:doughnut g:cupcake', 10, 11, 'edge', 9) });
  add('icecream', 'Melting', { pad: [4, 4, 4, 4], cut: C('round', 'drip', 95, 45, 4), lines: [l('solid', 1.4)], stickers: [s('g:soft-ice-cream', 87, 88, 21, 10)] });
  add('kawaii-food', 'Sushi train', { pad: [13, 4, 13, 4], lines: [l('solid', 1)], borders: [b('g:sushi g:rice-ball g:dango g:fried-shrimp g:dumpling', 11, 25, { sides: 'tb' })] });
  add('love-letters', 'Love letters', { pad: 12, lines: [l('caution', 1.6, 1.8)], corners: [co('g:love-letter', 16, 0, 'diag'), co('g:kiss-mark', 14, 1, 'anti')] });
  add('cloud-puffs', 'Marshmallow', { pad: 6, cut: C('rect', 'cloud', 55, 52), lines: [l('solid', 1.6, .4)] });
  add('bunny-bottom', 'Bunnies peeking', { pad: [6, 6, 14, 6], cut: C('round'), lines: [l('stitch', 1, 1.6)], borders: [b('g:rabbit-face g:carrot', 13, 20, { sides: 'b' })] });
  add('sparkle-corner', 'So shiny', { fit: 'above', stickers: [s('s:sparkles3', 14, 12, 28), s('s:sparkle', 89, 88, 19), s('s:sparkle', 77, 95, 9), s('s:sparkle', 93, 74, 8)] });
  add('heart-shower', 'Heart shower', { fit: 'above', scatter: sc('s:heart s:heartline s:heartdots', 46, 10, 'top', 3), halo: 1 });
  add('ballet', 'Ballet class', { pad: 11, cut: C('plaque'), lines: [l('double', 1.2, 1)], stickers: [s('g:ribbon', 50, 5, 18), s('s:bow', 8, 92, 17, -12), s('s:bow', 92, 92, 17, 12)] });

  fam = 'Garden and nature';
  add('vine-climb', 'Climbing vine', { pad: 9, lines: [l('vine', 2.4, 3.4)] });
  add('leaf-corners', 'Leaf sprigs', { pad: 9, lines: [l('solid', .6, .6)], corners: [co('leafy', 34, 1)] });
  add('grass', 'Lying in the grass', { pad: 4, cut: C('rect', 'grass', 100, 30, 3), stickers: [s('g:lady-beetle', 82, 78, 7), s('s:daisy', 15, 82, 11), s('s:daisy', 27, 87, 8)], lines: [l('solid', .8)] });
  add('mushroom-floor', 'Forest floor', { pad: [5, 5, 22, 5], lines: [l('ink', .9)], borders: [], stickers: [s('p:mushrooms', 50, 88, 98)] });
  add('sunflowers', 'Sunflowers', { pad: 15, lines: [l('solid', .9, .4)], borders: [b('g:sunflower', 13, -8)] });
  add('tulip-row', 'Tulip row', { pad: [5, 5, 17, 5], lines: [l('solid', 1)], borders: [b('g:tulip', 15, -12, { sides: 'b' })] });
  add('cactus-desert', 'Desert', { pad: [6, 6, 16, 6], cut: C('round'), lines: [l('solid', 1)], stickers: [s('g:cactus', 14, 88, 22), s('g:cactus', 27, 92, 13), s('g:sun-with-face', 88, 10, 18), s('g:cactus', 86, 89, 19), s('g:lizard', 58, 95, 11, 90)] });
  add('ocean', 'Under the sea', { pad: 12, cut: C('rect', 'wave', 26, 26), lines: [l('solid', 1.2), l('bubbles', 2.6, 3.4)], scatter: sc('g:tropical-fish g:jellyfish g:octopus g:spiral-shell g:crab', 9, 13, 'edge', 6) });
  add('waves-paper', 'Great waves', { pad: 14, paper: p('waves'), lines: [l('white', 2.4, 1), l('solid', 1.2, 2.4)] });
  add('rainy', 'Rainy day', { pad: [17, 6, 6, 6], cut: C('rect', 'icicles', 60, 20, 4), lines: [], stickers: [s('g:cloud-with-rain', 20, 8, 21), s('g:cloud-with-rain', 54, 7, 18), s('g:umbrella-with-rain-drops', 86, 9, 20)] });
  add('night-sky', 'Star gazing', { pad: 11, paper: p('stardust'), cut: C('round'), lines: [l('white', 1.2, 1)] });
  add('butterflies', 'Butterflies', { fit: 'above', scatter: sc('g:butterfly', 15, 15, 'corners', 8), halo: 1 });
  add('bird-wire', 'Birds on a wire', { pad: [15, 4, 4, 4], stickers: [s('g:bird', 20, 6.4, 13), s('g:dove', 36, 6.4, 12), s('g:bird', 72, 6.6, 12, 0, 1), s('g:owl', 86, 6.2, 12)], lines: [l('solid', .8)] });
  add('snow', 'First snow', { pad: 9, cut: C('rect', 'icicles', 55, 18, 2), lines: [l('solid', .8)], scatter: sc('g:snowflake', 18, 10, 'edge', 2) });
  add('autumn', 'Leaf pile', { pad: [5, 5, 14, 5], lines: [l('wobble', .8)], scatter: sc('g:maple-leaf g:fallen-leaf g:mushroom', 34, 13, 'bottom', 7) });
  add('dinos', 'Dino land', { pad: [6, 6, 17, 6], cut: C('rect', 'scissors', 25, 30), lines: [l('solid', 1.2)], stickers: [s('g:t-rex', 17, 90, 25), s('g:sauropod', 60, 90, 26), s('g:volcano', 87, 89, 19), s('g:palm-tree', 38, 89, 18)] });
  add('bee-trail', 'Bee trail', { pad: 9, cut: C('round'), lines: [l('dashdot', .7, 3)], stickers: [s('g:honeybee', 91, 9, 16, 15), s('g:honey-pot', 10, 91, 17), s('g:sunflower', 90, 92, 14)] });

  fam = 'Vintage engravings';
  const A = (id, name, o) => add('art-' + id, name, Object.assign({ art: { id: 'van-' + id } }, o));
  A('mirror', 'Baroque mirror'); A('temple', 'Temple'); A('swan', 'Art nouveau tulips'); A('pillars', 'Theatre pillars'); A('trumpets', 'Trumpets and laurel'); A('moonleaf', 'Chestnut and reeds'); A('peacock', 'Peacock feather'); A('daisy-round', 'Daisy porthole'); A('orchid-ring', 'Orchid ring'); A('pansy-oval', 'Pansy locket'); A('medallions', 'Five medallions'); A('circus', 'Medal of honour'); A('manor', 'The manor'); A('rose-corners', 'Rose corners'); A('calling-card', 'Calling card'); A('tiles', 'Tulip tiles'); A('shells', 'Seashells'); A('curls', 'Ink curls'); A('ribbon', 'Hibiscus card'); A('lace', 'Bead lace'); A('porthole', 'Acanthus porthole'); A('comma', 'Acanthus comma'); A('scroll-round', 'Scrolling vine'); A('panel', 'Art nouveau panel'); A('easel', 'Easel'); A('cartouche', 'Banner cartouche'); A('garden-plate', 'Garden plate'); A('wreath', 'Flower wreath'); A('ivy', 'Ivy ring'); A('gallery', 'Museum frame'); A('plate', 'Engraved plate'); A('celtic', 'Celtic brooch'); A('book', 'Leather book'); A('cathedral', 'Rose window'); A('window', 'Church floor'); A('carpet', 'Persian carpet'); A('star', 'Moorish star'); A('landscape', 'Lake garden'); A('saloon', 'Saloon card');

  fam = 'Printed borders';
  const S = (id, name, strip, size, o) => add('strip-' + id, name, Object.assign({ borders: [b('strip:' + strip, size, 0, { in: 1 })], lines: [l('solid', .7, .4)] }, o));
  S('maple', 'Maple leaves', 'maple', 14); S('oak', 'Oak leaves', 'oak', 10); S('gothic', 'Cathedral tiles', 'gothic', 13); S('scrollnight', 'Night scrolls', 'scrollnight', 12); S('strawleaf', 'Woven leaves', 'strawleaf', 14); S('brickvine', 'Vine on brick', 'brickvine', 16, { borders: [b('strip:brickvine', 17, 0, { sides: 'tb' })] }); S('pomegranate', 'Pomegranates', 'pomegranate', 13, { borders: [b('strip:pomegranate', 18, 0, { sides: 'tb' })] }); S('poppynight', 'Poppies at night', 'poppynight', 15, { borders: [b('strip:poppynight', 24, 0, { sides: 'b' })] }); S('berrymedal', 'Strawberries and birds', 'berrymedal', 14, { borders: [b('strip:berrymedal', 21, 0, { sides: 'tb' })] }); S('tulips', 'Tulip band', 'tulips', 12); S('persian', 'Heraldic', 'persian', 20, { borders: [b('strip:persian', 26, 0, { sides: 't' })] }); S('lotus', 'Egyptian lotus', 'lotus', 16, { borders: [b('strip:lotus', 17, 0, { sides: 'b' }), b('strip:lotus', 17, 0, { sides: 't' })] }); S('swirl', 'Ink snails', 'swirl', 11, { borders: [b('strip:swirl', 14, 0, { sides: 'lr' })] }); S('needles', 'Pine needles', 'needles', 10); S('chainoval', 'Shell chain', 'chainoval', 13, { borders: [b('strip:chainoval', 18, 0, { sides: 'lr' })] }); S('drops', 'Fringe', 'drops', 9); S('snowdrops', 'Swans and lilies', 'snowdrops', 13, { borders: [b('strip:snowdrops', 13, 0, { sides: 'tb' })] });

  fam = 'Vintage scenes';
  const V = (id, name, o) => add('scene-' + id, name, o);
  V('venice', 'Venice at dusk', { fit: 'above', stickers: [s('p:venice', 50, 92, 104)], halo: 0 });
  V('gondola', 'Gondola', { pad: [4, 0, 12, 0], stickers: [s('p:gondola', 50, 93, 102)] });
  V('hens', 'Farm yard', { pad: [5, 5, 18, 5], lines: [l('ink', .8)], stickers: [s('p:hens', 50, 90, 98)] });
  V('garden', 'Formal garden', { pad: [5, 5, 21, 5], lines: [l('solid', .8)], stickers: [s('p:formal', 50, 88, 100)] });
  V('cottage', 'Cottage', { pad: [5, 5, 15, 5], lines: [l('solid', .8)], stickers: [s('p:cottage', 50, 91, 99)] });
  V('squirrel', 'Squirrel on a log', { pad: [5, 5, 26, 5], cut: C('round'), lines: [l('solid', .8)], stickers: [s('p:squirrel', 71, 83, 56)], text: t('nuts about you', 'type', 6, 'bottom') });
  V('garland', 'Garland above', { pad: [24, 6, 6, 6], lines: [l('double', 1)], stickers: [s('p:garland', 50, 9.7, 45)] });
  V('cherub', 'Cherub', { pad: [30, 7, 7, 7], cut: C('arch'), lines: [l('double', 1.2, .6)], stickers: [s('p:cherub', 50, 14, 62)] });
  V('basket', 'Flower basket', { pad: [6, 6, 29, 6], cut: C('oval'), lines: [l('triple', 1.2, 2)], stickers: [s('p:basket2', 50, 86, 62)] });
  V('ferns', 'Fernery', { pad: [6, 6, 24, 6], cut: C('arch'), lines: [l('solid', 1, .4)], stickers: [s('p:fernbox', 50, 85, 70)] });
  V('roses', 'Two roses', { pad: 8, lines: [l('double', 1, .6)], stickers: [s('p:rose', 16, 12, 36, -20), s('p:rose', 85, 89, 36, 160)] });
  V('pansies', 'Pansy swag', { pad: [18, 5, 18, 5], lines: [l('solid', .7)], stickers: [s('p:pansies', 50, 7, 88), s('p:pansies', 50, 93, 88, 180)] });
  V('peonies', 'Peony corners', { pad: 9, cut: C('round'), lines: [l('solid', .8, .4)], stickers: [s('p:peony', 12, 9, 34, -30), s('p:aster', 89, 91, 32, 150), s('p:pansy', 90, 10, 24, 25), s('p:poppy', 10, 91, 25, -150)] });
  V('iron', 'Wrought iron', { pad: [20, 7, 20, 7], lines: [l('solid', 1.2)], stickers: [s('p:iron', 50, 8.6, 44), s('p:iron', 50, 91.4, 44, 180)] });
  V('lace-top', 'Altar lace', { fit: 'above', stickers: [s('p:lacepoint', 50, 13, 62)], lines: [l('double', 1.2, -2.4)] });
  V('ship', 'Ocean liner', { pad: [6, 6, 34, 6], lines: [l('double', 1)], stickers: [s('p:ship', 50, 83, 62)], });
  V('piano', 'Piano recital', { pad: [6, 6, 34, 6], cut: C('oval'), lines: [l('solid', 1.2)], stickers: [s('p:piano', 50, 84, 54)] });
  V('bulbs', 'Edison bulbs', { pad: [32, 6, 6, 6], lines: [l('solid', 1.2)], stickers: [s('p:bulbs', 50, 12, 38)] });
  V('candles', 'Candle light', { pad: [6, 26, 6, 6], lines: [l('double', 1.2)], stickers: [s('p:candles', 87, 50, 60)] });
  V('grapes', 'Grape harvest', { pad: 9, lines: [l('vine', 1.6, 3)], stickers: [s('p:grapes', 88, 13, 34, 8), s('p:grapes', 12, 88, 30, -6, 1)] });

  fam = 'Objects';
  const Ob = (id, name, o) => add('obj-' + id, name || F.OBJECTS[id].n, Object.assign({ object: { id } }, o));
  for (const k of ['instant', 'slide', 'postage', 'cinema', 'oldtv', 'computer', 'phone', 'browser', 'retrowindow', 'handheld', 'cassette', 'record', 'playingcard', 'tarot', 'badge', 'luggage', 'calendar', 'newspaper', 'wanted', 'magazine', 'gallery', 'clipboard', 'notebook', 'receiptobj', 'boarding', 'milk', 'viewfinder', 'camcorder', 'clothesline', 'snowglobe', 'curtains', 'jar', 'trading', 'billboard', 'theatre', 'plane', 'washer', 'toast', 'letter', 'marquee', 'news', 'player', 'loading', 'hello', 'matchbox', 'book', 'mirrorhand', 'tank', 'sardines', 'typewriter', 'xray', 'periodic', 'film']) Ob(k, k === 'film' ? 'Film strip, numbered' : '');

  fam = 'Hand drawn';
  add('scribble', 'Biro scribble', { pad: 8, lines: [l('scribble', 3, 2.4)] });
  add('pencil', 'Pencil sketch', { pad: 7, lines: [l('sketch', 3, 2)] });
  add('dry-brush', 'Dry brush', { pad: 9, lines: [l('brush', 6, 3)] });
  add('ink-pen', 'Ink pen', { pad: 6, cut: C('rect', 'live', 14, 60), lines: [l('ink', 2.4, 1.4)] });
  add('loops', 'Phone doodle', { pad: 9, lines: [l('loops', 2.6, 3.4)] });
  add('hatching', 'Cross hatched', { pad: 8, lines: [l('solid', .8, .3), l('hatch', 3.4, 1)] });
  add('stippled', 'Stippled', { pad: 11, lines: [l('stipple', 3), l('solid', .6)] });
  add('splash', 'Ink splash', { pad: 12, cut: C('rect', 'live', 20, 40), lines: [l('splash', 3)] });
  add('doodle-arrows', 'Look at this!', { pad: 13, lines: [l('wobble', 1)], stickers: [s('s:arrow', 13, 12, 24, 20), s('s:arrow', 88, 13, 24, -20, 1), s('s:burst', 50, 4.5, 14), s('s:scrawl', 10, 92, 13), s('s:swirl', 90, 92, 13)], text: t('look at this!', 'hand', 9) });
  add('stitched', 'Stitched patch', { pad: 7, cut: C('round'), lines: [l('solid', 1, 3.4), l('stitch', .9, 1.4)] });
  add('cross-stitch', 'Cross stitch', { pad: 10, lines: [l('crossstitch', 2.6, 2), l('crossstitch', 1.6, 6)], corners: [co('s:heart', 9, 1)] });
  add('blanket-stitch', 'Blanket stitch', { pad: 7, cut: C('round'), lines: [l('blanket', 2.6, 1.6)] });

  fam = 'Rope, wire and metal';
  add('rope', 'Sailor rope', { pad: 9, cut: C('round'), lines: [l('rope', 3.6, 3)], stickers: [s('g:anchor', 50, 95, 15)] });
  add('braid', 'Braid', { pad: 9, lines: [l('braid', 2.8, 3.4)] });
  add('chain', 'Chain', { pad: 9, lines: [l('chain', 3.2, 3)] });
  add('barbed', 'Barbed wire', { pad: 11, lines: [l('barbed', 2.6, 4)] });
  add('laced', 'Corset lacing', { pad: 9, lines: [l('eyelet', 2.6, 3.4)] });
  add('bamboo', 'Bamboo', { pad: 9, lines: [l('bamboo', 2.6, 3)], corners: [co('g:leaf-fluttering-in-wind', 14, 0, 'diag')] });
  add('beads', 'Festival beads', { pad: 9, cut: C('round'), lines: [l('beads', 3, 3)] });
  add('screws', 'Workshop plate', { pad: 13, lines: [l('solid', 1.4, .4), l('solid', 1.8, -1, 1, 'paper')], corners: [co('screw', 11, 2)] });
  add('rail', 'Toy train', { pad: 12, cut: C('round'), lines: [l('rail', 3.4, 4)], stickers: [s('g:locomotive', 22, 4.5, 17)] });
  add('bulb-sign', 'Show time', { pad: 10, cut: C('round'), lines: [l('bulbs', 2.6, 3.4)] });
  add('circuit', 'Circuit board', { pad: 9, cut: C('cutcorners'), lines: [l('solid', .8), l('circuit', 2.4, .6)] });

  fam = 'Patterned paper';
  const Pt = (id, name, pid, scale, o) => add('paper-' + id, name, Object.assign({ pad: 13, paper: p(pid, scale), lines: [l('white', 2.4, 1.1), l('solid', .9, 2.4)] }, o));
  Pt('leopard', 'Leopard', 'leopard', 90); Pt('zebra', 'Zebra', 'zebra', 100, { cut: C('oval') }); Pt('cow', 'Moo', 'cow', 100, { cut: C('round') }); Pt('checker', 'Ska checks', 'checker', 80); Pt('tartan', 'Tartan', 'tartan', 100); Pt('contours', 'Mountain map', 'contours', 90, { cut: C('pebble') }); Pt('sunburst', 'Sunburst', 'sunburst', 100, { cut: C('circle') }); Pt('rings', 'Hypnosis', 'rings', 70, { cut: C('circle') }); Pt('woodgrain', 'Wood grain', 'woodgrain', 90); Pt('planks', 'Cabin wall', 'planks', 90, { corners: [] }); Pt('music', 'Sheet music', 'music', 100, { cut: C('round'), corners: [co('g:musical-notes', 16, 0, 'anti')] }); Pt('confetti', 'Confetti', 'confetti', 80); Pt('camo', 'Camouflage', 'camo', 90); Pt('static', 'No signal', 'static', 160, { cut: C('tv') }); Pt('jigsaw', 'Jigsaw', 'h:jigsaw', 120); Pt('moroccan', 'Moroccan tiles', 'h:moroccan', 110, { cut: C('onion') }); Pt('bank', 'Bank note', 'h:bankNote', 90, { cut: C('oval'), lines: [l('white', 2, 1), l('triple', 1.4, 3)] }); Pt('leaf', 'Leafy paper', 'h:leaf', 110); Pt('eyes', 'Many eyes', 'h:eyes', 140); Pt('skulls', 'Skull paper', 'h:skulls', 120, { cut: C('cutcorners') }); Pt('hideout', 'Woven basket', 'h:hideout', 120); Pt('aztec', 'Aztec', 'h:aztec', 130);

  fam = 'Melting edges';
  const M = (id, name, style, depth, size, o) => add('melt-' + id, name, Object.assign({ fit: 'blend', blend: { style, depth, size }, cut: C('rect', 'clean', 40, 40, 3) }, o));
  M('soft', 'Soft fade', 'dots', 22, 40, { cut: C('oval') }); M('halftone', 'Pop art dots', 'halftone', 24, 45); M('hearts', 'Melts into hearts', 'hearts', 24, 50, { cut: C('pebble') }); M('stars', 'Melts into stars', 'stars', 24, 50); M('scratches', 'Scratched film', 'scratches', 16, 45); M('brush', 'Painted on', 'brush', 24, 55); M('watercolour', 'Watercolour', 'watercolour', 12, 45, { cut: C('blob') }); M('splatter', 'Paint splatter', 'splatter', 24, 45); M('clouds', 'Out of the fog', 'clouds', 26, 40); M('smoke', 'Smoke', 'smoke', 26, 50); M('pixels', 'Falling pixels', 'pixels', 22, 50); M('sandright', 'Dust in the wind', 'sandright', 32, 35); M('lines', 'Fine lines', 'lines', 24, 30); M('cross', 'Cross hatch', 'cross', 24, 40); M('shatter', 'Shattered', 'shatter', 24, 50); M('rays', 'Radiant', 'rays', 24, 40, { cut: C('oval') }); M('ripples', 'Ripples', 'ripples', 24, 40, { cut: C('circle') }); M('glitch', 'Glitch', 'glitch', 20, 35); M('rain', 'Melting down', 'rain', 28, 50); M('leaves', 'Blown leaves', 'leaves', 22, 45); M('mist', 'Morning mist', 'cloudbottom', 24, 50); M('weave', 'Woven ribbon', 'weave', 20, 50); M('mist-words', 'Fades to words', 'dotsbottom', 22, 45, { text: t('and then we danced', 'type', 7, 'over-bottom', 'plain') });

  fam = 'Zine and punk';
  add('xerox', 'Photocopy', { pad: 7, paper: p('black'), cut: C('crooked', 'crumb', 26, 30), lines: [l('white', .7, .8)] });
  add('ransom', 'Safety pins', { pad: 9, cut: C('crooked', 'scissors', 40, 60, 3), lines: [l('solid', .8, .4)], stickers: [s('g:safety-pin', 13, 8, 21, -20), s('g:safety-pin', 88, 92, 21, 150)] });
  add('caution', 'Caution tape', { pad: 11, lines: [l('caution', 3, 4)] });
  add('checker-edge', 'Skate shop', { pad: 9, lines: [l('checker', 3, 1.6)] });
  add('spikes', 'Studded', { pad: 9, lines: [l('solid', 1.4, .4), l('spikes', 3, 1.4)] });
  add('skull-row', 'Skull parade', { pad: [15, 5, 15, 5], lines: [l('brush', 2.4, 1)], borders: [b('g:skull g:bone', 12, 22, { sides: 'tb' })] });
  add('tattoo', 'Tattoo flash', { pad: 9, lines: [l('double', 1, .6)], corners: [co('wing', 32, 1)], stickers: [s('g:heart-with-arrow', 50, 4.5, 14)] });
  add('stapled', 'Stapled flyer', { pad: 7, cut: C('crooked', 'tornends', 25, 40), lines: [l('solid', .7)], corners: [co('staple', 13, 5)] });
  add('censored', 'Censored', { fit: 'above', text: t('CENSORED', 'narrow', 17, 'over-middle', 'strip'), lines: [l('solid', 2.4, -2.4)] });
  add('ribbon-news', 'Corner ribbons', { fit: 'above', corners: [co('ribbon', 34, 0, 'diag')], lines: [l('solid', 1.2, -1.2)] });
  add('zine-stars', 'Zine stars', { pad: 11, paper: p('halfdots', 80), cut: C('crooked'), lines: [l('white', 2.6, 1.2), l('ink', .9, 2.8)], scatter: sc('s:star s:starline s:xx s:bolt s:scrawl', 16, 13, 'corners', 6) });
  add('splat-corner', 'Splat', { fit: 'above', stickers: [s('s:splat', 12, 10, 42), s('s:splat', 92, 90, 48, 80), s('s:splat', 88, 12, 18, 30)], halo: 0 });
  add('web', 'Cobwebs', { fit: 'above', corners: [co('web', 42, 0, 'anti'), co('web', 24, 0, 'tl')], stickers: [s('g:spider', 71, 24, 9)], halo: .8 });
  add('speed', 'Speed lines', { pad: 0, fit: 'around', paper: p('speed'), cut: C('oval', 'clean', 40, 40, 1, 9), lines: [l('white', 2, 1)] });
  add('film-edge', 'Contact sheet', { pad: 9, lines: [l('film', 3, 3)] });
  add('punched', 'Glitched out', { pad: 7, cut: C('rect', 'glitch', 100, 35, 5), lines: [l('longshadow', 1.6)] });
  add('flames', 'Hot rod', { pad: [4, 4, 4, 4], cut: C('rect', 'flames', 100, 62, 4), lines: [l('solid', 1.6)] });

  fam = 'Deco and pattern lines';
  add('deco-fan', 'Gatsby fans', { pad: 9, cut: C('cutcorners'), lines: [l('triple', 1.4, 1.6)], corners: [co('deco', 21, 1)] });
  add('deco-corner', 'Elevator door', { pad: 11, lines: [l('solid', .8, .6), l('solid', .8, -1, 1, 'paper')], corners: [co('decostep', 26, 3)] });
  add('greek', 'Greek key', { pad: 11, lines: [l('greek', 3, 4), l('solid', .7, .5)] });
  add('celtic', 'Celtic corners', { pad: 10, lines: [l('double', 1, 1.6)], corners: [co('knot', 22, 0)] });
  add('sun-corners', 'Four suns', { pad: 11, cut: C('plaque'), lines: [l('solid', 1, .4)], corners: [co('rays', 24, 1)] });
  add('dot-corners', 'Dot pyramids', { pad: 7, lines: [l('solid', .7)], corners: [co('dots', 27, 7.5, 'all')], fit: 'around', halo: .8 });
  add('curl-corners', 'Curlicues', { pad: 9, corners: [co('curl', 32, 1.5)], lines: [l('solid', .5, .4)] });
  add('zigzag-lines', 'Zigzag knit', { pad: 12, lines: [l('zigzag', 2, 2.6), l('zigzag', 2, 5.2), l('zigzag', 2, 7.8)] });
  add('pearl-oval', 'Cameo', { pad: 12, cut: C('oval'), lines: [l('pearls', 2.8, 3), l('double', 1, 6.4)] });
  add('piano-keys', 'Piano keys', { pad: 9, lines: [l('piano', 3.6, 3.8)] });
  add('ruler', 'Ruler', { pad: 8, lines: [l('ticks', 2.6, .4)] });
  add('drop-shadow', 'Hard shadow', { pad: [4, 10, 10, 4], lines: [l('shadow', 5.4)] });
  add('long-shadow', 'Striped shadow', { pad: [4, 9, 9, 4], lines: [l('longshadow', 2.4)] });

  fam = 'Celebrations';
  add('birthday', 'Birthday', { pad: [16, 6, 6, 6], lines: [l('solid', 1)], stickers: [s('g:birthday-cake', 50, 6.6, 19), s('g:balloon', 13, 8, 18, -10), s('g:balloon', 87, 8, 18, 10, 1), s('g:party-popper', 90, 93, 17), s('g:wrapped-gift', 11, 93, 15)], text: t('happy birthday!', 'marker', 8) });
  add('bunting', 'Garden party', { fit: 'above', lines: [], stickers: [], borders: [], cut: C('rect'), scatter: sc('g:confetti-ball', 1, 1.5), halo: 0, corners: [], text: null, paper: p('white') });
  add('halloween', 'Halloween', { pad: 13, cut: C('rect', 'thorns', 28, 30), lines: [l('solid', 1)], borders: [b('g:jack-o-lantern g:bat g:ghost g:spider', 11, 45)] });
  add('christmas', 'Christmas', { pad: [23, 8, 15, 8], lines: [l('candy', 1.5, 1.8)], stickers: [s('p:garland', 50, 8.4, 34), s('g:christmas-tree', 12, 91, 21), s('g:snowman-without-snow', 88, 91.500, 19), s('g:wrapped-gift', 27, 94, 12)] });
  add('new-year', 'Fireworks', { pad: 13, paper: p('black'), cut: C('round'), lines: [l('white', 1, 1)], scatter: sc('g:fireworks g:sparkler g:sparkles', 12, 16, 'edge', 3), night: false });
  add('wedding', 'Just married', { pad: [15, 10, 16, 10], cut: C('oval'), lines: [l('pearls', 1.8, 2.4)], stickers: [s('g:dove', 22, 6.5, 16), s('g:dove', 78, 6.5, 16, 0, 1), s('g:ring', 50, 5, 14)], text: t('just married', 'italic', 7.500) });
  add('baby', 'New baby', { pad: 12, cut: C('round', 'scallop', 16, 14), lines: [l('solid', 1, .4)], corners: [co('g:baby-bottle', 14, 1, 'diag'), co('g:teddy-bear', 16, 0, 'anti')], text: t('hello, little one', 'hand', 8) });
  add('graduation', 'Graduation', { pad: [17, 7, 6, 7], lines: [l('triple', 1.2, 1.2)], stickers: [s('g:graduation-cap', 50, 7, 26)], text: t('CLASS OF 2026', 'narrow', 9) });
  add('easter', 'Easter eggs', { pad: 11, cut: C('egg'), paper: p('polka', 70), lines: [l('white', 2.6, 1), l('zigzag', 1.4, 4)], corners: [co('g:rabbit-face', 17, 0, 'bottom')] });
  add('trophy', 'Number one', { pad: [7, 7, 16, 7], cut: C('burst'), lines: [l('solid', 1.4, .6)], stickers: [s('g:trophy', 50, 91, 21), s('g:star', 27, 93, 12), s('g:star', 73, 93, 12)] });
  add('disco', 'Disco', { pad: [15, 6, 6, 6], paper: p('sunburst'), cut: C('round'), lines: [l('white', 2, .8), l('solid', 1, 2)], stickers: [s('g:mirror-ball', 50, 8, 27)] });
  add('hot-date', 'Hot date', { fit: 'above', corners: [co('g:rose', 25, 1, 'bl'), co('g:kiss-mark', 20, 3, 'tr')], text: t('call me', 'marker', 11, 'over-bottom'), lines: [l('ink', 1, -2)] });

  fam = 'Collections';
  add('music-fan', 'Band practice', { pad: 13, lines: [l('solid', .9, .3)], borders: [b('g:guitar g:drum g:microphone g:saxophone g:headphone', 11, 25)] });
  add('space', 'Space trip', { pad: 14, paper: p('stardust'), cut: C('circle'), lines: [l('white', 1.2, 1)], scatter: sc('g:rocket g:ringed-planet g:alien g:flying-saucer g:astronaut', 9, 17, 'corners', 11) });
  add('breakfast', 'Breakfast', { pad: 13, paper: p('gingham', 60), cut: C('circle'), lines: [l('white', 2.6, 1), l('solid', .8, 2.4)], corners: [co('g:croissant', 21, 1, 'tl'), co('g:hot-beverage', 21, 1, 'br')], stickers: [s('g:strawberry', 88, 10, 18), s('g:egg', 11, 91, 15)] });
  add('fruit', 'Fruit salad', { pad: 13, cut: C('round'), borders: [b('g:lemon g:pear g:cherries g:watermelon g:pineapple g:grapes', 11.5, 10)] });
  add('games', 'Arcade', { pad: 12, cut: C('rect', 'pixel', 40, 26), lines: [l('solid', 1.4, .4)], borders: [b('g:alien-monster', 9, 45)] });
  add('casino', 'Casino', { pad: 12, cut: C('plaque'), lines: [l('double', 1, .8)], borders: [b('g:spade-suit g:heart-suit g:club-suit g:diamond-suit', 8, 40)] });
  add('travel', 'Around the world', { pad: 13, lines: [l('caution', 1.3, 1.5)], borders: [b('g:airplane g:sailboat g:compass g:backpack g:tent', 9.5, 45)] });
  add('garden-bugs', 'Bug collection', { pad: 13, lines: [l('double', .8, .6)], borders: [b('g:lady-beetle g:beetle g:ant g:snail g:butterfly g:worm', 9.5, 40)] });
  add('dog-walk', 'Good dog', { pad: 11, cut: C('round'), lines: [l('solid', 1, .4)], borders: [b('g:paw-prints g:bone', 8, 60, { turn: 'follow' })], corners: [co('g:dog-face', 17, 0, 'br')] });
  add('lucky', 'Lucky charms', { pad: 13, cut: C('round'), lines: [l('dots', .8, 1.4)], borders: [b('g:four-leaf-clover g:nazar-amulet g:hamsa g:shooting-star g:rainbow', 10, 38)] });
  add('peace', 'Peace and rolls', { pad: 13, paper: p('white'), cut: C('round'), lines: [l('solid', 1.4, .4)], borders: [b('g:peace-symbol g:roll-of-paper s:flower', 10, 30)] });
  add('artist', 'Art class', { pad: 11, cut: C('rect', 'brush', 45, 40), lines: [], scatter: sc('g:paintbrush g:artist-palette g:pencil g:crayon', 9, 15, 'corners', 5), corners: [] });

  // real flags for the garden party: they hang from the paper edge
  Object.assign(L.find(q => q.id === 'bunting'), { scatter: null, fit: 'around', pad: [13, 5, 5, 5], cut: C('rect'), lines: [l('solid', .7), l('bunting', 4.4, .5, 1, 'paper')] });
  /* a second drawer: fine, but close to another one or less special. Shown only when asked for */
  const EXTRA = 'jagged-saw perforated taped-note receipt-ends fancy-label plaque gem drop-cut egg apple-cut onion-dome arch-double nine-tiles diptych stripes-cut four-panes candy-tiles star-friends chicks bunny-bottom daisies ballet tulip-row waves-paper art-shells art-panel art-easel art-garden-plate art-scroll-round art-carpet art-pansy-oval art-pillars art-curls art-saloon art-tiles strip-brickvine strip-drops strip-snowdrops strip-strawleaf strip-poppynight strip-needles strip-persian scene-cottage scene-garden scene-ferns scene-pansies scene-piano scene-gondola scene-candles obj-loading obj-clipboard obj-periodic obj-xray obj-book obj-browser braid screws bamboo circuit paper-planks paper-hideout paper-leaf paper-bank paper-confetti paper-cow paper-eyes paper-camo paper-music melt-lines melt-cross melt-weave melt-stars melt-clouds stapled film-edge tattoo ribbon-news sun-corners dot-corners ruler long-shadow curl-corners pencil hatching stippled easter graduation flames artist travel garden-bugs dog-walk games fish hill bottlecap blob-memphis ghost'.split(' ');
  for (const id of EXTRA) { const q = L.find(k => k.id === id); if (!q) throw new Error('no frame ' + id); q.extra = true; }
  // stickers near the top or the bottom are measured from there
  for (const q of L) if (q.stickers && q.stickers.length) { const z = F.layout(q, { width: 400, aspect: 1.25 }), h = z.H / z.u; for (const k of q.stickers) if (k.y < 30) { k.a = 't'; k.y = +(k.y * h / 100).toFixed(1); } else if (k.y > 70) { k.a = 'b'; k.y = +((100 - k.y) * h / 100).toFixed(1); } }
  // drawings that were left out of this copy take their frames with them
  for (let i = L.length - 1; i >= 0; i--) if (L[i].art && !F.ART.frames[L[i].art.id]) L.splice(i, 1);
  F.LIBRARY = L; F.FAMILIES = L.map(q => q.family).filter((v, i, a) => a.indexOf(v) === i);
})(FotFrames);
