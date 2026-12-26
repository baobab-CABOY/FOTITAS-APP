/* MOD connect · Connect your own printer. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'connect', card: 'tabPrinterWizCard', icon: '🔌', name: 'Connect your own printer',
  desc: 'Guided tests to make any printer work, shared with everyone',
  family: 'root',
  sizes: [],   /* makes no picture */
  panel: String.raw`<div class="card tab-card" id="tabPrinterWizCard">
  <button type="button" class="tab-toggle" data-target="tabPrinterWizBody"><span class="chev">🔌 Connect your own printer</span></button>
  <div class="tab-body" id="tabPrinterWizBody" hidden>
    <p class="bhint">Your printer is not in FOTITAS, or it does not print? Go through these tests together with FOTITAS. If one works, it works for you right away, and once an admin checks it, for everyone (open source).</p>
    <div id="wzBody"></div><p class="bhint" id="wzMsg" aria-live="polite"></p>
  </div>
</div>`
});
