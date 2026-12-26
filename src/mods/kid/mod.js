/* MOD kid · Kid mode. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'kid', card: 'tabKidCard', icon: '🧸', name: 'Kid mode',
  desc: 'One giant button for little ones',
  family: 'experience',
  stay: 'kidLook kidPrint',
  tabs: {Start: 'btnKidStart kidFrames kidMsg', Adjust: 'kidCam kidWait ~kid-printer'},
  help: () => ({t: 'Kid mode', what: 'A full-screen camera for small children: one giant button, a big countdown, the photo prints, then a timer before the next one. Leaving needs your password.',
    pic: HSVG('<circle cx="100" cy="55" r="38"/><circle cx="100" cy="55" r="18" fill="#111"/><path d="M70 20l10 10M130 20l-10 10"/>'),
    ideas: ['A birthday party photo corner run by the kids.', 'Rainy-day self-portraits.', 'Each kid prints one face for a family wall.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabKidCard">
  <button type="button" class="tab-toggle" data-target="tabKidBody">
    <span class="chev">🧸 Kid mode</span>
    <span class="tab-dot" id="dotKid"></span>
  </button>
  <div class="tab-body" id="tabKidBody" hidden>
    <p class="bhint">One giant button, a big 3-2-1, the photo prints while the little printer works hard, then a short wait. Nothing else to tap. Leaving needs your password (FOTITAS account or device profile).</p>
    <p class="label" style="margin-top:6px">World (only you can change it)</p>
    <div id="kidFrames" class="kid-frames"></div>
    <div class="grid2">
      <label class="sl" style="margin-top:0">Camera<select id="kidCam"><option value="user" selected>Front (selfie)</option><option value="environment">Back</option></select></label>
      <input type="hidden" id="kidLook" value="cutest">
      <label class="sl">Wait between photos <b id="kidWaitV">10 s</b><input id="kidWait" type="range" min="5" max="120" step="5" value="10"></label>
      <input type="checkbox" id="kidPrint" checked hidden>
    </div>
    <div class="row kid-printer"><button type="button" id="btnKidBt" class="pill">🔵 Connect the printer</button><label class="chk" style="margin:0"><input type="checkbox" id="kidNoPrinter"> Allow photos with no printer</label></div>
    <button type="button" id="btnKidStart" class="pill so-ready kid-start">🧸 Start Kid mode ✨</button>
    <p id="kidMsg" class="bhint"></p>
  </div>
</div>`
});
