// Task 2.3: the Web Bluetooth transport (src/engine/transport/web.js) on a fake browser. Simulation, not hardware proof.
// Run: cd tests && node engine/web-transport.mjs
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import '../../src/engine/transport/web.js';
const {createLegacyBT, createWebTransport} = globalThis.FOTITAS_BLE;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) fails++; console.log(c ? 'OK  ' : 'FAIL', m); };
const rejects = async p => { try { await p; return ''; } catch (e) { return e.message; } };

const SVC = '0000ff00-0000-1000-8000-00805f9b34fb', CH = '0000ff02-0000-1000-8000-00805f9b34fb';
/** A browser that refuses overlapping writes, like Chrome ("GATT operation already in progress"). */
function fakeDevice({props = {writeWithoutResponse: true, write: true, notify: true}, stuck = false} = {}) {
  const sent = [], ls = new Set(), hs = new Set(); let busy = false; const st = {stuck};
  const w = kind => async b => {
    if (busy) throw new Error('GATT operation already in progress');
    busy = true; if (st.stuck) return new Promise(() => {});
    await tick(2); sent.push(kind + ':' + [...b].join(',')); busy = false;
  };
  const ch = {uuid: CH, properties: props, writeValueWithoutResponse: w('n'), writeValue: w('r'), async startNotifications() {},
    addEventListener: (_, f) => hs.add(f), removeEventListener: (_, f) => hs.delete(f)};
  const d = {id: 'p1', name: 'M02X', addEventListener: (_, f) => ls.add(f), removeEventListener: (_, f) => ls.delete(f),
    gatt: {connected: false, async connect() { d.gatt.connected = true; busy = false; return {getPrimaryServices: async () => [{uuid: SVC, getCharacteristics: async () => [ch]}]}; },
      disconnect() { d.gatt.connected = false; [...ls].forEach(f => f()); }}};
  return {d, ch, sent, st, late: () => [...ls].forEach(f => f()), emit: a => [...hs].forEach(f => f({target: {value: new DataView(new Uint8Array(a).buffer)}}))};
}

{ // old code's BT
  const f = fakeDevice(), BT = createLegacyBT(); await BT.connect(f.d);
  const buf = [1], first = BT.write(f.ch, buf); buf[0] = 99;
  await Promise.all([first, BT.write(f.ch, [2]), BT.write(f.ch, [3])]);
  ok(f.sent.join(' ') === 'n:1 n:2 n:3', 'three writes at once go out one at a time, in order, unchanged');
  f.sent.length = 0;
  await Promise.all([BT.write(f.ch, [1]), BT.write(f.ch, [2]), BT.write(f.ch, [27, 64], {urgent: true, within: 400})]);
  ok(f.sent.join(' ') === 'n:1 n:27,64 n:2', 'Stop goes before the writes that wait');
}
{
  const f = fakeDevice({props: {write: true}}), BT = createLegacyBT(); await BT.connect(f.d); await BT.write(f.ch, [5]);
  ok(f.sent[0] === 'r:5', 'a printer without fast writes gets a write with response');
}
{ // stuck link
  const f = fakeDevice({stuck: true}), BT = createLegacyBT(); await BT.connect(f.d);
  BT.write(f.ch, [1]).catch(() => {}); const waiting = rejects(BT.write(f.ch, [2]));
  const t0 = Date.now(), m = await rejects(BT.write(f.ch, [27, 64], {urgent: true, within: 60}));
  ok(/stuck/.test(m) && Date.now() - t0 < 1000, 'Stop on a stuck link gives up quickly so the app can disconnect');
  BT.disconnect(f.d);
  ok(/disconnected/i.test(await waiting) && !f.sent.length, 'disconnect drops the waiting writes');
  f.st.stuck = false; await BT.connect(f.d); await BT.write(f.ch, [7]);
  ok(f.sent.join() === 'n:7', 'after reconnecting, printing works and nothing old is sent');
}
{ // Stop itself stalls (printer buffer full)
  const f = fakeDevice(), BT = createLegacyBT(); await BT.connect(f.d); await BT.write(f.ch, [1]); f.st.stuck = true;
  const t0 = Date.now(), m = await rejects(BT.write(f.ch, [27, 64], {urgent: true, within: 60}));
  ok(/stuck/.test(m) && Date.now() - t0 < 1000, 'Stop that started but stalls also gives up, so the app can disconnect');
}
{ // the old session's "disconnected" event arrives late, while or after the same printer reconnects
  const f = fakeDevice(), BT = createLegacyBT(); await BT.connect(f.d); BT.disconnect(f.d);
  const c = f.d.gatt.connect; f.d.gatt.connect = async () => { f.late(); const s = await c(); f.late(); return s; };
  await BT.connect(f.d); f.late(); await BT.write(f.ch, [4]);
  ok(f.sent.join() === 'n:4', 'a late disconnect event does not break the new connection');
}
{ // a failed write does not block the next one
  const f = fakeDevice(), BT = createLegacyBT(); await BT.connect(f.d);
  const bad = {...f.ch, writeValueWithoutResponse: async () => { throw new Error('boom'); }};
  const r = rejects(BT.write(bad, [1])); await BT.write(f.ch, [2]);
  ok(await r === 'boom' && f.sent.join() === 'n:2', 'a failed write reports its error and the next one still goes');
}
{ // contract
  const f = fakeDevice(); Object.defineProperty(globalThis, 'navigator', {value: {bluetooth: {requestDevice: async o => { f.asked = o; return f.d; }, getDevices: async () => [f.d]}}, configurable: true});
  const T = createWebTransport(), dev = await T.pick({namePrefixes: ['M02'], optionalServices: [SVC]});
  ok(dev.id === 'p1' && f.asked.filters[0].namePrefix === 'M02' && f.asked.optionalServices[0] === SVC, 'pick asks the browser with the filters');
  const L = await T.connect(dev.id), sv = await L.services();
  ok(JSON.stringify(sv) === JSON.stringify([{service: SVC, chars: [{uuid: CH, write: true, notify: true}]}]), 'services are plain ids');
  await Promise.all([L.write(SVC, CH, Uint8Array.of(1), 'auto'), L.write(SVC, CH, Uint8Array.of(2), 'withResponse')]);
  ok(f.sent.join(' ') === 'n:1 r:2', 'link writes are queued and follow the mode');
  const got = [], off = await L.subscribe(SVC, CH, d => got.push(...d)); f.emit([9]); await off(); f.emit([8]);
  ok(got.join() === '9', 'subscribe and unsubscribe');
  let gone = 0; L.onDisconnect(() => gone++); f.late(); ok(gone === 0, 'a late event does not close the new link'); await L.disconnect();
  ok(gone === 1 && /disconnected/i.test(await rejects(L.write(SVC, CH, Uint8Array.of(3), 'auto'))), 'disconnect is told once; later writes are refused');
}
{ // wiring
  const old = fs.readdirSync(path.join(root, 'legacy')).map(f => fs.readFileSync(path.join(root, 'legacy', f), 'utf8')).join('\n');
  ok(!/\.writeValue(WithoutResponse)?\s*\(/.test(old), 'no old code writes to a printer directly');
  const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), a = page.indexOf('src/engine/transport/web.js');
  ok(a > 0 && a < page.indexOf('<script src="legacy/01a-helpers.js'), 'web.js loads before legacy/01a-helpers.js');
}
console.log(fails ? `web-transport: ${fails} FAILED` : `web-transport: all ${n} passed`); process.exit(fails ? 1 : 0);
