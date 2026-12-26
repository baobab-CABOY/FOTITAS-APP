/* MOD decoupage · Decoupage. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'decoupage', card: 'tabCollageCard', icon: '✂️', name: 'Decoupage',
  desc: 'Cut out a person, a shape or a sticker outline',
  family: 'transform',
  on: () => !!(src && src.mod === 'collage'),
  tabs: {Start: 'cutAlgo cutGeoRow ^btnCutout cutInfo', Style: 'cutThick cutColor cutBg cutN cutExpr', Adjust: 'cutTol cutShift cutSmooth', Edit: 'cutEditBox'},
  help: () => ({t: 'Decoupage', what: 'Finds the person, animal or object in your photo and gives it a thick outline, so it is easy to cut out with scissors. Add hearts, peace signs or stars around it.',
    pic: HSVG('<path d="M100 18c18 0 26 14 24 28 14 6 18 26 14 50H62c-4-24 0-44 14-50-2-14 6-28 24-28z" stroke-width="7"/><path d="M40 30c4-7 15-2 11 5l-5 7-6-7c-4-7 6-12 10-5" fill="#111" stroke="none"/><circle cx="160" cy="32" r="10"/><path d="M160 22v20M160 32l-7 7M160 32l7 7"/>'),
    ideas: ['Collage day: everyone brings images, cut them out, glue together.', 'White outline + keep the photo = sticker look.', 'Cut out your pet and make a sticker sheet.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabCollageCard">
  <button type="button" class="tab-toggle" data-target="tabCollageBody">
    <span class="chev">✂️ Decoupage</span>
    <span class="tab-dot" id="dotCollage"></span>
  </button>
  <div class="tab-body" id="tabCollageBody" hidden>
    <p class="bhint">Finds the person, animal or object and draws a thick outline around it, ready to cut out. Works best on a plain background (wall, sky, table).</p>
    <label class="sl" style="margin-top:0">How to cut<select id="cutAlgo"><option value="ai" selected>🤖 AI: find people (best)</option><option value="auto">✂ Subject (background colours)</option><option value="people">🙂 People &amp; faces</option><option value="sticker">🏷 Simple sticker outline</option><option value="geo">⬟ Geometric shape</option></select></label>
    <label class="sl" id="cutGeoRow" hidden>Shape<select id="cutGeo"><option value="circle" selected>Circle</option><option value="round">Rounded square</option><option value="star">Star</option><option value="heart">Heart</option><option value="burst">Burst</option></select></label>
    <div class="row"><button type="button" id="btnCutout" class="pill">✂️ Cut out my photo</button><button type="button" id="btnCutUndo" class="pill">↺ Original</button></div>
    <div class="grid2">
      <label class="sl">Outline <b id="cutThickV">14 px</b><input id="cutThick" type="range" min="4" max="40" value="14"></label>
      <label class="sl">Find edges <b id="cutTolV">30</b><input id="cutTol" type="range" min="0" max="100" value="30" title="Low = gentle (keeps more of the subject). High = removes more background."></label>
      <label class="sl">Edge in / out <b id="cutShiftV">0 px</b><input id="cutShift" type="range" min="-24" max="24" value="0" title="Shrink (left) or grow (right) the cut-out edge"></label>
      <label class="sl">Smooth edge <b id="cutSmoothV">2</b><input id="cutSmooth" type="range" min="0" max="6" value="2"></label>
      <label class="sl">Outline colour<select id="cutColor"><option value="black" selected>Black</option><option value="white">White</option></select></label>
      <label class="sl">Around it<select id="cutBg"><option value="white" selected>White paper</option><option value="keep">Keep the photo</option></select></label>
    </div>
    <p class="label" style="margin-top:8px">Expressions around it</p>
    <div id="cutExpr" class="cut-expr">
      <button type="button" data-e="heart" class="active">♥ Hearts</button>
      <button type="button" data-e="peace">☮ Peace</button>
      <button type="button" data-e="star">★ Stars</button>
      <button type="button" data-e="sparkle">✦ Sparkles</button>
      <button type="button" data-e="note">♪ Music</button>
      <button type="button" data-e="bolt">⚡ Bolts</button>
    </div>
    <label class="sl">How many <b id="cutNV">6</b><input id="cutN" type="range" min="0" max="14" value="6"></label>
    <p id="cutInfo" class="bhint"></p>
    <div id="cutEditBox" hidden>
      <p class="label" style="margin-top:8px">✏️ EDGE</p>
      <div id="cutTools" class="cut-expr">
        <button type="button" data-tool="erase" class="active">－ Erase</button>
        <button type="button" data-tool="add">＋ Paint in</button>
        <button type="button" id="btnCutEditUndo">↶ Undo</button>
        <button type="button" id="btnCutEditClear">↺ Clear fixes</button>
      </div>
      <label class="sl">Brush <b id="cutBrushV">18 px</b><input id="cutBrush" type="range" min="4" max="60" value="18"></label>
      <canvas id="cutEditCv" width="384" height="288"></canvas>
      <p class="bhint">Bright = kept, faded = cut away. Erase what should go, paint in what was missed. The cut-out updates as you paint.</p>
    </div>
  </div>
</div>`
});
