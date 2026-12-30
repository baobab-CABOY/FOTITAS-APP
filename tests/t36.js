/* t36: the Fotitas skin (css/skin-fotitas.css, theme "fotitas"): it can be chosen, it cannot leak into another theme, its files exist and its pictures are plain drawings,
   text stays readable by day and by night, and Print stays red, away from Live and Bluetooth (docs/DECISIONS.md 2026-12-01). */
const fs = require('fs'), path = require('path'), root = path.dirname(path.resolve(process.argv[2]));
const rd = f => fs.readFileSync(path.join(root, f), 'utf8'); let fails = 0;
const T = (n, f) => { try{ const r = f(); console.log('OK  ', n, r === undefined ? '' : r); }catch(e){ fails++; console.log('FAIL', n, e.message); } }, ok = (c, m) => { if(!c) throw new Error(m || 'not true'); };
const page = rd('index.html'), css = rd('css/skin-fotitas.css').replace(/\/\*[\s\S]*?\*\//g, '');
T('one button in the theme list, one stylesheet', () => { ok(page.split('data-theme="fotitas"').length === 2, 'button'); ok(page.indexOf('css/skin-fotitas.css') > page.indexOf('css/app.css'), 'must load after app.css'); });
T('every rule belongs to this theme', () => {
  let n = 0; const flat = css.replace(/@font-face\{[^}]*\}/g, '').replace(/@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, '$1');
  for(const m of flat.matchAll(/([^{}]+)\{[^{}]*\}/g)){ let d = 0, s = ''; const parts = []; for(const ch of m[1]){ if(ch === '(') d++; if(ch === ')') d--; if(ch === ',' && !d){ parts.push(s); s = ''; } else s += ch; } parts.push(s);
    for(const q of parts){ n++; ok(q.trim().startsWith('html[data-theme="fotitas"]'), 'leaks: ' + q.trim().slice(0, 80)); } } ok(n > 60, 'only ' + n); return n + ' rules'; });
T('fonts and pictures exist, fonts have a licence line', () => { const l = [...css.matchAll(/url\('([^']+)'\)/g)].map(m => m[1]), lic = rd('fonts/LICENSES.md'); ok(l.length >= 6);
  for(const u of l){ ok(u.startsWith('../'), 'not a local file: ' + u); const f = u.slice(3); ok(fs.existsSync(path.join(root, f)), f); if(f.startsWith('fonts/')) ok(lic.includes(path.basename(f)), 'no licence line: ' + f); } });
T('mascot pictures: small, no script, nothing from outside, still when motion is off', () => { for(const f of ['roll', 'sleep', 'peek']){ const s = rd('assets/skin/' + f + '.svg');
  ok(s.length < 40000, f + ' is ' + s.length); ok(!/<script|<foreignObject|\son\w+=|href=|@import|url\((?!#)/i.test(s), f + ' is more than a drawing'); ok(/prefers-reduced-motion:reduce/.test(s), f + ' ignores reduced motion'); } });
const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const vars = s => Object.fromEntries([...s.matchAll(/--([\w-]+):(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));
const day = vars(css.slice(css.indexOf('html[data-theme'), css.indexOf('@media (prefers-color-scheme:dark)'))), night = Object.assign({}, day, vars(css.slice(css.indexOf('@media (prefers-color-scheme:dark)'), css.indexOf('color-scheme:dark}}'))));
for(const [n, v] of [['day', day], ['night', night]]) T('readable by ' + n, () => { const out = []; for(const [a, b] of [['fg', 'card'], ['fg', 'tile'], ['fg', 'sky'], ['mut', 'card'], ['mut', 'tile'], ['mut', 'bg'], ['card', 'accent'], ['ok', 'card'], ['danger', 'card'], ['warn', 'card']]){ const r = ratio(v[a], v[b]); out.push(r); ok(r >= 4.5, `${a} on ${b}: ${r.toFixed(1)}`); } return 'lowest ' + Math.min(...out).toFixed(1); });
T('Print is red with readable words; Live is not red; Bluetooth is left alone', () => { const p = /button\.zinester-print\{[^}]*background:(#[0-9a-f]{6})/.exec(css)[1], [r, g, b] = [1, 3, 5].map(i => parseInt(p.slice(i, i + 2), 16)); ok(r > 180 && g < 90 && b < 90, p); ok(ratio('#ffffff', p) >= 4.5, 'white on ' + p); ok(/#btnLive\{[^}]*background:var\(--sun\)/.test(css)); ok(!/conn-fuse\{[^}]*(background|color):/.test(css), 'Bluetooth keeps its own colours'); });
console.log(fails ? 'T36 FAILED ' + fails : 'T36 all passed'); process.exit(fails ? 1 : 0);
