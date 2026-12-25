/* MOD receipts · Receipts. What the host needs to know; the code is beside this file. Contract: docs/MODS.md */
defineMod({
  id: 'receipts', card: 'tabReceiptCard', icon: '🧾', name: 'Receipts',
  desc: 'Your own shop receipts, with a till',
  family: 'make',
  on: () => bmOn('receipt'),
  tabs: {Start: '~rc-entry rcPresets rcList', Text: 'rcTitle rcFooter rcPhoto rcBarcode rcDate', Finish: '~rc-till'},
  root: '.bpanel',
  help: () => ({t: 'Receipts', what: 'Make shop receipts: quantity, what, price. Presets add a line or +1. Keep receipts in the till and print the till total.',
    pic: HSVG('<path d="M60 10h80v95l-10-6-10 6-10-6-10 6-10-6-10 6-10-6-10 6z"/><path d="M72 30h56M72 45h40M72 60h56"/>'), ideas: ['A lemonade stand that prints real receipts.', 'A receipt of your day.', 'Pretend shop with the kids.']}),
  sizes: ['sd', 'hd'],
  panel: String.raw`<div class="card tab-card" id="tabReceiptCard" data-bm="receipt">
  <button type="button" class="tab-toggle" data-target="tabReceiptBody"><span class="chev">🧾 Receipts</span><span class="tab-dot" id="dotReceipt"></span></button>
  <div class="tab-body" id="tabReceiptBody" hidden>
    <div class="bpanel" data-bm="receipt" hidden>
      <div class="grid2"><input id="rcTitle" value="FOTITAS CAFE" maxlength="18" placeholder="Shop name"><input id="rcFooter" value="THANK YOU" maxlength="22" placeholder="Footer"></div>
      <div class="rc-entry"><input id="rcQty" type="number" min="1" max="99" value="1" aria-label="Quantity"><span>–</span><input id="rcText" maxlength="24" placeholder="What"><span>–</span><input id="rcPrice" inputmode="decimal" maxlength="8" placeholder="0.00" aria-label="Price"><button type="button" id="btnRcAdd" class="pill">＋</button></div>
      <div id="rcPresets" class="row rc-presets"></div>
      <div id="rcList" class="rc-list"></div>
      <div class="chkrow"><label class="chk"><input type="checkbox" id="rcPhoto"> Current photo</label><label class="chk"><input type="checkbox" id="rcBarcode" checked> Barcode</label><label class="chk"><input type="checkbox" id="rcDate" checked> Date</label></div>
      <div class="rc-till"><p class="label">💰 Till</p><p id="rcTillInfo" class="bhint"></p>
        <div class="row"><button type="button" id="btnRcKeep" class="pill">🧾 Keep in till + new</button><button type="button" id="btnRcTotal" class="pill">🖨 Till total</button><button type="button" id="btnRcEmpty" class="pill">Empty</button></div></div>
    </div>
  </div>
</div>`
});
