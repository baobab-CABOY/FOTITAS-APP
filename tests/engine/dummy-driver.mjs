// A made-up driver that follows every rule (task 2.2): proves the conformance helper works before real drivers move
// (2.5+). Not a real printer protocol.
const SVC = '0000fe00-0000-1000-8000-00805f9b34fb', W = '0000fe01-0000-1000-8000-00805f9b34fb';
export const START = Uint8Array.of(0x10, 0x01), END = Uint8Array.of(0x10, 0x02), STOP = Uint8Array.of(0x10, 0xff);
export function makeDummy(over = {}) {
  return {
    id: 'dummy', family: 'test', evidence: 'new', head: {widthPx: 384, dpi: 203},
    gatt: [{service: SVC, write: W}],
    limits: {chunk: 100, gapMs: 5, maxBandRows: 64, streaming: false,
      forbidden: c => c[0] === 0x10 && c[1] === 0x66 ? 'dummy opcode 10 66' : null},
    match: () => 0,
    async open(port) {
      return {
        async print(job) {
          const m = job.mono, rowBytes = m.width >> 3, n = port.bandRows(16, 64);
          await port.command(START);
          for (let y0 = 0; y0 < m.height && !port.aborted; y0 += n) {
            const rows = Math.min(n, m.height - y0), out = new Uint8Array(rows * rowBytes);
            for (let y = 0; y < rows; y++) for (let x = 0; x < m.width; x++) if (m.data[(y0 + y) * m.width + x]) out[y * rowBytes + (x >> 3)] |= 0x80 >> (x & 7);
            await port.band({bytes: out, dots: over.lie ? 0 : port.count(m.data, m.width, y0, rows), rows});
            if (over.ignoreAbort) port.aborted && await port.band({bytes: out, dots: 0, rows});
          }
          if (over.forbidden) await port.command(Uint8Array.of(0x10, 0x66));
          if (!port.aborted) await port.command(END);
        },
        stopBytes: () => STOP,
        async close() {},
      };
    },
  };
}
