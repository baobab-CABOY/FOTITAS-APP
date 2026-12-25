/* MOD mural · Mural. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'mural', card: 'tabPanoCard', icon: '🌅', name: 'Mural',
  desc: 'Stitch photos into one long print',
  family: 'make',
  on: () => !!(src && src.mod === 'fresco'),
  tabs: {Photos: '^btnPanoSnap panoFrameList panoBadge', Adjust: '^btnPanoAlign panoOverlap panoExp panoSeam panoVig panoDir', Finish: 'panoRes panoLineMs panoRestEvery panoRest'},
  help: () => ({t: 'Mural', what: 'Stitches several photos into one very long print (up to metres). Add frames from the camera or the library, reorder them, print.',
    pic: HSVG('<rect x="10" y="30" width="180" height="50"/><path d="M10 70l30-25 25 20 30-30 35 30 25-15 35 25"/><path d="M55 30v50M100 30v50M145 30v50" stroke-dasharray="4 4"/>'),
    ideas: ['Walk down a street and shoot every 5 steps.', 'Make a timeline of a day: one photo per hour.', 'SD mode if you add many photos on a phone.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card pano-card" id="tabPanoCard">
  <button type="button" class="tab-toggle" data-target="tabPanoBody">
    <span class="chev">🌅 Mural</span>
    <span class="tab-dot" id="dotPano" style="--dotc:#0d9488"></span>
  </button>
  <div class="tab-body" id="tabPanoBody" hidden>
    <p style="font-size:11.5px;color:var(--mut);margin:0 0 8px">
      Add as many photos as you like (camera or library). They stitch automatically, in this order. Zoom and arrows only help you look closer, they never crop the mural.
    </p>
    <div class="row">
      <button type="button" id="btnPanoSnap" style="background:var(--accent2);color:#fff" title="Takes a frame from the live camera">● Live frame</button>
      <button type="button" id="btnPanoLoad">🖼 Add Files</button>
      <button type="button" id="btnPanoRoll" title="Pick frames from your Camera Roll">🎞 From roll</button>
      <button type="button" id="btnPanoCur" title="Add the photo on the stage">＋ Current photo</button>
      <button type="button" id="btnPanoClear" style="flex:0 0 74px">Clear</button>
    </div>
    <div id="panoFrameList" style="margin-top:8px;font-size:11.5px;color:var(--mut)">No frames yet.</div>
    <div id="panoBadge" class="pano-status"></div>
    <label class="sl" style="margin-top:6px">Quality
      <select id="panoRes">
        <option value="sd" selected>SD · phone-safe (frames ≤ 1280 px, best for many photos)</option>
        <option value="hd">HD · full detail (frames ≤ 4096 px, few photos)</option>
      </select>
    </label>
    <div class="grid2" style="margin-top:6px">
      <label class="sl" style="margin-top:0">Stitch Direction
        <select id="panoDir">
          <option value="horizontal" selected>Horizontal (Left → Right)</option>
          <option value="vertical">Vertical (Top → Bottom, reviewed sideways)</option>
        </select>
      </label>
      <label class="sl" style="margin-top:0">Line send delay
        <select id="panoLineMs"><option value="0" selected>Default</option><option value="10">10 ms / line</option><option value="20">20 ms</option><option value="30">30 ms</option><option value="45">45 ms</option><option value="60">60 ms · slowest</option></select>
      </label>
    </div>
    <div class="grid2">
      <label class="sl">Rest every
        <select id="panoRestEvery"><option value="0.5">0.5 cm</option><option value="1">1 cm</option><option value="2">2 cm</option><option value="3" selected>3 cm</option><option value="5">5 cm</option><option value="10">10 cm</option></select>
      </label>
      <label class="sl">Rest for
        <select id="panoRest"><option value="0">Off (no rest)</option><option value="1">1 s</option><option value="2" selected>2 s</option><option value="3">3 s</option><option value="4">4 s</option><option value="6">6 s</option><option value="8">8 s</option><option value="12">12 s</option><option value="15">15 s</option></select>
      </label>
    </div>
    <p style="font-size:11px;color:var(--mut);margin:4px 0 0">The printer pauses between blocks so the head cools and never jams. Used only when printing a mural.</p>
    <label class="sl">Overlap &amp; Feather Blend <b id="povOverlap">25%</b>
      <input id="panoOverlap" type="range" min="5" max="60" value="25">
    </label>
    <label class="sl">Exposure match (aligns each photo's lightness) <b id="povExp">0%</b>
      <input id="panoExp" type="range" min="0" max="100" value="0">
    </label>
    <p class="label" style="margin-top:10px">Fine-tune the joins</p>
    <div class="row">
      <button type="button" id="btnPanoAlign" title="Finds how each photo lines up with the one before it">✨ Auto-align</button>
      <button type="button" id="btnPanoStraight" style="flex:0 0 auto" title="Forget all alignment nudges">↺ Straighten</button>
    </div>
    <p class="bhint" style="margin:4px 0 0">Or nudge a photo by hand with ↑ ↓ ‹ › under it.</p>
    <div class="grid2">
      <label class="sl">Join style
        <select id="panoSeam"><option value="feather" selected>Soft fade</option><option value="smooth">Extra smooth</option><option value="hard">Clean cut</option></select>
      </label>
      <label class="sl">Lens edge fix <b id="povVig">0%</b>
        <input id="panoVig" type="range" min="0" max="100" value="0">
      </label>
    </div>
  </div>
</div>`
});
