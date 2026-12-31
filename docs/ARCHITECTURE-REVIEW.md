# FOTITAS architecture review and implementation plan

Written 2026-12-17 by Claude Fable (chief-architect session), from `main` at `a0dc7af` (V1.9.1). Status: **contracts and task cards (how). The order of work is `docs/ROADMAP.md` (when).** The five owner decisions in §11 were approved 2026-12-17; two changed on 2026-12-23: Community comes in 1.1, not in the first iPhone release, and mods get SD and HD.

**Evidence.** `UPGRADE-PLAN` and `CRITICAL-REVIEW` are now in `docs/archive/` (moved 2026-12-17). `L1234` = line of `index.html` at `a0dc7af`. `CODE-MAP` = `docs/CODE-MAP.md`. Anything not cited is marked **guess**. I read 31 KB of `index.html`; "not read" marks what I did not see.

**Owner answers this is built on (2026-12-17):** friends' link updates only on "release", a build step is allowed · the Roll lives on the device first, cloud backup is a switch that starts off · the first iPhone release includes accounts and Community (**changed 2026-12-23: 1.1**) · first-screen mods are chosen later · about 3 test accounts, a clean database rebuild is fine · no human developer for now.

> **2026-12-18:** trimmed to what a task needs (§2, §3, §5, §6, §10). Corrections from the old §12/§13 are folded into §10 (order P3 mods → P4 database, drivers per family, 1.5 origins, new 1.5b, 30-line tolerance). Reasoning, verdicts, risks and owner decisions: `docs/archive/ARCHITECTURE-REVIEW-NOTES.md` (sections keep their numbers).

## 2. Target architecture

> **Folders since 2026-12-23** (`ROADMAP.md` §3): `src/core/` (pipeline, mods, tools, camera, library), `src/print/` (transport, guard, drivers, detect), `src/online/`, `apps/<name>/`. The tree below is the older layout with the same boundaries; `src/engine/` and `src/printers/` move in stage 4.

**New code is written once, in small modules behind written contracts. The old code is not re-sorted: it shrinks as each job moves out.**

```
index.html            page markup only
legacy/               today's script blocks as files, same order. May only SHRINK (CI)
css/  i18n/           moved as they are
src/
  contracts/index.d.ts  every contract below, in one file, read first
  engine/             NO page access (CI). Runs in Node tests
    transport/        web.js · capacitor.js · fake.js    the only Bluetooth code
    guard.js          heat, pacing, abort, Stop, forbidden commands, write queue
    drivers/          m02x.js · mxw01.js · m110.js · niimbot.js · …  one test each
    detect.js         name / service → driver   (data/printers.json)
  pipeline/           recipe.js · render.js · develop.js (dither, Look)
  mods/<id>/          mod.js (pure picture function) · ui.js · strings.json · test
  mods/shelf.json     order, first-screen picks, hidden: owner-editable, no code
  library/            Roll, settings, files: indexeddb.js · sqlite.js (phone)
  cloud/              account.js · backup.js · community.js
  app/                store.js · events.js · bridge.js (all that legacy may call)
  ui/                 shell, mod host, safe-HTML helper
supabase/migrations/  numbered SQL, plus tests/rls/
tests/transcripts/    expected printer conversations
apps/ios/             Capacitor shell (later)
```

Each `src/` folder has a one-page `README.md`: what it owns, its contract, its tests, what it must never do.

### Contracts (`src/contracts/index.d.ts`)

🔒 = fix **now**: a later change means rework on three platforms.

