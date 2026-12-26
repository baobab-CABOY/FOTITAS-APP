/* MOD stereo · Stereoscopic 3D. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'stereo', card: 'tabStereoCard', icon: '👓', name: 'Stereoscopic 3D',
  desc: '3D card from two shots',
  family: 'experience',
  on: () => !!(src && src.mod === 'stereo'),
  tabs: {Photos: '~stereo-slots ^btnStereoAlign', Adjust: 'stereoMode stereoWindow stEyeShape ~st-adj', Finish: '^btnStView ~stereo-tip', More: '=Import_a_3D_photo ^btnStereoImport'},
  help: () => ({t: 'Stereoscopic 3D', what: 'Two photos taken a few cm apart become a 3D card you can see with crossed eyes or a cheap viewer.',
    pic: HSVG('<rect x="20" y="25" width="75" height="60"/><rect x="105" y="25" width="75" height="60"/><circle cx="55" cy="55" r="12"/><circle cx="142" cy="55" r="12"/>'),
    ideas: ['Step 6 cm sideways between the two shots.', 'Close objects (a hand, a cup) look the most 3D.', 'Make a set of 3D postcards.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card stereo-card" id="tabStereoCard">
  <button type="button" class="tab-toggle" data-target="tabStereoBody">
    <span class="chev">👓 Stereoscopic 3D</span>
    <span class="tab-dot" id="dotStereo" style="--dotc:#e11d48"></span><span id="stereoMetrics" hidden></span>
  </button>
  <div class="tab-body" id="tabStereoBody" hidden>
    <div class="stereo-slots">
      <div class="stereo-slot" id="slotL">
        <div class="slot-head">
          <strong>LEFT EYE (L)</strong>
          <button type="button" id="btnClearL" class="slot-x" title="Clear Left Eye & restart live">✕</button>
        </div>
        <div class="stereo-media">
          <video id="vidStereoL" playsinline muted autoplay hidden></video>
          <canvas id="cvStereoL" width="200" height="150"></canvas>
          <div class="slot-guide"></div>
        </div>
        <div class="stereo-slot-btns">
          <button type="button" id="btnSnapL">📷 Snap L</button>
          <button type="button" id="btnLoadL">🖼 File</button>
        </div>
      </div>
      <div class="stereo-slot" id="slotR">
        <div class="slot-head">
          <strong>RIGHT EYE (R)</strong>
          <button type="button" id="btnClearR" class="slot-x" title="Clear Right Eye & restart live">✕</button>
        </div>
        <div class="stereo-media">
          <video id="vidStereoR" playsinline muted autoplay hidden></video>
          <canvas id="cvStereoR" width="200" height="150"></canvas>
          <div class="slot-guide"></div>
        </div>
        <div class="stereo-slot-btns">
          <button type="button" id="btnSnapR">📷 Snap R</button>
          <button type="button" id="btnLoadR">🖼 File</button>
        </div>
      </div>
    </div>
    <div class="row">
      <button type="button" id="btnStereoChaCha" hidden>⚡ AUTO</button>
      <button type="button" id="btnStereoAlign">🎯 Auto-Align &amp; Build</button>
      <button type="button" id="btnStereoSwap" style="flex:0 0 46px" title="Swap Left & Right">⇄</button>
      <button type="button" id="btnStereoClearAll" style="flex:0 0 46px" title="Clear Both Eyes">✕</button>
    </div>
    <div class="grid2" style="margin-top:6px">
      <label class="sl" style="margin-top:4px">Viewer Layout
        <select id="stereoMode">
          <option value="sideways65">Sideways 65mm Card (full 58mm)</option>
          <option value="anaglyph">Red/Cyan Anaglyph</option>
          <option value="wiggle">Preview Wiggle (2D Print)</option>
        </select>
      </label>
      <label class="sl" style="margin-top:4px">Stereo Window <b id="swv">0px</b>
        <input id="stereoWindow" type="range" min="-24" max="24" value="0">
      </label>
    </div>
    <details class="st-adj" style="margin-top:6px"><summary>🔧 Fine-tune the alignment</summary>
      <label class="sl">Up / down <b id="stAdjYV">0px</b><input id="stAdjY" type="range" min="-40" max="40" value="0"></label>
      <label class="sl">Tilt <b id="stAdjRV">0.0°</b><input id="stAdjR" type="range" min="-30" max="30" value="0"></label>
      <label class="sl">Depth (left / right) <b id="stAdjXV">0px</b><input id="stAdjX" type="range" min="-40" max="40" value="0"></label>
      <button type="button" id="btnStAdj0" class="pill">Reset fine-tune</button>
    </details>
    <div class="row" style="margin-top:6px"><button type="button" id="btnStView" class="pill" title="See the card the way you hold it in the viewer">👓 View for glasses</button><button type="button" id="btnStFull" class="pill">⛶ Full screen</button></div>
    <p class="label" style="margin-top:10px">📥 Import a 3D photo</p>
    <div class="row">
      <select id="stereoImportType" aria-label="3D photo type" style="flex:1 1 auto">
        <option value="auto" selected>Auto (MPO, or side by side L | R)</option>
        <option value="sbs">Side by side · parallel (L | R)</option>
        <option value="cross">Side by side · cross-eyed (R | L)</option>
        <option value="ou">Over / under (L on top)</option>
      </select>
      <button type="button" id="btnStereoImport" style="flex:0 0 auto">📥 Import</button>
    </div>
    <p class="bhint" style="margin:4px 0 0">For pairs from i3DSteroid and similar apps: one side-by-side image (or an .mpo file). Borders are trimmed and it is fitted to the 3D card. Pick cross-eyed if the left and right look swapped.</p>
    <input id="fStereoSBS" type="file" accept="image/*,.mpo,.MPO" hidden>
    <div class="grid2">
      <label class="sl own-zoom">Zoom <b id="stZoomV">100%</b><input id="stZoom" type="range" min="100" max="300" value="100"></label>
      <label class="sl" style="margin-top:0">Eye shape<select id="stEyeShape"><option value="land" selected>Landscape 4:3</option><option value="sq">Square</option><option value="port">Portrait 3:4</option><option value="orig">As shot</option></select></label>
      <label class="sl own-zoom">← Move → <b id="stPanXV">0</b><input id="stPanX" type="range" min="-100" max="100" value="0"></label>
      <label class="sl own-zoom">↑ Move ↓ <b id="stPanYV">0</b><input id="stPanY" type="range" min="-100" max="100" value="0"></label>
    </div>
    <p class="bhint" style="margin:4px 0 0">Both eyes are cropped by exactly the same window, so the 3D depth stays right. The main zoom only looks closer at the card, it never cuts it.</p>
    <div class="stereo-tip">
      <p class="bhint" style="margin:8px 0 4px"><b>Best dither for 3D: Stucki.</b> It keeps the finest detail at 384 dots, and its dots follow the picture, so both eyes see matching texture. Avoid Bayer, halftone and lines: their fixed grid looks like a flat screen in front of the 3D.</p>
      <button type="button" id="btnStereoDither" class="pill">Use Stucki for 3D</button>
    </div>
  </div>
</div>`
});
