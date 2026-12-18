// Task 2.2 done-when: the conformance helper passes on a dummy driver, and catches drivers that break the rules.
// Run: cd tests && node engine/conformance.mjs   (also part of npm test)
import {runDriver, fixtures} from '../driver-conformance.mjs';
import {makeDummy, STOP} from './dummy-driver.mjs';
import {createFakeTransport, createFakeClock} from '../../src/engine/transport/fake.js';
import {compare, format, shortUuid} from '../../src/engine/transcript.js';
import {mxw01, niimbot} from '../../src/engine/transport/responders.js';
let fails = 0;
const T = async (n, f) => { try { const r = await f(); console.log('OK  ', n, r ?? ''); } catch (e) { fails++; console.log('FAIL', n, e.message); } };
const eq = (a, b, what) => { if (a !== b) throw new Error(what + ': ' + a + ' ≠ ' + b); };

for (const f of fixtures) await T('dummy ' + f.name + ' conforms', async () => {
  const r = await runDriver(makeDummy(), f);
  eq(r.errors.length, 0, 'errors ' + r.errors.join(' | ')); eq(r.dotsDeclared, f.blackDots, 'dots declared');
  eq(r.writesAfterAbort, 0, 'writes after abort'); eq(r.forbiddenSent, 0, 'forbidden sent');
  const again = await runDriver(makeDummy(), f);
  eq(compare(r.transcript, again.transcript, {pauses: true}), null, 'same transcript twice');
  return r.entries.filter(e => e.t === 'W').length + ' writes, ' + r.timeMs + ' ms fake time';
});
const card = fixtures[0];
await T('heat-safe uses smaller bands than fast', async () => {
  const a = await runDriver(makeDummy(), fixtures[0]), b = await runDriver(makeDummy(), fixtures[1]);
  if (!(a.bands > b.bands)) throw new Error(a.bands + ' vs ' + b.bands); return a.bands + ' vs ' + b.bands + ' bands';
});
await T('stop: nothing written after abort but the stop bytes', async () => {
  const r = await runDriver(makeDummy(), card, {abortAfterBands: 3});
  eq(r.bands, 3, 'bands'); eq(r.writesAfterAbort, 0, 'writes after abort');
  const last = r.entries.filter(e => e.t === 'W').pop(); eq(Array.from(last.data).join(), Array.from(STOP).join(), 'last write');
});
await T('catches a driver that lies about dots', async () => { const r = await runDriver(makeDummy({lie: true}), card); if (r.dotsDeclared === card.blackDots) throw new Error('not caught'); });
await T('catches a driver that ignores Stop', async () => { const r = await runDriver(makeDummy({ignoreAbort: true}), card, {abortAfterBands: 2}); if (!r.writesAfterAbort) throw new Error('not caught'); });
await T('catches a forbidden command', async () => { const r = await runDriver(makeDummy({forbidden: true}), card); eq(r.forbiddenSent, 1, 'forbidden'); });
await T('fake transport refuses two writes at once', async () => {
  const S = '0000fe00-0000-1000-8000-00805f9b34fb', C = '0000fe01-0000-1000-8000-00805f9b34fb';
  const tr = createFakeTransport({devices: [{id: 'd', name: 'x', services: [{service: S, chars: [{uuid: C, write: true, notify: false}]}]}]});
  const l = await tr.connect('d'); const a = l.write(S, C, Uint8Array.of(1), 'noResponse');
  let err = ''; try { await l.write(S, C, Uint8Array.of(2), 'noResponse'); } catch (e) { err = e.message; } await a;
  if (!/two writes/.test(err)) throw new Error('not refused');
});
await T('fake printer answers are recorded and delivered (MXW01, Niimbot)', async () => {
  const B = u => '0000' + u + '-0000-1000-8000-00805f9b34fb', got = [];
  const tr = createFakeTransport({devices: [{id: 'c', name: 'MXW01', respond: (c, d) => mxw01(d), services: [{service: B('ae30'), chars: [{uuid: B('ae01'), write: true, notify: false}, {uuid: B('ae02'), write: false, notify: true}]}]}]});
  const l = await tr.connect('c'); await l.subscribe(B('ae30'), B('ae02'), d => got.push(d));
  await l.write(B('ae30'), B('ae01'), Uint8Array.of(0x22, 0x21, 0xA1, 0, 1, 0, 0, 0, 0xff), 'noResponse');
  eq(got.length, 1, 'answers'); eq(format(tr.transcript).split('\n')[1].slice(0, 9), 'N ae02 22', 'N line');
  const nb = niimbot('x')([0x55, 0x55, 0xA3, 1, 1, 0xA3, 0xAA, 0xAA]); eq(nb[0].data[2], 0xB3, 'niimbot A3 → B3');
  eq(shortUuid(B('ff02')), 'ff02', 'short uuid');
});
console.log(fails ? 'conformance: ' + fails + ' FAILED' : 'conformance: all passed'); process.exit(fails ? 1 : 0);