```ts
// In the real file every type is exported.
// ── Bluetooth transport 🔒   ids and bytes only, never a browser object
type Uuid = string; type WriteMode = 'auto' | 'withResponse' | 'noResponse';
interface BleDevice { id: string; name: string | null }
interface Transport { kind: 'web' | 'capacitor' | 'fake';
  available(): Promise<boolean>;
  pick(f: { namePrefixes?: string[]; services?: Uuid[]; optionalServices: Uuid[] }): Promise<BleDevice>;
  known(): Promise<BleDevice[]>;
  connect(id: string): Promise<BleLink> }
interface BleLink { device: BleDevice; mtu: number | null;
  services(): Promise<{ service: Uuid; chars: { uuid: Uuid; write: boolean; notify: boolean }[] }[]>;
  write(service: Uuid, char: Uuid, data: Uint8Array, mode: WriteMode): Promise<void>;   // queued, one at a time
  subscribe(service: Uuid, char: Uuid, cb: (d: Uint8Array) => void): Promise<() => Promise<void>>;
  onDisconnect(cb: () => void): () => void; disconnect(): Promise<void> }

// ── Heat / safety guard 🔒   the ONLY thing a driver can send through
interface PrintPort { aborted: boolean;
  bandRows(safeRows: number, maxRows: number): number;        // the guard picks the band size (today L8319, L8325)
  command(bytes: Uint8Array, o?: SendOpts): Promise<void>;    // checked against driver.limits.forbidden
  band(b: { bytes: Uint8Array; dots: number; rows: number }, o?: SendOpts): Promise<void>;
       // abort check → cool-down wait → send → add heat → pacing and rests. Picture bytes are NOT scanned
  count(mono: Uint8Array, w: number, y0: number, rows: number): number;   // black dots, the guard's own count
  wait(ms: number): Promise<void>;                            // ends early on abort
  expect(match: (d: Uint8Array) => boolean, timeoutMs: number): Promise<Uint8Array | null>;
  log(msg: string, kind?: 'ok' | 'err' | 'tx' | 'rx'): void }
interface SendOpts { chunk?: number; gapMs?: number; mode?: WriteMode; char?: Uuid }
interface HeatSettings { heatSafe: boolean; budgetDots: number; halfLifeS: number; coolPauseS: number;
  pace?: { rowMs: number; restEveryRows: number; restMs: number } }      // Mural pacing, today read from the page (L8258)
interface Guard {
  open(link: BleLink, driver: Driver, settings: () => HeatSettings): PrintPort;   // settings read at each job start
  stop(): Promise<void>;                // abort + empty the queue + the driver's own stop bytes
  onSuspend(): Promise<void>;           // app sent to background (iPhone): close the job cleanly
  printerSaysHot(hot: boolean): void }  // drivers report it, the guard decides (decision D2)

// ── Printer driver 🔒   pure protocol: no page, no Bluetooth import
type Evidence = 'owner' | 'printed' | 'reported' | 'new';     // as today, L3497–3500
interface Driver { id: string; family: string; evidence: Evidence;
  head: { widthPx: number; dpi: number };
  gatt: { service: Uuid; write: Uuid; notify?: Uuid }[];      // tried in order
  limits: { chunk: number; gapMs: number; maxBandRows: number; streaming: boolean;
            forbidden?(cmd: Uint8Array): string | null };
  match(adv: { name: string | null; services: Uuid[] }): number;   // 0..1, for auto-detect
  open(port: PrintPort): Promise<DriverSession> }
interface DriverSession {
  status?(): Promise<{ battery?: number; tempC?: number; hot?: boolean }>;
  print(job: PrintJob, o: PrintOptions): Promise<void>;
  stopBytes(): Uint8Array | null; close(): Promise<void> }
interface Mono { width: number; height: number; data: Uint8Array }      // 1 byte per dot, 1 = black (as today)
interface PrintJob { kind: 'photo' | 'label' | 'test'; width: number;
  mono?: Mono; bands?: AsyncIterable<Mono>;                   // bands = endless prints, only if limits.streaming
  media?: { wMm: number; hMm: number; gap: 'gap' | 'mark' | 'continuous' } }
interface PrintOptions { intensity?: number; rotate180?: boolean; feedRows?: number }   // today read from the page: L8196, L8200, L8285, L8317
// Added 2026-12-20 (owner): per-print tuning. Every field optional; missing = "Auto" = today's bytes exactly (transcripts unchanged).
interface PrintOptions { speed?: number; heat?: number;                 // Paper panel: motor speed, heat/energy, in the driver's own units
  encoding?: 'auto' | 'raw' | 'compressed';                             // Advanced: data sent
  chunk?: number; gapMs?: number;                                       // Advanced: how it is sent (the guard still enforces limits)
  marginTopRows?: number; marginSideDots?: number; coolBetweenS?: number }   // Paper: margins, cool-off between prints (feedRows = space after)
interface Driver { tunables: { speed?: { min: number; max: number; auto: number };   // absent = the printer has no command: UI greys it out
                               heat?: { min: number; max: number; auto: number; safeMax: number };   // safeMax: guard caps it (heat rule)
                               encodings?: ('raw' | 'compressed')[] } }

// ── Picture pipeline 🔒 (the data shape now, the code in stage 5)   MAKE → TRANSFORM (0–3) → SHAPE (0–1) → DEVELOP → Print
type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type AssetRef = string;                                       // sha-256 of the file's bytes
interface Step { mod: string; v: number; params: { [k: string]: Json }; assets?: AssetRef[] }
interface Recipe { v: 1; size: 'sd' | 'hd'; seed: number; make: Step | null; transforms: Step[]; shape: Step | null;
  develop: { look: string; params: { [k: string]: Json } }; paper: { id: string; widthPx: number } }
// render(recipe, files, target) → Promise<{ preview: CanvasLike; mono: Mono }>

// ── Mod plug-in (shape now, host in stage 5)
type CanvasLike = HTMLCanvasElement | OffscreenCanvas;
interface ModDef<P> { id: string; v: number; stage: 'make' | 'transform' | 'shape' | 'experience' | 'root';
  beta?: boolean; needsInput?: boolean; defaults: P;
  sizes: ('sd' | 'hd')[];                                     // ROADMAP §4: SD = today's picture; HD = whole original; ['sd'] = no HD yet
  render(input: CanvasLike | null, params: P, env: ModEnv): CanvasLike | Promise<CanvasLike>;   // PURE
  ui?(host: ModHost<P>): { unmount(): void };                 // builds its controls, calls host.set()
  migrate?(old: unknown, fromV: number): P }
interface ModEnv { size: 'sd' | 'hd'; target: { w: number; h: number };   // given by the host, in the recipe too; settings are % of width
  random(): number;                                           // seeded, so SD and HD match
  canvas(w: number, h: number): CanvasLike; ctx(c: CanvasLike): CanvasRenderingContext2D;
  asset(r: AssetRef): Promise<CanvasLike>; t(key: string): string }
interface ModHost<P> { el: HTMLElement; params: P; set(p: Partial<P>): void; t(key: string): string }

// ── App state and events (shape now)
interface Store<S> { get(): S; set(patch: Partial<S>, why: string): void; on<T>(pick: (s: S) => T, cb: (v: T) => void): () => void }
// events: print:start|progress|done|failed · heat:wait · printer:status · roll:changed · backup:status
// The engine only emits events. It never writes to the page (today it does: L3797–3799).

// ── Local library 🔒 (Roll, settings, .fotitas)   IndexedDB on the web, SQLite + files on the phone
interface RollItem { schema: 2; id: string; createdAt: string; deviceId: string; recipe: Recipe;
  mono: AssetRef; thumb: AssetRef; sources: AssetRef[]; tags: string[]; star: boolean; updatedAt: string; deleted?: true }
interface Library {
  roll: { list(q?: { tag?: string; limit?: number }): Promise<RollItem[]>; get(id: string): Promise<RollItem>;
          add(i: RollItem): Promise<void>; setMeta(id: string, m: { tags?: string[]; star?: boolean }): Promise<void>;
          remove(id: string): Promise<void> };                // remove = leave a "deleted" marker
  files: { put(b: Blob): Promise<AssetRef>; get(r: AssetRef): Promise<Blob> };
  settings: { get(k: string): Promise<Json>; set(k: string, v: Json): Promise<void> };
  exportFile(ids: string[]): Promise<Blob>;                   // .fotitas v2; v1 files still import
  importFile(f: Blob): Promise<{ added: number; skipped: number; errors: string[] }> }   // all or nothing

// ── Cloud (shape now, built in stage 3)
// Account: signUp(user, pass, is14: true) · signIn · signOut · exportMe() · deleteMe(pass, keepPosts)
type BackupOp = { op: 'add'; item: RollItem } | { op: 'meta'; id: string; tags?: string[]; star?: boolean; at: string }
              | { op: 'remove'; id: string; at: string };
interface Backup { enabled(): boolean; setEnabled(on: boolean): Promise<void>;   // off by default
  push(ops: BackupOp[]): Promise<void>; pull(cursor: string | null): Promise<{ ops: BackupOp[]; cursor: string }> }
```

