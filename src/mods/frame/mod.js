/* MOD frame · Frame. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'frame', card: 'tabFrameCard', icon: '🖼', name: 'Frame',
  desc: 'Hundreds of frames, or make your own',
  family: 'transform',
  on: () => $('frame').value !== 'none' || $('stampOpt').value !== 'none' || !!$('caption').value.trim(),
  ownPicture: false,   /* it works on your picture; it does not make another one */
  off: () => { $('frame').value = 'none'; $('stampOpt').value = 'none'; $('caption').value = ''; ['frame', 'stampOpt', 'caption'].forEach(k => { $(k).dispatchEvent(new Event('input', {bubbles: true})); $(k).dispatchEvent(new Event('change', {bubbles: true})); }); },
  again: () => frameBack(),
  tabs: {Style: 'frPick', Text: 'frWords'}, stay: 'frame frameThick caption framePos stampOpt stampDate frameFont frameAlign frameSize',   /* V2.0: the frames come from maker/; the old settings stay (out of sight) for pictures saved before */
  help: () => ({t: 'Frame', what: 'Put a frame around the picture: hearts, torn paper, a tiny TV, monsters, old engravings. Add words, or open the maker and build your own.',
    pic: HSVG('<rect x="55" y="12" width="90" height="86" rx="3"/><rect x="65" y="20" width="70" height="56" fill="#111"/>'),
    ideas: ['A frame + a name for party guests.', 'A TV around your best friend.', 'Hearts on a pet photo.']}),
  sizes: ['sd', 'hd'],   /* done by the picture engine itself (legacy/01c) */
  panel: String.raw`<div class="card tab-card" id="tabFrameCard">
  <button type="button" class="tab-toggle" data-target="tabFrameBody">
    <span class="chev"><svg class="ti-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="1.5"/><rect x="7" y="7" width="10" height="10" rx=".5" stroke-width="1.6"/></svg>Frame</span>
    <span class="tab-dot" id="dotFrame" style="--dotc:#f59e0b"></span>
  </button>
  <div class="tab-body" id="tabFrameBody" hidden>
      <div id="frPick"></div><div id="frWords"></div>
      <div class="grid2">
      <label class="sl" style="margin-top:4px">Frame
        <select id="frame">
          <option value="none" selected>Borderless Full Bleed</option>
          <option value="polaroid">Instant Film (Polaroid)</option>
          <option value="torn">Torn paper</option>
          <option value="comic">Comic panel</option>
          <option value="circle">Round badge</option>
          <option value="heart">Heart shape</option>
          <option value="kidFaces">Funny faces</option>
          <option value="kidMonsters">Little monsters</option>
          <option value="kidClouds">Clouds</option>
          <option value="kidCrown">Crown &amp; stars</option>
          <option value="kidBubbles">Bubbles WOW</option>
          <option value="ticket">Cinema Stub</option>
          <option value="film">35mm Sprocket Strip</option>
          <option value="simple">Thin border</option>
          <option value="thick">Bold border</option>
          <option value="rounded">Rounded corners</option>
          <option value="double">Double line</option>
          <option value="dots">Dotted</option>
          <option value="stamp">Postage stamp</option>
          <option value="receipt">Receipt (zigzag)</option>
          <option value="hearts">Hearts</option>
          <option value="stars">Stars</option>
          <option value="tape">Washi tape corners</option>
        </select>
      </label>
        <label class="sl" style="margin-top:4px">Date stamp
      <select id="stampOpt">
        <option value="none" selected>No date stamp</option>
        <option value="date">Today (YYYY.MM.DD)</option>
        <option value="datetime">Date + Time</option>
        <option value="custom">Another date…</option>
        <option value="sign">Caption only</option>
      </select>
        </label>
        <label class="sl" id="stampDateRow" hidden>Your date<input id="stampDate" type="date"></label>
      </div>
      <label class="sl" for="caption">Text</label>
      <input id="caption" placeholder="Your text (shows in the frame)" maxlength="42">
      <div class="grid3" style="margin-top:4px">
        <label class="sl">Font<select id="frameFont"><option value="mono" selected>Mono</option><option value="typewriter">Typewriter</option><option value="impact">Impact</option><option value="sans">Clean sans</option><option value="georgia">Serif italic</option><option value="marker">Marker</option><option value="hand">Handwritten</option><option value="comic">Comic</option><option value="stencil">Stencil</option><option value="round">Rounded</option></select></label>
        <label class="sl">Align<select id="frameAlign"><option value="left">Left</option><option value="center" selected>Centre</option><option value="right">Right</option></select></label>
        <label class="sl">Size <b id="frameSizeV">13</b><input id="frameSize" type="range" min="8" max="40" value="13"></label>
      </div>
      <div class="grid2" style="margin-top:4px">
        <label class="sl">Border <b id="frameThickV">6</b><input id="frameThick" type="range" min="1" max="30" value="6"></label>
        <label class="sl">Text goes<select id="framePos"><option value="bottom" selected>Below</option><option value="top">Above</option><option value="left">Left side (up)</option><option value="right">Right side (down)</option><option value="sides">Both sides</option></select></label>
      </div>
      </div>
</div>`
});
