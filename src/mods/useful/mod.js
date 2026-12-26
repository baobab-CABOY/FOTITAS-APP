/* MOD useful · Useful. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'useful', card: 'tabUsefulCard', icon: '🗒', name: 'Useful',
  desc: 'Quick notes, to-do, shopping, habits, week plan',
  family: 'make',
  on: () => !!(src && src.mod === 'useful'),
  tabs: {Text: 'unTpl unHead unEmojiRow unBodyRow ^unShuffle', Style: 'unFontRow unSizeRow unRowsRow unFrame unDateRow'},
  help: () => ({t: 'Useful', what: 'Quick notes and templates: to-do, shopping list, habit tracker, weekly plan, thought of the day, lined and dot paper, a month calendar, tickets and name tags. Heading, date, emoji and font are yours.', pic: HSVG('<rect x="60" y="20" width="80" height="90"/>'), ideas: ['A habit tracker on the fridge.', 'The shopping list, printed.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabUsefulCard">
  <button type="button" class="tab-toggle" data-target="tabUsefulBody"><span class="chev">🗒 Useful</span><span class="tab-dot"></span></button>
  <div class="tab-body" id="tabUsefulBody" hidden>
    <div class="grid2">
      <label class="sl" style="margin-top:0">Template<select id="unTpl"><option value="note">Quick note</option><option value="todo" selected>To-do list</option><option value="shop">Shopping list</option><option value="habit">Habit tracker</option><option value="week">Weekly plan</option><option value="thought">Thought of the day</option><option value="lined">Lined note</option><option value="dots">Dot grid paper</option><option value="cal">Month calendar</option><option value="ticket">Ticket / coupon</option><option value="tag">"Hello my name is"</option></select></label>
      <label class="sl" style="margin-top:0" id="unFontRow">Font<select id="unFont"><option value="mono">Mono</option></select></label>
    </div>
    <div class="grid2"><input id="unHead" maxlength="40" placeholder="Heading"><label id="unEmojiRow" class="un-emoji"><input id="unEmoji" maxlength="8" placeholder="Emoji ✨"></label></div>
    <div id="unBodyRow"><textarea id="unBody" rows="4" maxlength="800"></textarea></div>
    <div class="grid2">
      <label class="sl" id="unSizeRow">Text size <b id="unSizeV">22</b><input id="unSize" type="range" min="12" max="44" value="22"></label>
      <label class="sl" id="unRowsRow">Lines <b id="unRowsV">6</b><input id="unRows" type="range" min="1" max="20" value="6"></label>
      <label class="sl">Frame<select id="unFrame"><option value="none" selected>None</option><option value="simple">Simple</option><option value="double">Double</option><option value="rounded">Rounded</option><option value="dashed">Cut line ✂</option><option value="scallop">Scallop</option><option value="dots">Dots</option><option value="hearts">Hearts</option><option value="stars">Stars</option><option value="stamp">Postage stamp</option></select></label>
      <label class="cute-sw" id="unDateRow" style="margin-top:20px"><input type="checkbox" id="unDate" checked><i></i>Date</label>
    </div>
    <div class="row"><button type="button" id="unShuffle" class="pill">🎲 Thought of the day</button></div>
  </div>
</div>`
});