**Rules the contracts carry:**

- **A Roll item never changes after it is made.** Editing an old print makes a new item. Only tags, star and delete can differ between devices, and there the latest change wins. Picture conflicts cannot happen.
- **A mod is ON when its step is in the recipe.** OFF removes the step, Reset empties the recipe, undo is the previous recipe. The rules of `docs/MODS.md` §2 are written once, in the mod host.
- **Mods load when opened.** The first screen loads only what `shelf.json` names.
- **The cloud never deletes a local picture.** A missing cloud item is not a delete; only a `remove` op is.
- **Each channel has its own local database name** (`fotitas-stable`, `fotitas-beta`): beta and stable share one web address root, so a beta must never upgrade the stable data.

## 3. Two template modules

### 3a. Printer driver: `src/engine/drivers/m02x.js`

Bytes and numbers are today's. I did not read `m02xEndJob` after L8289: move the rest as it is.

```js
// @ts-check
/**
 * DRIVER   m02x: Phomemo M02 / M02X / T02
 * EVIDENCE owner (docs/PRINTERS.md, row m02x). Bytes moved unchanged from index.html L8244–8257, L8284–8289 (V1.9.1).
 * SAFETY   Sends only through `port`. Must not import from ../transport/. Never reads the page.
 * TESTS    m02x.test.js → tests/transcripts/m02x/*. A changed transcript needs an owner print record.
 * @typedef {import('../../contracts').Driver} Driver
 */
const HEADER = Uint8Array.of(0x1B, 0x40, 0x1B, 0x61, 0x01, 0x1F, 0x11, 0x02, 0x04);
const FOOTER = Uint8Array.of(0x1B, 0x64, 0x04, 0x1F, 0x11, 0x08, 0x1F, 0x11, 0x0E, 0x1F, 0x11, 0x07, 0x1F, 0x11, 0x09);
const WIDTH = 384, ROW_BYTES = 48;

/** One raster block: 1D 76 30 00, 48 bytes per row, first dot = highest bit.
 * @param {Uint8Array} mono @param {number} w @param {number} y0 @param {number} rows @param {number} srcH */
export function block(mono, w, y0, rows, srcH) {
  const out = new Uint8Array(8 + rows * ROW_BYTES);
  out.set([0x1D, 0x76, 0x30, 0x00, ROW_BYTES, 0, rows & 255, rows >> 8]);
  for (let y = 0; y < rows; y++) {
    const sy = y0 + y;
    if (sy >= srcH) continue;
    for (let x = 0; x < WIDTH; x++) if (mono[sy * w + x]) out[8 + y * ROW_BYTES + (x >> 3)] |= 0x80 >> (x & 7);
  }
  return out;
}

/** 1F 11 xx above 14 is reported to brick an M02X (today's only check: L4054–4055). Commands only, never picture bytes.
 * @param {Uint8Array} cmd */
function forbidden(cmd) {
  for (let i = 0; i + 2 < cmd.length; i++)
    if (cmd[i] === 0x1F && cmd[i + 1] === 0x11 && cmd[i + 2] > 0x14) return 'M02X opcode 1F 11 ' + cmd[i + 2].toString(16);
  return null;
}

/** @type {Driver} */
export const m02x = {
  id: 'm02x', family: 'phomemo', evidence: 'owner',
  head: { widthPx: WIDTH, dpi: 203 },
  gatt: [],                 // TODO(2.5): move the pairs from connect(); constants at L3486–3489
  limits: { chunk: 160, gapMs: 20, maxBandRows: 255, streaming: true, forbidden },  // 160 / 20 ms: L8262–8270. streaming: guess (2.8)
  match: () => 0,           // TODO(2.11): from the model table
  async open(port) {
    return {
      async print(job, o) {
        if (job.width !== WIDTH) throw new Error('Width must be 384');
        const bandRows = port.bandRows(96, 255);                // 96 when heat-safe, else 255: L8319, L8325
        await port.command(HEADER);
        for await (const part of parts(job)) {
          const m = o.rotate180 ? rot180(part.data) : part.data;   // whole pictures only; a stream cannot be rotated
          for (let y0 = 0; y0 < part.height && !port.aborted; y0 += bandRows) {
            const rows = Math.min(bandRows, part.height - y0);
            // SAFETY HOOK: the guard waits for the head to cool, sends, adds the heat, then paces and rests.
            // It replaces L8331–8341. The driver has no other way to reach the printer.
            await port.band({ bytes: block(m, WIDTH, y0, rows, part.height), dots: port.count(m, WIDTH, y0, rows), rows });
          }
        }
        for (let y = 0, feed = Math.max(0, (o.feedRows ?? 0) | 0); y < feed && !port.aborted; y += 255) {
          const rows = Math.min(255, feed - y);
          await port.band({ bytes: block(new Uint8Array(0), WIDTH, 0, rows, 0), dots: 0, rows });
        }
        await port.command(FOOTER);
      },
      stopBytes: () => null,   // TODO(2.7): today's reset bytes at L9274 (not read)
      async close() {},
    };
  },
};
/** @param {import('../../contracts').PrintJob} job */
async function* parts(job) { if (job.mono) yield job.mono; else if (job.bands) yield* job.bands; }
/** @param {Uint8Array} d */
function rot180(d) { const r = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) r[i] = d[d.length - 1 - i]; return r; }
```

