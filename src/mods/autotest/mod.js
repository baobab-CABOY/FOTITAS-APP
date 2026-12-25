/* MOD autotest · Printer auto test. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'autotest', card: 'tabAutotestCard', icon: '🧾', name: 'Printer auto test',
  desc: 'Speed, darkness, length, alignment: every test in one go',
  family: 'root',
  on: () => !!(src && src.mod === 'autotest'),
  off: () => STK.giveStage('tabAutotestCard'),
  again: () => atShow(),
  tabs: {Start: 'atHint ^atBasic atList', Finish: 'atWait atFeed atOne atCode'},
  help: () => ({t: 'Printer auto test', what: 'Touch the tests you want and the values under them, then PRINT. Tests that need no printer setting share one print, to save paper. ■ stops everything.', pic: HSVG('<path d="M60 20h80v80H60zM70 34h60M70 48h40M70 62h60M70 76h20"/>'), ideas: ['Run it once with a new roll and keep the paper.', 'Print the darkness test with two brands of paper.', 'Send the photo of the result to the Printer Doctor.']}),
  sizes: [],   /* a test must be the printer's own dots */
  panel: String.raw`<div class="card tab-card" id="tabAutotestCard">
  <button type="button" class="tab-toggle" data-target="tabAutotestBody"><span class="chev">🧾 Printer auto test</span></button>
  <div class="tab-body" id="tabAutotestBody" hidden>
    <p class="at-sum" id="atHint"></p>
    <div class="row at-pre"><button type="button" class="pill" id="atBasic">Quick</button><button type="button" class="pill" id="atAll">All</button><button type="button" class="pill" id="atNone">None</button></div>
    <div id="atList" class="at-list"></div>
    <label class="sl">Pause between prints <b id="atWaitV">1 s</b><input id="atWait" type="range" min="0" max="30" step="1" value="1"></label>
    <label class="sl">Paper between tests <b id="atFeedV">1 mm</b><input id="atFeed" type="range" min="0" max="10" step="1" value="1"></label>
    <label class="sl">Make it lighter or darker with<select id="atCode"><option value="power" selected>The printer</option><option value="soft">Fewer dots (every printer)</option><option value="both">Both</option></select></label>
    <label class="chk"><input id="atOne" type="checkbox" checked> <span>Save paper: join the tests that need no printer setting</span></label>
  </div>
</div>`
});
