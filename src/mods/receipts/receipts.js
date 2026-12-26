'use strict';
/* ---------- Receipts: qty – text – price lines, presets, a till ---------- */
const RC_PRESETS = [['☕', 'COFFEE', 3], ['🥐', 'CROISSANT', 2.5], ['🍵', 'TEA', 2.75], ['💐', 'FLOWERS', 5], ['📸', 'PHOTO', 1], ['🫶', 'HUG', 0], ['✨', 'GOOD VIBES', 4.2], ['🍪', 'COOKIE', 1.5]];
function rcLoad(){ try{ B.rc = JSON.parse(localStorage.getItem('fotitasRcLines') || 'null') || [{q: 1, t: 'HAPPY MORNING', p: 3}, {q: 2, t: 'GOOD VIBES', p: 4.25}]; }catch(_){ B.rc = []; } }
function rcSave(){ try{ localStorage.setItem('fotitasRcLines', JSON.stringify(B.rc)); }catch(_){} }
function rcTill(){ try{ return JSON.parse(localStorage.getItem('fotitasTill') || '[]'); }catch(_){ return []; } }
function rcTotal(){ return B.rc.reduce((a, l) => a + l.q * l.p, 0); }
function rcText(){ return B.rc.map(l => (l.q > 1 ? l.q + ' x ' : '') + l.t + ' | ' + (l.q * l.p).toFixed(2)).join('\n'); }
function rcAddLine(q, t, p){ t = String(t || '').trim().toUpperCase().slice(0, 24); if(!t) return; const ex = B.rc.find(l => l.t === t && l.p === p); if(ex) ex.q = Math.min(99, ex.q + q); else B.rc.push({q, t, p}); rcSave(); rcUi(); }
function rcUi(){
  const box = $('rcList'); box.innerHTML = '';
  B.rc.forEach((l, i) => {
    const r = document.createElement('div'); r.className = 'rc-line';
    const m = pillBtn('−'), q = document.createElement('b'), pl = pillBtn('+'), t = document.createElement('span'), p = document.createElement('span'), x = pillBtn('✕');
    q.textContent = l.q; t.textContent = l.t; p.textContent = (l.q * l.p).toFixed(2); p.className = 'rc-p';
    m.addEventListener('click', () => { l.q--; if(l.q < 1) B.rc.splice(i, 1); rcSave(); rcUi(); });
    pl.addEventListener('click', () => { l.q = Math.min(99, l.q + 1); rcSave(); rcUi(); });
    x.addEventListener('click', () => { B.rc.splice(i, 1); rcSave(); rcUi(); });
    r.append(m, q, pl, t, p, x); box.appendChild(r);
  });
  const tot = document.createElement('div'); tot.className = 'rc-line rc-tot'; tot.innerHTML = '<span>TOTAL</span><span class="rc-p"></span>'; tot.querySelector('.rc-p').textContent = rcTotal().toFixed(2); box.appendChild(tot);
  const till = rcTill(); $('rcTillInfo').textContent = till.length ? till.length + ' receipt' + (till.length > 1 ? 's' : '') + ' in the till · total ' + till.reduce((a, r) => a + r.total, 0).toFixed(2) : 'The till is empty.';
  rcLive();
}
function rcLive(){ if($('betaMod').value !== 'receipt') return; const photo = $('rcPhoto').checked ? current(900) : null;
  send(receipt({title: $('rcTitle').value, lines: rcText(), footer: $('rcFooter').value, photo, barcode: $('rcBarcode').checked, date: $('rcDate').checked}), 'Receipt', true); }

