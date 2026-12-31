'use strict';
// @ts-nocheck  plain script (no import/export): only the iPhone build loads it (apps/ios/scripts/copy-web.mjs), before web.js
/* IPHONE TRANSPORT (task 2.13). An iPhone web view has no Web Bluetooth, and the old drivers expect browser objects.
   So this file gives the page a `navigator.bluetooth` that talks to our own Swift plugin (apps/ios/xcode/App/App/FotitasBlePlugin.swift).
   web.js then works unchanged on top of it: same queue, same Stop, same `BT` for the old code.
   OWNS     the browser-shaped objects (device, gatt, service, characteristic) and nothing else.
   SAFETY   Never changes, splits, merges or retries bytes. A write waits until the iPhone has room for it (Swift side).
            A write that is too long for the link fails with a clear message instead of being cut.
   NEVER    reads or writes the page. The printer list is a native screen. */
(function (w) {
  'use strict';
  const BASE = '-0000-1000-8000-00805f9b34fb';
  /** 'FF00' / 0xff00 / long form → long lowercase form, as browsers give it */
  const full = u => {
    u = (typeof u === 'number' ? u.toString(16) : String(u)).toLowerCase();
    return u.length <= 8 ? u.padStart(8, '0') + BASE : u;
  };
  const fail = (name, message) => Object.assign(new Error(message), {name});
  const toB64 = b => { b = b instanceof Uint8Array ? b : new Uint8Array(b.buffer || b, b.byteOffset || 0, b.byteLength); let s = ''; for (const x of b) s += String.fromCharCode(x); return w.btoa(s); };
  const fromB64 = s => Uint8Array.from(w.atob(s), c => c.charCodeAt(0));

  /**
   * @param {(method: string, options: object) => Promise<any>} native  calls the Swift plugin
   * @param {(event: string, cb: (data: any) => void) => void} on       listens to it
   * @param {(message: string) => void} [note]                          why a printer went away, for the app log
   */
  function createNativeBluetooth(native, on, note) {
    const devices = new Map();
    const call = (method, options) => native(method, options || {}).catch(e => { throw fail(e && e.code || 'NetworkError', e && e.message || String(e)); });

    function makeDevice(id, name) {
      const gone = new Set();
      let session = 0, allowed = new Set(), chars = new Map();
      const alive = s => { if (!gatt.connected || s !== session) throw fail('NetworkError', 'Printer disconnected'); };
      function makeChar(s, uuid, key, properties) {
        const heard = new Set();
        const write = (b, withResponse) => { alive(s); return call('write', {id, session: s, char: key, data: toB64(b), withResponse}).then(r => {
          if (note && r && r.room === false) note('First write sent although the iPhone did not say it was ready'); }); };
        const ch = {
          uuid: full(uuid), properties,
          writeValueWithoutResponse: async b => write(b, false),
          writeValue: async b => write(b, !!properties.write),
          async startNotifications() { alive(s); await call('subscribe', {id, session: s, char: key}); return ch; },
          addEventListener(n, f) { if (n === 'characteristicvaluechanged') heard.add(f); },
          removeEventListener(n, f) { heard.delete(f); },
        };
        chars.set(key, data => { const b = fromB64(data), value = new DataView(b.buffer); [...heard].forEach(f => f({target: {uuid: ch.uuid, value}})); });
        return ch;
      }
      function makeServer(s) {
        let table = null;
        const load = () => table || (table = call('discover', {id, session: s}).then(r => r.services.map((sv, i) => {
          const list = sv.chars.map((c, j) => makeChar(s, c.uuid, i + '/' + j, Object.fromEntries(c.properties.map(p => [p, true]))));
          return {uuid: full(sv.uuid), getCharacteristics: async () => list,
            getCharacteristic: async u => { const hit = list.find(c => c.uuid === full(u)); if (!hit) throw fail('NotFoundError', 'No characteristic ' + u); return hit; }};
        }).filter(sv => allowed.has(sv.uuid))));   // a browser shows only the services the page asked for: same view, same printer detection
        return {
          get connected() { return gatt.connected && s === session; },
          async getPrimaryServices() { alive(s); return load(); },
          async getPrimaryService(u) { alive(s); const hit = (await load()).find(x => x.uuid === full(u)); if (!hit) throw fail('NotFoundError', 'No service ' + u); return hit; },
        };
      }
      const gatt = {
        connected: false,
        async connect() {
          const r = await call('connect', {id});
          session = r.session; chars = new Map(); gatt.connected = true;
          if (note) note('iPhone link open: up to ' + r.maxNoResponse + ' B per fast write, ' + r.maxWithResponse + ' B per confirmed write');
          return makeServer(session);
        },
        disconnect() { gatt.connected = false; call('disconnect', {id}).catch(() => {}); },
      };
      const device = {
        id, name: name || undefined, gatt,
        addEventListener(n, f) { if (n === 'gattserverdisconnected') gone.add(f); },
        removeEventListener(n, f) { gone.delete(f); },
      };
      return {
        device,
        allow(list) { allowed = new Set(list.map(full)); },
        value(d) { if (d.session === session && chars.has(d.char)) chars.get(d.char)(d.data); },
        ended(d) {
          if (d.session !== session) return;   // a late event from an earlier session must not close the new one
          gatt.connected = false;
          if (note) note('iPhone link closed: ' + (d.reason || 'no reason given'));
          [...gone].forEach(f => f({target: device}));
        },
      };
    }

    call('reset').catch(() => {});   // a reloaded page knows no printer: the app must not keep an old one connected
    on('value', d => { const x = devices.get(d.id); if (x) x.value(d); });
    on('disconnected', d => { const x = devices.get(d.id); if (x) x.ended(d); });

    return {
      getAvailability: async () => (await call('state')).state === 'on',
      getDevices: async () => [],   // the remembered printer is stage 2 (ROADMAP)
      async requestDevice(o) {
        o = o || {};
        const f = o.filters || [], services = f.flatMap(x => x.services || []).map(full);
        const r = await call('pick', {names: f.map(x => x.namePrefix || x.name).filter(Boolean), services});
        if (!devices.has(r.id)) devices.set(r.id, makeDevice(r.id, r.name));
        const x = devices.get(r.id);
        x.allow([...services, ...(o.optionalServices || [])]);
        return x.device;
      },
    };
  }

  w.FOTITAS_NATIVE_BLE = {createNativeBluetooth};
  const cap = w.Capacitor;
  if (cap && cap.getPlatform && cap.getPlatform() === 'ios' && w.navigator && !w.navigator.bluetooth) {
    const bluetooth = createNativeBluetooth(
      (method, options) => cap.nativePromise('FotitasBle', method, options),
      (event, cb) => { cap.addListener('FotitasBle', event, cb); },
      message => { if (typeof w.log === 'function') w.log(message); });
    Object.defineProperty(w.navigator, 'bluetooth', {value: bluetooth, configurable: true});
  }
})(typeof window !== 'undefined' ? window : globalThis);
