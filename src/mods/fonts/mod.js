/* MOD fonts · Fonts. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'fonts', card: 'tabFontCard', icon: '🔤', name: 'Fonts',
  desc: 'One font for all mods, import your own',
  family: 'root',
  help: () => ({t: 'Fonts', what: 'Choose the font every mod uses (labels, frame caption, banner, notes). Import your own .ttf or .otf: it stays on this device. Test page prints every font.', pic: HSVG('<text x="100" y="80" font-size="60" text-anchor="middle">Aa</text>'), ideas: ['Your handwriting font everywhere.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabFontCard">
  <button type="button" class="tab-toggle" data-target="tabFontBody"><span class="chev">🔤 Fonts</span><span class="tab-dot"></span></button>
  <div class="tab-body" id="tabFontBody" hidden>
    <label class="sl" style="margin-top:0">Font for every mod<select id="fnGlobal"><option value="mono">Mono</option></select></label>
    <div class="row"><button type="button" id="fnImport" class="pill">＋ Import .ttf / .otf</button><button type="button" id="fnTest" class="pill">🖨 Test page</button></div>
    <input type="file" id="fFont" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2" multiple hidden>
    <input id="fnSample" maxlength="60" value="Be bold, italicize!" placeholder="Your words for the test page">
    <p class="label" style="margin-top:8px">Fonts in the app <small>(switch off the ones you don't want in the lists)</small></p><div id="fnAll" class="fn-mine"></div>
    <p class="label" style="margin-top:8px">My fonts</p><p id="fnNone" class="bhint">None yet. Fonts you import stay on this device.</p><div id="fnMine" class="fn-mine"></div>
  </div>
</div>`
});
