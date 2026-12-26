/* MOD video · Video. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'video', card: 'tabVideoCard', icon: '🎬', name: 'Video',
  desc: '15-second videos of the live view with your mods, and the time-bending photobooth',
  family: 'experience',
  on: () => !!VR.rec || !!(window.VID && VID.on),
  reset: () => { if(window.VID && VID.on) vidMode(false); },
  live: true,   /* made while it records or prints: SD only */
  panel: String.raw`<div class="card tab-card" id="tabVideoCard">
  <button type="button" class="tab-toggle" data-target="tabVideoBody"><span class="chev">🎬 Video</span></button>
  <div class="tab-body" id="tabVideoBody" hidden>
    <p class="bhint">Tiny videos with your look and effects on. The camera starts by itself; the big button becomes ⏺ REC (15 s max, the countdown shows on the stage).</p>
    <div class="row"><button type="button" id="btnVidCard" class="pill cap-start">⏺ Record (15 s)</button><button type="button" id="btnPbCard" class="pill">🌀 Time-bending photobooth</button></div>
    <p class="label" style="margin-top:8px">🎞 My videos</p><div id="vidList" class="vid-list"></div><p id="vidNone" class="bhint">No video yet.</p>
  </div>
</div>`
});
