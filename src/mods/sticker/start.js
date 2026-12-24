/* STICKER: starts on Label; opened and closed without touching anything = no sticker (the photo comes back) */
{ const tabs = $('p3Tabs'), lb = tabs.querySelector('[data-tab="p3Type"]'); if(lb){ tabs.prepend(lb); }
  let touched = false; const body = $('tabZineBody') || document.querySelector('#tabZineCard > .tab-body');
  if(body){ ['input', 'change'].forEach(ev => body.addEventListener(ev, () => { touched = true; }, true)); body.addEventListener('click', e => { if(e.target.closest('button') && !e.target.closest('#p3Tabs')) touched = true; }, true); }
  document.querySelector('#tabZineCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { const open = $('tabZineCard').classList.contains('open');
    if(open){ touched = false; if(!(src && src.mod === 'zine')){ try{ zineShowTab('p3Type'); activeZineSubTab = 'p3Type'; updateZineLivePreview(); }catch(_){} } }
    else if(!touched && src && src.mod === 'zine'){ try{ modOff('tabZineCard'); }catch(_){} } }, 60)); }

