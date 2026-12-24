/* new BETA mods start switched off (Mods → 🧪 BETA LAB), like every BETA mod */
{ let seen = []; try{ seen = JSON.parse(localStorage.getItem('fotitasBetaSeen') || '[]') || []; }catch(_){}
  MODS.filter(m => m.beta && !seen.includes(m.id)).forEach(m => { if(!modsOff.includes(m.id)) modsOff.push(m.id); seen.push(m.id); });
  try{ localStorage.setItem('fotitasBetaSeen', JSON.stringify(seen)); localStorage.setItem('fotitasModsOff', JSON.stringify(modsOff)); }catch(_){} }
try{ modsApply(); }catch(_){}


