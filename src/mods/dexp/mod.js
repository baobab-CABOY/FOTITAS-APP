/* MOD dexp · Double Exposure. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'dexp', card: 'tabDexpCard', icon: '🎞', name: 'Double Exposure',
  desc: 'Blend two photos',
  family: 'make',
  on: () => !!(src && src.mod === 'dexp'),
  tabs: {Photos: '~stereo-slots ^btnDexpSwap', Style: 'dexpMode dexpMixWrap dexpThresh', Adjust: '=Picture_A dexpAX dexpAY dexpAZ dexpAR =Picture_B dexpBX dexpBY dexpBZ dexpBR'},
  help: () => ({t: 'Double Exposure', what: 'Blends two photos into one, like old film shot twice: a face filled with trees, a city inside a silhouette.',
    pic: HSVG('<circle cx="80" cy="55" r="34"/><circle cx="120" cy="55" r="34"/><path d="M100 30v50"/>'),
    ideas: ['Profile portrait + a forest.', 'Two friends blended into one face.', 'Your hand + the sky.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card dexp-card" id="tabDexpCard">
  <button type="button" class="tab-toggle" data-target="tabDexpBody">
    <span class="chev">🎞 Double Exposure</span>
    <span class="tab-dot" id="dotDexp" style="--dotc:#f59e0b"></span><span id="dexpBadge" hidden></span>
  </button>
  <div class="tab-body" id="tabDexpBody" hidden>
    <div class="stereo-slots">
      <div class="stereo-slot" id="slotDexpA">
        <div class="slot-head">
          <strong>EXPOSURE A (BASE)</strong>
          <button type="button" id="btnClearDexpA" class="slot-x" title="Clear A">✕</button>
        </div>
        <div class="stereo-media">
          <video id="vidDexpA" playsinline muted autoplay hidden></video>
          <canvas id="cvDexpA" width="200" height="150"></canvas>
        </div>
        <div class="stereo-slot-btns">
          <button type="button" id="btnSnapDexpA">📷 Snap A</button>
          <button type="button" id="btnCurDexpA" title="Use the picture on the stage">▣ Current</button>
          <button type="button" id="btnLoadDexpA">🖼 File</button>
        </div>
      </div>
      <div class="stereo-slot" id="slotDexpB">
        <div class="slot-head">
          <strong>EXPOSURE B (OVERLAY)</strong>
          <button type="button" id="btnClearDexpB" class="slot-x" title="Clear B">✕</button>
        </div>
        <div class="stereo-media">
          <video id="vidDexpB" playsinline muted autoplay hidden></video>
          <canvas id="cvDexpB" width="200" height="150"></canvas>
        </div>
        <div class="stereo-slot-btns">
          <button type="button" id="btnSnapDexpB">📷 Snap B</button>
          <button type="button" id="btnCurDexpB" title="Use the picture on the stage">▣ Current</button>
          <button type="button" id="btnLoadDexpB">🖼 File</button>
        </div>
      </div>
    </div>

    <div class="grid2">
      <label class="sl" style="margin-top:0">Blend Mode
        <select id="dexpMode">
          <option value="silhouette" selected>Silhouette Mask (A cuts B)</option>
          <option value="hilo">Highlights of A → Shadows of B</option>
          <option value="screen">Additive Screen (Lighten)</option>
          <option value="multiply">Darkroom Multiply (Shadows)</option>
          <option value="xor">Phase Interference (XOR)</option>
        </select>
      </label>
      <div class="grid2" style="gap:6px">
      <label class="sl" id="dexpMixWrap" style="margin-top:0">Mix <b id="dxmv">65%</b>
        <input id="dexpMix" type="range" min="0" max="100" value="65">
      </label>
      <label class="sl" style="margin-top:0">High / low <b id="dxtv">100</b>
        <input id="dexpThresh" type="range" min="10" max="245" value="100">
      </label>
      </div>
    </div>

    <div class="grid3">
      <label class="sl">A pos X <b id="dxaxv">0</b><input id="dexpAX" type="range" min="-100" max="100" value="0"></label>
      <label class="sl">A pos Y <b id="dxayv">0</b><input id="dexpAY" type="range" min="-100" max="100" value="0"></label>
      <label class="sl">A zoom <b id="dxazv">100%</b><input id="dexpAZ" type="range" min="100" max="300" value="100"></label>
      <label class="sl">A turn <b id="dxarv">0°</b><input id="dexpAR" type="range" min="-180" max="180" value="0"></label>
    </div>

    <div class="grid3">
      <label class="sl">B pos X <b id="dxpxv">0</b><input id="dexpBX" type="range" min="-100" max="100" value="0"></label>
      <label class="sl">B pos Y <b id="dxpyv">0</b><input id="dexpBY" type="range" min="-100" max="100" value="0"></label>
      <label class="sl">B zoom <b id="dxpzv">100%</b><input id="dexpBZ" type="range" min="100" max="300" value="100"></label>
      <label class="sl">B turn <b id="dxbrv">0°</b><input id="dexpBR" type="range" min="-180" max="180" value="0"></label>
    </div>

    <div class="row" style="margin-top:8px">
      <button type="button" id="btnDexpSwap">⇄ Swap A / B</button>
    </div>
  </div>
</div>`
});
