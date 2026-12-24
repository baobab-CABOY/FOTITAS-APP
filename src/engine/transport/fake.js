'use strict';
// @ts-check
/**
 * FAKE TRANSPORT (task 2.2): implements the Transport / BleLink contract (docs/ARCHITECTURE-REVIEW.md §2) in memory.
 * Records every write and every answer in the shared transcript format (../transcript.js). Writes are queued one at a
 * time like the real backend; a write while another is still running is a bug in the caller and throws.
 * A fake clock makes waits instant and recorded (P lines), so tests are fast and give the same result every run.
 * SAFETY   Test code only. Never proof that a printer works.
 * @typedef {{uuid: string, write: boolean, notify: boolean}} FakeChar
 * @typedef {{id: string, name: string | null, services: {service: string, chars: FakeChar[]}[],
 *            respond?: (char: string, data: Uint8Array) => {char: string, data: number[]}[]}} FakeDevice
 * @typedef {import('../transcript.js').Entry} Entry
 */

/** A clock that never really waits: sleep(ms) moves time forward and records a pause. */
export function createFakeClock() {
  let t = 0;
  /** @type {((ms: number) => void) | null} */ let onPause = null;
  return {
    now: () => t,
    /** @param {number} ms */
    async sleep(ms) { ms = Math.max(0, Math.round(ms)); t += ms; if (onPause && ms) onPause(ms); await Promise.resolve(); },
    /** @param {(ms: number) => void} f */
    setOnPause(f) { onPause = f; },
  };
}

/** @param {{devices: FakeDevice[], clock?: ReturnType<typeof createFakeClock>}} o */
export function createFakeTransport({devices, clock}) {
  /** @type {Entry[]} */ const transcript = [];
  if (clock) clock.setOnPause(ms => transcript.push({t: 'P', ms}));
  return {
    kind: /** @type {'fake'} */ ('fake'),
    transcript,
    available: async () => true,
    async pick() { if (!devices[0]) throw new Error('no fake device'); return {id: devices[0].id, name: devices[0].name}; },
    known: async () => devices.map(d => ({id: d.id, name: d.name})),
    /** @param {string} id */
    async connect(id) {
      const dev = devices.find(d => d.id === id);
      if (!dev) throw new Error('unknown fake device ' + id);
      let connected = true, busy = false;
      /** @type {Map<string, ((d: Uint8Array) => void)[]>} */ const subs = new Map();
      /** @type {(() => void)[]} */ const onDisc = [];
      const findChar = (/** @type {string} */ s, /** @type {string} */ c) => {
        const sv = dev.services.find(x => x.service === s), ch = sv && sv.chars.find(x => x.uuid === c);
        if (!ch) throw new Error('fake device has no ' + s + ' / ' + c);
        return ch;
      };
      return {
        device: {id: dev.id, name: dev.name}, mtu: null,
        services: async () => dev.services.map(s => ({service: s.service, chars: s.chars.map(c => ({...c}))})),
        /** @param {string} s @param {string} c @param {Uint8Array} data @param {'auto'|'withResponse'|'noResponse'} mode */
        async write(s, c, data, mode) {
          if (!connected) throw new Error('write after disconnect');
          if (busy) throw new Error('two writes at once: the transport queue was bypassed');
          if (!findChar(s, c).write) throw new Error('characteristic ' + c + ' cannot be written');
          busy = true;
          try {
            const bytes = Uint8Array.from(data);
            transcript.push({t: 'W', char: c, mode: mode === 'withResponse' ? 'r' : 'n', data: bytes});
            await Promise.resolve();
            for (const a of dev.respond ? dev.respond(c, bytes) : []) {
              const d = Uint8Array.from(a.data);
              transcript.push({t: 'N', char: a.char, data: d});
              (subs.get(a.char) || []).forEach(f => f(d));
            }
          } finally { busy = false; }
        },
        /** @param {string} s @param {string} c @param {(d: Uint8Array) => void} cb */
        async subscribe(s, c, cb) {
          if (!findChar(s, c).notify) throw new Error('characteristic ' + c + ' cannot notify');
          subs.set(c, [...(subs.get(c) || []), cb]);
          return async () => { subs.set(c, (subs.get(c) || []).filter(f => f !== cb)); };
        },
        /** @param {() => void} cb */
        onDisconnect(cb) { onDisc.push(cb); return () => { const i = onDisc.indexOf(cb); if (i >= 0) onDisc.splice(i, 1); }; },
        async disconnect() { if (!connected) return; connected = false; onDisc.forEach(f => f()); },
      };
    },
  };
}
