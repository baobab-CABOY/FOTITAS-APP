#!/usr/bin/env node
// Task 1.8 (docs/ARCHITECTURE-REVIEW.md §10, reworked 2026-12-18 with the owner): ratchets in CI.
// Numbers that may only go DOWN. Limits live in scripts/budget.json.
//
//   node scripts/budget.mjs            check (CI)
//   node scripts/budget.mjs --update   lower the limits to today's numbers (never raises them)
//
// 1. legacyBytes  total bytes of legacy/*.js. Old code may only shrink (AGENTS.md "Where code goes").
//                 Bytes, not lines: lines here are often 200+ characters, so a line count is easy to dodge.
//                 Urgent fix that must grow it: raise legacyBytes in budget.json in the same PR and say so in
//                 the PR text. Any legacy/ change needs the owner's "merge" (AGENTS.md), so the owner sees the raise.
// 2. innerHTML    raw `.innerHTML =` / `+=` in legacy/ and index.html. A count, NOT a safety proof:
//                 one safe use removed and one unsafe use added keeps the count. The real rule is 4.
// 3. btWrites     `.writeValue(` / `.writeValueWithoutResponse(` calls outside src/engine/transport/.
//                 Expires at task 2.12, when a lint forbids Bluetooth outside transport/ entirely.
// 4. src/         zero raw innerHTML in new code (src/). The mods that moved out of legacy/ on 2026-12-24 brought theirs along:
//                 movedHtml in budget.json counts them per file. A count may only go down, a file may never be added.
// 5. ids          every id is unique: static ids in index.html plus literal id="..." in legacy/ templates.
//
// When a limit is more than `slack` above today's number, CI fails and asks for --update,
// so a shrink is locked in by the same pull request that made it.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET = path.join(root, 'scripts', 'budget.json');
const rd = p => fs.readFileSync(path.join(root, p), 'utf8');
const ls = (dir, re) => { const d = path.join(root, dir); if(!fs.existsSync(d)) return [];
  return fs.readdirSync(d, {recursive: true}).map(String).filter(f => re.test(f)).map(f => path.join(dir, f).split(path.sep).join('/')).sort(); };
const count = (txt, re) => (txt.match(re) || []).length;

const legacy = ls('legacy', /\.js$/);
const src = ls('src', /\.(m?[jt]sx?)$/);
const html = rd('index.html');
const RE_INNER = /\.innerHTML\s*\+?=(?!=)/g;
const RE_BT = /\.writeValue(?:WithoutResponse)?\s*\(/g;

export function measure(){
  const m = {legacyBytes: 0, innerHTML: count(html, RE_INNER), btWrites: 0, html: {}, where: {innerHTMLsrc: [], btWrites: [], dupIds: []}};
  for(const f of legacy){ const t = rd(f); m.legacyBytes += Buffer.byteLength(t); m.innerHTML += count(t, RE_INNER); }
  for(const f of [...legacy, ...src].filter(f => !f.startsWith('src/engine/transport/'))){
    rd(f).split('\n').forEach((l, i) => { if(RE_BT.test(l)) m.where.btWrites.push(f + ':' + (i + 1)); RE_BT.lastIndex = 0; m.btWrites += count(l, RE_BT); });
  }
  for(const f of src) rd(f).split('\n').forEach((l, i) => { if(/\.innerHTML\s*\+?=(?!=)|insertAdjacentHTML|outerHTML\s*=/.test(l)) { m.where.innerHTMLsrc.push(f + ':' + (i + 1)); m.html[f] = (m.html[f] || 0) + 1; } });
  const ids = {};
  const add = (id, where) => (ids[id] = ids[id] || []).push(where);
  for(const x of html.matchAll(/\sid="([^"]+)"/g)) add(x[1], 'index.html');
  for(const f of [...legacy, ...src]) for(const x of rd(f).matchAll(/\bid=\\?["']([A-Za-z][\w-]*)\\?["']/g)) add(x[1], f);
  m.where.dupIds = Object.entries(ids).filter(([, w]) => w.length > 1).map(([id, w]) => id + ' (' + w.join(', ') + ')');
  return m;
}

const b = JSON.parse(fs.readFileSync(BUDGET, 'utf8')); b.movedHtml = b.movedHtml || {};
const m = measure();

if(process.argv.includes('--update')){
  let changed = false;
  for(const k of ['legacyBytes', 'innerHTML', 'btWrites']) if(m[k] < b.limits[k]){ console.log(k + ': ' + b.limits[k] + ' → ' + m[k]); b.limits[k] = m[k]; changed = true; }
  for(const f of Object.keys(b.movedHtml)) if((m.html[f] || 0) < b.movedHtml[f]){ console.log(f + ' raw HTML: ' + b.movedHtml[f] + ' → ' + (m.html[f] || 0)); if(m.html[f]) b.movedHtml[f] = m.html[f]; else delete b.movedHtml[f]; changed = true; }
  if(changed){ b.updated = new Date().toISOString().slice(0, 10); fs.writeFileSync(BUDGET, JSON.stringify(b, null, 2) + '\n'); }
  else console.log('nothing to lower');
  process.exit(0);
}

const fails = [], rows = [];
for(const k of ['legacyBytes', 'innerHTML', 'btWrites']){
  const lim = b.limits[k], now = m[k], slack = b.slack[k];
  rows.push(k.padEnd(12) + String(now).padStart(9) + ' / limit ' + lim);
  if(now > lim){
    fails.push(k + ' grew: ' + now + ' > ' + lim + (k === 'btWrites' ? ' (' + m.where.btWrites.join(', ') + ')' : '') + (k === 'legacyBytes' ? '. Old code may only shrink: put new code in src/ (urgent fix: raise legacyBytes in scripts/budget.json in this PR and say so; the owner approves it with "merge")' : ''));
  } else if(lim - now > slack) fails.push(k + ' shrank to ' + now + ' (limit ' + lim + '): run `node scripts/budget.mjs --update` and commit scripts/budget.json to lock it in');
}
for(const f of new Set([...Object.keys(m.html), ...Object.keys(b.movedHtml)])){ const now = m.html[f] || 0, lim = b.movedHtml[f] || 0;
  if(now > lim) fails.push('raw HTML in src/ (use textContent or the safe helper): ' + m.where.innerHTMLsrc.filter(x => x.startsWith(f + ':')).join(', ') + (lim ? ' (limit ' + lim + ')' : ''));
  else if(now < lim) fails.push(f + ' has less raw HTML (' + now + ' < ' + lim + '): run `node scripts/budget.mjs --update`'); }
if(m.where.dupIds.length) fails.push('id used more than once: ' + m.where.dupIds.join('; '));
rows.forEach(r => console.log(r));
console.log('src/ raw HTML (moved mods only): ' + m.where.innerHTMLsrc.length + ' · duplicate ids: ' + m.where.dupIds.length);
if(fails.length){ fails.forEach(f => console.log('FAIL ' + f)); process.exit(1); }
console.log('budget: all within limits');
