/* MOD diy · DIY mods. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'diy', card: 'tabUserModCard', icon: '🧩', name: 'DIY mods',
  desc: 'Make your own mod with an AI, or get one from the community (.fotitas files)',
  family: 'diy',
  on: () => !!(src && /^umod:/.test(src.mod || '')),
  help: () => ({t: 'DIY mods', what: 'Build your own effect with any AI (ChatGPT, Claude…), then import it here. 1. Download the guide (.md). 2. Give the file to your AI and tell it, in plain words, what your mod should do. 3. Save what it answers as a .fotitas file. 4. Import it here and try it. 5. Not perfect? Tell the AI what to change and import the new file. 6. Love it? Share it with the community.',
    pic: HSVG('<rect x="22" y="22" width="44" height="54" rx="6"/><path d="M32 38h24M32 50h24M32 62h14"/><path d="M78 49h24"/><path d="M96 41l8 8-8 8"/><circle cx="140" cy="49" r="22"/><path d="M130 49l7 7 14-14"/>'),
    ideas: ['"A mod that makes my photo look like a 90s fax, with a date stamp."', '"Big halftone dots and a pink-zine title I can choose."', 'Share your best one in Community → 🧩 Mods.']}),
  sizes: ['sd', 'hd'],
  hd: side => { const p = UM.cur && genPhoto(); return p && UMOD.run(UM.cur, p, UM.vals, Math.min(side, 2000)); },
  panel: String.raw`<div class="card tab-card" id="tabUserModCard">
  <button type="button" class="tab-toggle" data-target="tabUserModBody"><span class="chev">🧩 DIY mods</span></button>
  <div class="tab-body" id="tabUserModBody" hidden>
    <p class="bhint">Make your own mod with any AI, or get one from the community. A mod can only change the picture.</p>
    <div class="row"><button type="button" id="btnUmGuide" class="pill">📖 Download the AI guide (.md)</button><button type="button" id="btnUmOnOff" class="pill"></button></div>
    <div id="umList" class="row um-list"></div>
    <div id="umCtl" class="um-ctl"></div>
    <div class="row" id="umBtns" hidden><button type="button" id="btnUmApply" class="pill cap-start">▶ Apply</button><button type="button" id="btnUmOff" class="pill">Off</button><button type="button" id="btnUmShare" class="pill">🌍 Share</button><button type="button" id="btnUmExport" class="pill">💾 File</button><button type="button" id="btnUmDel" class="pill">🗑</button></div>
    <div class="row" style="margin-top:6px"><button type="button" id="btnUmImport" class="pill">📥 Import a .fotitas file</button></div>
    <input type="file" id="fUserMod" accept=".fotitas,.json,application/json" multiple hidden>
  </div>
</div>`
});
