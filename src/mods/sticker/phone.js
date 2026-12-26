/* ===================== V1.9.0 H · iPhone stickers → My stickers =====================
   iOS: touch and hold a sticker (Messages sticker drawer, or a subject lifted from a photo) → Copy, then 📲 iPhone sticker.
   The PNG keeps its transparent background and joins 📁 Mine (same path as ＋ My PNG). Paste (⌘V / long press → Paste) also works while Sticker is open. */
{ const feed = file => { const f = $('fStkPng'); if(!f) return false; try{ const dt = new DataTransfer(); dt.items.add(file); f.files = dt.files; f.dispatchEvent(new Event('change')); return true; }catch(_){ return false; } };
  const fromBlob = (b, n) => feed(new File([b], (n || 'iphone-sticker') + '.png', {type: b.type || 'image/png'}));
  const add = () => { const png = $('stkPng'); if(!png || $('stkIos')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.id = 'stkIos'; b.textContent = '📲 ' + T('iPhone sticker'); b.title = T('Copy a sticker on your iPhone (touch and hold → Copy), then tap here'); png.after(b);
    b.addEventListener('click', async () => {
      try{ if(navigator.clipboard && navigator.clipboard.read){ const items = await navigator.clipboard.read(); for(const it of items){ const ty = it.types.find(t => /^image\//.test(t)); if(ty){ const bl = await it.getType(ty); if(fromBlob(bl)){ toast('📲 ' + T('Sticker added to 📁 Mine')); return; } } } } }catch(_){}
      fotiAsk('📲 ' + T('iPhone sticker'), T('On your iPhone: open the stickers (Messages → ＋ → Stickers) or a photo, touch and hold the sticker or the subject → Copy. Come back and tap 📲 again, or paste it here. You can also pick a PNG with ＋ My PNG.'), [[T('OK')]]); }); };
  add(); setTimeout(add, 1500);
  document.addEventListener('paste', e => { const c = $('tabZineCard'); if(!c || !c.classList.contains('open')) return; const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(i => /^image\//.test(i.type)); if(!it) return; const bl = it.getAsFile(); if(bl && fromBlob(bl)){ e.preventDefault(); toast('📲 ' + T('Sticker added to 📁 Mine')); } }); }


