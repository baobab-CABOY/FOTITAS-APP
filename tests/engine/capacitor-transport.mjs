// Task 2.13: the iPhone transport (src/engine/transport/capacitor.js) under web.js, on a pretend Swift plugin. Simulation, not hardware proof.
// Run: cd tests && node engine/capacitor-transport.mjs
import '../../src/engine/transport/capacitor.js';
import '../../src/engine/transport/web.js';
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) fails++; console.log(c ? 'OK  ' : 'FAIL', m); };
const rejects = async p => { try { await p; return {}; } catch (e) { return e; } };
const long = s => '0000' + s + '-0000-1000-8000-00805f9b34fb', b64 = a => Buffer.from(a).toString('base64');

/** What FotitasBlePlugin.swift answers, in memory. */
function plugin() {
  const on = {}, sent = [], notes = [], st = {session: 0, full: false, pick: null, asked: null, held: null, resets: 0};
  const native = async (m, o) => {
    if (m === 'reset') st.resets++;
    await tick();
    if (m === 'state') return {state: 'on'};
    if (m === 'pick') { st.asked = o; if (st.pick) throw st.pick; return {id: 'P', name: 'M02X'}; }
    if (m === 'connect') return {session: ++st.session, maxNoResponse: 182, maxWithResponse: 512};
    if (m === 'discover') return {services: [{uuid: '180A', chars: []}, {uuid: 'FF00', chars: [
      {uuid: 'FF02', properties: ['write', 'writeWithoutResponse']}, {uuid: 'FF03', properties: ['notify']}, {uuid: 'FF04', properties: ['write']}]}]};
    if (m === 'write') { const go = () => { sent.push((o.withResponse ? 'r' : 'n') + o.char + ':' + [...Buffer.from(o.data, 'base64')].join(',')); };
      if (st.full) return new Promise((_, rej) => { st.held = rej; }); go(); }
    if (m === 'disconnect') { if (st.held) st.held(new Error('Closed by FOTITAS')); const s = st.session; setTimeout(() => on.disconnected({id: 'P', session: s, reason: 'Closed by FOTITAS'}), 5); }
    return {};
  };
  const bluetooth = globalThis.FOTITAS_NATIVE_BLE.createNativeBluetooth(native, (e, cb) => { on[e] = cb; }, m => notes.push(m));
  Object.defineProperty(globalThis, 'navigator', {value: {bluetooth}, configurable: true});
  return {on, sent, notes, st, BT: globalThis.FOTITAS_BLE.createLegacyBT()};
}
const open = async p => {
  const d = await p.BT.request({filters: [{namePrefix: 'M02'}, {services: [0xff00]}], optionalServices: [long('ff00')]});
  const server = await p.BT.connect(d), services = await server.getPrimaryServices();
  return {d, server, services, chars: await services[0].getCharacteristics()};
};

{
  const p = plugin(), {d, server, services, chars} = await open(p);
  ok(p.st.resets === 1, 'a fresh page first closes any connection an earlier page left open');
  ok(p.BT.available() && d.name === 'M02X' && d.gatt.connected, 'the old BT object finds and connects a printer');
  ok(p.st.asked.names[0] === 'M02' && p.st.asked.services[0] === long('ff00'), 'the printer list gets the known names and services');
  ok(services.length === 1 && services[0].uuid === long('ff00'), 'only the services the app asked for are visible, like in a browser');
  ok(chars[0].uuid === long('ff02') && chars[0].properties.writeWithoutResponse && !chars[0].properties.notify, 'ids and properties look like a browser\'s');
  ok(await (await server.getPrimaryService(long('ff00'))).getCharacteristic(long('ff02')) === chars[0], 'the same characteristic is the same object');
  ok((await rejects(server.getPrimaryService(long('ae30')))).name === 'NotFoundError', 'a missing service says NotFoundError');
  const big = Uint8Array.from({length: 160}, (_, i) => 255 - i);
  await Promise.all([p.BT.write(chars[0], big), p.BT.write(chars[0], big.subarray(3, 6)), p.BT.write(chars[2], [9])]);
  ok(p.sent.join(' ') === 'n1/0:' + [...big].join(',') + ' n1/0:252,251,250 r1/2:9', 'bytes arrive unchanged and in order, fast or confirmed as the printer allows');
  const heard = []; await p.BT.notify(chars[1], v => heard.push(v.getUint8(0), v.byteLength));
  p.on.value({id: 'P', session: 1, char: '1/1', data: b64([26, 4, 90])}); p.on.value({id: 'P', session: 7, char: '1/1', data: b64([1])});
  ok(heard.join() === '26,3', 'printer answers arrive; answers of another connection do not');
}
{ // Stop while the iPhone has no room
  const p = plugin(), {d, chars} = await open(p); p.st.full = true;
  const first = rejects(p.BT.write(chars[0], [1])), second = rejects(p.BT.write(chars[0], [2])); await tick(5);
  const stop = await rejects(p.BT.write(chars[0], [27, 64], {urgent: true, within: 60}));
  ok(/stuck/.test(stop.message), 'Stop gives up on a stuck link');
  p.BT.disconnect(d);
  ok((await first).message && /disconnected/i.test((await second).message) && !p.sent.length, 'then the disconnect ends every waiting write, nothing is sent');
}
{ // the printer goes away, then comes back
  const p = plugin(), {d, chars} = await open(p); let gone = 0; d.addEventListener('gattserverdisconnected', () => gone++);
  p.on.disconnected({id: 'P', session: 1, reason: 'The connection has timed out'});
  ok(gone === 1 && !d.gatt.connected && p.notes.some(x => /timed out/.test(x)), 'a lost printer is told to the app, with the reason in the log');
  ok(/disconnected/i.test((await rejects(p.BT.write(chars[0], [1]))).message), 'nothing is sent after that');
  const server = await p.BT.connect(d); p.on.disconnected({id: 'P', session: 1, reason: 'late'});
  const again = await (await server.getPrimaryServices())[0].getCharacteristics(); await p.BT.write(again[0], [4]);
  ok(d.gatt.connected && gone === 1 && p.sent.join() === 'n1/0:4', 'after reconnecting, a late event of the old connection changes nothing');
}
{
  const p = plugin(); p.st.pick = Object.assign(new Error('No printer chosen'), {code: 'NotFoundError'});
  ok((await rejects(p.BT.request({acceptAllDevices: true}))).name === 'NotFoundError', 'closing the list is the same error as in a browser');
}
console.log((n - fails) + '/' + n + ' checks pass');
process.exit(fails ? 1 : 0);
