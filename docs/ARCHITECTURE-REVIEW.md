# FOTITAS architecture review and implementation plan

Written 2026-12-17 by Claude Fable (chief-architect session), from `main` at `a0dc7af` (V1.9.1). Status: **proposal; the five owner decisions in §11 were approved 2026-12-17.** Nothing here is built. No existing file was changed.

**Evidence.** `UPGRADE-PLAN` and `CRITICAL-REVIEW` are now in `docs/archive/` (moved 2026-12-17). `L1234` = line of `index.html` at `a0dc7af`. `CODE-MAP` = `docs/CODE-MAP.md`. Anything not cited is marked **guess**. I read 31 KB of `index.html`; "not read" marks what I did not see.

**Owner answers this is built on (2026-12-17):** friends' link updates only on "release", a build step is allowed · the Roll lives on the device first, cloud backup is a switch that starts off · the first iPhone release includes accounts and Community · first-screen mods are chosen later · about 3 test accounts, a clean database rebuild is fine · no human developer for now.

## 0. Five findings everything else follows from

1. **Printer drivers do not go through the transport layer.** `BT` exists (L3469–3480), but the M02X driver writes straight to the browser's Bluetooth object (L8260–8271). So do the hex box (L4060–4061), panic stop (L9274) and the printer wizard (L14164). `BT.write` itself takes a browser object (L3474–3477). `IOS-PATH.md` §1 says "only that object needs a second backend": not true yet.
2. **Heat safety is copied into each driver and tied to the screen.** M02X: L8318–8337. Cat/C9: L8198–8199. The heat model reads its settings from page controls (L3687–3688) and writes its messages into the page (L3797–3799). A new driver can skip the check and nothing notices.
3. **The printer says "TOO HOT" and the app only logs it** (L8275–8279: "Logged only: nothing acts on them"). The check that blocks a command reported to brick an M02X exists only in the manual hex box (L4054–4055).
4. **One shared "current picture" is rewritten from at least 42 places** (`let src`, L4104; a search for `src = {` finds 42 lines, L5225 to L16283). The returning bugs come from here (§9, rows 1–3).
5. **One mod lives in nine places.** Funny Mirror: card L2979, dot L4119, store entry L9394, ON test L9532, OFF L9550 and L9555, help L9786, jump map L10872, picture code L12485, reset L15259. Its picture code also reads a page control (L12487).

## 1. Verdict on `docs/UPGRADE-PLAN.md`

| Phase | Verdict | Reason |
|---|---|---|
| 0 Prepare | **Keep** (done) | CODE-MAP is useful; it should also list names declared twice. |
| 1 Safety net | **Keep, strengthen** | Snapshots must record every write, its size and every pause, not only the joined bytes: chunking and pacing are safety behaviour (L8262–8270). Add frozen data files and a release rail. |
| 2 Easy pieces out | **Keep, fold into Phase 1** | Sizes are real (CODE-MAP: 299 KB translations, 153 KB CSS). Translations become a data script, not a fetched file, so start-up order does not change. |
| 3 Split by job by moving text | **Change** | Three failures below. |
| 4 "Real modules" in one week | **Drop as a phase** | It is the main work. Do it seam by seam, contract first. |
| 5 Data, in parallel | **Change** | Rebuild the database cleanly. It becomes blocking, because Community ships in the first iPhone release. Roll-on-device moves up. |
| 6 iPhone after everything | **Change** | The iPhone spike needs only the print engine (decision D1). |
| §5 Roles | **Keep, tighten** | Review by folder touched; task cards replace most planner sessions. |
| §6 Risks | **Incomplete** | Missing: findings 1–4, shared browser storage between beta and stable, the owner as the only test bench. |

**What would make it fail:**

