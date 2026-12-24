/* MOD mask · Mask & Fawn. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'mask', card: 'tabMaskCard', icon: '🦌', name: 'Mask & Fawn',
  desc: 'Blur, dodge, burn and pixels with your finger; cut out the subject; put it on another picture',
  family: 'transform',
  on: () => !!(src && src.mod === 'maskfawn'),
  off: () => { clearTimeout(MF.t); cancelAnimationFrame(MF.raf); },
  idle: () => !MF.hasMask && !Object.values(MF.maps).some(m => m && m.used) && $('mfBg').value === 'keep',
  reset: () => { clearTimeout(MF.t); cancelAnimationFrame(MF.raf); MF.base = null; MF.lastOut = null; MF.hasMask = false; MF.maps = {}; MF.srcKey = null; MF.src = null; },
  tabs: {Paint: 'mfTools mfSize mfStr mfAmt mfTarget ^mfClear', Subject: '^mfAuto mfShow mfModel mfFeather mfGrow mfCut mfMsg', Background: 'mfBg mfOtherBox'},
  panel: String.raw`<div class="card tab-card" id="tabMaskCard">
  <button type="button" class="tab-toggle" data-target="tabMaskBody"><span class="chev">🦌 Mask &amp; Fawn</span></button>
  <div class="tab-body" id="tabMaskBody" hidden>
    <p class="bhint">Paint effects with your finger, cut out the subject, and put it on another picture.</p>
    <div class="mf-tools" id="mfTools">
      <button type="button" class="pill active" data-t="blur">🌫 Blur</button><button type="button" class="pill" data-t="dodge">☀️ Dodge</button><button type="button" class="pill" data-t="burn">🌑 Burn</button><button type="button" class="pill" data-t="pix">▦ Pixels</button><button type="button" class="pill" data-t="clean">🧽 Clean</button>
      <span class="mf-sep"></span>
      <button type="button" class="pill" data-t="subj">🖌 Paint subject</button><button type="button" class="pill" data-t="bg">✂️ Paint background</button>
    </div>
    <div class="mf-wrap"><canvas id="mfCv" width="384" height="384"></canvas></div>
    <div class="grid2">
      <label class="sl">Brush <b id="mfSizeV">40</b><input id="mfSize" type="range" min="6" max="160" value="40"></label>
      <label class="sl">Strength <b id="mfStrV">50</b><input id="mfStr" type="range" min="5" max="100" value="50"></label>
      <label class="sl">Effects touch<select id="mfTarget"><option value="all">Everywhere</option><option value="subj">The subject only</option><option value="bg">The background only</option></select></label>
      <label class="sl">Effect size <b id="mfAmtV">8</b><input id="mfAmt" type="range" min="2" max="30" value="8"></label>
    </div>
    <p class="label">✨ Subject and background</p>
    <div class="row"><button type="button" id="mfAuto" class="pill cap-start">✨ Find the subject (AI)</button><button type="button" id="mfAll" class="pill">Whole picture</button><button type="button" id="mfNone" class="pill">Clear the mask</button><button type="button" id="mfInv" class="pill">⇄ Swap</button></div>
    <div class="grid2">
      <label class="sl">AI model<select id="mfModel"><option value="0">People, close up</option><option value="1">People, wider</option></select></label>
      <label class="sl">Edge softness <b id="mfFeatherV">4</b><input id="mfFeather" type="range" min="0" max="30" value="4"></label>
      <label class="sl">Grow / shrink <b id="mfGrowV">0</b><input id="mfGrow" type="range" min="-20" max="20" value="0"></label>
      <label class="sl">How sure <b id="mfCutV">50</b><input id="mfCut" type="range" min="10" max="90" value="50"></label>
      <label class="sl">Background<select id="mfBg"><option value="keep">Keep it</option><option value="white">White</option><option value="black">Black</option><option value="blur">Blurred</option><option value="pix">Pixels</option><option value="dots">Dots</option><option value="other">Another picture</option></select></label>
      <label class="sl">Show the mask<select id="mfShow"><option value="edit">While painting it</option><option value="always">Always</option><option value="never">Never</option></select></label>
    </div>
    <div id="mfOtherBox" hidden>
      <p class="label">🖼 Another picture</p>
      <div class="row"><button type="button" id="mfOtherFile" class="pill">📂 Pick a photo</button><span class="bhint">or tap one from your Roll:</span></div>
      <div id="mfRoll" class="mf-roll"></div>
      <label class="sl">The other picture goes<select id="mfOrder"><option value="behind">Behind my subject (new background)</option><option value="inside">Inside my subject (my background stays)</option></select></label>
      <input type="file" id="mfOtherIn" accept="image/*" hidden>
    </div>
    <div class="row" style="margin-top:6px"><button type="button" id="mfClear" class="pill">Clear the effects</button><button type="button" id="mfOff" class="pill">Off</button></div>
    <p class="bhint" id="mfMsg"></p>
  </div>
</div>`
});
