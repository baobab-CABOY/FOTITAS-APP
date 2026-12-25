'use strict';
/* A CLEAN START (owner, 2026-12-25): a new phone, "Just try it" or a new account begins with the Kawaii look and a few mods that always work, good for a demo. Everything else is one touch away in the Mod Store.
   Only when there is nothing saved yet: whoever already uses FOTITAS keeps their own look and mods. Loaded before the first use of the saved theme and mods (order in index.html). */
const STARTER = {theme: 'kawaii', mods: ['tabZineCard', 'tabBannerCard', 'tabMirrorCard', 'tabSketchCard', 'tabFrameCard', 'tabPaperCard', 'tabPrinterWizCard']};
/* true = this is a first start */
function starterNew(){ try{ return !localStorage.getItem('fotitasTheme') && !localStorage.getItem('fotitasModsOff') && !localStorage.getItem('fotitaUser'); }catch(_){ return false; } }
const STARTER_NOW = starterNew();
const starterOff = all => all.map(m => m.id).filter(id => !STARTER.mods.includes(id));
/* a new account made on this phone starts the same way */
function starterApply(){ try{ if(localStorage.getItem('fotitasThemeMine')) return; }catch(_){}   /* a theme chosen by hand before is kept, with its mods */
  setTheme(STARTER.theme, true); modsOff = starterOff(MODS); modsApply(); }
