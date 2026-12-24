/* ---- 15-second video from the live view (with the live mods) or the photobooth ---- */
const VR = {max: 15};
function vrStart(cvSrc, name){
  if(!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream){ log('Video recording is not supported in this browser.', 'err'); return; }
  const out = document.createElement('canvas'), live = !cvSrc; let srcEl = cvSrc;
  const pick = () => { if(!live) return srcEl; const fx = $('liveFxCv'); return fx && !fx.hidden ? fx : vid; };
  const s0 = pick(), w0 = s0.videoWidth || s0.width, h0 = s0.videoHeight || s0.height; if(!w0){ log('Start the LIVE camera first.', 'err'); return; }
  const k = Math.min(1, 720 / Math.max(w0, h0)); out.width = Math.round(w0 * k) & ~1; out.height = Math.round(h0 * k) & ~1; const x = out.getContext('2d');
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']; const type = types.find(t => { try{ return MediaRecorder.isTypeSupported(t); }catch(_){ return false; } }) || '';
  const st = out.captureStream(24), rec = new MediaRecorder(st, type ? {mimeType: type, videoBitsPerSecond: 2.5e6} : undefined), chunks = [];
  rec.ondataavailable = e => { if(e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = () => { const blob = new Blob(chunks, {type: rec.mimeType || 'video/webm'}), ext = /mp4/.test(blob.type) ? 'mp4' : 'webm', file = 'fotitas-' + (name || 'live') + '-' + Date.now() + '.' + ext; vrDone(blob, file); };
  const t0 = performance.now(); VR.rec = rec; PB.rec = name === 'photobooth' ? rec : null;
  const loop = () => { if(VR.rec !== rec) return; const s = pick(); try{ x.save(); if(live && s === vid && /scaleX\(-1\)/.test(vid.style.transform || '')){ x.translate(out.width, 0); x.scale(-1, 1); } x.drawImage(s, 0, 0, out.width, out.height); x.restore(); }catch(_){}
    const left = VR.max - (performance.now() - t0) / 1000; vrBadge(Math.max(0, Math.ceil(left))); if(left <= 0){ vrStop(); return; } VR.raf = requestAnimationFrame(loop); };
  rec.start(500); loop(); log('⏺ Recording (15 s max)…', 'ok');
}
function vrStop(){ const r = VR.rec; if(!r) return; VR.rec = null; PB.rec = null; cancelAnimationFrame(VR.raf); try{ r.stop(); }catch(_){} vrBadge(null); }
function vrBadge(n){ ['pbRec', 'vrRec'].forEach(id => { const e = $(id); if(e){ e.hidden = n === null; const t = e.querySelector('span'); if(t && n !== null) t.textContent = n; } });
  const b = $('btnVidRec'); if(b) b.textContent = n === null ? '⏺ 15 s video' : '⏹ Stop (' + n + ')'; const p = $('pbVid'); if(p) p.textContent = n === null ? '⏺ 15 s' : '⏹ ' + n; }
async function vrDone(blob, file){
  log('🎬 Video ready: ' + Math.round(blob.size / 1024) + ' KB', 'ok');
  if(typeof vidKeep === 'function'){ try{ await vidKeep(blob, file); return; }catch(e){ log('Video: could not keep it on this device (' + errStr(e) + '), sharing it instead.', 'warn'); } }   /* V1.8.4: kept in My videos + Roll */
  try{ const f = new File([blob], file, {type: blob.type}); if(navigator.canShare && navigator.canShare({files: [f]})){ await navigator.share({files: [f], title: 'FOTITAS'}); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}
$('btnVidRec').addEventListener('click', () => VR.rec ? vrStop() : vrStart(null, 'live'));
$('btnPbCard').addEventListener('click', pbOpen);
$('btnVidCard').addEventListener('click', async () => { if(VR.rec){ vrStop(); return; } if(!stream){ await startCam(); } setTimeout(() => vrStart(null, 'live'), 400); });
MOD_ON.tabVideoCard = () => !!VR.rec || !!(window.VID && VID.on);
