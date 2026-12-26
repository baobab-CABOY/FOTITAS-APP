'use strict';
// @ts-check
/**
 * FAKE PRINTER ANSWERS (task 2.2). What a printer sends back when it receives a command, as pure functions:
 * bytes in → answers out. Used by the fake transport (fake.js) and by the old-code recorder
 * (tests/transcript/record.js), so both fakes behave the same. These encode the PRINTER's side from public
 * protocol notes, not the app's own tables. Answers are invented but plausible: never proof a printer works.
 * @typedef {{char: string, data: number[]}} Answer
 */
const B = (/** @type {string} */ u) => '0000' + u + '-0000-1000-8000-00805f9b34fb';

/** MXW01 / C9 cat printer: status (A1), print request (A9) and print-complete (AD → AA) on ae02.
 * @param {ArrayLike<number>} b @returns {Answer[]} */
export function mxw01(b) {
  if (b[0] !== 0x22) return [];
  const out = (/** @type {number} */ cmd, /** @type {number[]} */ pl) => [{char: B('ae02'), data: [0x22, 0x21, cmd, 0, pl.length, 0, ...pl, 0, 0xff]}];
  if (b[2] === 0xA1) return out(0xA1, [0, 0, 0, 80, 30, 0, 0, 0]);   // battery 80 %, 30 °C, no error
  if (b[2] === 0xA9) return out(0xA9, [0]);                        // print request accepted
  if (b[2] === 0xAD) return out(0xAA, [0]);                        // printing finished
  return [];
}

/** Niimbot (B1, D11, ...): every command packet 55 55 cmd len data chk AA AA gets its reply code (NiimBlue protocol).
 * Model id (40) = 4096 = B1, no RFID tag (1A), no label size (59), print status (A3) = page 1 done.
 * @param {string} char the characteristic the app wrote to (Niimbot answers on the same one)
 * @returns {(b: ArrayLike<number>) => Answer[]} */
export function niimbot(char) {
  const RESP = {0xC1: 0xC2, 0x21: 0x31, 0x23: 0x33, 0x01: 0x02, 0x03: 0x04, 0x13: 0x14, 0x15: 0x16, 0xE3: 0xE4, 0xA3: 0xB3,
    0xF3: 0xF4, 0x20: 0x30, 0x86: 0xD3, 0xA5: 0xB5, 0x40: 0x48, 0xDC: 0xDE, 0x1A: 0x1B, 0x59: 0x69};
  return b => {
    if (b[0] !== 0x55 || b[1] !== 0x55 || b[2] === 0x85) return [];
    const cmd = b[2], rc = /** @type {Record<number, number>} */ (RESP)[cmd];
    if (rc === undefined) return [];
    const data = cmd === 0x40 ? [0x10, 0x00] : cmd === 0xA3 ? [0, 1, 0, 0] : cmd === 0x1A || cmd === 0x59 ? [0] : [1];
    let k = rc ^ data.length; data.forEach(x => { k ^= x; });
    return [{char, data: [0x55, 0x55, rc, data.length, ...data, k, 0xAA, 0xAA]}];
  };
}
