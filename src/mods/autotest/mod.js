/* MOD autotest · Printer auto test. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'autotest', card: 'tabAutotestCard', icon: '🧾', name: 'Printer auto test',
  desc: 'Speed, darkness, length, alignment: every test in one go',
  family: 'root',
  on: () => !!(src && src.mod === 'autotest'),
  off: () => STK.giveStage('tabAutotestCard'),
  again: () => atShow(),
  tabs: {Start: 'atHint ^atAll', Edit: 'atList', Adjust: 'atWait atFeed atCode', Finish: 'atOne'},
  help: () => ({t: 'Printer auto test', what: 'Choose the tests, change their numbers, touch PRINT: the printer makes them one after the other, each with its name above. ■ stops everything.', pic: HSVG('<path d="M60 20h80v80H60zM70 34h60M70 48h40M70 62h60M70 76h20"/>'), ideas: ['Run it once with a new roll and keep the paper.', 'Print the darkness test with two brands of paper.', 'Send the photo of the result to the Printer Doctor.']}),
  sizes: [],   /* a test must be the printer's own dots */
  panel: String.raw`<div class="card tab-card" id="tabAutotestCard">
  <button type="button" class="tab-toggle" data-target="tabAutotestBody"><span class="chev">🧾 Printer auto test</span></button>
  <div class="tab-body" id="tabAutotestBody" hidden>
    <p class="bhint" id="atHint"></p>
    <div class="row"><button type="button" class="pill" id="atAll">All</button><button type="button" class="pill" id="atNone">None</button><button type="button" class="pill" id="atBasic">The 4 basics</button></div>
    <div id="atList" class="at-list"></div>
    <label class="sl">Wait between prints <b id="atWaitV">3 s</b><input id="atWait" type="range" min="0" max="60" step="1" value="3"></label>
    <label class="sl">Space between prints <b id="atFeedV">1 mm</b><input id="atFeed" type="range" min="0" max="20" step="1" value="1"></label>
    <label class="sl">Darkness made by<select id="atCode"><option value="both">Printer and dots together</option><option value="power" selected>The printer's own intensity</option><option value="soft">Fewer dots (works on every printer)</option></select></label>
    <label class="chk"><input id="atOne" type="checkbox"> <span>Put the picture tests together in one long print</span></label>
  </div>
</div>`
});
