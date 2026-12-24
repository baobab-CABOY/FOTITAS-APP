/* ---------------- wiring ---------------- */
function wire(){
  const deb = fn => { let t = 0; return () => { clearTimeout(t); t = setTimeout(fn, 120); }; };
  const on2 = (ids, fn) => ids.forEach(id => { const e = $d(id); if(e){ e.addEventListener('input', fn); e.addEventListener('change', fn); } });
  const bn = deb(bnApply); on2(['bnText', 'bnFont', 'bnStyle', 'bnPlace', 'bnIcons', 'bnSize', 'bnBorder'], bn);
  const un = deb(unApply); on2(['unHead', 'unBody', 'unEmoji', 'unDate', 'unSize', 'unRows', 'unFont', 'unFrame'], un);
  $d('unTpl').addEventListener('change', () => { unTplSet(); unApply(); });
  $d('unShuffle').addEventListener('click', () => { if($d('unTpl').value !== 'thought'){ $d('unTpl').value = 'thought'; unTplSet(); } $d('unBody').value = UN_THOUGHTS[Math.floor(Math.random() * UN_THOUGHTS.length)]; unApply(); });
  const pp = deb(ppApply); on2(['ppText', 'ppText2', 'ppKind', 'ppCap', 'ppRot', 'ppCopies', 'ppGap', 'ppW', 'ppH', 'ppFont', 'ppCut', 'ppEdge'], () => { ppSync(); pp(); });
  if($d('ppPreset')) $d('ppPreset').addEventListener('change', () => { ppSync(); ppApply(); });   /* V1.8.2: the old Paper panel is gone */
  ['bnSize', 'unSize', 'unRows', 'ppCopies', 'ppGap'].forEach(id => { const e = $d(id), v = $d(id + 'V'); if(e && v){ const f = () => v.textContent = e.value + (id === 'bnSize' ? '%' : id === 'ppGap' ? ' mm' : ''); e.addEventListener('input', f); f(); } });
  [['tabBannerCard', bnApply], ['tabUsefulCard', unApply], ['tabPaperCard', ppApply]].forEach(([id, fn]) => { const t = document.querySelector('#' + id + ' > .tab-toggle'); if(t) t.addEventListener('click', () => setTimeout(() => { if($d(id).classList.contains('open') && !(src && src.mod === MOD_KIND[id])) fn(); }, 30)); });
  $d('fnGlobal').addEventListener('change', () => { if(FONT_GLOBAL !== $d('fnGlobal').value) fontGlobalSet($d('fnGlobal').value); });
  $d('fnImport').addEventListener('click', () => $d('fFont').click());
  $d('fFont').addEventListener('change', async () => { let added = '';   /* V1.8.4: a new font is switched on and used at once */
    for(const file of [...$d('fFont').files]){
      try{ const buf = await file.arrayBuffer(), rec = {key: 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: file.name.replace(/\.\w+$/, '').slice(0, 28), buf};
        await fontAdd(rec); await fdbPut(rec); if(FONT_ON && !FONT_ON.includes(rec.key)){ FONT_ON.push(rec.key); try{ localStorage.setItem('fotitasFontsOn', JSON.stringify(FONT_ON)); }catch(_){} } added = rec.key; log('🔤 Font added: ' + rec.name, 'ok'); }
      catch(e){ log('Font: could not read ' + file.name + ' (' + errStr(e) + '). Use .ttf, .otf, .woff or .woff2.', 'err'); }
    }
    $d('fFont').value = ''; fontsRefresh(); if(added){ fontGlobalSet(added); setTimeout(fnPreview, 30); }
  });
  $d('fnTest').addEventListener('click', fontTestPage);
  $d('fnSample').addEventListener('input', fnPreview); $d('fnGlobal').addEventListener('change', () => setTimeout(fnPreview, 30));
  document.querySelector('#tabFontCard > .tab-toggle').addEventListener('click', () => setTimeout(fnPreview, 40));
  unTplSet(); try{ if($d('ppPreset')) ppSync(); }catch(_){}
}
const MOD_KIND = {tabBannerCard: 'banner', tabUsefulCard: 'useful', tabPaperCard: 'label'};
FONT_SELECTS.forEach(fontOpts);
fdbAll().then(async list => { for(const r of list){ try{ await fontAdd(r); }catch(_){} } fontsRefresh(); if(FONT_GLOBAL && FONT_GLOBAL !== 'mono') fontGlobalSet(FONT_GLOBAL); });
try{ wire(); }catch(e){ log('Dec 9 mods: ' + errStr(e), 'err'); }
window.__dec9 = {buildBanner, buildUseful, buildPaper, fontTestPage, wzTest, FQR, FBAR, PACKS};


