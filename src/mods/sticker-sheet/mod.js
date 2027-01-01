/* MOD sticker-sheet · Sticker Sheet. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'sticker-sheet', card: 'tabStickerSheetCard', icon: '🔖', name: 'Sticker Sheet',
  desc: 'Grids of stickers or a collage, thermal or A4 PDF',
  family: 'transform',
  on: () => bmOn('sticker'),
  tabs: {Photos: '^btnStkLib stkThumbs', Style: 'stkLayout stkShape stkCols stkRows stkGap stkOut', Finish: 'stkCut stkFill stkFilter stkSizeInfo ^btnStkPdf'},
  root: '.bpanel',
  help: () => ({t: 'Sticker Sheet', what: 'Fill a sheet with stickers (circle, heart, star…) or a collage layout. Choose the grid and spacing; it tells you the exact size on the thermal roll and on an A4 PDF.',
    pic: HSVG('<circle cx="50" cy="40" r="22"/><circle cx="100" cy="40" r="22"/><circle cx="150" cy="40" r="22"/><circle cx="50" cy="90" r="22"/><circle cx="100" cy="90" r="22"/>'), ideas: ['12 tiny faces of your friends.', 'A heart sheet for valentines.', 'A 2 × 2 collage of one afternoon.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabStickerSheetCard" data-bm="sticker">
  <button type="button" class="tab-toggle" data-target="tabStickerSheetBody"><span class="chev">🔖 Sticker Sheet</span><span class="tab-dot" id="dotStkSheet"></span></button>
  <div class="tab-body" id="tabStickerSheetBody" hidden>
    <div class="bpanel" data-bm="sticker" hidden>
      <div class="row"><button type="button" id="btnStkLib">🖼 Add photos</button><button type="button" id="btnStkSnap">📷 Snap</button><button type="button" id="btnStkCur">＋ Current</button><button type="button" id="btnStkClear" style="flex:0 0 64px">Clear</button></div>
      <div id="stkThumbs" class="bthumbs"></div>
      <div class="grid2">
        <label class="sl">Layout<select id="stkLayout"><option value="stickers" selected>Stickers in a grid</option><option value="g22">Collage 2 × 2</option><option value="v2">Collage 2 stacked</option><option value="v3">Collage 3 stacked</option><option value="h2">Collage side by side</option><option value="l12">Collage 1 big + 2</option><option value="l21">Collage 2 + 1 big</option><option value="big">Collage 1 big + 3</option><option value="pile">Polaroid pile</option></select></label>
        <label class="sl">Shape<select id="stkShape"><option value="circle" selected>Circle</option><option value="round">Rounded</option><option value="square">Square</option><option value="heart">Heart</option><option value="star">Star</option></select></label>
        <label class="sl">Grid: columns<select id="stkCols"><option value="1">1 · Large</option><option value="2" selected>2 · Medium</option><option value="3">3 · Small</option><option value="4">4</option><option value="5">5</option><option value="6">6 · Tiny</option></select></label>
        <label class="sl">Rows<select id="stkRows"><option value="0">As many as photos</option><option value="1">1</option><option value="2" selected>2</option><option value="3">3</option><option value="4">4</option><option value="6">6</option><option value="8">8</option></select></label>
        <label class="sl">Spacing <b id="stkGapV">16</b><input id="stkGap" type="range" min="0" max="40" value="16"></label>
        <label class="sl">Paper<select id="stkOut"><option value="thermal" selected>Thermal roll (48 mm)</option><option value="pdf">PDF · A4 sheet</option></select></label>
      </div>
      <div class="chkrow"><label class="chk"><input type="checkbox" id="stkCut" checked> Dashed cut line</label><label class="chk"><input type="checkbox" id="stkFill" checked> Repeat photos to fill the grid</label><label class="chk"><input type="checkbox" id="stkFilter" checked> Show the print filter</label></div>
      <p id="stkSizeInfo" class="bhint"></p>
      <div class="row"><button type="button" id="btnStkPdf" class="pill" hidden>📄 Open the A4 PDF</button></div>
    </div>
  </div>
</div>`
});