- **"The text is moved, not rewritten, so behaviour cannot change" is false inside a block.** In one script a function may be used above the line where it is written. Cut that script in two and the first half runs before the second exists. Cutting is only safe at today's block boundaries.
- **Sorting code by job changes its order, and order decides which copy wins.** CODE-MAP lists the same name in several blocks (`heartPath` in main and `dec9b`, `shapePath` in `betaScript` and `dec9b`, `fileToCanvas` in `betaScript` and `blendScript`). Which copy is live after a re-sort is a **guess** until task 1.6 reports it.
- **Files are not modules.** After Phase 3 an agent fixing a driver must still know every shared name. Cost drops; the bugs stay.
- **The timeline.** Five weeks for everything, with "print test after each printer slice" and "max one test session per week" in the same document. My estimate for my Phases 1–2 alone: 6 to 7 weeks at 5 owner-hours a week.

## 2. Target architecture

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

// ── Picture pipeline 🔒 (the data shape now, the code in P4)   MAKE → TRANSFORM (0–3) → SHAPE (0–1) → DEVELOP → Print
type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type AssetRef = string;                                       // sha-256 of the file's bytes
interface Step { mod: string; v: number; params: { [k: string]: Json }; assets?: AssetRef[] }
interface Recipe { v: 1; make: Step | null; transforms: Step[]; shape: Step | null;
  develop: { look: string; params: { [k: string]: Json } }; paper: { id: string; widthPx: number } }
// render(recipe, files, target) → Promise<{ preview: CanvasLike; mono: Mono }>

// ── Mod plug-in (shape now, host in P4)
type CanvasLike = HTMLCanvasElement | OffscreenCanvas;
interface ModDef<P> { id: string; v: number; stage: 'make' | 'transform' | 'shape' | 'experience' | 'root';
  beta?: boolean; needsInput?: boolean; defaults: P;
  render(input: CanvasLike | null, params: P, env: ModEnv): CanvasLike | Promise<CanvasLike>;   // PURE
  ui?(host: ModHost<P>): { unmount(): void };                 // builds its controls, calls host.set()
  migrate?(old: unknown, fromV: number): P }
