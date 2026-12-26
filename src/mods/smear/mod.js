/* MOD smear · Time Smear. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'smear', card: 'tabSmearCard', icon: '🌊', name: 'Time Smear',
  desc: 'Record once, smear time 9 ways',
  family: 'make',
  on: () => bmOn('smear'),
  help: () => ({t: 'Time Smear', what: 'Records a few seconds of video, then turns time into a picture: strobe, trails, photo-finish, melt, long exposure, slices, ripple.', pic: HSVG('<path d="M20 90c30-60 60 0 90-40s40 0 70-30"/><path d="M20 70c30-60 60 0 90-40"/>'), ideas: ['A friend jumping 7 times.', 'Cars as light trails at night.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabSmearCard" data-bm="smear">
  <button type="button" class="tab-toggle" data-target="tabSmearBody"><span class="chev">🌊 Time Smear</span><span class="tab-dot" id="dotSmear"></span></button>
  <div class="tab-body" id="tabSmearBody" hidden>
    <div class="bpanel" data-bm="smear" hidden>
      <p class="bhint">Records a short clip once; then try every effect without recording again. Stand still, then move. Keep the phone steady.</p>
      <div class="grid2">
        <label class="sl">Duration<select id="ssDur"><option value="3">3 s</option><option value="5" selected>5 s</option><option value="8">8 s</option></select></label>
        <label class="sl">Effect<select id="ssMode"><option value="strobe" selected>Strobe (you, 7 times)</option><option value="trailsD">Dark trails</option><option value="trailsL">Light trails</option><option value="finish">Photo-finish (time → right)</option><option value="melt">Melt (time ↓)</option><option value="wave">Wave melt</option><option value="longexp">Long exposure (ghosts)</option><option value="slices">Time slices (stripes)</option><option value="radial">Time ripple (from the centre)</option></select></label>
      </div>
      <label class="sl">Strobe sensitivity<input id="ssSens" type="range" min="15" max="90" value="40"></label>
      <div class="row"><button type="button" id="btnSsGo" class="pill cap-start">● Record</button></div>
    </div>
  </div>
</div>`
});
