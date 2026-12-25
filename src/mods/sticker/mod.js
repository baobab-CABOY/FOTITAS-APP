/* MOD sticker · Sticker. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'sticker', card: 'tabZineCard', icon: '🏷', name: 'Sticker',
  desc: 'Useful, cute, labels, QR, favorites',
  family: 'make',
  on: () => !!(src && src.mod === 'zine'),
  help: () => ({t: 'Sticker', what: 'Useful signs (arrows, warnings, medicine, cold food…), cute drawings, labels in any size or grid, QR codes. Keep the ones you like in ★ Favorites.',
    pic: HSVG('<path d="M30 20h60v70H30z"/><path d="M40 35h40M40 47h40M40 59h28"/><path d="M130 30c8-14 30-4 22 10l-11 14-11-14c-8-14 14-24 22-10" fill="#111"/><rect x="118" y="66" width="56" height="26" stroke-dasharray="5 4"/>'),
    ideas: ['Cat-eye stickers for everyone at a party.', 'Print a to-do list each morning.', 'Tickets for a pretend show with kids.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabZineCard">
  <button type="button" class="tab-toggle" data-target="tabZineBody">
    <span class="chev">🏷 Sticker</span>
    <span class="tab-dot" id="dotZine" style="--dotc:#ec4899"></span><span id="zineModeBadge" hidden></span>
  </button>
  <div class="tab-body" id="tabZineBody" hidden>
    <div class="phase3-tabs" id="p3Tabs">
      <button type="button" class="active" data-tab="p3Sticker" data-mode="icons">🔣 Icons</button>
      <button type="button" class="toggle-btn" data-tab="p3Type">🏷 Label</button>
      <button type="button" class="toggle-btn" data-tab="p3Cipher">◼ QR</button>
      <button type="button" class="toggle-btn" data-tab="p3Fav">★ Favorites</button>
    </div>

    <!-- V1.7.3 Label (was Note): one line by default, label sheets in a grid -->
    <div id="p3Type" hidden>
      <label class="sl" style="margin-top:0" for="lblText">Text</label>
      <textarea id="lblText" rows="1" maxlength="160">make art, not war</textarea>
      <p class="label" style="margin-top:8px">Ideas</p>
      <div class="lbl-sugg" id="lblSugg"></div>
      <div class="grid2" style="margin-top:6px">
        <label class="sl" style="margin-top:0">Font
          <select id="lblFont"><option value="mono" selected>Mono</option><option value="typewriter">Typewriter</option><option value="impact">Impact</option><option value="sans">Clean sans</option><option value="georgia">Serif italic</option><option value="marker">Marker</option><option value="hand">Handwritten</option><option value="comic">Comic</option><option value="stencil">Stencil</option><option value="round">Rounded</option></select>
        </label>
        <label class="sl" style="margin-top:0">Style
          <select id="lblStyle"><option value="impact">Impact Label tape</option><option value="border">Border</option><option value="rounded" selected>Rounded</option><option value="double">Double line</option><option value="banner">White on black</option><option value="dymo">Dymo tape (embossed)</option><option value="cut">Cut line ✂</option><option value="tag">Tag with hole</option><option value="plain">Text only</option></select>
        </label>
        <label class="sl">Align
          <select id="lblAlign"><option value="left">Left</option><option value="center" selected>Centre</option><option value="right">Right</option></select>
        </label>
        <label class="sl">Direction
          <select id="lblDir"><option value="h" selected>Horizontal</option><option value="v">Vertical (spines, jars)</option></select>
        </label>
        <label class="sl">Text size <b id="lblSizeV">28</b><input id="lblSize" type="range" min="10" max="90" value="28"></label>
        <label class="sl">Label height <b id="lblHV">14 mm</b><input id="lblH" type="range" min="6" max="60" value="14"></label>
        <label class="sl">Across <b id="lblColsV">1</b><input id="lblCols" type="range" min="1" max="4" value="1"></label>
        <label class="sl">Down <b id="lblRowsV">1</b><input id="lblRows" type="range" min="1" max="12" value="1"></label>
      </div>
    </div>

    <!-- Sub-tab 2: QR Code / Barcode -->
    <div id="p3Cipher" hidden>
      <input id="cipherInput" placeholder="URL, secret note, or clue…" maxlength="80">
      <div class="grid2" style="margin-top:6px">
        <select id="cipherStyle">
          <option value="qr" selected>QR code</option>
          <option value="barcode">Barcode (Code 128)</option>
          <option value="rot13">ROT13 Secret Dispatch</option>
        </select>
      </div>
    </div>

    <!-- Sub-tab 3: Optical Generator -->
    <!-- Sub-tab: Stickers, frames and templates -->
    <div id="p3Sticker">
      <div class="grid2">
        <label class="sl" style="margin-top:0" id="stkKindRow">Make
          <select id="stkKind">
            <option value="todo" selected>To-do list</option>
            <option value="lined">Lined note</option>
            <option value="dots">Dot grid paper</option>
            <option value="cal">Month calendar</option>
            <option value="ticket">Ticket / coupon</option>
            <option value="tag">"Hello my name is"</option>
          </select>
        </label>
        <label class="sl" style="margin-top:0" id="stkFrameRow">Frame
          <select id="stkFrame">
            <option value="none">No frame</option>
            <option value="line">Thin line</option>
            <option value="double">Double line</option>
            <option value="rounded" selected>Rounded</option>
            <option value="dashed">Cut line ✂</option>
            <option value="scallop">Scallop</option>
            <option value="dots">Dots</option>
            <option value="hearts">Hearts</option>
            <option value="stars">Stars</option>
            <option value="cats">Cats</option>
            <option value="film">Film strip</option>
            <option value="stamp">Postage stamp</option>
          </select>
        </label>
      </div>
      <div class="stk-textline" hidden>
        <input id="stkText" maxlength="40">
        <label class="sl" id="stkSizeRow">Size <b id="stkSizeV">70%</b><input id="stkSize" type="range" min="20" max="100" value="70"></label>
        <label class="sl"><span id="stkNLabel">Rows</span> <b id="stkNV">1</b><input id="stkN" type="range" min="1" max="20" value="1"></label>
      </div>
      <div id="stkIconsBox">
      <div class="phase3-tabs stk-sets" id="stkSets"><button type="button" data-set="useful" class="active">🧭 Functional</button><button type="button" data-set="cute">🐱 Cute</button><button type="button" data-set="words">💬 Words</button><button type="button" data-set="library">📚 Library</button></div>
      <div id="stkLibRow" class="stk-lib" hidden><input id="stkLibQ" placeholder="Search 3,800 drawings: cat, cake, bike…" autocomplete="off"><select id="stkLibCat" aria-label="Category"></select><p id="stkLibMsg" class="bhint"></p></div>
      <div class="row" style="margin-top:8px"><button type="button" id="stkMix" class="pill" title="A random mix from this set (tap again for a new mix)">🎲 Mix</button></div>
      <div class="stk-grid" id="stkIcons"></div>
      </div>
      <div id="stkPhotoRow" class="stk-photo-box">
        <div class="stk-photo-grid">
          <label class="cute-sw stk-onsw"><input type="checkbox" id="stkUsePhoto"><i></i><b>Add To Photo</b></label>
          <div class="grid2 stk-pos4" id="stkPos" hidden>
            <label class="sl">↔ <input id="stkX" type="range" min="0" max="100" value="85" aria-label="Sticker left / right"></label>
            <label class="sl">↕ <input id="stkY" type="range" min="0" max="100" value="10" aria-label="Sticker up / down"></label>
            <label class="sl">Size <input id="stkPSize" type="range" min="10" max="100" value="40" aria-label="Sticker size"></label>
            <label class="sl">⟳ <input id="stkRot" type="range" min="-180" max="180" value="0" aria-label="Sticker rotation"></label>
          </div>
        </div>
        <p id="stkPhotoInfo" style="font-size:11.5px;color:var(--mut);margin:2px 0 0" hidden></p>
      </div>
    </div>

    <div id="p3Fav" hidden>
      <p id="favEmpty" class="bhint">Nothing here yet. Tap ☆ Add to favorites in Useful, Cute, Label or QR.</p>
      <div class="fav-grid" id="favGrid"></div>
    </div>
    <div class="row" id="favBar" style="margin-top:8px"><button type="button" id="btnFavAdd" class="pill">☆ Add to favorites</button></div>
  </div>
</div>`
});
