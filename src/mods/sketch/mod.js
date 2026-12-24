/* MOD sketch · Sketch. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'sketch', card: 'tabSketchCard', icon: '✏️', name: 'Sketch',
  desc: 'Pencil, ink, charcoal, hatching, live',
  family: 'transform',
  on: () => fxOn('sketch'),
  ownPicture: false,   /* it works on your picture; it does not make another one */
  off: () => { betaFx = null; },
  reset: () => { betaFx = null; },
  help: () => ({t: 'Sketch', what: 'Turns the photo into a drawing: pencil, ink, charcoal, hatching, comic or contours. Live.', pic: HSVG('<path d="M40 90l30-50 30 30 30-40 30 60"/>'), ideas: ['Colouring pages for kids.', 'An ink drawing of your house.']}),
  sizes: ['sd', 'hd'],
  hdLive: (photo, side) => sketch2(photo, {...skOptions(), big: Math.min(side, 1600)}),
  panel: String.raw`<div class="card tab-card" id="tabSketchCard" data-bm="sketch">
  <button type="button" class="tab-toggle" data-target="tabSketchBody"><span class="chev">✏️ Sketch</span><span class="tab-dot" id="dotSketch"></span></button>
  <div class="tab-body" id="tabSketchBody" hidden>
    <div class="bpanel" data-bm="sketch" hidden>
      <p class="bhint">Always live, even on the camera. Line drawings print cleaner than shaded photos.</p>
      <div class="grid2">
        <label class="sl">Style<select id="skMode"><option value="pencil" selected>Pencil</option><option value="line">Ink line</option><option value="charcoal">Charcoal</option><option value="hatch">Cross-hatching</option><option value="comic">Comic (ink + black)</option><option value="contour">Contours</option></select></label>
        <label class="sl">Line thickness <b id="skThickV">1</b><input id="skThick" type="range" min="0" max="4" value="1"></label>
        <label class="sl">Detail <b id="skRV">fine</b><input id="skR" type="range" min="1" max="5" value="1"></label>
        <label class="sl">Line strength<input id="skGain" type="range" min="1" max="10" value="3"></label>
        <label class="sl">Shading<input id="skShade" type="range" min="0" max="80" value="15"></label>
        <label class="sl">Clean-up (fewer specks)<input id="skClean" type="range" min="0" max="3" value="1"></label>
      </div>
    </div>
  </div>
</div>`
});
