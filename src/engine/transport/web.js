'use strict';
// @ts-nocheck  plain script (no import/export): index.html loads it before legacy/01-main.js, tests import it for its side effect
/* WEB BLUETOOTH TRANSPORT (task 2.3). The only file of the app that writes to a printer.
   OWNS     navigator.bluetooth, one write queue per connection (two writes never run at once), dropping the queue on disconnect.
   GIVES    FOTITAS_BLE.createWebTransport()  the Transport / BleLink contract (docs/ARCHITECTURE-REVIEW.md §2), for the new drivers
            FOTITAS_BLE.createLegacyBT()      the `BT` object the old code in legacy/ uses; goes away at task 2.12
   SAFETY   Never changes, splits, merges or retries bytes. Pacing and heat stay with the caller (guard: task 2.4).
            An urgent write (Stop) goes before every waiting write, and gives up after `within` ms, started or not, so
            the caller can disconnect a stuck printer instead of waiting.
   NEVER    reads or writes the page. */
(function (w) {
  'use strict';

  /** One job at a time, in order. @returns {{run: Function, drop: Function}} */
  function createQueue() {
    let waiting = [], busy = false, dead = null;
    function next() {
      if (busy || !waiting.length) return;
      const job = waiting.shift();
      busy = true;
      let p; try { p = Promise.resolve(job.fn()); } catch (e) { p = Promise.reject(e); }
      p.then(job.res, job.rej).then(() => { clearTimeout(job.timer); busy = false; next(); });
    }
    return {
      run(fn, o) {
        o = o || {};
        if (dead) return Promise.reject(dead);
        return new Promise((res, rej) => {
          const job = {fn, res, rej, urgent: !!o.urgent, timer: 0};
          if (o.urgent) { const i = waiting.findIndex(j => !j.urgent); waiting.splice(i < 0 ? waiting.length : i, 0, job); }
          else waiting.push(job);
          if (o.within) job.timer = setTimeout(() => {
            waiting = waiting.filter(j => j !== job); rej(new Error('Bluetooth link is stuck'));
          }, o.within);
          next();
        });
      },
      /** The connection is gone: nothing that was waiting is ever sent. */
      drop(why) {
        dead = new Error(why || 'Printer disconnected');
        const left = waiting; waiting = [];
        left.forEach(j => { clearTimeout(j.timer); j.rej(dead); });
      },
    };
  }

  const bt = () => w.navigator && w.navigator.bluetooth;
  const copy = data => { const b = new Uint8Array(data.length); b.set(data); return b; };
  function rawWrite(ch, b, mode) {
    const fast = mode === 'noResponse' || (mode !== 'withResponse' && ch.properties.writeWithoutResponse);
    return fast && ch.writeValueWithoutResponse ? ch.writeValueWithoutResponse(b) : ch.writeValue(b);
  }
  async function listen(ch, cb) {
    const h = ev => cb(ev.target.value);
    ch.addEventListener('characteristicvaluechanged', h);
    await ch.startNotifications();
    return () => ch.removeEventListener('characteristicvaluechanged', h);
  }
  const known = async () => { try { return (bt() && bt().getDevices) ? (await bt().getDevices()) || [] : []; } catch (_) { return []; } };

  /** The old code's `BT`: works on browser objects, one printer at a time. */
  function createLegacyBT() {
    let queue = createQueue(), current = null;
    const watched = new WeakSet();
    return {
      available() { return !!bt(); },
      /** true / false, or '?' when the browser cannot say */
      async poweredOn() { try { return bt() && bt().getAvailability ? await bt().getAvailability() : '?'; } catch (_) { return '?'; } },
      request(opts) { return bt().requestDevice(opts); },
      known,
      async connect(device) {
        queue.drop('New connection'); current = device;
        if (device.addEventListener && !watched.has(device)) {
          watched.add(device);
          device.addEventListener('gattserverdisconnected', () => { if (current === device && !device.gatt.connected) queue.drop(); });
        }
        const server = await device.gatt.connect();
        queue = createQueue();   // only now: a late "disconnected" from the previous session must not close the new one
        return server;
      },
      /** @param o {urgent, within} only for Stop */
      write(ch, bytes, o) { const b = copy(bytes); return queue.run(() => rawWrite(ch, b, 'auto'), o); },
      notify: listen,
      disconnect(device) {
        if (device === current) queue.drop();
        if (device && device.gatt && device.gatt.connected) device.gatt.disconnect();
      },
    };
  }

  /** The Transport contract: ids and bytes only, never a browser object. */
  function createWebTransport() {
    const devices = new Map();
    const pub = d => { devices.set(d.id, d); return {id: d.id, name: d.name || null}; };
    return {
      kind: 'web',
      available: async () => !!bt(),
      async pick(f) {
        const filters = [...(f.namePrefixes || []).map(namePrefix => ({namePrefix})), ...(f.services || []).map(s => ({services: [s]}))];
        const o = {optionalServices: f.optionalServices || []};
        return pub(await bt().requestDevice(filters.length ? {filters, ...o} : {acceptAllDevices: true, ...o}));
      },
      known: async () => (await known()).map(pub),
      async connect(id) {
        const d = devices.get(id);
        if (!d) throw new Error('Unknown printer: pick it first');
        const queue = createQueue(), onDisc = new Set();
        let gone = false, table = null;
        const ended = () => { if (gone || d.gatt.connected) return;   // still connected = a late event from an earlier session
          gone = true; d.removeEventListener('gattserverdisconnected', ended); queue.drop(); [...onDisc].forEach(f => f()); };
        const server = await d.gatt.connect();
        if (!d.gatt.connected) throw new Error('Printer disconnected');
        d.addEventListener('gattserverdisconnected', ended);
        async function load() {
          if (table) return table;
          const t = [];
          for (const s of await server.getPrimaryServices()) {
            let chars; try { chars = await s.getCharacteristics(); } catch (_) { continue; }
            t.push({service: s.uuid.toLowerCase(), chars: chars.map(ch => ({uuid: ch.uuid.toLowerCase(), ch}))});
          }
          return (table = t);
        }
        async function find(s, c) {
          const sv = (await load()).find(x => x.service === s.toLowerCase()), hit = sv && sv.chars.find(x => x.uuid === c.toLowerCase());
          if (!hit) throw new Error('Printer has no ' + s + ' / ' + c);
          return hit.ch;
        }
        return {
          device: {id: d.id, name: d.name || null}, mtu: null,   // a browser does not tell the MTU
          services: async () => (await load()).map(s => ({service: s.service, chars: s.chars.map(({uuid, ch: {properties: p}}) =>
            ({uuid, write: !!(p.write || p.writeWithoutResponse), notify: !!(p.notify || p.indicate)}))})),
          write(s, c, data, mode) { const b = copy(data); return queue.run(async () => rawWrite(await find(s, c), b, mode || 'auto')); },
          async subscribe(s, c, cb) {
            const off = await queue.run(async () => listen(await find(s, c), v => cb(new Uint8Array(v.buffer, v.byteOffset, v.byteLength))));
            return async () => { off(); };
          },
          onDisconnect(cb) { onDisc.add(cb); return () => { onDisc.delete(cb); }; },
          async disconnect() { if (!gone) { if (d.gatt.connected) d.gatt.disconnect(); ended(); } },
        };
      },
    };
  }

  w.FOTITAS_BLE = {createQueue, createLegacyBT, createWebTransport};
})(typeof window !== 'undefined' ? window : globalThis);
