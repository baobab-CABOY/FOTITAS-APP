'use strict';
/* CLASSIC BLUETOOTH (serial port profile) through Web Serial: Chrome on a computer (117+) and on Android. Never on an iPhone: Apple allows Classic
   printers only with an MFi contract (docs/PRINTER-PROTOCOLS.md). Plain script, loaded after web.js.
   A classic printer is shown to the app as a device with one service and one characteristic (00001101…), so every driver that lists that
   pair prints without a change, and every write still goes through the one queue of web.js.
   GIVES  FOTITAS_SPP.available() · FOTITAS_SPP.pick(name) → a device for attachDevice()
   NEVER  reads or writes the page, changes bytes or paces them. Not tested with a real printer yet. */
(function (w) {
  'use strict';
  const SPP = '00001101-0000-1000-8000-00805f9b34fb';
  const serial = () => w.navigator && w.navigator.serial;
  function wrap(port, name) {
    const gone = new Set(), heard = new Set();
    let writer = null, reader = null, open = false;
    const char = {
      uuid: SPP, properties: {write: true, writeWithoutResponse: true, notify: true},
      async writeValueWithoutResponse(b) { if (!open) throw new Error('Printer disconnected'); await writer.ready; await writer.write(b); },
      writeValue(b) { return char.writeValueWithoutResponse(b); },
      addEventListener(n, f) { heard.add(f); }, removeEventListener(n, f) { heard.delete(f); }, async startNotifications() {},
    };
    const service = {uuid: SPP, getCharacteristics: async () => [char], getCharacteristic: async () => char};
    async function listen() {
      try { for (;;) { const {value, done} = await reader.read(); if (done) break; const v = new DataView(value.slice().buffer); heard.forEach(f => f({target: {value: v}})); } } catch (_) { /* the port closed */ }
      end();
    }
    async function end() {
      if (!open) return;
      open = false; gatt.connected = false; heard.clear();
      try { await reader.cancel(); reader.releaseLock(); } catch (_) { /* already closed */ }
      try { writer.releaseLock(); await port.close(); } catch (_) { /* already closed */ }
      gone.forEach(f => f({target: device}));
    }
    const gatt = {
      connected: false,
      async connect() {
        if (!open) { await port.open({baudRate: 115200, bufferSize: 4096}); writer = port.writable.getWriter(); reader = port.readable.getReader(); open = true; gatt.connected = true; listen(); }
        return {connected: true, getPrimaryServices: async () => [service], getPrimaryService: async u => { if (u !== SPP) throw new Error('No such service'); return service; }};
      },
      disconnect() { end(); },
    };
    const device = {id: 'spp:' + name, name, gatt, classic: true, addEventListener(n, f) { if (n === 'gattserverdisconnected') gone.add(f); }, removeEventListener(n, f) { gone.delete(f); }};
    return device;
  }
  w.FOTITAS_SPP = {
    SERVICE: SPP, wrap,
    available: () => !!serial(),
    async pick(name) { return wrap(await serial().requestPort({filters: [{bluetoothServiceClassId: SPP}], allowedBluetoothServiceClassIds: [SPP]}), name || 'Classic printer'); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
