'use strict';
/* A CLEAN START (owner, 2026-12-25): a new phone, "Just try it" or a new account begins with the Kawaii look and a few mods that always work, good for a demo. Everything else is one touch away in the Mod Store.
   Only when there is nothing saved yet: whoever already uses FOTITAS keeps their own look and mods. Loaded before the first use of the saved theme and mods (order in index.html). */
const STARTER = {theme: 'fold', mods: ['tabDexpCard', 'tabPanoCard', 'tabSmearCard', 'tabStoryCard', 'tabBingoGenCard', 'tabBadgeGenCard', 'tabBlendCard', 'tabMirrorCard', 'tabFrameCard', 'tabHaikuCard', 'tabDoodleCard', 'tabPaperCard', 'tabPrinterWizCard']};   /* V2.0: the owner's list of 2026-12-31; the last two are for the printer */
/* true = this is a first start */
function starterNew(){ try{ return !localStorage.getItem('fotitasTheme') && !localStorage.getItem('fotitasModsOff') && !localStorage.getItem('fotitaUser'); }catch(_){ return false; } }
const STARTER_NOW = starterNew();
if(STARTER_NOW) try{ localStorage.setItem('fotitasStarter', '1'); }catch(_){}
const starterOff = all => all.map(m => m.id).filter(id => !STARTER.mods.includes(id));
/* a new account made on this phone starts the same way */
function starterApply(){ try{ if(localStorage.getItem('fotitasThemeMine') || localStorage.getItem('fotitasStarter') !== '1') return; }catch(_){}   /* who used FOTITAS before, or chose a theme by hand, keeps their look and mods */
  setTheme(STARTER.theme, true); modsOff = starterOff(MODS); modsApply(); }
