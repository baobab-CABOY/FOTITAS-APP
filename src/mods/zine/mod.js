/* MOD zine · Zine Maker. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'zine', card: 'tabBookletCard', icon: '📖', name: 'Zine Maker',
  desc: '8-page mini-book from one sheet',
  family: 'experience',
  tabs: {Pages: '^z8PrevPage z8Pages ^z8Demo', Edit: '~z8-editor', Finish: '~z8-export'},
  help: () => ({t: 'Zine Maker', what: 'Make an eight-page mini-book from one sheet of paper. Add up to four pictures per page, create several text boxes, move and edit each layer, then export the finished pages or folding sheet.',
    pic: HSVG('<path d="M35 18h55v74H35zM110 18h55v74h-55z"/><path d="M46 34h32M46 47h32M46 60h22M121 34h32M121 47h32M121 60h22"/><path d="M100 18v74" stroke-dasharray="3 4"/>'),
    ideas: ['Start with Load example zine, then replace the pictures and words.', 'Move each image and text layer directly on the page.', 'Export the folding sheet to make a tiny eight-page book.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card z8-card" id="tabBookletCard">
  <button type="button" class="tab-toggle" data-target="tabBookletBody">
    <span class="chev">📖 Zine Maker</span><span class="tab-dot" id="dotBooklet" style="--dotc:#e65a32"></span>
  </button>
  <div class="tab-body" id="tabBookletBody" hidden>
    <p class="bhint">Make a tiny book from one sheet of paper. Add pictures, write, drag your words into place, then export a folding sheet or print each page on your pocket printer.</p>
    <div class="z8-toolbar">
      <button type="button" id="z8Demo" class="pill">✦ Load example zine</button>
      <button type="button" id="z8Icons" class="pill">🏷 Icon library</button>
      <button type="button" id="z8PageLeft" class="pill" title="Swap this page with the one before">◀ Move page</button><button type="button" id="z8PageRight" class="pill" title="Swap this page with the one after">Move page ▶</button>
    </div>
    <div class="z8-layout">
      <div><div class="z8-pages" id="z8Pages" aria-label="Eight zine pages"></div>
      <div class="z8-toolbar z8-page-move"><button type="button" id="z8PrevPage" class="pill z8-nav" title="Edit the page before" aria-label="Previous page">◀</button><b id="z8PageNo" class="z8-pageno">Page 1 / 8</b><button type="button" id="z8NextPage" class="pill z8-nav" title="Edit the page after" aria-label="Next page">▶</button></div></div>
      <div class="z8-editor">
        <div class="z8-page-wrap" id="z8PageWrap"><canvas id="z8Preview" width="600" height="848" aria-label="Selected zine page composition"></canvas><span class="z8-drag-hint">Select a layer below, then drag it on the page</span></div>
        <div class="z8-zoom-row"><label for="z8Zoom" class="own-zoom">Page size</label><input class="own-zoom" id="z8Zoom" type="range" min="20" max="85" value="45"><b id="z8ZoomVal" class="own-zoom">45%</b><button type="button" id="z8ViewPhoto" class="pill" hidden>🖼 Photo</button></div>
        <div class="z8-toolbar z8-layer-tools">
          <label class="pill z8-upload">＋ Add pictures<input id="z8Image" type="file" accept="image/*" multiple hidden></label>
          <button type="button" id="z8AddText" class="pill">＋ Text box</button>
          <select id="z8Layer" aria-label="Selected layer"><option value="text:0">Text 1</option></select>
          <button type="button" id="z8LayerUp" class="pill" title="Bring the selected layer forward">▲ Forward</button>
          <button type="button" id="z8LayerDown" class="pill" title="Send the selected layer back">▼ Back</button>
          <button type="button" id="z8Auto" class="pill" title="1st tap: centre left-right · 2nd tap: centre top-bottom">⇔ Align</button>
          <button type="button" id="z8RemoveLayer" class="pill">Remove layer</button>
        </div>
        <label class="sl">Selected text <textarea id="z8Text" rows="3" placeholder="Write a few lines…"></textarea></label>
        <div class="grid2">
          <label class="sl">Typeface
            <select id="z8Font">
              <option value="typewriter">Typewriter</option><option value="dynamo">Dynamo (bold)</option><option value="hand">Handwritten</option><option value="steno">Stenographer</option><option value="wingdings">Wingdings / symbols</option><option value="impact">Impact</option><option value="georgia">Georgia</option><option value="comic">Comic hand</option><option value="marker">Marker</option><option value="sans">Clean sans</option>
            </select>
          </label>
          <div class="row z8-text-toggles"><button type="button" id="z8Back" class="pill" title="A solid box behind the text">▮ Backing: OFF</button><button type="button" id="z8Inv" class="pill" title="White text instead of black">◐ Invert: OFF</button></div>
        </div>
        <div class="grid2">
          <label class="sl">Size <b id="z8SizeVal">34</b><input id="z8Size" type="range" min="12" max="90" value="34"></label>
          <label class="sl">Rotate <b id="z8RotVal">0°</b><input id="z8Rot" type="range" min="-180" max="180" value="0"></label>
        </div>
        <div class="grid2 z8-image-controls">
          <label class="sl">Brightness <b id="z8BrightVal">100%</b><input id="z8Bright" type="range" min="0" max="200" value="100"></label>
          <label class="sl">Contrast <b id="z8ContrastVal">100%</b><input id="z8Contrast" type="range" min="0" max="250" value="100"></label>
          <label class="sl">Saturation <b id="z8SatVal">100%</b><input id="z8Sat" type="range" min="0" max="200" value="100"></label>
          <label class="sl">Grayscale <b id="z8GrayVal">0%</b><input id="z8Gray" type="range" min="0" max="100" value="0"></label>
          <label class="sl">Invert <b id="z8InvertVal">0%</b><input id="z8Invert" type="range" min="0" max="100" value="0"></label>
          <label class="sl">Sepia <b id="z8SepiaVal">0%</b><input id="z8Sepia" type="range" min="0" max="100" value="0"></label>
        </div>
        <div class="z8-toolbar"><button type="button" id="z8ClearText" class="pill" hidden>Clear selected text</button><button type="button" id="z8ResetImage" class="pill" hidden>Reset image edits</button><button type="button" id="z8ImagePNG" class="pill">↓ Save selected image</button></div>
        <div class="z8-toolbar">
          <button type="button" id="z8PrintPage" class="pill">🖨 Prepare this page for printer</button>
          <button type="button" id="z8PagePNG" class="pill">↓ Page PNG</button>
        </div>
      </div>
    </div>
    <div class="z8-export">
      <h3>Make the paper copy</h3>
      <p class="bhint">The folding sheet places pages in the classic one-sheet 8-page order: the top row is rotated, the bottom row stays upright. Print this sheet on A4 landscape, then fold and cut it.</p>
      <div class="z8-toolbar">
        <button type="button" id="z8SheetPNG" class="pill">↓ Folding-sheet PNG · 300 dpi</button>
        <button type="button" id="z8PDF" class="pill">Print / Save as PDF</button>
        <button type="button" id="z8Share" class="pill">👥 Share to Community</button>
        <button type="button" id="z8Guide" class="pill">Print the fold guide</button>
      </div>
      <div class="z8-fold">
        <h3>Fold your zine · one sheet, eight pages</h3>
        <ol>
          <li>Print one-sided on A4 landscape at 100% / Actual size. Do not use “Fit to page”.</li>
          <li>Fold in half the long way (top edge to bottom edge), crease, then open it flat.</li>
          <li>Fold in half the short way (left edge to right edge), crease, then open it flat.</li>
          <li>Fold each short end in to meet the centre crease, like two doors. Crease, then open the sheet: you should see four columns and two rows.</li>
          <li>Fold in half the short way again. Cut along the centre line from the folded edge, stopping halfway across the folded sheet — the cut crosses only the two middle panels.</li>
          <li>Unfold. Fold in half the long way again and push the two ends toward each other; the slit opens into a diamond / cross. Collapse it flat into a little book, with page 1 on the cover and page 8 at the back.</li>
        </ol>
        <p class="bhint">Old-school tip: take your master to a photocopy shop, make a little stack, trade copies with friends, and bring a few to a zine fair. Please share FOTITAS with the next zinester. ✦</p>
      </div>
    </div>
  </div>
</div>`
});
