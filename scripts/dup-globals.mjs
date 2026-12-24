#!/usr/bin/env node
// Task 1.6 (docs/ARCHITECTURE-REVIEW.md §10, narrowed with the owner 2026-12-18): global names defined more than once.
//
//   node scripts/dup-globals.mjs          check (CI): fails on a new duplicate or a stale report
//   node scripts/dup-globals.mjs --write  rewrite docs/generated/GLOBALS.md
//
// The page loads legacy/ and src/ as plain scripts that share one global scope (since 2026-12-24 this checks both). A `function` or `var` declared at the top
// of two files does not crash: the LATER file silently wins, and the earlier one becomes dead code. (`let`/`const`/`class`
// declared twice would stop the page from loading, so that is checked too.)
//
// How names are found, without guessing and without running the app: each file is compiled by Node's own JS engine
// with `throw 0;` in front. Before a script runs, the engine creates all its top-level `function`/`var` names (hoisting),
// then the throw stops it, so no app code executes. Names inside a file's own (function(){ ... })() are correctly NOT
// global. Not covered on purpose ("cross-block writes", deferred): one file assigning to another file's global,
// e.g. `labelFit = function(){...}`.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPORT = path.join(root, 'docs', 'generated', 'GLOBALS.md');
const KNOWN = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'dup-globals.json'), 'utf8')).known;
const files = [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script(?![^>]*type="module")[^>]*\ssrc="((?:legacy|src|i18n)\/[^"?]+)/g)].map(m => m[1]);   /* page order */
const builtins = new Set(Object.getOwnPropertyNames(vm.runInNewContext('this')));
const stopped = src => { const m = src.match(/^(\s*(['"])use strict\2;?)/); return m ? m[1] + '\nthrow 0;' + src.slice(m[1].length) : 'throw 0;\n' + src; };

const byName = {}, perFile = {}, problems = [];
const shared = vm.createContext({});   // all files in page order: a repeated let/const/class is a SyntaxError here, as in the browser
for(const f of files){
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const ctx = vm.createContext({});
  try{ vm.runInContext(stopped(src), ctx, {filename: f}); }catch(e){ if(e !== 0) problems.push(f + ' does not compile: ' + e.message); }
  try{ vm.runInContext(stopped(src), shared, {filename: f}); }catch(e){ if(e !== 0) problems.push(f + ' clashes with an earlier file: ' + e.message); }
  const names = Object.getOwnPropertyNames(ctx).filter(n => !builtins.has(n)).sort();
  perFile[f] = names;
  names.forEach(n => (byName[n] = byName[n] || []).push(f));
  // the same function declared twice inside one file (hoisting keeps only the last one, so look at the text)
  if(names.length){ const seen = {};
    for(const x of src.matchAll(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/gm)) if(names.includes(x[1])) seen[x[1]] = (seen[x[1]] || 0) + 1;
    Object.entries(seen).filter(([, c]) => c > 1).forEach(([n]) => (byName[n] = byName[n] || []).push(f + ' (again)')); }
}
const dups = Object.entries(byName).filter(([, w]) => w.length > 1).sort(([a], [b]) => a.localeCompare(b));

const md = ['# Global names of the page (generated)', '',
  'Made by `node scripts/dup-globals.mjs --write` (task 1.6). Do not edit by hand. Only top-level `function` / `var`',
  'names that land on the shared page scope; names inside a file\'s own `(function(){ ... })()` are not listed.', '',
  '## Defined more than once (the later file wins)', '',
  dups.length ? dups.map(([n, w]) => '- `' + n + '`: ' + w.join(', ') + (KNOWN[n] ? '. ' + KNOWN[n].note : '')).join('\n') : 'None.', '',
  '## Per file', '',
  ...files.map(f => '- `' + f + '` (' + perFile[f].length + ')' + (perFile[f].length ? ': ' + perFile[f].join(', ') : '')), ''].join('\n');

if(process.argv.includes('--write')){ fs.mkdirSync(path.dirname(REPORT), {recursive: true}); fs.writeFileSync(REPORT, md); console.log('wrote docs/generated/GLOBALS.md'); }
const fails = [...problems];
for(const [n, w] of dups) if(KNOWN[n] && KNOWN[n].files !== w.join(', ')) fails.push('known duplicate `' + n + '` now in ' + w.join(', ') + ' (was ' + KNOWN[n].files + ')'); else if(!KNOWN[n]) fails.push('new duplicate global `' + n + '`: ' + w.join(', ') + '. The later file silently replaces the earlier one: rename one, or move the code to src/.');
for(const n of Object.keys(KNOWN)) if(!byName[n] || byName[n].length < 2) fails.push('`' + n + '` is no longer duplicated: remove it from scripts/dup-globals.json');
if(!process.argv.includes('--write') && (!fs.existsSync(REPORT) || fs.readFileSync(REPORT, 'utf8') !== md)) fails.push('docs/generated/GLOBALS.md is out of date: run `node scripts/dup-globals.mjs --write`');
console.log(files.length + ' files, ' + Object.keys(byName).length + ' global names, ' + dups.length + ' duplicated (' + Object.keys(KNOWN).length + ' known)');
if(fails.length){ fails.forEach(f => console.log('FAIL ' + f)); process.exit(1); }
console.log('dup-globals: OK');