```js
// m02x.test.js (Vitest). The same four checks run for EVERY driver.
import { m02x } from './m02x.js';
import { runDriver, fixtures } from '../../../tests/driver-conformance.js';
for (const f of fixtures)                        // test card, dense 384×600, long 384×3000; heat-safe on and off
  test(`m02x ${f.name}`, async () => {
    const r = await runDriver(m02x, f);          // fake transport + the real guard + a fake clock
    await expect(r.transcript).toMatchFileSnapshot(`../../../tests/transcripts/m02x/${f.name}.txt`);
    expect(r.dotsDeclared).toBe(f.blackDots);    // the driver told the guard the truth
    expect(r.writesAfterAbort).toBe(0);
    expect(r.forbiddenSent).toBe(0);
  });
```

Transcript lines, the same for the old code and the new so they can be compared: `W <char> <length> <hex>` (a write) · `P <ms>` (a pause) · `N <char> <hex>` (the printer answered).

### 3b. Mod: `src/mods/mirror/mod.js`

> 2026-12-24: the host that was built is described in `MODS.md`. The template below is the later goal (typed, pure `render`).


```js
// @ts-check
/**
 * MOD    mirror: Funny Mirror (stage: transform). Picture code moved from index.html L12485 onward.
 * RULES  render() is pure: no page, no shared names, no network. Zoom and position arrive in `params`
 *        (today read from the page at L12487 and from a shared name at L12491).
 * TESTS  mod.test.js (same picture as before) + tests/e2e_mods.py (open / OFF / reopen / Reset).
 * @typedef {{ mode: string, amount: number, pos: number, posX: number, zoom: number }} P
 * @type {import('../../contracts').ModDef<P>}
 */
export const mirror = {
  id: 'mirror', v: 1, stage: 'transform', sizes: ['sd', 'hd'],
  defaults: { mode: 'bighead', amount: 60, pos: 50, posX: 50, zoom: 100 },   // TODO: today's real defaults
  render(input, p, env) {
    if (!input) throw new Error('mirror needs a picture');
    const { w: W, h: H } = env.target;                        // SD: the host gives today's 640 px; HD: the whole picture. Never a limit in here
    const a = env.canvas(W, H); env.ctx(a).drawImage(input, 0, 0, W, H);
    /* … body of funnyMirror(), with $('fmZoom') → p.zoom and FM_X → p.posX … */
    return a;
  },
  ui(host) {                // its own controls, inside host.el only; never another mod's
    const amount = /** @type {HTMLInputElement} */ (host.el.querySelector('[data-p=amount]'));
    const onInput = () => host.set({ amount: +amount.value });
    amount.addEventListener('input', onInput);
    return { unmount() { amount.removeEventListener('input', onInput); } };
  },
};

// mod.test.js: runs in headless Chrome, because canvas results differ between Node and browsers
test('mirror: same picture as V1.9.1', async () => {
  for (const mode of MODES)   // TODO: the real mode list
    expect(await hashOf(await mirror.render(await fixture('face.png'), { ...mirror.defaults, mode }, env))).toMatchSnapshot();
});
test('mirror: follows the mod rules', () => contractCheck(mirror));   // pure, valid defaults, FR + ES strings
```

