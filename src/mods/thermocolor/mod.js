/* MOD thermocolor · Thermocolor. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'thermocolor', card: 'tabThermocolorCard', icon: '🌈', name: 'Thermocolor',
  desc: 'Print red, green and blue in black, photograph them, get colour back',
  family: 'transform',
  on: () => !!(src && src.mod === 'thermocolor'),
  off: () => STK.giveStage('tabThermocolorCard'),
  again: () => tcRun(),
  tabs: {Start: 'tcHint tcShow', Photos: 'tcBackHint ^tcB0 tcSat ^tcForget', Style: 'tcInks tcC1 tcC2 tcC3 tcPaper tcDots tcGrain', Adjust: 'tcShift tcTurn tcPower tcLight', Finish: 'tcPrint tcMarks tcFlip tcWait'},
  help: () => ({t: 'Thermocolor', what: '1. PRINT makes three black prints: the red, the green and the blue of your photo. 2. In Photos, take a picture of each print. 3. FOTITAS finds the black squares, lays the prints on each other and gives you the photo in colour, with the real dots of your paper. With the other inks it works like an offset press or a riso: one black print for each ink.', pic: HSVG('<circle cx="85" cy="48" r="28"/><circle cx="115" cy="48" r="28"/><circle cx="100" cy="74" r="28"/>'), ideas: ['Scratch or fold one of the three prints before you photograph it.', 'Pink and blue only: a two-colour concert poster.', 'Shift the inks a little, like a cheap comic from 1965.']}),
  reset: () => { TC.back = []; TC.h = 0; TC.photo = null; },
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabThermocolorCard">
  <button type="button" class="tab-toggle" data-target="tabThermocolorBody"><span class="chev">🌈 Thermocolor</span></button>
  <div class="tab-body" id="tabThermocolorBody" hidden>
    <p class="bhint" id="tcHint"></p>
    <label class="sl">Show<select id="tcShow"><option value="all">All the inks together</option><option value="0">Ink 1 alone</option><option value="1">Ink 2 alone</option><option value="2">Ink 3 alone</option><option value="3">Ink 4 alone</option><option value="back" hidden disabled>My prints, back in colour</option></select></label>
    <p class="bhint" id="tcBackHint">Take a photo of each print, flat, with its four black squares. Or choose them all at once, in order.</p>
    <div class="row"><button type="button" class="pill" id="tcB0">1</button><button type="button" class="pill" id="tcB1">2</button><button type="button" class="pill" id="tcB2">3</button><button type="button" class="pill" id="tcB3" hidden>4</button><input id="tcFile" type="file" accept="image/*" multiple hidden></div>
    <label class="sl">Colour strength <b id="tcSatV">120 %</b><input id="tcSat" type="range" min="0" max="250" step="5" value="120"></label>
    <div class="row"><button type="button" class="pill" id="tcForget" hidden>Forget these photos</button></div>
    <label class="sl">Inks<select id="tcInks"><option value="rgb">Red, green, blue: to photograph</option><option value="cmy">Cyan, magenta, yellow</option><option value="cmyk">The same and black</option><option value="riso">Pink, blue, yellow</option><option value="duo">Red and blue</option><option value="sun">Orange and green</option><option value="own">My own three</option></select></label>
    <label class="sl">Ink 1<input id="tcC1" type="color" value="#0098d8"></label>
    <label class="sl">Ink 2<input id="tcC2" type="color" value="#e0218a"></label>
    <label class="sl">Ink 3<input id="tcC3" type="color" value="#ffe100"></label>
    <label class="sl">Paper<input id="tcPaper" type="color" value="#fffdf6"></label>
    <label class="sl">Pattern<select id="tcDots"><option value="dots">Round dots, each ink turned</option><option value="lines">Lines, each ink turned</option><option value="grain" selected>Fine grain</option><option value="noise">Rough grain</option></select></label>
    <label class="sl">Grain size <b id="tcGrainV">2</b><input id="tcGrain" type="range" min="1" max="16" value="2"></label>
    <label class="sl">Shift of the inks <b id="tcShiftV">0.3 mm</b><input id="tcShift" type="range" min="0" max="3" step="0.1" value="0.3"></label>
    <label class="sl">Direction of the shift <b id="tcTurnV">20°</b><input id="tcTurn" type="range" min="0" max="355" step="5" value="20"></label>
    <label class="sl">Amount of ink <b id="tcPowerV">100 %</b><input id="tcPower" type="range" min="40" max="180" step="5" value="100"></label>
    <label class="sl">Light <b id="tcLightV">0</b><input id="tcLight" type="range" min="-50" max="50" value="0"></label>
    <label class="sl">PRINT makes<select id="tcPrint"><option value="all">Every ink, one after the other</option><option value="show">Only the ink I am looking at</option></select></label>
    <label class="chk"><input id="tcMarks" type="checkbox" checked> <span>Black squares in the corners (needed to photograph the prints)</span></label>
    <label class="chk"><input id="tcFlip" type="checkbox"> <span>Mirror the prints (for transfers)</span></label>
    <label class="sl">Wait between prints <b id="tcWaitV">4 s</b><input id="tcWait" type="range" min="0" max="60" value="4"></label>
  </div>
</div>`
});
