/* MOD strip · Strip. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'strip', card: 'tabStripCard', icon: '🎞', name: 'Strip',
  desc: 'One picture in 2 to 10 strips: a big poster',
  family: 'experience',
  on: () => !stripSaved && (selectedStrips > 1 || !!posterGap),
  ownPicture: false,   /* it works on your picture; it does not make another one */
  off: () => stripSuspend(),
  again: () => { if(stripSaved && (stripSaved.n > 1 || stripSaved.gap)){ selectedStrips = stripSaved.n; posterGap = stripSaved.gap; activeStripIdx = stripSaved.act || 0; stripSaved = null; schedule(); } },
  tabs: {Start: 'stripBar stripChoiceBar', Adjust: 'btnPosterGap posterRes posterScaleMode ~hint-box'},
  help: () => ({t: 'Strip', what: 'Cuts the picture into 2–8 long strips that you print one by one and tape side by side into a big poster. Closing it keeps the strips; the ON button puts the whole picture back.',
    pic: HSVG('<rect x="40" y="15" width="38" height="80"/><rect x="82" y="15" width="38" height="80"/><rect x="124" y="15" width="38" height="80"/>'),
    ideas: ['A 3-strip poster of your band.', 'Tape strips with a gap for a window effect.', 'A 6-strip portrait for the fridge.']}),
  sizes: ['sd', 'hd'],   /* done by the picture engine itself (legacy/01c) */
  panel: String.raw`<div class="card tab-card" id="tabStripCard">
  <button type="button" class="tab-toggle" data-target="tabStripBody">
    <span class="chev"><svg class="ti-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2.5" y="3" width="5" height="18" rx="1"/><rect x="9.5" y="3" width="5" height="18" rx="1"/><rect x="16.5" y="3" width="5" height="18" rx="1"/></svg>Strip</span>
    <span class="tab-dot" id="dotStrip" style="--dotc:#2563eb"></span>
  </button>
  <div class="tab-body" id="tabStripBody" hidden>
    <p class="bhint">Strip cuts the picture into long strips to print a big poster. Close it and the strips stay; the ON button puts the whole picture back.</p>
<!-- Tab 4: Poster Strip (Up to 10 Strips, Vertical/Horizontal, Scaling Resolution, 30s Cool-Off Guidance) -->
<div class="poster-card" id="tabPosterCard">
  <div class="poster-head">
    <span class="tab-dot" id="dotPoster" style="--dotc:#2563eb" hidden></span><span id="posterDims" hidden></span>
    <div id="stripBar" class="strip-tabs" hidden></div>
  </div>
  <div id="tabPosterBody">
    <p class="label" style="margin-bottom:4px">Number of Strips (1 – 10)</p>
    <div class="strip-pills" id="stripChoiceBar">
      <button type="button" class="strip-choice active" data-strips="1">1<span>58mm</span></button>
      <button type="button" class="strip-choice" data-strips="2">2<span>116mm</span></button>
      <button type="button" class="strip-choice" data-strips="3">3<span>174mm</span></button>
      <button type="button" class="strip-choice" data-strips="4">4<span>232mm</span></button>
      <button type="button" class="strip-choice" data-strips="5">5<span>290mm</span></button>
      <button type="button" class="strip-choice" data-strips="6">6<span>348mm</span></button>
      <button type="button" class="strip-choice" data-strips="7">7<span>406mm</span></button>
      <button type="button" class="strip-choice" data-strips="8">8<span>464mm</span></button>
      <button type="button" class="strip-choice" data-strips="9">9<span>522mm</span></button>
      <button type="button" class="strip-choice" data-strips="10">10<span>580mm</span></button>
    </div>

    <div class="grid2" style="margin-top:8px">
      <label class="sl" style="margin-top:0">Paper gap (skips 4 mm per joint)
        <button type="button" id="btnPosterGap" class="pill" style="border-radius:6px">▯ Gap: OFF</button>
      </label>
      <label class="sl own-zoom" style="margin-top:0">Rotate image
        <button type="button" id="btnRotPoster" class="pill" style="border-radius:6px" title="Rotate 90°">↻ Rotate 90°</button>
      </label>
      <label class="sl" style="margin-top:0">Quality
        <select id="posterRes">
          <option value="hd" selected>HD · each strip dithered sharp</option>
          <option value="sd">SD · whole image dithered, then split (big pixels)</option>
        </select>
      </label>
      <label class="sl" style="margin-top:0">Scaling / Detail Resolution (HD)
        <select id="posterScaleMode">
          <option value="1" selected>1× Standard (Full Pixel)</option>
          <option value="2">2× Fine Dither (Half Dot Pitch)</option>
          <option value="3">3× Micro Dither (Ultra-Fine)</option>
        </select>
      </label>
    </div>

    <div class="hint-box">
      <div><strong>🌡 Printhead Care Tip:</strong> Multi-strip posters heat the thermal bar continuously. Use a <strong>30s cool-off</strong> between strip prints and a <strong>lower heat / intensity setting</strong> (e.g. 62) so the printhead heats slower and less.</div>
      <div class="row" style="margin-top:6px">
        <button type="button" id="btnApplyCool30" class="pill cool-pill" style="border-radius:6px">❄ Set 30s Cool-Off + Low Heat (62)</button>
      </div>
    </div>

    <p class="bhint">Tip: tap a strip on the preview to pick the one you print.</p>
  </div>
</div>
  </div>
</div>`
});
