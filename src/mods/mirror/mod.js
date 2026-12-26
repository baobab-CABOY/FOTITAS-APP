/* MOD mirror · Funny Mirror. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'mirror', card: 'tabMirrorCard', icon: '🪞', name: 'Funny Mirror',
  desc: 'Big head, tall, twins, kaleido',
  family: 'transform',
  on: () => !!(preFx && preFx.mod === 'mirror'),
  ownPicture: false,   /* it works on your picture; it does not make another one */
  off: () => { preFx = null; if(src && src.mod === 'mirror' && src.base) src = src.base; if(stream) liveFxStart(); },
  reset: () => { preFx = null; },
  tabs: {Style: 'fmModes', Adjust: 'fmAmt fmTurn fmSpin fmFade fmLayers fmLine', Where: 'fmX fmPos fmArea'},
  help: () => ({t: 'Funny Mirror', what: 'Fairground mirrors: big head, tiny head, tall, wide, twins, kaleidoscope, wobbly.', pic: HSVG('<ellipse cx="100" cy="60" rx="45" ry="50"/><circle cx="100" cy="45" r="16"/>'), ideas: ['Everyone with a giant head.', 'Mirror twins of your cat.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabMirrorCard">
  <button type="button" class="tab-toggle" data-target="tabMirrorBody"><span class="chev">🪞 Funny Mirror</span><span class="tab-dot" id="dotMirror"></span></button>
  <div class="tab-body" id="tabMirrorBody" hidden>
    <div id="fmModes" class="row fm-modes"><button type="button" id="btnFmLive" class="fm-live" title="Live camera"><span class="live-dot"></span>LIVE</button></div>
    <div class="grid2"><label class="sl" id="fmAmtRow">Strength <b id="fmAmtV">60</b><input id="fmAmt" type="range" min="0" max="100" value="60"></label>
    <label class="sl" id="fmTurnRow" hidden>Turns <b id="fmTurnV">0.8</b><input id="fmTurn" type="range" min="-300" max="300" step="5" value="80"></label>
    <label class="sl" id="fmXRow">Where: left ↔ right <b id="fmXV">50</b><input id="fmX" type="range" min="0" max="100" value="50"></label>
    <label class="sl" id="fmPosRow"><span id="fmPosL">Where: up ↕ down</span> <b id="fmPosV">35</b><input id="fmPos" type="range" min="0" max="100" value="35"></label>
    <label class="sl" id="fmAreaRow">Size of the area <b id="fmAreaV">50</b><input id="fmArea" type="range" min="10" max="100" value="50"></label>
    <label class="sl own-zoom">Zoom in <b id="fmZoomV">100%</b><input id="fmZoom" type="range" min="100" max="300" step="5" value="100"></label>
    <label class="sl" id="fmSpinRow" hidden>Spin <b id="fmSpinV">0°</b><input id="fmSpin" type="range" min="-180" max="180" value="0"></label>
    <label class="sl" id="fmFadeRow" hidden>Fade between layers <b id="fmFadeV">0</b><input id="fmFade" type="range" min="0" max="100" value="0"></label>
    <label class="sl" id="fmLayersRow" hidden>Layers <b id="fmLayersV">auto</b><input id="fmLayers" type="range" min="0" max="14" value="0"></label></div>
    <div class="chkrow" id="fmLineRow" hidden><label class="chk"><input type="checkbox" id="fmLine"> White line between layers</label></div>
  </div>
</div>`
});
