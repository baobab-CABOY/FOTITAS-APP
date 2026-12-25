/* MOD doodle · Doodle. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'doodle', card: 'tabDoodleCard', icon: '🖍', name: 'Doodle',
  desc: 'Draw on the picture, rulers and symmetry',
  family: 'transform', beta: true,
  on: () => bmOn('doodle') || document.body.classList.contains('doodling') || !!(src && src.doodled),
  off: () => { try{ DP2_noKeep(); dpShow(false); dpZoom(1); }catch(_){} if(src && src.doodled && src.base){ src = src.base; src.keepView = true; } },
  reset: () => { DP2_noKeep(); dpShow(false); document.body.classList.remove('doodling'); },
  help: () => ({t: 'Doodle (BETA)', what: 'Draw on the main picture with ink, pencil, marker or spray, with rulers, symmetry and a grid.', pic: HSVG('<path d="M30 90c20-40 40-50 60-20s40 10 60-40"/>'), ideas: ['Moustaches on everyone.', 'A symmetrical mandala.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabDoodleCard" data-bm="doodle">
  <button type="button" class="tab-toggle" data-target="tabDoodleBody"><span class="chev">🖍 Doodle <i class="beta-chip">BETA</i></span><span class="tab-dot" id="dotDoodle"></span></button>
  <div class="tab-body" id="tabDoodleBody" hidden>
    <div class="bpanel" data-bm="doodle" hidden>
      <p class="bhint">Draw right on the main picture. Blank page = start from white.</p>
      <div class="row dp-tools" id="dpTools"></div>
      <div class="grid2">
        <label class="sl">Size <b id="dpSizeV">6</b><input id="dpSize" type="range" min="1" max="40" value="6"></label>
        <label class="sl">Guide<select id="dpGuide"><option value="none" selected>Free hand</option><option value="line">Straight lines (ruler)</option><option value="sym">Mirror symmetry</option><option value="quad">4-way symmetry</option><option value="grid">Grid snap</option></select></label>
        <label class="sl">Smoothing <b id="dpSmoothV">3</b><input id="dpSmooth" type="range" min="0" max="8" value="3"></label>
        <label class="sl">Stabilizer (streamline) <b id="dpStabV">0</b><input id="dpStab" type="range" min="0" max="40" value="0"></label>
        <label class="sl">Page<select id="dpH"><option value="384" selected>Square</option><option value="576">Tall</option><option value="768">Very tall</option></select></label>
      </div>
      <div class="grid2" id="dpGridRow" hidden><label class="sl">Grid size <b id="dpGsV">16</b><input id="dpGs" type="range" min="6" max="64" value="16"></label><label class="sl">Grid shift ← → <b id="dpGxV">0</b><input id="dpGx" type="range" min="0" max="63" value="0"></label><label class="sl">Grid shift ↑ ↓ <b id="dpGyV">0</b><input id="dpGy" type="range" min="0" max="63" value="0"></label></div>
      <div class="row"><button type="button" id="dpClear">Clear</button><button type="button" id="dpBlank">⬜ Blank page</button></div>
      <p class="bhint">↶ ↷ on the picture undo your strokes. Your drawing stays when you close Doodle; open it again to keep drawing.</p>
      <button type="button" id="dpUndo" hidden></button><button type="button" id="dpRedo" hidden></button><button type="button" id="dpSend" hidden></button>
      <canvas id="dpCv" width="384" height="384" hidden></canvas>
    </div>
  </div>
</div>`
});
