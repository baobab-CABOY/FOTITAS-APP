/* MOD optical · Optical. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'optical', card: 'tabOpticCard', icon: '🌀', name: 'Optical',
  desc: 'Op-art patterns and long strips',
  family: 'make',
  on: () => !!(src && src.mod === 'optic') || activeZineSubTab === 'p3Optic',
  off: () => { if(activeZineSubTab === 'p3Optic') activeZineSubTab = stickerTab(); },
  reset: () => { activeZineSubTab = 'p3Sticker'; },
  tabs: {Style: 'opticPattern btnOpticDice opticFreq opticFreq2 opticOffX opticOffY opticTwist opticWarp opticPinch opticFolds opticPhase opticPoster', Text: 'opticOverlayText opticTextMode opticTextStyle opticTextBlend opticTextX opticTextY opticTextZoom', Finish: 'opticLenCm opticFit opticFade btnOpticWhole opticLenInfo'},
  root: '#p3Optic',
  help: () => ({t: 'Optical', what: 'Op-art generator: moiré rings, spirals, waves and more. Set a paper length to print one long continuous strip.',
    pic: HSVG('<circle cx="100" cy="55" r="40"/><circle cx="100" cy="55" r="28"/><circle cx="100" cy="55" r="16"/><circle cx="108" cy="50" r="40"/>'),
    ideas: ['A 3 m spiral strip as a party streamer.', 'Moiré rings behind a word.', 'Kaleidoscope folds for a hypnotic poster.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabOpticCard">
  <button type="button" class="tab-toggle" data-target="tabOpticBody">
    <span class="chev">🌀 Optical</span>
    <span class="tab-dot" id="dotOptic" style="--dotc:#6366f1"></span>
  </button>
  <div class="tab-body" id="tabOpticBody" hidden>
    <div id="p3Optic">
      <div class="optic-len">
        <div class="grid2">
          <label class="sl" style="margin-top:0">Total paper length (cm) <input id="opticLenCm" type="number" min="0" max="500" step="1" value="0" inputmode="decimal"></label>
          <label class="sl" style="margin-top:0">Repeat / Alter Mode
            <select id="opticFit">
              <option value="evolve" selected>Ever-changing flow (never repeats)</option>
              <option value="seamless">Seamless repeat, every tile different</option>
              <option value="repeat">Mirror Tiles (Seamless)</option>
              <option value="tile">Standard Tile Repeat</option>
              <option value="flipY">Alternating Flip-Y Tiles</option>
              <option value="brick">Offset Brick Shift</option>
              <option value="wave">Wave-Displaced Repeat</option>
            </select>
          </label>
        </div>
        <label class="sl">Fade between tiles <b id="opticFadeV">0%</b><input id="opticFade" type="range" min="0" max="100" step="5" value="0"></label>
        <div class="row"><button type="button" id="btnOpticDice" class="pill">🎲 Surprise me</button><button type="button" id="btnOpticWhole" class="pill">🔍 Whole strip, as printed</button></div>
        <p id="opticLenInfo" style="font-size:11.5px;color:var(--mut);margin:6px 0 0">0 = single square (4.8 cm). Enter e.g. 300 for a continuous 3 m strip.</p>
      </div>

      <div class="grid2" style="margin-top:8px">
        <select id="opticPattern">
          <option value="moire">1. Interference Moiré Rings</option>
          <option value="spiral">2. Hypnotic Op-Art Spiral</option>
          <option value="sunburst">3. Cyanotype Sunburst</option>
          <option value="waves">4. Caustic Water Waves</option>
          <option value="voronoi">5. Kaleido Prism Lattice</option>
          <option value="glitch">6. Scanline CRT Harmonics</option>
        </select>
        <select id="opticTextMode">
          <option value="clean" selected>Overlay Text: Crisp Stamp</option>
          <option value="warp">Overlay Text: Rippled / Warped</option>
        </select>
      </div>

      <div class="grid2" style="margin-top:6px">
        <label class="sl" style="margin-top:0">Text Style
          <select id="opticTextStyle">
            <option value="mono" selected>Mono Bold</option>
            <option value="serif">Editorial Serif</option>
            <option value="stamp">Hollow Outline</option>
            <option value="boxed">Solid Banner Box</option>
          </select>
        </label>
        <label class="sl" style="margin-top:0">Text Blend
          <select id="opticTextBlend">
            <option value="source-over" selected>Normal Ink</option>
            <option value="multiply">Multiply (Darken)</option>
            <option value="screen">Screen (Lighten)</option>
            <option value="difference">Difference (Phase)</option>
            <option value="exclusion">Exclusion (Invert)</option>
          </select>
        </label>
      </div>

      <input id="opticOverlayText" placeholder="Overall image text (rendered once, never repeated)…" maxlength="36" style="margin-top:6px">

      <div class="grid3" style="margin-top:4px">
        <label class="sl">Text X <b id="otxv">0</b><input id="opticTextX" type="range" min="-150" max="150" value="0"></label>
        <label class="sl">Text Y <b id="otyv">0</b><input id="opticTextY" type="range" min="-150" max="150" value="0"></label>
        <label class="sl">Text Zoom <b id="otzv">100%</b><input id="opticTextZoom" type="range" min="40" max="300" step="5" value="100"></label>
      </div>

      <div class="grid2" style="margin-top:4px">
        <label class="sl">1. Frequency <b id="opv1">18</b><input id="opticFreq" type="range" min="4" max="48" value="18"></label>
        <label class="sl">2. Second Layer <b id="opv2">19</b><input id="opticFreq2" type="range" min="4" max="48" value="19"></label>
        <label class="sl">3. Offset X <b id="opv3">26</b><input id="opticOffX" type="range" min="-120" max="120" value="26"></label>
        <label class="sl">4. Offset Y <b id="opv4">-18</b><input id="opticOffY" type="range" min="-120" max="120" value="-18"></label>
        <label class="sl">5. Twist / Angle <b id="opv5">0°</b><input id="opticTwist" type="range" min="-180" max="180" value="0"></label>
        <label class="sl">6. Contrast / Warp <b id="opv6">1.0</b><input id="opticWarp" type="range" min="0.4" max="3.0" step="0.1" value="1.0"></label>
        <label class="sl">7. Radial Pinch <b id="opv7">0.0</b><input id="opticPinch" type="range" min="-2.5" max="2.5" step="0.1" value="0.0"></label>
        <label class="sl">8. Kaleidoscope Folds <b id="opv8">1</b><input id="opticFolds" type="range" min="1" max="12" step="1" value="1"></label>
        <label class="sl">9. Phase Drift <b id="opv9">0.0</b><input id="opticPhase" type="range" min="0" max="6.28" step="0.1" value="0.0"></label>
        <label class="sl">10. Posterize Bands <b id="opv10">0</b><input id="opticPoster" type="range" min="0" max="12" step="1" value="0"></label>
      </div>
    </div>
  </div>
</div>`
});
