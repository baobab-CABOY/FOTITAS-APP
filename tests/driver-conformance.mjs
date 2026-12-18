// Driver conformance helper (task 2.2, docs/ARCHITECTURE-REVIEW.md §3a). Runs a driver against the fake transport and
// returns its transcript plus the four facts every driver must get right:
//   dotsDeclared === fixture's black dots   (the driver told the heat guard the truth)
//   writesAfterAbort === 0                  (Stop really stops; the driver's own stop bytes are the only exception)
//   forbiddenSent === 0                     (no command its own `limits.forbidden` refuses)
//   errors: []                              (no crash, no write while another write is running)
// IMPORTANT: until task 2.4 the heat guard does not exist, so `testPort` below stands in for it. It keeps the
// PrintPort contract and records, but it does NOT model heat. Replace it with the real guard in 2.4.
import {createFakeTransport, createFakeClock} from '../src/engine/transport/fake.js';
import {format} from '../src/engine/transcript.js';
import {card, photo, long, blackDots} from './fixtures/pictures.mjs';

/** test card, dense photo, long strip; heat-safe on and off */
export const fixtures = [card, photo, long].flatMap(f => [true, false].map(heatSafe => {
  const mono = f();
  return {name: f.name + (heatSafe ? '-heatsafe' : '-fast'), mono, heatSafe, blackDots: blackDots(mono)};
}));

/** Stand-in for the guard (2.4). @param {any} link @param {any} driver @param {any} g @param {any} clock @param {boolean} heatSafe */
function testPort(link, driver, g, clock, heatSafe) {
  const pair = driver.gatt[0];
  const send = async (/** @type {Uint8Array} */ bytes, /** @type {any} */ o = {}) => {
    if (port.aborted) { g.writesAfterAbort++; return; }
    const chunk = o.chunk || driver.limits.chunk, gap = o.gapMs ?? driver.limits.gapMs;
    for (let i = 0; i < bytes.length; i += chunk) {
      if (port.aborted) { g.writesAfterAbort++; return; }
      await link.write(pair.service, o.char || pair.write, bytes.subarray(i, i + chunk), o.mode || 'noResponse');
      if (gap) await clock.sleep(gap);
    }
  };
  const port = {
    aborted: false,
    bandRows: (/** @type {number} */ safe, /** @type {number} */ max) => Math.min(heatSafe ? safe : max, driver.limits.maxBandRows),
    async command(/** @type {Uint8Array} */ bytes, /** @type {any} */ o) {
      const why = driver.limits.forbidden && driver.limits.forbidden(bytes);
      if (why) { g.forbiddenSent++; g.errors.push('refused: ' + why); return; }
      await send(bytes, o);
    },
    async band(/** @type {{bytes: Uint8Array, dots: number, rows: number}} */ b, /** @type {any} */ o) {
      g.dotsDeclared += b.dots; g.bands++;
      await send(b.bytes, o);
      if (g.abortAfterBands && g.bands >= g.abortAfterBands) port.aborted = true;
    },
    count(/** @type {Uint8Array} */ mono, /** @type {number} */ w, /** @type {number} */ y0, /** @type {number} */ rows) {
      let n = 0; const end = Math.min(mono.length, (y0 + rows) * w); for (let i = y0 * w; i < end; i++) if (mono[i]) n++; return n;
    },
    wait: (/** @type {number} */ ms) => clock.sleep(ms),
    async expect(/** @type {(d: Uint8Array) => boolean} */ match, /** @type {number} */ timeoutMs) {
      const got = g.answers.find(match); if (got) { g.answers.splice(g.answers.indexOf(got), 1); return got; }
      await clock.sleep(timeoutMs); return null;
    },
    log: (/** @type {string} */ msg) => { g.log.push(msg); },
  };
  return port;
}

/** @param {any} driver @param {{mono: any, heatSafe: boolean}} fixture
 *  @param {{device?: any, abortAfterBands?: number, options?: any}} [o] */
export async function runDriver(driver, fixture, o = {}) {
  const pair = driver.gatt[0];
  const device = o.device || {id: 'fake', name: driver.id, services: [{service: pair.service, chars: [
    {uuid: pair.write, write: true, notify: false}, ...(pair.notify ? [{uuid: pair.notify, write: false, notify: true}] : [])]}]};
  const clock = createFakeClock(), tr = createFakeTransport({devices: [device], clock});
  const link = await tr.connect(device.id);
  const g = {dotsDeclared: 0, writesAfterAbort: 0, forbiddenSent: 0, bands: 0, errors: /** @type {string[]} */ ([]),
    log: /** @type {string[]} */ ([]), answers: /** @type {Uint8Array[]} */ ([]), abortAfterBands: o.abortAfterBands || 0};
  if (pair.notify) await link.subscribe(pair.service, pair.notify, d => g.answers.push(d));
  const port = testPort(link, driver, g, clock, fixture.heatSafe);
  const job = {kind: 'test', width: fixture.mono.width, mono: fixture.mono};
  try {
    const s = await driver.open(port);
    await s.print(job, o.options || {});
    if (port.aborted) { const stop = s.stopBytes(); if (stop) { port.aborted = false; await port.command(stop); port.aborted = true; } }
    await s.close();
  } catch (e) { g.errors.push(String(e && /** @type {any} */ (e).message || e)); }
  return {transcript: format(tr.transcript), entries: tr.transcript, timeMs: clock.now(), ...g};
}
