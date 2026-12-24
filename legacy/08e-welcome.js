/* ---- first opening: something cool right away ---- */
function obDemo(cv, kind){
  const x = cv.getContext('2d'), w = cv.width, h = cv.height; let raf = 0; const B = [];
  const scene = (t, c) => { const g = c.getContext('2d'); g.fillStyle = '#efe7da'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8566c'; g.beginPath(); g.arc(w / 2 + Math.sin(t * 1.7) * w * 0.25, h * 0.45 + Math.cos(t) * h * 0.12, w * 0.2, 0, 7); g.fill();
    g.fillStyle = '#2d6cdf'; g.fillRect(w * 0.1 + Math.sin(t) * 20, h * 0.75, w * 0.8, h * 0.08); };
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
  const tick = () => { if(!document.body.contains(cv)) return; raf = requestAnimationFrame(tick); const t = performance.now() / 1000; scene(t, tmp);
    if(kind === 'dither'){ const d = tmp.getContext('2d').getImageData(0, 0, w, h), id = x.createImageData(w, h), split = (Math.sin(t * 0.9) * 0.5 + 0.5) * w;
      const M = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      for(let y = 0; y < h; y++) for(let X = 0; X < w; X++){ const i = (y * w + X) * 4; if(X < split){ const v = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2], b = v / 255 * 16 > M[(y & 3) * 4 + (X & 3)] + 0.5 ? 255 : 20; id.data[i] = id.data[i + 1] = id.data[i + 2] = b; } else { id.data[i] = d.data[i]; id.data[i + 1] = d.data[i + 1]; id.data[i + 2] = d.data[i + 2]; } id.data[i + 3] = 255; }
      x.putImageData(id, 0, 0); x.fillStyle = '#000'; x.fillRect(split - 1, 0, 2, h); }
    else if(kind === 'slit'){ const f = B.length > 40 ? B.shift() : document.createElement('canvas'); f.width = w; f.height = h; f.getContext('2d').drawImage(tmp, 0, 0); B.push(f);
      for(let y = 0; y < h; y += 3){ const fr = B[Math.max(0, B.length - 1 - Math.round(y / h * (B.length - 1)))]; x.drawImage(fr, 0, y, w, 3, 0, y, w, 3); } }
    else { x.fillStyle = '#ddd'; x.fillRect(0, 0, w, h); const p = (t * 30) % (h + 60); x.fillStyle = '#fff'; x.fillRect(w * 0.2, h - p, w * 0.6, p); x.fillStyle = '#111'; x.fillRect(w * 0.12, h - 18, w * 0.76, 18);
      x.save(); x.beginPath(); x.rect(w * 0.2, h - p, w * 0.6, p); x.clip(); x.globalAlpha = 0.9; x.drawImage(tmp, w * 0.24, h - p + 8, w * 0.52, w * 0.52 * h / w); x.restore(); } };
  raf = requestAnimationFrame(tick);
}
function obShow(force){
  let seen = false; try{ seen = !!localStorage.getItem('fotitasOnboarded'); }catch(_){}
  if(seen && !force) return;
  const ov = document.createElement('div'); ov.id = 'obOv'; ov.className = 'ob-ov';
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  ov.innerHTML = '<div class="ob-box"><div class="acct-langs ob-langs" id="obLangs" data-noi18n></div><h2 class="ob-h">FOTITAS</h2><p class="ob-sub"></p>' +
    '<button type="button" class="zinester-print ob-snap" id="obBooth"><span class="star-edge">✦</span><span>SNAP</span><span class="star-edge">★</span></button><div class="ob-cards">' +
    ['dither', 'slit', 'print'].map(k => '<figure class="ob-card"><canvas width="150" height="190" data-k="' + k + '"></canvas><figcaption></figcaption></figure>').join('') +
    '</div><div class="row ob-row"><button type="button" class="pill" id="obPhoto"></button><button type="button" class="pill" id="obSkip"></button></div></div>';
  document.body.appendChild(ov);
  ov.querySelector('.ob-sub').textContent = T('Small photos, big impressions.');
  const caps = ['Any photo becomes printer dots', 'Bend time with the photobooth', 'Out comes a real little print']; ov.querySelectorAll('figcaption').forEach((f, i) => f.textContent = T(caps[i]));
  $('obPhoto').textContent = T('🖼 Open a photo'); $('obSkip').textContent = T('Skip');
  { const box = $('obLangs'), names = {en: 'English', fr: 'Français', es: 'Español'}, draw = () => { box.innerHTML = ''; const cur = window.__i18n ? window.__i18n.lang : 'en';
      acctGuessLangs().forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (k === cur ? ' active' : ''); b.textContent = names[k];
        b.addEventListener('click', () => { if(window.__i18n) window.__i18n.setLang(k); draw(); ov.querySelector('.ob-sub').textContent = T('Small photos, big impressions.'); }); box.appendChild(b); }); }; draw(); }
  ov.querySelectorAll('canvas').forEach(c => obDemo(c, c.dataset.k));
  const done = () => { try{ localStorage.setItem('fotitasOnboarded', '1'); }catch(_){} ov.classList.add('ob-out'); setTimeout(() => ov.remove(), 350); const a = $('acctOverlay'); if(a && !force) a.hidden = true; };
  $('obBooth').addEventListener('click', () => { done(); try{ localStorage.setItem('fotitasTourAfterSnap', '1'); }catch(_){} pbOpen(true); });   /* V1.8.4: the guided tour starts when the first SNAP closes */   /* V1.8.3: one big SNAP, no options */
  $('obPhoto').addEventListener('click', () => { done(); $('btnLib').click(); });
  $('obSkip').addEventListener('click', done);
}
setTimeout(() => obShow(false), 400);


