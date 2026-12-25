/* MOD banner · Banner. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'banner', card: 'tabBannerCard', icon: '📜', name: 'Banner',
  desc: 'A long sideways message with icons',
  family: 'make',
  on: () => !!(src && src.mod === 'banner'),
  tabs: {Text: 'bnText bnFont bnStyle bnSize', Style: 'bnIcons bnPlace bnBorder bnInfo'},
  help: () => ({t: 'Banner', what: 'Type a message: it prints sideways along the paper, as long as it needs. Outline or filled letters, icons between the words or along the edges.', pic: HSVG('<rect x="20" y="40" width="160" height="40"/>'), ideas: ['HAPPY BIRTHDAY across the door.', 'A shop sign for a lemonade stand.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabBannerCard">
  <button type="button" class="tab-toggle" data-target="tabBannerBody"><span class="chev">📜 Banner</span><span class="tab-dot"></span></button>
  <div class="tab-body" id="tabBannerBody" hidden>
    <textarea id="bnText" rows="1" maxlength="200">HAPPY BIRTHDAY</textarea>
    <div class="grid2">
      <label class="sl">Font<select id="bnFont"><option value="mono">Mono</option></select></label>
      <label class="sl">Letters<select id="bnStyle"><option value="fill" selected>Filled</option><option value="outline">Outline</option><option value="double">Double outline</option><option value="shadow">Shadow</option><option value="inverse">White on black</option></select></label>
      <label class="sl">Icons<select id="bnIcons"><option value="none">None</option><option value="stars" selected>Stars</option><option value="hearts">Hearts</option><option value="flowers">Flowers</option><option value="cute">Cute</option><option value="party">Party</option><option value="arrows">Arrows</option><option value="mine">My sticker</option></select></label>
      <label class="sl">Where<select id="bnPlace"><option value="between" selected>Between words</option><option value="edges">Along the edges</option><option value="both">Both</option></select></label>
      <label class="sl">Letter size <b id="bnSizeV">80%</b><input id="bnSize" type="range" min="30" max="100" value="80"></label>
      <label class="cute-sw" style="margin-top:20px"><input type="checkbox" id="bnBorder"><i></i>Border</label>
    </div>
    <p id="bnInfo" class="bhint bn-info"></p>
  </div>
</div>`
});