A mod has no safety hook because it cannot reach the printer: its picture becomes dots only in DEVELOP, and dots become heat only in the guard.

## 5. Data, safety and privacy (only what changes the architecture)

I am not a lawyer: the Law 25 points need your lawyer's check.

- **Rebuild the database once.** One baseline migration in `supabase/migrations/`. Why: `posts insert own` and `cloud upload own` are each created three times across the 14 files; `v191` is written but not applied and `v190` is parked (`UPGRADE-PLAN` §1, `ROADMAP`).
- **New project in the Canada (Central) region.** It is hosted in Montréal (**my recollection, confirm in the dashboard**), which keeps pictures and accounts in Québec and shrinks the cross-border assessment Law 25 asks for.
- **Policy tests run in CI against a local database**: two test users plus a signed-out visitor try every table. Staging is for your eyes before a release.
- **Check these two first (guess until tested):** `profiles own` allows every action on your own row, and `profiles` has a `tier` column, so a user may be able to grant themselves a paid tier. `cmods update own` may let an author rewrite their own `votes` and `hidden`. Counters and tiers should change only through server functions.
- **Post status instead of a hidden flag:** `pending → public → hidden → removed`, with pending and hidden files in a private bucket. This allows "approve first" (D3) and closes the leak of hidden pictures by link (`ROADMAP`, open item).
- **Limits live on the server.** Today the word filter is in the app (`badWords`, CODE-MAP main) and the daily limit falls to delete-and-repost (bug log, open item).
- **14+:** keep the checkbox, store no age (DECISIONS 2026-12-17), record which terms version was accepted (`agreements` table). Kid mode never loads the `cloud/` code: that bundle loads only with a signed-in session.
- **Private by default:** backup off; `city` and `country` hidden unless switched on (today `profiles read` is open to everyone).
- **Your data, out and gone:** `exportMe()` and `deleteMe()`, with a test that checks every table and both buckets. Kept posts can show faces: the default should be remove (D3).
- **Conflicts:** removed by "items never change" (§2). Settings: latest change wins, per key. Backup full: backup pauses with a visible note; nothing local is touched.
- **Incident register:** one page, `docs/PRIVACY-INCIDENTS.md`, empty until needed.

