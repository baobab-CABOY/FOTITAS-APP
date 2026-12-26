/* MOD blend · Face Blend. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'blend', card: 'tabBlendCard', icon: '🎭', name: 'Face Blend',
  desc: 'Two faces become one (face model downloads when opened)',
  family: 'make',
  on: () => !!(src && src.mod === 'blend'),
  tabs: {Photos: '~fb-slots ^fbSwap fbMsg', Style: 'fbT fbArea fbStyle fbWhoRow fbPiecesRow', Adjust: 'fbFeatherRow fbSize fbShape fbTone fbMesh'},
  help: () => ({t: 'Face Blend', what: 'Add face A and face B: the faces are found automatically, warped to the shape in between and mixed. The face model (about 19 MB) downloads the first time you open this mod.', pic: HSVG('<circle cx="70" cy="58" r="34"/><circle cx="130" cy="58" r="34"/>'), ideas: ['You and your best friend as one person.', 'Parent + child.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card blend-card" id="tabBlendCard">
  <button type="button" class="tab-toggle" data-target="tabBlendBody">
    <span class="chev">🎭 Face Blend</span>
    <span class="tab-dot" id="dotBlend"></span>
  </button>
  <div class="tab-body" id="tabBlendBody" hidden>
    <div class="fb-slots">
      <div class="fb-slot">
        <canvas id="fbThumbA" width="120" height="150"></canvas>
        <div class="fb-btns fb-row"><button type="button" id="fbSnapA" title="Live selfie camera, 3 s timer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg></button><button type="button" id="fbCamA" title="Phone camera app"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg></button><button type="button" id="fbLibA" title="Photo library"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 17l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6" fill="currentColor"/></svg></button></div>
      </div>
      <div class="fb-slot">
        <canvas id="fbThumbB" width="120" height="150"></canvas>
        <div class="fb-btns fb-row"><button type="button" id="fbSnapB" title="Live selfie camera, 3 s timer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg></button><button type="button" id="fbCamB" title="Phone camera app"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg></button><button type="button" id="fbLibB" title="Photo library"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 17l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6" fill="currentColor"/></svg></button></div>
      </div>
    </div>
    <label class="sl">A ← mix → B<input id="fbT" type="range" min="0" max="100" value="50"></label>
    <div class="grid2">
      <label class="sl">Blend<select id="fbArea"><option value="faceA" selected>Face only · A's hair &amp; background</option><option value="faceB">Face only · B's hair &amp; background</option><option value="all">Whole photo</option></select></label>
      <label class="sl">Style<select id="fbStyle"><option value="mix" selected>Smooth mix</option><option value="eyes">Eyes only</option><option value="mouth">Mouth only</option><option value="ghost">Ghost (see-through)</option><option value="split">Half &amp; half</option><option value="stripes">Stripes</option><option value="checker">Checkerboard</option><option value="mosaic">Mosaic pieces</option><option value="rings">Rings</option></select></label>
      <div class="sl" id="fbWhoRow" hidden>Taken from<div class="row fb-who"><button type="button" class="pill active" data-fbwho="B">B</button><button type="button" class="pill" data-fbwho="A">A</button></div></div>
      <label class="sl" id="fbPiecesRow" hidden>Pieces <b id="fbPiecesV">8</b><input id="fbPieces" type="range" min="2" max="24" value="8"></label>
      <label class="sl" id="fbFeatherRow" hidden>Soft edges <b id="fbFeatherV">3</b><input id="fbFeather" type="range" min="0" max="10" value="3"></label>
      <label class="sl">Framing<select id="fbSize"><option value="close">Close-up</option><option value="normal" selected>Head</option><option value="wide">Head &amp; shoulders</option></select></label>
      <label class="sl">Shape<select id="fbShape"><option value="45" selected>Portrait 4:5</option><option value="34">Portrait 3:4</option><option value="sq">Square</option></select></label>
    </div>
    <div class="row" style="gap:14px"><label class="chk"><input type="checkbox" id="fbTone" checked> Match skin tone</label><label class="chk"><input type="checkbox" id="fbMesh"> Show mesh</label></div>
    <div class="row" style="margin-top:6px"><button type="button" id="fbSwap">⇄ Swap A / B</button><button type="button" id="fbClear" style="flex:0 0 80px">Clear</button></div>
    <div id="fbMsg" class="pano-status" style="min-height:16px"></div>
  </div>
</div>`
});
