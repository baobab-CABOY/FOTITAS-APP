/* MOD selfomaton · Selfomaton. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'selfomaton', card: 'tabSelfoCard', icon: '🤳', name: 'Selfomaton',
  desc: 'Self-service photo booth for parties',
  family: 'experience',
  tabs: {Start: 'btnSoReady soTitle soMode soCam soMsg', Adjust: 'soCount soGap soCool soScan soShowResult soNoPrinterOk'},
  help: () => ({t: 'Selfomaton', what: 'Turns the whole app into a self-service photo booth for parties: guests see themselves full screen and press one big button. Only the host password gets you out.',
    pic: HSVG('<rect x="70" y="8" width="60" height="94" rx="8"/><circle cx="100" cy="45" r="16"/><rect x="82" y="76" width="36" height="14" rx="7" fill="#111"/>'),
    ideas: ['Party booth: Booth ×3 with the event name as caption.', 'Kids corner: cut-out sticker mode.', 'Set a 30 s wait between prints to save paper.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabSelfoCard">
  <button type="button" class="tab-toggle" data-target="tabSelfoBody">
    <span class="chev">🤳 Selfomaton</span>
    <span class="tab-dot" id="dotSelfo"></span>
  </button>
  <div class="tab-body" id="tabSelfoBody" hidden>
    <p class="bhint">Turns this phone into a photo booth guests use by themselves. Set it up, tap Ready: guests only see the camera and one big button. Leaving needs your profile password. The look, frame and caption from Look &amp; Frame are applied to every print.</p>
    <div class="grid2">
      <label class="sl">What it makes
        <select id="soMode">
          <option value="selfie" selected>Selfie (1 photo)</option>
          <option value="booth3">Booth strip ×3</option>
          <option value="booth4">Booth strip ×4</option>
          <option value="scan">Scanline (slow scan)</option>
          <option value="cutout">Cut-out sticker</option>
        </select>
      </label>
      <label class="sl">Camera
        <select id="soCam"><option value="user" selected>Front (selfie)</option><option value="environment">Back</option></select>
      </label>
      <label class="sl">Countdown <b id="soCountV">3 s</b><input id="soCount" type="range" min="0" max="10" value="3"></label>
      <label class="sl">Between strip photos <b id="soGapV">2 s</b><input id="soGap" type="range" min="1" max="6" value="2"></label>
      <label class="sl">Wait between prints <b id="soCoolV">20 s</b><input id="soCool" type="range" min="0" max="120" step="5" value="20"></label>
      <label class="sl">Scan time <b id="soScanV">4 s</b><input id="soScan" type="range" min="2" max="12" value="4"></label>
    </div>
    <input id="soTitle" type="text" maxlength="40" placeholder="Event name shown on screen + printed (optional)" style="margin-top:6px">
    <label class="chk" style="margin-top:6px"><input type="checkbox" id="soShowResult" checked> Show the result for 4 s after each photo</label>
    <label class="chk"><input type="checkbox" id="soNoPrinterOk"> Allow photos with no printer connected (preview only)</label>
    <button type="button" id="btnSoReady" class="pill so-ready">✅ Ready: start the Selfomaton</button>
    <p id="soMsg" class="bhint"></p>
  </div>
</div>`
});