## 6. Testing

| Automated (CI blocks the merge) | Human print test (you) |
|---|---|
| Printer transcripts for every driver: bytes, chunk sizes, pauses | Any pull request touching `src/engine/` or a transcript, on the printers concerned |
| Driver conformance: dots declared, no write after Stop, no forbidden command | Darkness, straightness, blank paper after, label position |
| Old path = new path, transcript for transcript, while both exist | Long-print heat behaviour; Stop in mid-print |
| Dither and Look on fixed inputs (plain numbers, runs in Node) | Bluefy: camera, file picker, memory with real photos |
| Mod pictures and mod rules (`e2e_mods.py`) in headless Chrome **and** WebKit | iPhone app: every Bluetooth step |
| `.fotitas` v1 files and V1.9.1 settings still load; database policies | Full `docs/TESTING.md` before each release tag |
| Guards: legacy only shrinks · no Bluetooth outside `transport/` · no page access in `engine/` · no new raw `innerHTML` (159 lines today) · no duplicate ids · FR/ES present | |
| The built site opens with no console error and prints the test card into the fake printer | |

**Keeping the friends' link always working:**

1. `main` takes pull requests only, with green CI. (You switch on branch protection.)
2. Three addresses: **stable** (a release tag: your friends), **beta** (`main`: you), **preview** (one per pull request; replaces githack links).
3. A release is a tag you approve after the print test. Rollback = point stable at the previous tag.
4. Build number and channel are the first log line (already the habit, `TESTING.md` §0).
5. CI labels a pull request `needs-print` from the folders it touches.

## 10. Implementation backlog

**The order is in `docs/ROADMAP.md` (§1 stages, §8 which card belongs to which stage).** The phases below are only the addresses of the cards, not an order. The plan of 2026-12-21 (steps A–E) is replaced.

**S** = Sonnet builder · **H** = Haiku chores · **O** = Opus reviewer after the builder · Print = you must print.

### Phase 1: safety net and release rail (no behaviour change, about 2 weeks)

