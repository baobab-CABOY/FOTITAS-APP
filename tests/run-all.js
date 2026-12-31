#!/usr/bin/env node
// Runs every jsdom test and fails if ANY check fails (task 1.1, docs/ARCHITECTURE-REVIEW.md §10).
// Why a runner: t4, t10, t13, t14, t15, t16 print "FAIL ..." but always exit 0, so a broken check
// never turned anything red. This runner fails on a non-zero exit OR on any line starting with "FAIL".
//
// Usage:  cd tests && node run-all.js            (all)
//         cd tests && node run-all.js t20 t21    (some)
// Known failures that existed before this runner are listed in known-failures.json with a reason.
// A known failure that starts passing is reported, so the list only shrinks.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ALL = ['t4', 't10', 't13', 't14', 't15', 't16', 't17', 't18', 't19', 't20', 't21', 't22', 't23', 't24', 't25', 't26', 't27', 't28', 't29', 't30', 't31', 't32', 't33', 't34', 't35', 'transcript/record', 'engine/conformance.mjs', 'engine/web-transport.mjs', 'engine/capacitor-transport.mjs', 'channel.mjs'];   // transcript/record: task 1.2 printer byte recordings
const pick = process.argv.slice(2);
const tests = pick.length ? ALL.filter(t => pick.includes(t)) : ALL;
const known = JSON.parse(fs.readFileSync(path.join(__dirname, 'known-failures.json'), 'utf8'));
const html = path.join(__dirname, '..', 'index.html');

let bad = 0;
const summary = [];
for (const t of tests) {
  const r = spawnSync('node', [path.join(__dirname, /\.m?js$/.test(t) ? t : t + '.js'), html], { cwd: __dirname, encoding: 'utf8', timeout: 600000, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  const fails = out.split('\n').filter(l => /^FAIL\b/.test(l)).map(l => l.slice(0, 300));
  const allowed = known[t] || [];
  const isKnown = l => allowed.some(k => l.includes(k.match));
  const newFails = fails.filter(l => !isKnown(l));
  const fixed = allowed.filter(k => !fails.some(l => l.includes(k.match)));
  const exitBad = r.status !== 0 || r.signal || r.error;
  const ok = !exitBad && newFails.length === 0;
  if (!ok) bad++;
  summary.push(`${ok ? 'PASS' : 'FAIL'} ${t}` + (exitBad ? ` (exit ${r.status}${r.signal ? ' ' + r.signal : ''}${r.error ? ' ' + r.error.message : ''})` : '') +
    (fails.length ? ` · ${fails.length} FAIL line(s), ${newFails.length} new` : '') +
    (fixed.length ? ` · now passing, remove from known-failures.json: ${fixed.map(k => k.match).join(', ')}` : ''));
  if (!ok) {
    console.log(`\n----- ${t} -----`);
    (newFails.length ? newFails : out.split('\n').slice(-25)).forEach(l => console.log(l));
  }
}
console.log('\n' + summary.join('\n'));
console.log(`\nrun-all: ${tests.length - bad}/${tests.length} test files pass`);
process.exit(bad ? 1 : 0);
