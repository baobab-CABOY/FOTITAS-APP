/* MOD skin · My skin. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'skin', card: 'tabSkinCard', icon: '🎨', name: 'My skin',
  desc: 'Your own look for the app: colours, background picture, texture, buttons, how the mods look',
  family: 'root',
  tabs: {Start: 'skBase ^skSave skSaved ^skExport', Style: '~skin-cols skRad skSh skBw skFont skTile skIcon', Background: '^skBgPick skBgOp ^skTex skTexOp'},
  sizes: [],   /* makes no picture */
  panel: String.raw`<div class="card tab-card" id="tabSkinCard">
  <button type="button" class="tab-toggle" data-target="tabSkinBody"><span class="chev">🎨 My skin</span></button>
  <div class="tab-body" id="tabSkinBody" hidden>
    <p class="bhint">Make the app yours: start from a theme, then change colours, background, texture, buttons and how the mods look. Saved on this phone.</p>
    <label class="sl" style="margin-top:0">Start from a theme<select id="skBase"></select></label>
    <p class="label" style="margin-top:8px">Colours</p>
    <div class="skin-cols"><label>Background<input type="color" id="skBg"></label><label>Cards<input type="color" id="skCard"></label><label>Text<input type="color" id="skFg"></label><label>Lines<input type="color" id="skLine"></label><label>Accent<input type="color" id="skAcc"></label></div>
    <p class="label" style="margin-top:8px">Background picture</p>
    <div class="row"><button type="button" id="skBgPick" class="pill">🖼 My picture</button><button type="button" id="skBgNone" class="pill">✕ None</button><select id="skBgFit" aria-label="Background fit"><option value="cover" selected>Fill the screen</option><option value="tile">Tile</option><option value="top">Banner on top</option></select></div>
    <label class="sl">Picture strength <b id="skBgOpV">100%</b><input id="skBgOp" type="range" min="10" max="100" value="100"></label>
    <p class="label" style="margin-top:8px">Texture on top</p>
    <div class="row"><select id="skTex" aria-label="Texture"><option value="none" selected>None</option><option value="grain">Paper grain</option><option value="dots">Dots</option><option value="grid">Grid</option><option value="lines">Lines</option><option value="scan">Scanlines</option><option value="mine">My texture</option></select><button type="button" id="skTexPick" class="pill">🖼 My texture</button></div>
    <label class="sl">Texture strength <b id="skTexOpV">25%</b><input id="skTexOp" type="range" min="5" max="80" value="25"></label>
    <p class="label" style="margin-top:8px">Buttons &amp; cards</p>
    <div class="grid2">
      <label class="sl">Corners<select id="skRad"><option value="">Theme</option><option value="0">Square</option><option value="8">Soft</option><option value="18">Round</option><option value="999">Pill</option><option value="blob">Blob</option></select></label>
      <label class="sl">Shadow<select id="skSh"><option value="">Theme</option><option value="none">None</option><option value="hard">Hard (zine)</option><option value="soft">Soft</option><option value="glow">Glow</option></select></label>
      <label class="sl">Outline<select id="skBw"><option value="">Theme</option><option value="0">None</option><option value="1">Thin</option><option value="2">Normal</option><option value="4">Bold</option></select></label>
      <label class="sl">App font<select id="skFont"><option value="">Theme</option><option value='"Space Mono","Courier New",monospace'>Mono</option><option value='"FT Special Elite","Courier New",monospace'>Typewriter</option><option value='"FT Permanent Marker",cursive'>Marker</option><option value='"FT Bangers",Impact,sans-serif'>Comic</option><option value='Georgia,serif'>Serif</option><option value='-apple-system,system-ui,sans-serif'>Clean</option></select></label>
    </div>
    <p class="label" style="margin-top:8px">How the mods look</p>
    <div class="grid2">
      <label class="sl">Tiles<select id="skTile"><option value="">Theme</option><option value="filled">Filled with colour</option><option value="sticker">Stickers (tilted)</option><option value="glass">Glass</option><option value="flat">Flat</option></select></label>
      <label class="sl">Icon size <b id="skIconV">100%</b><input id="skIcon" type="range" min="70" max="160" value="100"></label>
    </div>
    <div class="row" style="margin-top:8px"><input id="skName" maxlength="20" placeholder="Skin name" aria-label="Skin name"><button type="button" id="skSave" class="pill cap-start">💾 Save skin</button></div>
    <div id="skSaved" class="row skin-saved"></div>
    <div class="row"><button type="button" id="skExport" class="pill">⬆ Export</button><button type="button" id="skImport" class="pill">⬇ Import</button><button type="button" id="skReset" class="pill">↺ Back to the theme</button></div>
    <input type="file" id="skFile" accept="image/*" hidden><input type="file" id="skJson" accept=".json,.fotitas-skin,application/json" hidden>
  </div>
</div>`
});
