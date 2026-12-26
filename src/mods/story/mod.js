/* MOD story · Short story. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'story', card: 'tabStoryCard', icon: '📚', name: 'Short story',
  desc: 'Pictures with one or two lines of text each, printed as one long strip or one by one',
  family: 'make',
  on: () => !!(src && src.mod === 'story'),
  reset: () => { if(SS.reset) SS.reset(); },
  tabs: {Photos: '^ssAdd ssList ssEmpty', Style: 'ssShape ssPos ssFont ssSize ssGap ssFrame ssNum', Finish: '^ssStrip ssDelay ssMsg'},
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabStoryCard">
  <button type="button" class="tab-toggle" data-target="tabStoryBody"><span class="chev">📚 Short story</span></button>
  <div class="tab-body" id="tabStoryBody" hidden>
    <div class="row"><button type="button" id="ssAdd" class="pill cap-start">＋ Add a picture</button><button type="button" id="ssAddCur" class="pill">＋ The picture on the stage</button></div>
    <input type="file" id="ssFile" accept="image/*" multiple hidden>
    <div id="ssList" class="ss-list"></div>
    <p id="ssEmpty" class="bhint">One picture, one or two lines of text, as many as you like: a little story that prints top to bottom.</p>
    <div class="grid2">
      <label class="sl">Picture shape<select id="ssShape"><option value="free" selected>As taken</option><option value="sq">Square</option><option value="43">Wide 4:3</option><option value="34">Tall 3:4</option></select></label>
      <label class="sl">Text<select id="ssPos"><option value="below" selected>Below the picture</option><option value="above">Above the picture</option></select></label>
      <label class="sl">Font<select id="ssFont"><option value="typewriter" selected>Typewriter</option></select></label>
      <label class="sl">Text size <b id="ssSizeV">22</b><input id="ssSize" type="range" min="12" max="44" value="22"></label>
      <label class="sl">Space between <b id="ssGapV">6 mm</b><input id="ssGap" type="range" min="0" max="20" value="6"></label>
      <label class="sl">Frame<select id="ssFrame"><option value="none">None</option><option value="thin" selected>Thin line</option><option value="bold">Bold</option><option value="film">Film strip</option></select></label>
    </div>
    <label class="chk"><input type="checkbox" id="ssNum" checked> Number the pictures (1, 2, 3…)</label>
    <p class="label" style="margin-top:8px">Print</p>
    <div class="row"><button type="button" id="ssStrip" class="pill cap-start">📜 As one strip</button><button type="button" id="ssEach" class="pill">🎞 One picture at a time</button></div>
    <label class="sl">Wait between pictures <b id="ssDelayV">10 s</b><input id="ssDelay" type="range" min="0" max="120" step="5" value="10"></label>
    <p id="ssMsg" class="bhint"></p>
  </div>
</div>`
});
