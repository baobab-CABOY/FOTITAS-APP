'use strict';
/* V2.0 THE NEW SCREENS (owner, 2026-12-31: MAKE → TRANSFORM → PRINT). This file decides, before anything is drawn, whether they are used.
   ?classic in the address = the screens of V1.10, kept on this device; ?new = back. The engine, the mods and the printers are the same in both.
   If the new screens cannot start, the classic ones appear by themselves after 8 seconds. */
window.RV = {on: true};
try{ if(/[?&]classic\b/.test(location.search)) localStorage.setItem('fotitasShell', 'classic'); if(/[?&]new\b/.test(location.search)) localStorage.removeItem('fotitasShell'); RV.on = localStorage.getItem('fotitasShell') !== 'classic'; }catch(_){}
if(RV.on){ document.documentElement.classList.add('rv', 'rv-wait'); setTimeout(() => { if(document.documentElement.classList.contains('rv-wait')){ document.documentElement.classList.remove('rv', 'rv-wait'); RV.on = false; } }, 8000); }
