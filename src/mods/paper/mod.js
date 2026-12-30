/* MOD paper · Paper & labels. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'paper', card: 'tabPaperCard', icon: '📏', name: 'Paper & labels',
  desc: 'What paper is in the printer: size, alignment, safe margin, darkness',
  family: 'root',
  on: () => !!labelLock,
  off: () => {   /* back to the roll, with its defaults (asks first) */
    if(labelLock && !confirm(window.__i18n ? window.__i18n.tr('Turn off labels and go back to the continuous roll with default settings?') : 'Turn off labels and go back to the continuous roll with default settings?')){ modSwSync(); return 'done'; }
    $('labelSize').value = 'off'; $('labelMedia').value = 'continuous'; setLabelLock(null);
    ['labelNudgeX', 'labelNudgeY'].forEach(k => { $(k).value = 0; $(k).dispatchEvent(new Event('input')); });
    Object.assign(LBL, {orient: 'P', bleed: (modelOf($('printerModel').value) || {}).page ? 0 : 1, panX: .5, panY: .5}); lblSave(); try{ saveLabelPrefs(); }catch(_){}
    try{ const v = JSON.parse(localStorage.getItem('fotitasLighter') || '{}'); delete v[$('printerModel').value]; localStorage.setItem('fotitasLighter', JSON.stringify(v)); }catch(_){}
    try{ lpLoad(); }catch(_){} if(src) draw();
    const c = $('tabPaperCard'); if(c.classList.contains('open')) c.querySelector(':scope > .tab-toggle').click();
    modSwSync(); log('Paper & labels off: continuous roll, default settings.', 'ok'); return 'done'; },
  tabs: {Start: '~pp-cat lpPaper lpMedia lpCustom', Adjust: 'tuneTop lpLabelOnly tuneBox lpLight lpInfo'},
  help: () => ({t: 'Paper & labels', what: 'Pick the paper (roll, label sizes, 15 mm tape): the print is cut to that size, no blank paper wasted. Real QR codes and barcodes (Code 128, EAN-13, UPC-A) that phones and scanners read. Turn, copies, gap, cut marks.', pic: HSVG('<rect x="50" y="30" width="100" height="70"/>'), ideas: ['QR label to your website.', 'Price tags for a garage sale.']}),
  sizes: [],   /* makes no picture */
  panel: String.raw`<div class="card tab-card" id="tabPaperCard">
  <button type="button" class="tab-toggle" data-target="tabPaperBody"><span class="chev">📏 Paper &amp; labels</span><span class="tab-dot"></span></button>
  <div class="tab-body" id="tabPaperBody" hidden>
    <p class="bhint">What is in your printer. While this is ON, FOTITAS sizes the picture, the canvas and the print job for this paper.</p>
    <div class="grid2">
      <label class="sl" style="margin-top:0">Paper<select id="lpPaper"><option value="roll">Roll (continuous)</option><option value="30x20">Label 30 × 20</option><option value="30x50">Label 30 × 50</option><option value="40x30" selected>Label 40 × 30</option><option value="50x30">Label 50 × 30</option><option value="50x40">Label 50 × 40</option><option value="40x60">Label 40 × 60</option><option value="50x80">Label 50 × 80</option><option value="custom">Custom…</option></select></label>
      <label class="sl lp-lab" style="margin-top:0">The printer finds labels by<select id="lpMedia"><option value="gap">Gaps between labels</option><option value="mark">Black marks</option></select></label>
    </div>
    <div class="grid2" id="lpCustom" hidden><label class="sl">Width mm<input id="lpW" type="number" min="10" max="80" value="40"></label><label class="sl">Length mm<input id="lpH" type="number" min="10" max="200" value="30"></label></div>
    <div id="lpLabelOnly">
    <div class="row lp-orient"><button type="button" class="pill" data-o="P">▯ Portrait</button><button type="button" class="pill" data-o="L">▭ Landscape</button></div>
    <div class="grid2">
      <label class="sl">Safe margin (overshoot) <b id="lpBleedV">1 mm</b><input id="lpBleed" type="range" min="0" max="5" step="0.5" value="1"></label>
      <label class="sl">Move left / right <b id="lpNxV">0 mm</b><input id="lpNx" type="range" min="-10" max="10" step="0.5" value="0"></label>
      <label class="sl">Move up / down <b id="lpNyV">0 mm</b><input id="lpNy" type="range" min="-10" max="10" step="0.5" value="0"></label>
    </div>
    <div class="row"><button type="button" class="pill cap-start" id="lpTest">🖨 Print an alignment test</button><button type="button" class="pill" id="lpFind" hidden>🎯 Find where my label lies</button><button type="button" class="pill" id="lpLearn" hidden>📐 Learn the gap between labels</button></div>
    </div>
    <label class="sl">Lighter for this printer <b id="lpLightV">0 %</b><input id="lpLight" type="range" min="0" max="100" step="5" value="0"></label>
    <p class="bhint" id="lpInfo"></p>
  </div>
</div>`
});
