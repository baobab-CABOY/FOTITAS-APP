/* MOD store · Mod Store. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'store', card: 'tabModCard', icon: '🧩', name: 'Mod Store',
  desc: 'Choose which mods you see',
  family: 'store',
  help: () => ({t: 'Mod Store', what: 'Choose which modules show in your app. Removing one only hides it; add it back any time.',
    pic: HSVG('<rect x="25" y="20" width="40" height="30"/><rect x="80" y="20" width="40" height="30"/><rect x="135" y="20" width="40" height="30" stroke-dasharray="5 4"/><rect x="25" y="62" width="40" height="30"/><rect x="80" y="62" width="40" height="30" stroke-dasharray="5 4"/>'),
    ideas: ['Minimal kit for a workshop with beginners.', 'Hide what you never use to keep it calm.']}),
  sizes: [],   /* makes no picture */
  panel: String.raw`<div class="card tab-card mod-card" id="tabModCard">
  <button type="button" class="tab-toggle" data-target="tabModBody">
    <span class="chev">🧩 Mod Store <small class="beta-tag">BETA</small></span>
    <span id="modCount" class="mod-count"></span>
  </button>
  <div class="tab-body" id="tabModBody" hidden>
    <p class="bhint">Pick the modules you want in your app. Removing one only hides it: nothing is deleted, and you can add it back any time.</p>
    <div class="row mod-kits mod-top"><button type="button" id="btnModAll" class="pill">Install all</button><button type="button" id="btnModMin" class="pill">Minimal kit</button><span id="modKits"></span></div>
    <div id="modKitEdit" class="mod-kit-edit" hidden><input id="modKitName" maxlength="20" aria-label="Kit name"><span>Tap the mods for this kit (saved as you tap)</span><button type="button" id="btnKitSave" class="pill cap-start">✓ Done</button><button type="button" id="btnKitCancel" class="pill">Cancel</button></div>
    <div id="modCats" class="mod-cats"></div>
    <div id="modGrid" class="mod-grid"></div>
    <div id="msDiyBox"><p class="label" style="margin-top:12px">🧩 DIY mods</p><div id="msMyMods" class="row um-list"></div>
    <div class="row"><button type="button" id="btnMsImport" class="pill">📥 Import</button><button type="button" id="btnMsCommunity" class="pill">🌍 Community mods</button></div></div>
  </div>
</div>`
});