/* ===================== V1.8.3 SIGN-IN, STEP BY STEP: language → sign in / create / just try ===================== */
const ACF = {mode: 'home', step: 0};
function acctGuessLangs(){ const out = []; try{ (navigator.languages || [navigator.language || 'en']).forEach(l => { const k = String(l).slice(0, 2).toLowerCase(); if(['en', 'fr', 'es'].includes(k) && !out.includes(k)) out.push(k); }); }catch(_){}
  try{ const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; if(/Montreal|Paris|Brussels|Dakar|Abidjan|Algiers|Tunis|Casablanca/.test(tz) && !out.includes('fr')) out.unshift('fr'); if(/Madrid|Mexico|Bogota|Lima|Santiago|Buenos_Aires|Caracas/.test(tz) && !out.includes('es')) out.unshift('es'); }catch(_){}
  ['en', 'fr', 'es'].forEach(k => { if(!out.includes(k)) out.push(k); }); return out; }
function acctLangRender(){
  const box = $('acctLangs'); if(!box) return; box.innerHTML = ''; const cur = window.__i18n ? window.__i18n.lang : 'en', names = {en: 'English', fr: 'Français', es: 'Español'};
  acctGuessLangs().forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (k === cur ? ' active' : ''); b.textContent = names[k];
    b.addEventListener('click', () => { if(window.__i18n) window.__i18n.setLang(k); acctLangRender(); }); box.appendChild(b); });
}
function acctFlow(){
  const signed = !!ACCT.user, co = cloudOn(); if(signed){ ACF.mode = 'home'; ACF.step = 0; }
  $('acctLangStep').hidden = signed; $('acctLead').hidden = signed || ACF.mode !== 'home';
  $('acctHome').hidden = signed || ACF.mode !== 'home' || !co; $('cloudBox').hidden = signed || ACF.mode === 'home' || !co; $('acctLocal').hidden = co || signed;
  $('btnAcctSkip').hidden = !signed && co;   /* "Just try it" replaces it on the start screen */
  $('acctDelZone').hidden = !(signed && ACCT.user.cloud && CLOUD.user);
  if(!signed && ACF.mode !== 'home') acctStep();
  acctLangRender();
}
function acctStep(){
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t), cr = ACF.mode === 'new', st = ACF.step;
  $('cloudStepT').textContent = cr ? T('✨ Create my account') : T('🔑 Sign in');
  $('cloudDots').textContent = cr ? ['●○○', '●●○', '●●●'][st] : '';
  $('cloudUser').hidden = cr && st !== 0; $('cloudPass').hidden = cr && st !== 1; $('cloudRecovery').hidden = !(cr && st === 2); $('cloudAgeRow').hidden = !(cr && st === 2);
  $('cloudStepHint').textContent = !cr ? '' : [T('Step 1 of 3: pick a username. It is shown on what you share (letters, numbers, . - _).'), T('Step 2 of 3: a password, 8 characters or more.'), T('Step 3 of 3 (optional): an email, only to help you if you forget your password. Nobody else sees it.')][st];
  $('btnCloudIn').hidden = cr; $('btnCloudForgot').hidden = cr; $('btnCloudNext').hidden = !cr || st === 2; $('btnCloudNew').hidden = !cr || st !== 2;
  $('cloudPass').autocomplete = cr ? 'new-password' : 'current-password';
  setTimeout(() => { const f = cr ? [$('cloudUser'), $('cloudPass'), $('cloudRecovery')][st] : $('cloudUser'); try{ f.focus(); }catch(_){} }, 50);
}
$('btnGoIn').addEventListener('click', () => { ACF.mode = 'in'; ACF.step = 0; cloudCreating = false; cloudMsg(''); acctFlow(); });
$('btnGoNew').addEventListener('click', () => { ACF.mode = 'new'; ACF.step = 0; cloudCreating = true; cloudMsg(''); acctFlow(); });
$('btnGoTry').addEventListener('click', () => { $('acctOverlay').hidden = true; try{ localStorage.setItem('fotitaGuest', '1'); }catch(_){} log('Trying FOTITAS without an account: your pictures are not kept after you close the app.', 'ok'); });
$('btnCloudBack').addEventListener('click', () => { if(ACF.mode === 'new' && ACF.step > 0){ ACF.step--; acctStep(); return; } ACF.mode = 'home'; cloudCreating = false; cloudMsg(''); acctFlow(); });
$('btnCloudNext').addEventListener('click', () => { const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  if(ACF.step === 0 && !/^[a-z0-9_.-]{3,20}$/.test(cloudUname())){ cloudMsg(T('Username: 3 to 20 letters, numbers, dots, dashes or _')); return; }
  if(ACF.step === 1 && $('cloudPass').value.length < 8){ cloudMsg(T('Password: 8 characters or more.')); return; }
  cloudMsg(''); ACF.step++; acctStep(); });
['cloudUser', 'cloudPass', 'cloudRecovery'].forEach(id => $(id).addEventListener('keydown', e => { if(e.key !== 'Enter') return; e.preventDefault(); e.stopImmediatePropagation();
  if(ACF.mode === 'new'){ if(ACF.step < 2) $('btnCloudNext').click(); else $('btnCloudNew').click(); } else $('btnCloudIn').click(); }, true));


