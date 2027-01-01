#!/usr/bin/env node
// Task 1.7 (docs/ARCHITECTURE-REVIEW.md §10, §12.3, §13.2): index.html was cut at its block boundaries.
//   CSS            -> css/app.css           (the two <style> blocks of <head>, same order)
//   translations   -> i18n/data.js          (was <script type="application/json" id="i18nData">, now one key per line)
//   each <script>  -> legacy/NN-name.js     (same order, same id, ?v= on each)
//
// node scripts/verify-split.mjs                 full check against the frozen V1.9.1 page (versions/V1.9.1/index.html)
// node scripts/verify-split.mjs --ref FILE      same, against another copy
// node scripts/verify-split.mjs --stamps-only   only check that every ?v= matches its file (CI: legacy may change later)
// node scripts/verify-split.mjs --stamp         rewrite every ?v= in index.html to the file's hash (after editing a split file)
//
// Full check = script text identical (the one allowed change: legacy/09-i18n.js reads window.FOTITAS_I18N instead of
// JSON.parse(#i18nData), §12.3), translations equal, CSS identical (font urls now ../fonts/ because the file is in css/), page markup identical apart from the tags.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import assert from 'node:assert';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i < 0 ? null : (args[i + 1] || true); };
const indexPath = path.join(root, 'index.html');
let page = fs.readFileSync(indexPath, 'utf8');
const LOCAL = /^(?:legacy|i18n|css|src)\//;
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 10);
const refs = [...page.matchAll(/(?:src|href)="((?:legacy|i18n|css|src)\/[^"?]+)(?:\?v=([^"]*))?"/g)];

// the frame maker is loaded later, by src/mods/frame/pick.js: one hash for its whole folder
const MAKER = 'src/mods/frame/maker', OWN = path.join(root, 'src/mods/frame/pick.js'), makerHash = () => { const h = crypto.createHash('sha256'); for(const f of fs.readdirSync(path.join(root, MAKER)).sort()) h.update(f).update(fs.readFileSync(path.join(root, MAKER, f))); return h.digest('hex').slice(0, 10); }, RE_V = /(FRAME_MAKER_V = ')(\w+)(')/;

if(args.includes('--stamp')){
  fs.writeFileSync(OWN, fs.readFileSync(OWN, 'utf8').replace(RE_V, (m, a, b, c) => a + makerHash() + c));
  page = page.replace(/((?:src|href)=")((?:legacy|i18n|css|src)\/[^"?]+)(?:\?v=[^"]*)?"/g, (m, a, f) => `${a}${f}?v=${hash(f)}"`);
  fs.writeFileSync(indexPath, page);
  console.log('verify-split: stamped', refs.length, 'files');
  process.exit(0);
}

let fails = 0;
const check = (ok, msg) => { if(!ok){ fails++; console.log('FAIL', msg); } };

check((RE_V.exec(fs.readFileSync(OWN, 'utf8')) || [])[2] === makerHash(), 'src/mods/frame/pick.js: FRAME_MAKER_V is not the hash of ' + MAKER + ' (run --stamp)');

// 1. every split file exists, is linked once, and its ?v= is its current hash (no stale copy in Bluefy's cache)
const onDisk = ['css', 'i18n', 'legacy'].flatMap(d => fs.existsSync(path.join(root, d)) ? fs.readdirSync(path.join(root, d)).filter(f => /\.(js|css)$/.test(f)).map(f => d + '/' + f) : []);
for(const [, f, v] of refs) check(fs.existsSync(path.join(root, f)) && v === hash(f), `${f}: ?v=${v} but the file hash is ${fs.existsSync(path.join(root, f)) ? hash(f) : '(missing)'}; run node scripts/verify-split.mjs --stamp`);
for(const f of onDisk) check(refs.filter(r => r[1] === f).length === 1, `${f} must be linked exactly once from index.html`);
if(args.includes('--stamps-only')){
  console.log(fails ? `verify-split: ${fails} FAILED` : `verify-split: stamps OK (${refs.length} files)`);
  process.exit(fails ? 1 : 0);
}

// 2. full check against the reference page
const refPath = path.resolve(root, opt('--ref') || 'versions/V1.9.1/index.html');
const ref = fs.readFileSync(refPath, 'utf8');
const read = f => fs.readFileSync(path.join(root, f.split('?')[0]), 'utf8');
const SCRIPT = /<script([^>]*)>([\s\S]*?)<\/script>/g;
const idOf = a => (a.match(/\sid="([^"]+)"/) || [])[1] || null;
const srcOf = a => (a.match(/\ssrc="([^"]+)"/) || [])[1] || null;

const refBlocks = [...ref.matchAll(SCRIPT)].map(m => {
  const src = srcOf(m[1]);
  if(src) return {kind: 'src', src, id: idOf(m[1])};
  if(/application\/json/.test(m[1])) return {kind: 'i18n', text: m[2], id: idOf(m[1])};
  return {kind: 'js', text: m[2], id: idOf(m[1])};
});
const newBlocks = [...page.matchAll(SCRIPT)].map(m => {
  const src = srcOf(m[1]);
  if(src && src.startsWith('i18n/')) return {kind: 'i18n', file: src.split('?')[0], text: read(src), id: idOf(m[1])};
  if(src && LOCAL.test(src)) return {kind: 'js', file: src.split('?')[0], text: read(src), id: idOf(m[1])};
  if(src) return {kind: 'src', src, id: idOf(m[1])};
  return {kind: 'js', file: '(inline)', text: m[2], id: idOf(m[1])};
});

const I18N_OLD = "const I18N = (() => { try{ return JSON.parse(document.getElementById('i18nData').textContent); }catch(_){ return {fr: {}, es: {}}; } })();";
const I18N_NEW = "const I18N = (() => { try{ return window.FOTITAS_I18N || {fr: {}, es: {}}; }catch(_){ return {fr: {}, es: {}}; } })();";
const ALLOWED = [[I18N_OLD, I18N_NEW], ['using the dictionary in #i18nData,', 'using the dictionary in i18n/data.js,']];

check(refBlocks.length === newBlocks.length, `script count ${newBlocks.length}, reference ${refBlocks.length}`);
let same = 0, langs = '';
for(let i = 0; i < Math.min(refBlocks.length, newBlocks.length); i++){
  const a = refBlocks[i], b = newBlocks[i], where = `script ${i + 1} (${b.file || b.src})`;
  check(a.kind === b.kind, `${where}: kind ${b.kind}, reference ${a.kind}`);
  if(a.kind !== b.kind) continue;
  if(a.kind === 'src'){ check(a.src === b.src && a.id === b.id, `${where}: reference loads ${a.src}`); same++; continue; }
  if(a.kind === 'i18n'){
    const want = JSON.parse(a.text), ctx = {window: {}};
    vm.runInNewContext(b.text, ctx, {filename: b.file});
    try{ assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.window.FOTITAS_I18N)), want); same++; }
    catch(e){ check(false, `${where}: translations differ from the reference`); }
    const keys = Object.keys(want); langs = keys.map(k => `${k} ${Object.keys(want[k]).length}`).join(', ');
    const lines = b.text.split('\n').filter(l => /^"/.test(l) && /": /.test(l) && !/: \{$/.test(l)).length;
    check(lines === keys.reduce((n, k) => n + Object.keys(want[k]).length, 0), `${where}: not one key per line`);
    continue;
  }
  check(a.id === b.id, `${where}: id "${b.id}", reference "${a.id}"`);
  let text = a.text;
  for(const [o, n] of ALLOWED) if(b.file === 'legacy/09-i18n.js'){ check(text.split(o).length === 2, `${where}: expected the line to change once: ${o.slice(0, 60)}`); text = text.replace(o, n); }
  if(text === b.text) same++;
  else {
    let k = 0; while(text[k] === b.text[k]) k++;
    check(false, `${where}: text differs from the reference at character ${k}: ${JSON.stringify(b.text.slice(k, k + 60))}`);
  }
}
check(!newBlocks.some(b => b.file === '(inline)' && b.text.trim()), 'index.html still has an inline <script> block');

