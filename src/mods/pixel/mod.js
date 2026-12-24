/* MOD pixel · Pixel Art. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'pixel', card: 'tabPixelCard', icon: '👾', name: 'Pixel Art',
  desc: 'Draw pixel by pixel, or pixelate a photo',
  family: 'transform',
  on: () => !!(typeof PX !== 'undefined' && PX.on),
  ownPicture: false,   /* it works on your picture; it does not make another one */
  off: () => { if(PX.live){ pxLiveStop(); if(stream) stopCam(); } pxPower(false); },
  reset: () => { if(PX.on){ if(PX.live) pxLiveStop(); pxPower(false); } },
  tabs: {Start: '~px-start pxLiveTools pxCols pxFilter pxInfo', Paint: 'pxTools pxPalette', Style: '~px-mode pxPalRow pxBr pxCt'},
  stay: 'pxWrap pxClear pxUndo pxRedo',
  help: () => ({t: 'Pixel Art', what: 'Switch it ON and the stage becomes a pixel canvas. Start from your photo (7 filters + brightness / contrast) or a blank grid, in black & white or a colour palette. Tools: ✏️ Pencil draws pixels · ⌫ Eraser puts paper back · 🪣 Fill colours a whole area · ▦ Dither paints every other pixel (checkerboard shading) · 💧 Pick takes a colour from your drawing · ✋ Move drags the view when zoomed · ⇋ Mirror copies the left half to the right · # Grid shows / hides the lines (never printed) · ↶ ↷ Undo / Redo. Size = how big the canvas is on screen, Zoom = magnify to fix single pixels.',
    pic: HSVG('<path d="M60 30h20v20H60zM80 30h20v20H80zM120 30h20v20h-20zM100 50h20v20h-20zM60 70h20v20H60zM140 70h20v20h-20zM80 90h60v20H80z" fill="#111"/>'),
    ideas: ['A 16-pixel portrait of your cat.', 'Game Boy palette selfie.', 'Mirror mode: draw half a creature, get a whole one.']}),
  sizes: ['sd', 'hd'],
  hd: side => pxCanvasOut(side),   /* the same squares, only bigger: never smoothed */
  panel: String.raw`<div class="card tab-card" id="tabPixelCard">
  <button type="button" class="tab-toggle" data-target="tabPixelBody">
    <span class="chev">👾 Pixel Art</span>
    <span class="tab-dot" id="dotPixel" style="--dotc:#10b981"></span>
  </button>
  <label class="px-switch px-head-sw" title="Pixel Art on / off"><input type="checkbox" id="pxOn" aria-label="Pixel Art on / off"><span class="px-knob" aria-hidden="true"></span><b id="pxOnLabel" hidden></b></label>
  <div class="tab-body" id="tabPixelBody" hidden>
    <div class="row px-start">
      <button type="button" id="pxFromPhoto">📷 From my photo</button>
      <button type="button" id="pxNew">⬜ New blank</button>
      <button type="button" id="pxLive">● Live</button>
    </div>
    <div class="row px-live-tools" id="pxLiveTools" hidden><button type="button" id="pxLiveFlip" class="pill">🔄 Flip camera</button><button type="button" id="pxLiveShot" class="pill cap-start">📸 Take it</button></div>
    <div class="px-mode" role="group" aria-label="Black and white or colour">
      <button type="button" id="pxModeBW">◐ Black &amp; white</button>
      <button type="button" id="pxModeCol" class="active">🎨 Colour</button>
      <input type="checkbox" id="pxColor" hidden checked>
    </div>
    <label class="sl" id="pxPalRow">Palette
      <select id="pxPal"><option value="pico8" selected>PICO-8 · 16</option><option value="sweetie16">Sweetie 16</option><option value="endesga32">Endesga 32</option><option value="gameboy">Game Boy · 4</option><option value="gray4">2-bit grey · 4</option><option value="icecream">Ice cream GB · 4</option><option value="cga">CGA · 4</option><option value="oil6">Oil 6</option><option value="nyx8">Nyx 8</option><option value="slso8">SLSO 8</option><option value="pastel">Pastel 8</option></select>
    </label>
    <div class="grid2">
      <label class="sl">Pixels across
        <select id="pxCols"><option value="16">16 · chunky</option><option value="24">24</option><option value="32">32</option><option value="48">48</option><option value="64">64</option><option value="96">96</option><option value="128">128</option><option value="192" selected>192</option><option value="384">384 · every dot</option></select>
      </label>
      <label class="sl">Photo filter
        <select id="pxFilter"><option value="clean">Clean blocks</option><option value="dither" selected>Dithered (retro grid)</option><option value="fs">Smooth dither (Floyd–Steinberg)</option><option value="noise">Grainy (noise)</option><option value="poster">Posterize (flat areas)</option><option value="outline">Outline (edges only)</option><option value="bold">Bold contrast</option></select>
      </label>
      <label class="sl">Brightness <b id="pxBrV">0</b><input id="pxBr" type="range" min="-100" max="100" value="0"></label>
      <label class="sl">Contrast <b id="pxCtV">0</b><input id="pxCt" type="range" min="-80" max="150" value="0"></label>
    </div>
    <div class="px-tools" id="pxTools">
      <button type="button" data-tool="pen" title="Pencil: draw pixels">✏️<small>Pencil</small></button>
      <button type="button" data-tool="eraser" title="Eraser: back to paper">⌫<small>Eraser</small></button>
      <button type="button" data-tool="fill" title="Fill: colour a whole area">🪣<small>Fill</small></button>
      <button type="button" data-tool="dither" title="Dither brush: every other pixel (checkerboard)">▦<small>Dither</small></button>
      <button type="button" data-tool="pick" title="Pick: take a colour from the drawing">💧<small>Pick</small></button>
      <button type="button" data-tool="pan" title="Move: drag to look around when zoomed">✋<small>Move</small></button>
      <button type="button" id="pxMirror" title="Mirror: whatever you draw on the left is copied on the right">⇋<small>Mirror</small></button>
      <button type="button" id="pxGrid" title="Grid lines on / off (they never print)">#<small>Grid</small></button>
      <button type="button" id="pxUndo" title="Undo" hidden>↶<small>Undo</small></button>
      <button type="button" id="pxRedo" title="Redo" hidden>↷<small>Redo</small></button>
    </div>
    <div class="px-pal" id="pxPalette"></div>
    <div class="px-wrap" id="pxWrap"><canvas id="pxCv" width="320" height="320"></canvas></div>
    <div class="px-view own-zoom" id="pxViewRow">
      <label class="sl">Size <b id="pxSizeV">45%</b><input id="pxSize" type="range" min="20" max="85" value="45"></label>
      <label class="sl">Zoom <b id="pxMagV">1×</b><input id="pxMag" type="range" min="1" max="8" step="any" value="1"></label>
    </div>
    <p id="pxInfo" class="bhint"></p>
    <button type="button" id="pxClear" hidden>Clear</button>
  </div>
</div>`
});
