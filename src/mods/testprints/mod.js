/* MOD testprints · Test prints. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'testprints', card: 'tabTestprintsCard', icon: '🎞', name: 'Test prints',
  desc: 'Your picture many times on one print, each a little different',
  family: 'root',
  on: () => !!(src && src.mod === 'testprints'),
  off: () => STK.giveStage('tabTestprintsCard'),
  again: () => tpRun(),
  tabs: {Start: 'tpHint tpShow tpX tpY ^tpUse', Edit: '=Left_to_right tpA tpAn tpAr =Top_to_bottom tpB tpBn tpBr tpSet', Finish: 'tpGap tpLabels'},
  help: () => ({t: 'Test prints', what: 'The darkroom test strip: one print with many versions. Choose what changes from left to right and from top to bottom, how many, and how far from your Look of now. Print, choose the best one on paper, touch it on the screen: your Look becomes that one.', pic: HSVG('<path d="M40 20h30v24H40zM84 20h30v24H84zM128 20h30v24h-30zM40 60h30v24H40zM84 60h30v24H84zM128 60h30v24h-30z"/>'), ideas: ['Brightness across, contrast down: 9 versions, 5 cm of paper.', 'All the dithers on the same face.', 'One picture in strips, like in a darkroom.']}),
  sizes: [],   /* the test is the printer's own dots */
  panel: String.raw`<div class="card tab-card" id="tabTestprintsCard">
  <button type="button" class="tab-toggle" data-target="tabTestprintsBody"><span class="chev">🎞 Test prints</span></button>
  <div class="tab-body" id="tabTestprintsBody" hidden>
    <p class="bhint" id="tpHint"></p>
    <label class="sl">Each test shows<select id="tpShow"><option value="whole">The whole picture, small</option><option value="detail">A detail, at its real size</option><option value="strip">Its own part of one big picture</option></select></label>
    <label class="sl">Detail: left / right <b id="tpXV">50</b><input id="tpX" type="range" min="0" max="100" value="50"></label>
    <label class="sl">Detail: up / down <b id="tpYV">50</b><input id="tpY" type="range" min="0" max="100" value="50"></label>
    <div class="row"><button type="button" class="pill cap-start" id="tpUse" disabled>Touch the best one on the picture</button></div>
    <label class="sl">What changes<select id="tpA"></select></label>
    <label class="sl">How many <b id="tpAnV">3</b><input id="tpAn" type="range" min="1" max="6" value="3"></label>
    <label class="sl">How far from now <b id="tpArV">30 %</b><input id="tpAr" type="range" min="5" max="100" step="5" value="30"></label>
    <label class="sl">What changes<select id="tpB"></select></label>
    <label class="sl">How many <b id="tpBnV">3</b><input id="tpBn" type="range" min="1" max="10" value="3"></label>
    <label class="sl">How far from now <b id="tpBrV">30 %</b><input id="tpBr" type="range" min="5" max="100" step="5" value="30"></label>
    <label class="sl">Shaders to test<select id="tpSet"></select></label>
    <label class="sl">Space between <b id="tpGapV">1 mm</b><input id="tpGap" type="range" min="0" max="5" step="0.5" value="1"></label>
    <label class="chk"><input id="tpLabels" type="checkbox" checked> <span>Number and settings under each test</span></label>
  </div>
</div>`
});