| # | Goal | Files | Done when | Model | Risk | Print |
|---|---|---|---|---|---|---|
| 1.1 | CI runs the whole suite on every pull request; `main` protected | `.github/workflows/check.yml` | A demo pull request with a broken test cannot merge. `e2e_v140.py` (stops at Community, bug log) fixed or removed | S | low | no |
| 1.2 | **Done 2026-12-18 (Claude): `tests/transcript/record.js`, 4 files in `tests/transcripts/`, runs in `npm test` and CI. Passed twice with identical files; one byte changed in `m02xHeader` failed it.** Transcript recorder on today's code: M02X, C9, M110, B1 | `tests/transcript/`, `tests/transcripts/` | `npm run test:transcripts` passes twice with identical files; changing one byte of `m02xHeader` (L8244) fails it | S + O | low | no |
| 1.3 | **Done 2026-12-18 (Claude): 15 drivers × test card + photo = 30 files in `tests/transcripts/`, incl. the profile (★) driver from the ESC/POS template. Passed twice identical; one changed Paperang byte failed it. The 1.2 bytes did not change.** Transcripts for every other driver in `REG` (L8462) | same | Test card + photo transcript per driver | S | low | no |
| 1.4 | Freeze real V1.9.1 data | `tests/fixtures/v191/` | 3 Roll exports, 2 DIY mods, 1 settings dump (you export, 5 min); import → export gives the same content | S | low | no |
| 1.5 | **In progress 2026-12-18 (Claude): Cloudflare chosen by the owner; channel in the first log line (`src/app/channel.js`); plan in `docs/RELEASES.md`. Beta live 2026-12-23: `fotitas-beta.pages.dev`. Left: stable (`fotitas`), on the owner's "release".** Release rail: stable (tag), beta (`main`), preview (per pull request); tag `v1.9.1` | `.github/workflows/deploy.yml` | Three addresses, three builds; a merge to `main` leaves stable unchanged; channel in the first log line | S | medium: live link | 5 min on stable Stable and beta on **different web origins** (one origin shares all 48 localStorage keys and 4 databases). |
| 1.5b | Stable link move: buy the domain (D4), one-time export / import of each friend's Roll and settings, note in the app | deploy, app note | Friends on the new address with their Roll | S | low | no (owner ≈30 min) |
| 1.6 | **Done 2026-12-18 (Claude), narrowed with the owner: duplicate definitions only, found by Node's own engine (hoisting, no code runs), so names inside a file's own scope are not false alarms. 638 globals, 1 duplicate (`heartPath`: the V1.7.3 heart in `01-main.js` is dead, every heart uses the one in `05-dec9b.js`). Cross-block writes not done.** Report names declared in more than one block, and cross-block writes | `scripts/dup-globals.mjs`, `docs/generated/GLOBALS.md` | Report committed; CI fails on a new duplicate | S | low | no |
| 1.7 | **Done 2026-12-18 (PR #17, merged by the owner; owner reports Bluefy + M02X + C9 OK, no log).** Cut at today's block boundaries only: CSS → `css/app.css`; translations → `i18n/data.js`, one key per line; each script block → `legacy/NN-name.js`, same order, `?v=` on each | `index.html`, `legacy/`, `css/`, `i18n/`, `scripts/verify-split.mjs` | Verify script: script text identical to `v1.9.1`, translations equal; tests and transcripts green; no console error | S writes the script, H cuts | medium | 10 min in Bluefy: loads, French, test card on M02X + C9 |
| 1.8 | **Done 2026-12-18 (Claude), reworked with the owner: `scripts/budget.mjs` + `budget.json`, in CI. Bytes not lines; `legacy/` may not exceed today's size (no +30 allowance; an urgent raise is written into `budget.json` and approved with "merge"); a shrink must be locked in with `--update`; innerHTML 163 and Bluetooth writes 10 are counts, not safety proof (they expire with 2.12); zero raw HTML in `src/`; ids unique incl. ids in `legacy/` templates.** Ratchets in CI | `scripts/budget.json` | Fails when `legacy/` grows by more than 30 lines in one pull request (urgent-fix tolerance), raw `innerHTML` passes 159 lines, direct Bluetooth writes pass today's 4 places, or an id repeats | S | low | no |
| 1.9 | Docs diet, `START.md`, slim `AGENTS.md`, agent files (§7), search-ignore, `versions/` → tags | docs, `.claude/agents/` | `START.md` + `AGENTS.md` ≤ 10 KB; a repo search skips the archive | H; S for the two texts | low | no |

### Phase 2: print engine (about 4–5 weeks)

Calendar time is set by print tests: about 6–8 owner print sessions. **One driver per protocol family** (e.g. `m110` for M110/M120/M220/M221); everything that differs per model (head width, dpi, max block rows, darkness, paper modes, quirks) is one row in `data/printers.json`, read by the driver. Conformance test per model row (2.9). Example: the list gives the M220 576 dots (L3516) but `m110` is fixed at 384 (L8603), a **guess** for why the M220 misbehaved.

| # | Goal | Files | Done when | Model | Risk | Print |
|---|---|---|---|---|---|---|
| 2.1 | Vite, Vitest, type check; contracts file from §2 | `package.json`, `vite.config.js`, `src/contracts/index.d.ts` | Built site has `legacy/` byte-identical; three addresses still work; `npm run check` green | S | medium | 5-min smoke |
| 2.2 | **Done 2026-12-18 (Claude): `src/engine/transcript.js` (W/N/P), `transport/fake.js` + `responders.js`, `tests/driver-conformance.mjs`, dummy driver passes and 3 rule-breaking drivers are caught (`tests/engine/conformance.mjs`). The old-code recorder now uses the same format, fake printer answers and pictures: all 30 transcripts kept identical write bytes, N lines added for C9 and B1. Pauses are not in old-code transcripts (no fake clock there). Guard is a stand-in until 2.4. Plain Node tests (no Vitest before 2.1). Dense fixture is 384 × 320 (shared photo), not 384 × 600.** Fake transport, shared transcript format, conformance helper | `src/engine/transport/fake.js`, `tests/driver-conformance.js` | Helper passes on a dummy driver | S | low | no |
| 2.3 | **Built 2026-12-21 (Claude), merged by the owner 2026-12-23 (PR #33); no print record in `STATUS.md` yet: `src/engine/transport/web.js`; all 10 direct writes in `legacy/` now go through it; 30 transcripts unchanged. Not in it: the iPhone (Capacitor) backend, task 2.13.** Web Bluetooth backend with a one-at-a-time write queue; legacy `BT` (L3469) hands over to it | `src/engine/transport/web.js`, `legacy/` (BT only) | Transcripts unchanged | S + O | medium | M02X + C9: test card, photo |
| 2.4 | Guard: heat model moved unchanged (L3683–3694, L3793–3802), settings passed in, events instead of page writes, command check, abort | `src/engine/guard.js` | On a fake clock, a scripted print gives the same waits as the old functions; no page access | S + O | high: safety | not wired yet |
| 2.5 | M02X driver (§3a) behind a "New print engine" switch in Advanced & Debug, off by default | `src/engine/drivers/m02x.js`, `src/app/bridge.js`, `doPrint` (L8989) | Every fixture: new transcript = old; conformance green | S + O | high | M02X: full `TESTING.md` §1, switch on |
| 2.6 | C9 / MXW01 driver (`catDriver`, L8180) | `src/engine/drivers/mxw01.js` | same | S + O | high | C9: same |
| 2.7 | Stop goes through the guard, replacing the direct write in `panicStop` (L9268–9274) | `guard.js`, bridge | After Stop, nothing is written but the driver's stop bytes | S + O | high | Stop in mid-print, M02X + C9 |
| 2.8 | Endless prints as `PrintJob.bands` (`printOpticContinuous`, `makeSink`: CODE-MAP main) | drivers, bridge | Streamed-strip transcript = old | S + O | medium | one long Optical strip, M02X |
| 2.9 | M110 and Niimbot drivers | `drivers/m110.js`, `drivers/niimbot.js` | Transcripts equal; conformance green | S + O | medium | M110 label + roll; B1 label |
| 2.10 | Remaining drivers, 2–3 pull requests | `drivers/*` | Transcripts equal; `evidence` unchanged | S | low | none possible |
| 2.10b | **Added 2026-12-20 (owner).** One `cat5178` driver for the whole `51 78` family: `gb0x` merged into `tiny`; TiMini recipe when the name is known, safe generic recipe otherwise (low heat, compressed rows, batched writes); every `tunables` field honoured | `drivers/cat5178.js` | Transcripts for `tiny` equal; `gb0x` transcript changes only by the new generic recipe (owner print) | S + O | medium | SC03h: test card, long strip; GB0x if one is bought |
| 2.10c | **Partly done 2026-12-23 (V1.9.4, `src/app/tune.js`): margins, position, space before and between prints, cool-off, per printer. Left: speed, heat, Advanced.** **Added 2026-12-20 (owner).** Tuning UI: Paper panel (speed, heat, margins, space after, cool-off) and Advanced (data format, piece size, pause), greyed out where a driver has no `tunables` entry; saved per printer | `src/app/`, `index.html` | Auto = today's transcripts for every driver; FR + ES strings | S | medium | SC03h + M02X: one print with sliders moved |
| 2.11 | Detect and the model table (L3628) | `src/engine/detect.js`, `data/printers.json` | Name → driver identical for every row | S | medium | connect each owned printer; check "Detected:" |
| 2.12 | Engine on by default: a week in beta, then stable; delete the old printer code; lint: no Bluetooth outside `transport/`, no page access in `engine/` | `legacy/` shrinks | Ratchet drops; lint green | S + O | high | full `TESTING.md`, all 4 printers, before the tag |
| 2.13 | **Built 2026-12-31 (Claude): opens in the simulator; no print yet, so not done.** First card now (ROADMAP stage 1). iPhone print test: Capacitor shell with today's app, our own small Swift plugin (`@capacitor-community/bluetooth-le` 9.0.0 says "sent" without waiting for `canSendWriteWithoutResponse`), and a native twin of `createLegacyBT()`, because the old drivers expect browser objects | `apps/ios/`, `src/engine/transport/capacitor.js` | Test card on M02X + C9 from Xcode, log saved | S, on your Mac | medium | yes |

### Later phases

Costs are **guesses** at published API prices; on a subscription, read the task counts instead.

| Phase | One line | Tasks | AI cost |
|---|---|---|---|
| P3 Recipe and mods (ROADMAP stage 5) | Recipe store, mod host, mods moved 3–4 at a time, on-demand loading, `shelf.json`; new mods resume once the host exists | ~18 | 150–350 $ |
| P4 Data foundation (stage 3) | New database (migrations, policy tests incl. `profiles_guard` tier reset, post status; guard trigger on `cmods update own`: authors edit only title/description/json); Library with the Roll on the device; backup switch; export and delete tests | ~12 | 60–150 $ |
| P5 Dissolve legacy (stage 6) | Shell, Community screens and safe HTML into `src/`; delete `legacy/` | ~15 | 120–300 $ |
| P6 iPhone (stages 1–3) | Today's app in the shell first; Apple review pack; Community in 1.1 | ~12 | 100–300 $ + Apple 99 $/yr |
| P7 Android, Pro (stage 7) | Same shell; purchases | ~8 | 60–200 $ |