// 3. CSS: the two <head> style blocks, concatenated in order
const refCss = [...ref.matchAll(/<style([^>]*)>([\s\S]*?)<\/style>/g)].slice(0, 2).map(m => m[2]).join('');
const cssLink = (page.match(/<link rel="stylesheet" href="(css\/app\.css[^"]*)">/) || [])[1];
// the one allowed change: font files are found from css/, so url('fonts/…') became url('../fonts/…')
const css = cssLink ? read(cssLink) : '';
check(css.split("url('../fonts/").length === refCss.split("url('fonts/").length, 'css/app.css: every url(\'fonts/…\') must become url(\'../fonts/…\')');
check(css.replaceAll("url('../fonts/", "url('fonts/") === refCss, 'css/app.css differs from the two <style> blocks of the reference');
const relUrls = [...css.matchAll(/url\(\s*['"]?(?!data:|#|%23|\.\.\/|https?:)([^'")]+)/g)].map(m => m[1]);
check(!relUrls.length, `css/app.css has a url() relative to css/ that the page meant relative to itself: ${relUrls.slice(0, 3).join(', ')}`);

// 4. markup: the same page once script bodies and the head CSS are set aside (the comment map above <meta> may change)
const norm = s => s.slice(s.indexOf('<meta charset'))
  .replace(/<style>[\s\S]*?<\/style>\n<style id="v190css">[\s\S]*?<\/style>/, '<CSS>')
  .replace(/<link rel="stylesheet" href="css\/app\.css[^"]*">/, '<CSS>')
  .replace(SCRIPT, '<SCRIPT>');
const na = norm(ref), nb = norm(page);
if(na !== nb){ let k = 0; while(na[k] === nb[k]) k++; check(false, `page markup differs at: ${JSON.stringify(nb.slice(Math.max(0, k - 40), k + 60))}`); }

console.log(fails ? `verify-split: ${fails} FAILED` :
  `verify-split: OK against ${path.relative(root, refPath)}: ${same}/${refBlocks.length} script blocks identical (09-i18n.js: the one allowed line), translations equal (${langs}), CSS identical (fonts as ../fonts/), markup identical, ${refs.length} ?v= stamps current`);
process.exit(fails ? 1 : 0);