interface ModEnv { canvas(w: number, h: number): CanvasLike; ctx(c: CanvasLike): CanvasRenderingContext2D;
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

// ── Cloud (shape now, built in P3)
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
  id: 'mirror', v: 1, stage: 'transform',
  defaults: { mode: 'bighead', amount: 60, pos: 50, posX: 50, zoom: 100 },   // TODO: today's real defaults
  render(input, p, env) {
    if (!input) throw new Error('mirror needs a picture');
    const W = Math.min(640, input.width), H = Math.max(2, Math.round(W * input.height / input.width));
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

## 4. Plain JS + `@ts-check` or Vite + TypeScript?

These are separate choices. Treating them as one is what made the decision feel big.

| Choice | Answer | Why |
|---|---|---|
| Build tool (Vite) | **Now**, task 2.1 | The iPhone app needs it; file names carry a fingerprint so old and new files never mix; mods can load on demand. |
| Type checking | **Now**, strict in `src/engine` and `src/contracts` | Contracts in one `.d.ts` file; code stays `.js` with `// @ts-check`; CI runs the checker. |
| TypeScript file format | **By signal, folder by folder** | Moved code must stay comparable with the old code line for line, so it stays `.js`. |
| React | **Not planned** | Rewriting 168 KB of screens (`UPGRADE-PLAN` §1) is the likeliest way to stall. No contract depends on a screen library, so the door stays open. |

**Signals to convert a folder to `.ts`** (any one):

1. Two merged bugs in three months that the reviewer tags "types would have caught this".
2. Three or more "ignore this type error" comments in the folder, or type comments above 15 % of a file.
3. A human maintainer is about to join: convert `engine`, `library`, `cloud` first.
4. Brand-new code with many data shapes (the backup ops): write it in `.ts` from day one.

**Switching without a rewrite:** the folder no longer touches `legacy/` and passes the strict check; rename the files, delete type comments the checker no longer needs, fix what it reports. One folder per pull request, transcripts identical. Vite and the tests accept both formats side by side.

**Signal for a screen library:** a human front-end developer joins **and** a screen is being built new. Never as a migration.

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

## 7. Repo and AI organisation

**Docs: from 30+ files, about 700 KB (`UPGRADE-PLAN` §1), to:**

| Keep | Cap | Replaces |
|---|---|---|
| `START.md` | 4 KB | the start-up reading list |
| `AGENTS.md`, rules only | 5 KB | today's 12.8 KB |
| `docs/ARCHITECTURE.md` (this review once approved; §3 moves to the folder READMEs, §10 to the backlog) | 30 KB | TECHNICAL-ARCHITECTURE, UPGRADE-PLAN, STORE-PORT, IOS-PATH §5 |
| `docs/BACKLOG.md` | 10 KB | ROADMAP "NOW", the phase lists |
| `docs/PRINTERS.md` | 8 KB | the STATUS table; the only source of "works with" |
| `docs/DECISIONS.md` + an "in force" table on top | 3 KB table | the log stays below, not read by default |
| `docs/TESTING.md`, `LEGAL.md`, `IOS-PATH.md` (owner steps) | as is | |
| `src/*/README.md` | 3 KB each | APP-REFERENCE, MODS.md, PRINTER-PROTOCOLS |

**Archive** (`docs/archive/`, never read by default): STATUS history, CHANGELOG beyond 5 versions, CRITICAL-REVIEW, ROADMAP ideas, market and business docs. **Delete:** `docs/i18n/` mirrors once `i18n/` is the source; `versions/` after tagging (**guess:** full copies of the app that every search hits). **Project mirrors:** you call them old, and the Project description still lists the removed `/multi/` link; replace all 13 with one note: "the repo is the truth, read `START.md`".

**`START.md`:** what FOTITAS is (3 lines) · six hard rules (never push to `main`; no transcript change without a print record; heat and Stop; honest claims; FR/ES; no new services) · a table "your task touches X → read Y" · commands (`npm test -- <folder>`, `npm run check`, `scripts/fn.sh <name>` prints one legacy function) · where the backlog is.

**Agent files, exact changes:**

- `builder.md`: delete both `multi/index.html` lines. "Read `AGENTS.md` and the plan" → "Read `START.md`, your task in `docs/BACKLOG.md`, the README of the folder you touch". "No new dependencies, frameworks, build steps" → "Nothing new in `package.json` unless the task says so". Add: "Touch only the files your task lists; need another → stop and hand back." "A transcript changed → stop and hand back." "New code goes in `src/`; `legacy/` may only lose lines."
- `reviewer.md`: trigger becomes "any pull request touching `src/engine/`, `src/contracts/`, `src/library/`, `src/cloud/`, `supabase/` or `tests/transcripts/`". Add as check 0: "A transcript or a contract changed: where is the print record or the ARCHITECTURE update?" Delete "`multi/` drift".
- `chores.md`: delete `multi/`. Add: "Mechanical moves are allowed when the task supplies a script proving the moved text is identical."

**Who does what:** Sonnet builder for every task in §10. Haiku for moves, tags, doc trims. Opus reviewer on the folders above only. Opus planner only when a request has no written "done when". Fable: a review like this one, rarely.

**Rules that keep sessions cheap:**

1. A task card names its files and functions; the builder never searches the whole repo.
2. One task, one pull request, at most 400 changed lines apart from pure moves.
3. CI runs the full suite; agents run their folder's tests.
4. A search-ignore file skips `vendor/`, `docs/archive/`, `dist/`.
5. Translations one key per line (today one line is 299 KB, L15205).
6. Docs per task: tick the backlog; update a folder README only if its contract changed. The changelog is written from pull-request titles at release.

## 8. Vision

**What it is.** The creative camera for the tiny thermal printer you already own. Not a printer utility: a toy for making paper things you hand to someone.

**For whom.** People who bought a 20–40 $ printer and got bored of its app. Zine, journal and sticker makers. Hosts who want a booth strip in every hand (your Montréal events are the test bed: `BUSINESS-ROADMAP` mirror, "Dogfood Event mode").

**Cut or hide.** First screen: Photo → Look → Print, plus a shelf of at most six mods. The rest lives in the Mod Store by family, BETA in the Lab. The shelf is a data file, so you can change your mind after testing without paying for code. Protocol tools sit behind Printer doctor. Community appears after a first successful print. Labels, barcodes and receipts stay but are not featured: that is the vendors' ground (`COMPETITORS` mirror §4, point 4).

**Three things people will love and repeat:**

1. **"It just printed."** A first print inside a minute, and a "works with" list that never lies, each model shown with its real logo print.
2. **Paper worth keeping:** booth strips, long murals, stickers. The object is the advert.
3. **"My printer works because I helped."** The wizard, the challenges and a name on the "works with" page turn users into the people who grow it.

## 9. Ten ways this crumbles in 12 months, and the guard

"Bug log" = `docs/BUGS-FIXES-LOG.md`.

| # | How it breaks | Evidence | Guard |
|---|---|---|---|
| 1 | Mods bring old pictures and settings back | Bug log: "Reset (and start-up) switched Funny Mirror and Optical back on", "Mods / filters back after signing in", "Arrow sticker on every start-up", "closing a maker mod could bring back an older photo"; finding 4 | The recipe is the only truth; the mod host owns ON / OFF / Reset |
| 2 | Two things with one name | Bug log: "duplicate ID `btnCloudBack`", "duplicate ID `tabBoothCard`"; CODE-MAP duplicates | Modules; ids prefixed by mod; CI fails on duplicate ids |
| 3 | One start-up failure kills its neighbours | Bug log: "Font buttons … were dead since stage A" (`wire()` threw), "BETA generator cards would not open" | Each mod mounts on open, inside its own error fence; "every card opens" test |
| 4 | A driver change weakens safety unnoticed | Findings 1–3; bug log: "M110 Optical > 15 cm", "M110 Intensity did nothing" | Guard, per-driver limits, transcripts, conformance test |
| 5 | Claims outrun proof | 2 printers owner-verified, about 90 listed (`CRITICAL-REVIEW` §1) | `evidence` per driver; every "works with" text generated from `PRINTERS.md` |
| 6 | Someone loses their work | Roll not kept on the device (`UPGRADE-PLAN` Phase 5.3); 4 separate databases (L9593, L10330, L13421, L15409) and 48 `localStorage` key names (search count), none versioned; bug log: "Custom kits … erased everything" | Library with a schema number, migrations, frozen V1.9.1 files, per-channel names, automatic export before a migration |
| 7 | The database drifts, or a policy is too wide | §5 | Migrations only; policy tests in CI; clean rebuild |
| 8 | Community outgrows one admin | Hidden picture public by link (`ROADMAP`); filter and limits in the app only | Post status, approve-first while small, server limits, private bucket |
| 9 | The code swells again | 3.5× in ten days; blocks named by date (CODE-MAP) | "Legacy only shrinks"; file budgets in `src/`; mods load on demand |
| 10 | The platform moves under us | Three `display: contents` bugs (bug log); stale cached builds (`TESTING.md` §0); an iPhone can suspend the app in mid-print | WebKit test run; fingerprinted file names; `guard.onSuspend()`; versions pinned, updated once a quarter |

## 10. Implementation backlog

**Final plan:** P1 safety net and release rail → P2 print engine → P3 data foundation → P4 recipe and mods → P5 dissolve legacy → P6 iPhone → P7 Android and Pro.

**S** = Sonnet builder · **H** = Haiku chores · **O** = Opus reviewer after the builder · Print = you must print.

### Phase 1: safety net and release rail (no behaviour change, about 2 weeks)

| # | Goal | Files | Done when | Model | Risk | Print |
|---|---|---|---|---|---|---|
| 1.1 | CI runs the whole suite on every pull request; `main` protected | `.github/workflows/check.yml` | A demo pull request with a broken test cannot merge. `e2e_v140.py` (stops at Community, bug log) fixed or removed | S | low | no |
| 1.2 | Transcript recorder on today's code: M02X, C9, M110, B1 | `tests/transcript/`, `tests/transcripts/` | `npm run test:transcripts` passes twice with identical files; changing one byte of `m02xHeader` (L8244) fails it | S + O | low | no |
| 1.3 | Transcripts for every other driver in `REG` (L8462) | same | Test card + photo transcript per driver | S | low | no |
| 1.4 | Freeze real V1.9.1 data | `tests/fixtures/v191/` | 3 Roll exports, 2 DIY mods, 1 settings dump (you export, 5 min); import → export gives the same content | S | low | no |
| 1.5 | Release rail: stable (tag), beta (`main`), preview (per pull request); tag `v1.9.1` | `.github/workflows/deploy.yml` | Three addresses, three builds; a merge to `main` leaves stable unchanged; channel in the first log line | S | medium: live link | 5 min on stable |
| 1.6 | Report names declared in more than one block, and cross-block writes | `scripts/dup-globals.mjs`, `docs/generated/GLOBALS.md` | Report committed; CI fails on a new duplicate | S | low | no |
| 1.7 | **Done 2026-12-18 (PR #17, merged by the owner; owner reports Bluefy + M02X + C9 OK, no log).** Cut at today's block boundaries only: CSS → `css/app.css`; translations → `i18n/data.js`, one key per line; each script block → `legacy/NN-name.js`, same order, `?v=` on each | `index.html`, `legacy/`, `css/`, `i18n/`, `scripts/verify-split.mjs` | Verify script: script text identical to `v1.9.1`, translations equal; tests and transcripts green; no console error | S writes the script, H cuts | medium | 10 min in Bluefy: loads, French, test card on M02X + C9 |
| 1.8 | Ratchets in CI | `scripts/budget.json` | Fails when `legacy/` grows, raw `innerHTML` passes 159 lines, direct Bluetooth writes pass today's 4 places, or an id repeats | S | low | no |
| 1.9 | Docs diet, `START.md`, slim `AGENTS.md`, agent files (§7), search-ignore, `versions/` → tags | docs, `.claude/agents/` | `START.md` + `AGENTS.md` ≤ 10 KB; a repo search skips the archive | H; S for the two texts | low | no |

### Phase 2: print engine (about 4–5 weeks)

| # | Goal | Files | Done when | Model | Risk | Print |
|---|---|---|---|---|---|---|
| 2.1 | Vite, Vitest, type check; contracts file from §2 | `package.json`, `vite.config.js`, `src/contracts/index.d.ts` | Built site has `legacy/` byte-identical; three addresses still work; `npm run check` green | S | medium | 5-min smoke |
| 2.2 | Fake transport, shared transcript format, conformance helper | `src/engine/transport/fake.js`, `tests/driver-conformance.js` | Helper passes on a dummy driver | S | low | no |
| 2.3 | Web Bluetooth backend with a one-at-a-time write queue; legacy `BT` (L3469) hands over to it | `src/engine/transport/web.js`, `legacy/` (BT only) | Transcripts unchanged | S + O | medium | M02X + C9: test card, photo |
| 2.4 | Guard: heat model moved unchanged (L3683–3694, L3793–3802), settings passed in, events instead of page writes, command check, abort | `src/engine/guard.js` | On a fake clock, a scripted print gives the same waits as the old functions; no page access | S + O | high: safety | not wired yet |
| 2.5 | M02X driver (§3a) behind a "New print engine" switch in Advanced & Debug, off by default | `src/engine/drivers/m02x.js`, `src/app/bridge.js`, `doPrint` (L8989) | Every fixture: new transcript = old; conformance green | S + O | high | M02X: full `TESTING.md` §1, switch on |
| 2.6 | C9 / MXW01 driver (`catDriver`, L8180) | `src/engine/drivers/mxw01.js` | same | S + O | high | C9: same |
| 2.7 | Stop goes through the guard, replacing the direct write in `panicStop` (L9268–9274) | `guard.js`, bridge | After Stop, nothing is written but the driver's stop bytes | S + O | high | Stop in mid-print, M02X + C9 |
| 2.8 | Endless prints as `PrintJob.bands` (`printOpticContinuous`, `makeSink`: CODE-MAP main) | drivers, bridge | Streamed-strip transcript = old | S + O | medium | one long Optical strip, M02X |
| 2.9 | M110 and Niimbot drivers | `drivers/m110.js`, `drivers/niimbot.js` | Transcripts equal; conformance green | S + O | medium | M110 label + roll; B1 label |
| 2.10 | Remaining drivers, 2–3 pull requests | `drivers/*` | Transcripts equal; `evidence` unchanged | S | low | none possible |
| 2.11 | Detect and the model table (L3628) | `src/engine/detect.js`, `data/printers.json` | Name → driver identical for every row | S | medium | connect each owned printer; check "Detected:" |
| 2.12 | Engine on by default: a week in beta, then stable; delete the old printer code; lint: no Bluetooth outside `transport/`, no page access in `engine/` | `legacy/` shrinks | Ratchet drops; lint green | S + O | high | full `TESTING.md`, all 4 printers, before the tag |
| 2.13 | iPhone spike (if D1 = yes): Capacitor shell + native transport | `apps/ios/`, `src/engine/transport/capacitor.js` | Test card on M02X + C9 from Xcode, log saved | S, on your Mac | medium | yes |

### Later phases

Costs are **guesses** at published API prices; on a subscription, read the task counts instead.

| Phase | One line | Tasks | AI cost |
|---|---|---|---|
| P3 Data foundation | New database (migrations, policy tests, post status); Library with the Roll on the device; backup switch; export and delete tests | ~12 | 60–150 $ |
| P4 Recipe and mods | Recipe store, mod host, mods moved 3–4 at a time, on-demand loading, `shelf.json`; new mods resume once the host exists | ~18 | 150–350 $ |
| P5 Dissolve legacy | Shell, Community screens and safe HTML into `src/`; delete `legacy/` | ~15 | 120–300 $ |
| P6 iPhone | IOS-PATH I1–I4 on the engine; Apple review pack with Community | ~12 | 100–300 $ + Apple 99 $/yr |
| P7 Android, Pro | Same shell; purchases | ~8 | 60–200 $ |

## 11. Owner decisions

**All five approved by the owner on 2026-12-17 ("Yes to all").** They go into `docs/DECISIONS.md` when the docs are rewritten after approval of this review.

| # | Decision | Owner answer | Trade-off |
|---|---|---|---|
| D1 | Run the iPhone spike (2.13) right after the print engine, not after the whole tidy | **Yes (approved)** | One or two sessions early; Bluetooth surprises surface while the contract is cheap to change |
| D2 | When the printer itself reports "too hot", always pause, even with Heat-safe off | **Yes (approved)** | A long print may pause where today it does not; one M02X print test |
| D3 | Community is "approve first" while small; deleting an account removes that person's posts unless they choose to keep them | **Yes (approved)** | You approve each post for now; reverses "posts stay" (2026-12-14, 12-17) |
| D4 | New database in the Canada (Montréal) region, and buy the web address now | **Yes (approved)** | About 15 $ a year; changing address later strands every picture saved in a browser |
| D5 | Roll items never change (editing makes a copy); new mods stay paused until the mod host exists (during P4) | **Yes (approved)** | The mod pause runs about two months longer than the current plan implies |

## 12. Check by Claude Opus before merge (2026-12-17)

Every citation below was re-read in `index.html` at `a0dc7af` and in `docs/supabase/*.sql`. Line numbers in this review are right to within 2 lines.

**Confirmed:** findings 1–3 (`m02xWrite` L8262, hex box L4054–4061, `panicStop` L9268–9275, wizard L14164, "Logged only" L8275), finding 4 (42 lines with `src = {`), §9 row 6 (48 `localStorage` key names, 4 databases: `fotita`, `fotita-community`, `fotitasFonts`, `fotitasVideos`), `versions/` (30 full copies, 25 MB), `cmods update own` (no guard on `votes` / `hidden` on update: **real gap**).

**Corrections, applied to the plan:**

1. **§5 tier: not a gap.** The `profiles_guard` trigger (schema.sql L122–130) already resets `tier` unless the caller is an admin. Keep a policy test for it in P3; no fix needed.
2. **§10 task 1.5 + §2 "per-channel names": stable and beta must be different web origins.** On one origin (`baobab-caboy.github.io`) they share all 48 `localStorage` keys and the 4 databases, and the legacy code cannot be renamed per channel until P3. A beta test could rewrite the owner's and friends' real Roll and settings. Fix: **stable on the new domain (D4)**, beta and previews on `github.io` / preview hosts. Moving stable to the domain strands today's on-device data once: before the switch, the owner exports the Roll (`.fotitas`) and re-imports it (3 test accounts, D5 rebuild anyway). Task 1.5 now includes the domain and that export step.
3. **§10 task 1.7 translations:** `I18N` reads `#i18nData` with `JSON.parse(...textContent)` (L15212). Moving it to `i18n/data.js` changes that one line; `verify-split.mjs` must allow exactly this change and nothing else.
4. **`cmods update own` (gap above):** add a guard trigger (only `title`, `description`, `json` editable by the author; `votes`, `downloads`, `reports`, `hidden` server-only) in P3 task 1, or earlier as a one-line fix if Community mods get real users before P3.

## 13. Changes approved by the owner (2026-12-17, evening)

1. **Order: mods before the database.** New order: P1 safety net → P2 print engine → **P3 recipe and mods** → **P4 data foundation** → P5 dissolve legacy → P6 iPhone → P7 Android and Pro. (The iPhone release needs both, so nothing waits longer.) Where this document says "P4" for the mod host, read P3, and the reverse.
2. **Task 1.7 (cut the file at block boundaries) is next**, before 1.2. Its own check (`verify-split.mjs`: script text identical to before) does not need the printer transcripts. Honest size: the main block alone is 632 KB of ~1.5 MB of code (CODE-MAP), so 1.7 makes most work cheaper but not work in the main block.
3. **One driver per protocol family, not per model.** A driver holds the bytes of a family (e.g. `m110` for M110 / M120 / M220 / M221). Everything that differs between models (head width, dpi, max block rows, darkness, paper modes, quirks) lives in one model table (`data/printers.json`) that the driver reads. A fix in the driver reaches every model of the family; a model-specific value is one row. Evidence the split is needed: the printer list gives the M220 576 dots (L3516) while the `m110` driver is fixed at 384 (L8603) (**guess** that this is why the M220 misbehaved; check with a log). Task 2.9 adds a conformance test per model row, not only per driver.
4. **"Old code may only shrink" gets a tolerance:** a pull request may add up to 30 lines to old code for an urgent fix; the ratchet blocks larger growth.
5. **Stable link move** (from §12 correction 2) becomes its own task in P1, after 1.5: buy the domain (D4), one-time export / import of each friend's Roll and settings, with a note in the app. Owner work: about 30 minutes plus telling friends.
6. **Calendar time is set by print tests, not AI work.** AI work for P1 is a few days. P2 needs about 6–8 owner print sessions; at two short sessions a week it takes about 3–4 weeks, at one a week about 6–7.
