/* MOD look · Look. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'look', card: 'tabLookCard', icon: '🎨', name: 'Look',
  desc: 'How the dots are made',
  family: 'look', home: 'lfGrid',
  tabs: {Style: 'offNote presetBar myLooksRow mode invert asciiOpts', Adjust: 'br ct gm th sf lkSharp lkShadow lkHigh lkVig'},
  help: () => ({t: 'Look', what: 'Turns your photo into a black-and-white print: choose a look (dither style) and tune brightness, contrast, gamma and the dot pattern.',
    pic: HSVG('<rect x="20" y="18" width="70" height="74"/><circle cx="55" cy="48" r="14"/><path d="M28 86l20-20 14 12 10-8 14 16"/><path d="M110 55h20"/><path d="M124 48l8 7-8 7"/><rect x="142" y="18" width="40" height="74" fill="#111"/><rect x="148" y="24" width="28" height="50" fill="#fff" stroke="none"/><path d="M150 82h24" stroke="#fff"/>'),
    ideas: ['Try 3 looks on the same photo and print them side by side.', 'Add the date as a caption for a diary page.', 'Polaroid frame + name = instant name tag.']}),
  sizes: ['sd', 'hd'],   /* done by the picture engine itself (legacy/01c) */
  panel: String.raw`<div class="card tab-card lf-card" id="tabLookCard">
  <button type="button" class="tab-toggle" data-target="tabLookBody">
    <span class="chev">🎨 Look</span>
    <span id="lookBadge" class="poster-badge">High-Key Portrait</span>
  </button>
  <div class="tab-body" id="tabLookBody" hidden>
    <p id="offNote" class="pano-status" hidden>Filters OFF: the photo keeps its original colors and resolution. Brightness, contrast, gamma, invert, frame and caption still apply; strips are ignored. Save exports the colour result. Print uses a basic dither.</p>
    <button type="button" class="pill cap-start" id="lkAuto" data-stay>✨ Auto</button>
    <div class="presets" id="presetBar">
      <button type="button" class="pill" data-look="natural">Natural</button>
      <button type="button" class="pill active" data-look="portrait">High-Key Portrait</button>
      <button type="button" class="pill cool-pill" data-look="cutest">💖 Cutest</button>
      <button type="button" class="pill" data-look="lines">〰 Scanlines</button>
      <button type="button" class="pill" data-look="gameboy">Game Boy</button>
      <button type="button" class="pill" data-look="halftone">Halftone</button>
      <button type="button" class="pill" data-look="ascii">ASCII</button>
      <button type="button" class="pill" data-look="blueprint">Blueprint</button>
      <button type="button" class="pill" data-look="off" title="No filter at all: original colors and resolution (for Save / Export)">⊘ Off</button>
    </div>
      <div class="grid2" style="margin-top:6px">
      <label class="sl" style="margin-top:4px">Shader
        <select id="mode" aria-label="Render mode">
          <option value="atk">Atkinson (crisp contrast)</option>
          <option value="fs" selected>Floyd-Steinberg (smooth)</option>
          <option value="stucki">Stucki (sharp detail)</option>
          <option value="bayer">Bayer 8×8 (retro grid)</option>
          <option value="gameboy">Game Boy 4-Shade (128px)</option>
          <option value="halftone">Halftone Comic Dots</option>
          <option value="lines">Engraved Scanlines</option>
          <option value="ascii">ASCII Text Matrix</option>
          <option value="soft">Soft Threshold</option>
          <option value="off">Off · no filter, original colors</option>
        </select>
      </label>
        <label class="sl" style="margin-top:4px">&nbsp;<input id="invert" type="checkbox" style="width:auto"> Invert black &amp; white</label>
      </div>
      <div class="grid2" id="asciiOpts" hidden>
        <label class="sl">Letters<select id="asciiSet"><option value="classic" selected>Classic ramp</option><option value="blocks">Blocks</option><option value="binary">Binary 0 1</option><option value="dots">Dots</option><option value="hatch">Hatching</option><option value="letters">Letters A–Z</option><option value="words">Your words</option></select></label>
        <label class="sl">Letter size <b id="asciiSizeV">8</b><input id="asciiSize" type="range" min="1" max="24" value="8"></label>
        <label class="sl">Spacing <b id="asciiGapV">0</b><input id="asciiGap" type="range" min="0" max="8" value="0"></label>
        <label class="sl" id="asciiTextRow">Your words<input id="asciiText" maxlength="60" value="FOTITAS "></label>
      </div>
      <div class="grid2 lf-sliders">
      <label class="sl">Brightness <b id="brv"></b><input id="br" type="range" min="-100" max="100" value="0"></label>
      <label class="sl">Contrast <b id="ctv"></b><input id="ct" type="range" min="-100" max="100" value="0"></label>
      <label class="sl">Gamma <b id="gmv"></b><input id="gm" type="range" min="0.5" max="2.5" step="0.05" value="1.22"></label>
      <label class="sl">Threshold <b id="thv"></b><input id="th" type="range" min="0" max="255" value="136"></label>
      <label class="sl" id="softRow">Softness (soft threshold) <b id="sfv"></b><input id="sf" type="range" min="0" max="100" value="60"></label>
      <label class="sl">Sharpen <b id="lkSharpV">0</b><input id="lkSharp" type="range" min="0" max="100" value="0"></label>
      <label class="sl">Open the shadows <b id="lkShadowV">0</b><input id="lkShadow" type="range" min="0" max="100" value="0"></label>
      <label class="sl">Save the highlights <b id="lkHighV">0</b><input id="lkHigh" type="range" min="0" max="100" value="0"></label>
      <label class="sl">Vignette <b id="lkVigV">0</b><input id="lkVig" type="range" min="-100" max="100" value="0" title="Right: darker corners · Left: lighter corners"></label>
      </div>
      </div>
</div>`
});
