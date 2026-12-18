
/* ===================== V1.8.1 LANGUAGES: English · Français · Español =====================
   The app is written in English. This layer swaps visible text (text nodes, placeholder, title, aria-label)
   using the dictionary in i18n/data.js, and keeps doing it for anything added later (MutationObserver).
   The English original of every node is remembered, so switching back is exact. Logs stay in English (they are for us).
   KEEP IT UPDATED: new UI text needs a line in docs/i18n/ (see docs/I18N.md) and `node tests/t23.js` lists what is missing. */
const I18N = (() => { try{ return window.FOTITAS_I18N || {fr: {}, es: {}}; }catch(_){ return {fr: {}, es: {}}; } })();
const I18N_WHAT = {fr: x => 'C’est quoi, ' + x + ' ?', es: x => '¿Qué es ' + x + '?'};
let LANG = 'en';
try{ LANG = localStorage.getItem('fotitasLang') || ((navigator.language || 'en').slice(0, 2).toLowerCase()); }catch(_){}
if(!['en', 'fr', 'es'].includes(LANG)) LANG = 'en';
const I18N_RX = /^([^A-Za-z\u00c0-\u024f0-9]*)([\s\S]*?)([^A-Za-z\u00c0-\u024f0-9)?!.]*)$/;
function trCore(c){ const d = I18N[LANG] || {}; if(d[c] != null) return d[c]; { const n = /^You need: (.+)$/.exec(c); if(n && d['You need:']) return d['You need:'] + ' ' + (d[n[1]] != null ? d[n[1]] : n[1]); } const m = /^What is (.+)\?$/.exec(c); if(m){ const x = d[m[1]] != null ? d[m[1]] : m[1]; return I18N_WHAT[LANG](x); } return null; }
function tr(s){
  if(LANG === 'en' || !s || !/[A-Za-z]{2}/.test(s)) return s;
  const t = s.trim().replace(/\s+/g, ' '), d = I18N[LANG] || {}; if(d[t] != null) return s.replace(t.length === s.length ? s : s.trim(), d[t]);
  const m = I18N_RX.exec(t); if(!m) return s; const core = m[2].trim(), out = trCore(core); if(out == null) return s;
  const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0]; return lead + m[1] + out + m[3] + tail;
}
const I18N_ORIG = new WeakMap(), I18N_DONE = new WeakMap(), I18N_ATTRS = ['placeholder', 'title', 'aria-label'];
const I18N_SKIP = el => !el || /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE|INPUT)$/.test(el.tagName) || !!el.closest('#log,#view,.comm-cap,.c-bb,.wz-tree,[data-noi18n]');
function i18nNode(n){
  if(n.nodeType === 3){ if(I18N_SKIP(n.parentElement)) return; let o = I18N_ORIG.get(n); const cur = n.nodeValue;
    if(o == null || (cur !== I18N_DONE.get(n) && cur !== o)){ o = cur; I18N_ORIG.set(n, o); }   /* the app changed the text: that is the new English */
    const v = LANG === 'en' ? o : tr(o); if(v !== cur){ I18N_DONE.set(n, v); n.nodeValue = v; } else I18N_DONE.set(n, v); return; }
  if(n.nodeType !== 1 || I18N_SKIP(n) && n.tagName !== 'INPUT' && n.tagName !== 'TEXTAREA') return;
  I18N_ATTRS.forEach(a => { if(!n.hasAttribute(a)) return; const k = 'data-en-' + a, cur = n.getAttribute(a); let o = n.getAttribute(k);
    if(o == null || (cur !== n.getAttribute('data-tr-' + a) && cur !== o)){ o = cur; n.setAttribute(k, o); }
    const v = LANG === 'en' ? o : tr(o); n.setAttribute('data-tr-' + a, v); if(v !== cur) n.setAttribute(a, v); });
  if(/^(INPUT|TEXTAREA)$/.test(n.tagName)) return;
  for(let c = n.firstChild; c; c = c.nextSibling) i18nNode(c);
}
function i18nAll(){ i18nNode(document.body); document.documentElement.lang = LANG; const t = document.title; }
let i18nBusy = false;
const i18nObs = new MutationObserver(list => { if(i18nBusy) return; i18nBusy = true;
  try{ list.forEach(m => { if(m.type === 'characterData') i18nNode(m.target); else if(m.type === 'attributes') i18nNode(m.target); else m.addedNodes.forEach(i18nNode); }); } finally { i18nObs.takeRecords(); i18nBusy = false; } });
function setLang(l){ LANG = ['fr', 'es'].includes(l) ? l : 'en'; try{ localStorage.setItem('fotitasLang', LANG); }catch(_){} i18nBusy = true; try{ i18nAll(); } finally { i18nObs.takeRecords(); i18nBusy = false; }
  const s = $('prefLang'); if(s) s.value = LANG; log('Language: ' + LANG, 'ok'); }
{ const row = document.createElement('div'); row.className = 'pref-row'; row.innerHTML = '<label class="sl" style="margin-top:0" data-noi18n>🌐 Language · Langue · Idioma<select id="prefLang"><option value="en">English</option><option value="fr">Français</option><option value="es">Español</option></select></label>';
  const anchor = $('prefCompact') && $('prefCompact').closest('.pref-row'); if(anchor) anchor.parentNode.insertBefore(row, anchor); else document.body.appendChild(row);
  $('prefLang').value = LANG; $('prefLang').addEventListener('change', e => setLang(e.target.value)); }
i18nBusy = true; try{ if(LANG !== 'en') i18nAll(); } finally { i18nBusy = false; }
i18nObs.observe(document.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: I18N_ATTRS});
window.__i18n = {tr, setLang, I18N, get lang(){ return LANG; }};
