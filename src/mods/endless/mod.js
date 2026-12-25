/* MOD endless · Endless. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'endless', card: 'tabWeirdCard', icon: '〰', name: 'Endless',
  desc: 'Endless live scanner',
  family: 'make',
  on: () => !!(src && src.mod === 'weird'),
  tabs: {Start: '^btnStartWeirdScan ~warning-banner', Adjust: 'weirdSweepDir weirdPrint weirdStep weirdReverse weirdScanSpeed weirdLineMs'},
  help: () => ({t: 'Endless', what: 'A live scanner that keeps going: the camera image is printed line by line, forever, while you move things in front of it.',
    pic: HSVG('<path d="M20 30h160M20 45h160M20 60h160M20 75h160" /><path d="M20 30c30 10 60-10 90 10s60 0 70 20" stroke-width="5"/>'),
    ideas: ['Slowly turn a flower in front of the camera.', 'Dance in front of it for a long weird ribbon.', 'Leave it running at a party as live decor.']}),
  live: true,   /* made while it records or prints: SD only */
  panel: String.raw`<div class="card tab-card weird-card" id="tabWeirdCard">
  <button type="button" class="tab-toggle" data-target="tabWeirdBody">
    <span class="chev">〰 Endless</span>
    <span class="tab-dot" id="dotWeird" style="--dotc:#9333ea"></span><span id="weirdBadge" hidden></span>
  </button>
  <div class="tab-body" id="tabWeirdBody" hidden>
    <div class="warning-banner">
      <span>⚠️</span>
      <div><strong>PAPER WARNING:</strong> with live print ON the paper keeps coming out, endlessly, until you press Stop.</div>
    </div>
    <p style="font-size:11.5px;color:var(--mut);margin:0 0 8px">
      The slit sweeps up and down over the live camera and every line is added to ONE endless image: scan twice as long and the image is twice as long. Going up, each step can be read in reverse (option). Stop keeps the image so you can print it normally.
    </p>
    <div class="grid2">
      <label class="sl" style="margin-top:0">Sweep direction
        <select id="weirdSweepDir"><option value="v" selected>Vertical (up / down)</option><option value="h">Horizontal (left / right)</option></select>
      </label>
      <label class="sl" style="margin-top:0">Print while scanning
        <select id="weirdPrint"><option value="on" selected>ON: live print</option><option value="off">OFF: store the image only</option></select>
      </label>
      <label class="sl">Lines per step
        <select id="weirdStep"><option value="1">1 · continuous, no steps</option><option value="5">5</option><option value="10" selected>10</option><option value="15">15</option><option value="20">20</option><option value="30">30</option></select>
      </label>
      <label class="sl">Reverse on the way up
        <select id="weirdReverse"><option value="yes" selected>Yes · steps read in reverse going up</option><option value="no">No · every step read the same way</option></select>
      </label>
      <label class="sl">Scan speed
        <select id="weirdScanSpeed"><option value="20">Very slow · 20 lines/s</option><option value="40">Slow · 40</option><option value="80" selected>Normal · 80</option><option value="160">Fast · 160</option><option value="320">Very fast · 320</option><option value="640">Max · 640</option></select>
      </label>
    </div>
    <label class="sl">Line send delay to the printer (ms per line)
      <select id="weirdLineMs"><option value="12">12 ms · fastest</option><option value="18">18 ms</option><option value="25" selected>25 ms · default</option><option value="35">35 ms</option><option value="50">50 ms</option><option value="80">80 ms · slowest</option></select>
    </label>
    <p style="font-size:11px;color:var(--mut);margin:6px 0 0">If the printer stalls or skips lines, raise the send delay. While printing, the scan can never run faster than the printer takes lines.</p>
    <div class="row" style="margin-top:10px">
      <button id="btnStartWeirdScan" type="button" style="background:var(--accent2);color:#fff">▶ Start Endless</button>
    </div>
  </div>
</div>`
});
