// @ts-check
/**
 * TRANSCRIPT FORMAT (task 2.2, docs/ARCHITECTURE-REVIEW.md §3a): one line per event, the same for the old code
 * (tests/transcript/record.js) and the new engine, so the two can be compared byte for byte.
 *   W <char> <n|r> <length> <hex>   a write: n = without response, r = with response
 *   N <char> <hex>                   the printer answered (a notification)
 *   P <ms>                           a pause (only the new engine has a fake clock; the old code's pauses are not recorded)
 * <char> is the 4-digit short form for standard Bluetooth UUIDs (ae01, ff02), otherwise the full UUID.
 * Lines starting with # are comments. compare() ignores comments, and pauses unless asked.
 */
const BASE = '-0000-1000-8000-00805f9b34fb';
/** @param {string} u */
export const shortUuid = u => { u = String(u).toLowerCase(); return u.length === 36 && u.startsWith('0000') && u.endsWith(BASE) ? u.slice(4, 8) : u; };
/** @param {ArrayLike<number>} b */
export const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');

/** @typedef {{t:'W', char:string, mode:'n'|'r', data:ArrayLike<number>} | {t:'N', char:string, data:ArrayLike<number>} | {t:'P', ms:number}} Entry */
/** @param {Entry} e */
export function line(e) {
  if (e.t === 'W') return 'W ' + shortUuid(e.char) + ' ' + e.mode + ' ' + e.data.length + ' ' + hex(e.data);
  if (e.t === 'N') return 'N ' + shortUuid(e.char) + ' ' + hex(e.data);
  return 'P ' + e.ms;
}
/** @param {Entry[]} entries @param {{pauses?: boolean, notifications?: boolean}} [o] */
export function format(entries, o = {}) {
  return entries.filter(e => (e.t !== 'P' || o.pauses !== false) && (e.t !== 'N' || o.notifications !== false)).map(line).join('\n') + '\n';
}
/** First difference between two transcripts, or null when equal.
 * @param {string} a @param {string} b @param {{pauses?: boolean}} [o] */
export function compare(a, b, o = {}) {
  const keep = (/** @type {string} */ s) => s.split('\n').filter(l => l && !l.startsWith('#') && (o.pauses || !l.startsWith('P ')));
  const x = keep(a), y = keep(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) return {index: i, was: x[i] ?? '(end)', now: y[i] ?? '(end)'};
  return null;
}
