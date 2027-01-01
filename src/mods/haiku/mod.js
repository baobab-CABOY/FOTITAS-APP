/* MOD haiku · Haiku. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'haiku', card: 'tabHaikuCard', icon: '🌸', name: 'Haiku',
  desc: 'Your haiku with a photo, 8 layouts',
  family: 'transform',
  on: () => bmOn('haiku'),
  tabs: {Text: '^btnHkNew hkL1 hkL2 hkL3 hkName', Style: 'hkWhere hkFont hkShape hkPic'},
  root: '.bpanel',
  help: () => ({t: 'Haiku', what: 'Write a haiku (three lines), your name and the place; pick one of 8 layouts. 🎲 fills in a classic one.', pic: HSVG('<circle cx="100" cy="45" r="32"/><path d="M60 95h80M70 108h60"/>'), ideas: ['A haiku for every walk.', 'Mail one to someone far away.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabHaikuCard" data-bm="haiku">
  <button type="button" class="tab-toggle" data-target="tabHaikuBody"><span class="chev">🌸 Haiku</span><span class="tab-dot" id="dotHaiku"></span></button>
  <div class="tab-body" id="tabHaikuBody" hidden>
    <div class="bpanel" data-bm="haiku" hidden>
      <div class="row"><button type="button" id="btnHkNew" class="pill cap-start">🎲 Random classic haiku</button></div>
      <input id="hkL1" maxlength="40" placeholder="Line 1"><input id="hkL2" maxlength="48" placeholder="Line 2"><input id="hkL3" maxlength="40" placeholder="Line 3">
      <div class="grid2"><input id="hkName" maxlength="28" placeholder="Your name"><input id="hkWhere" maxlength="32" placeholder="Date / place"></div>
      <div class="grid2">
        <label class="sl">Font<select id="hkFont"><option value="serif" selected>Serif</option></select></label>
        <label class="sl">Layout<select id="hkShape"><option value="circle" selected>Ink circle (enso)</option><option value="rect">Framed photo</option><option value="vertical">Vertical, Japanese style</option><option value="big">Big first line</option><option value="scroll">Hanging scroll</option><option value="typewriter">Typewriter</option><option value="none">Text only</option></select></label>
        <label class="cute-sw" style="margin-top:20px" title="Put the picture in the haiku"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 17l5-5 4 4 3-3 6 6"/></svg><input type="checkbox" id="hkPic" checked><i></i></label>
      </div>
    </div>
  </div>
</div>`
});
