# Next update: Roll and cloud that can be trusted

Written 2026-12-23 after a deep dive (owner report: "sometimes images show up and sometimes they don't"). Real bugs, so allowed before 1.0. Web app only: iPhone 1.0 has no accounts. **Order of work stays in `ROADMAP.md`; this file says how.**
No printer, heat or driver code is touched. App code: the owner says "merge".

**Status 2026-12-23:** part 1 is built (V1.9.5, `src/library/sync.js`, `tests/t32.js`) and waits for the owner's test (§8) and "merge". Part 2 and the clean-up are not started.

## 1. In plain words

- The **Roll** lives in one browser, for one web address. Up to 30 pictures, large.
- The **cloud** belongs to the account. Per picture 3 small files: `.png` (print look), `.src.jpg/.webp` (photo, 1024 px), `.json` (settings).
- Signing in brings back settings only, never pictures.

**After this update:** no picture is lost, none is uploaded twice, and signing in anywhere shows all your pictures once.

## 2. What is wrong (V1.9.3)

| # | Bug | Where | Proof |
|---|---|---|---|
| 1 | The upload is not remembered on the phone, so every restart uploads again | `autoCloudRun` sets `it.cloud`, but `acctSyncRoll` skips items already in `ACCT.saved` | Reproduced in jsdom (`cloud: null` on disk after upload). Live: 567 cloud pictures, 386 exact doubles; 44 more doubles in 100 minutes |
| 2 | Signing in empties the Roll on screen; signed-out pictures are lost | `acctLoad`: `historyQueue.length = 0`; `cloudStart` keeps them only the first time on a device | Reproduced |
| 3 | Cloud full = a new picture is not saved **anywhere**, not even on the phone | `saveToHistory` wrapper in `11-v190.js` returns early | Read in code |
| 4 | "⤢ All" shows all 3 files as pictures: broken tiles and doubles; stops at 200 files (about 66 pictures). The Community YOU page makes the same list | `rollCloudList`; `08-dec9d.js` line 149 | Reproduced (Roll); YOU read in code |
| 5 | My cloud reads 1,000 files only; older pictures are hidden, space used is wrong | `cloudRender`, `rollUsage` | Live: 1,496 files on 2026-12-23 |
| 6 | Re-uploads use the small thumbnail as the print look | `autoCloudRun`: `job.preview` is missing after a restart | Read in code |
| 7 | Roll loading stops when memory is full, and damaged items are skipped silently | `acctLoad`: `break`, `catch(_){}` | Read in code |
| 8 | A picture saved while the Roll is being written can wait for the next change | `acctSyncRoll`: `if(ACCT.syncing) return` with no second run | Read in code |
| 9 | An upload that stops half-way leaves files behind and starts again under a new name | `cloudUploadCanvas`: name = `Date.now()` | Read in code |

## 3. Review of the first suggestion

| First idea | Problem found | Now |
|---|---|---|
| Remember each upload | A crash between upload and saving still makes a double | A fixed id per picture, saved **before** the upload, used as the file name |
| Show cloud pictures in the Roll | Deleting in the Roll keeps the cloud copy, so deleted pictures would come back | Delete asks: this phone, or everywhere |
| Keep signed-out pictures | On a shared phone they would go into someone else's account | Ask: "Add these N pictures to your account?" |
| Clean the doubles now | The live app makes them again | Clean **after** part 1 is live on every device used |
| All in one update | Too big, and the damage goes on meanwhile | Two small pull requests, then the clean-up |

## 4. Part 1: stop the damage (first pull request)

1. **Fixed id.** Each Roll item gets `cid` (random UUID) when made; an old item gets one when loaded. Write it to the phone before uploading.
2. **File name** = `<uid>/<cid><tags>.png | .src.* | .json`. Before uploading, check which of the 3 files exist and send only the missing ones. No overwrite: the server has no UPDATE rule for the `cloud` bucket, so "already exists" counts as success.
3. **Remember it.** After success, write `it.cloud` and `cid` to IndexedDB (item marked "changed", not only "new"). Run the save again if something changed meanwhile (bug 8).
4. **Adopt what is already there.** An old item without `cloud` first looks for its copy: same three file sizes, then compare the settings and photo **bytes**. Sizes alone are not enough (159 real pictures share only 148 size pairs). Found = link it, do not upload.
5. **Sharp look.** Without a preview, make the look from the recipe or keep the look file made at save time. Never upload the thumbnail as the look; if it cannot be made, wait.
6. **Signed-out pictures.** Keep them before `acctLoad`, then ask: Add to my account / Keep on this phone only. Closing the question loses nothing.
7. **Cloud full.** Always save on the phone; show "not in your cloud" on the picture.

Done when (new test, fake cloud + `fake-indexeddb`):
- [x] Save, upload, restart 3 times: 3 files in the cloud, not 12
- [x] Upload cut after file 1, then retry: 3 files, one name
- [x] Old item with an existing cloud copy: 0 uploads. Two items with equal sizes but other bytes: never linked together
- [x] 2 signed-out pictures, then sign in to a known account: both still there
- [x] Cloud full: the picture is in the Roll and still there after a restart
- [x] Old Rolls and `.fotitas` files load as before

## 5. Part 2: show everything, once (second pull request)

1. **One reader** `listCloud()` for Roll, My cloud and YOU: reads all pages, groups the 3 files into one picture. The three separate lists are deleted.
2. **Roll after sign-in:** phone pictures and cloud pictures together, by date. ☁ = in the cloud, downloaded when tapped (small version: say so). Images load as you scroll.
3. **Delete** asks: "From this phone" / "Everywhere". Remember "from this phone", so it does not come back as a cloud tile. Same choice in My cloud.
4. **Limits said out loud:** 30 pictures on the phone; older ones stay as ☁ tiles. An item is dropped from the phone only when its cloud copy is complete; otherwise warn first.
5. **Loading problems are shown:** "12 of 30 loaded, memory full: tap for more"; a damaged item gets a tile with its reason and is never deleted by itself.
6. A picture whose settings or photo file is missing still shows, marked "print look only".

Left over from the review of part 1, to do here:
- Phone storage full, then signing out: a picture that could not be saved is lost. Warn first, offer the export.
- A picture whose source or settings file is missing in the cloud: send the missing file again under the same name.
- A picture uploaded only once by an older version may get one last double (its photo was encoded differently the first time); the clean-up will not see it as identical.
- The auto-save lists the whole account once per sign-in: fine now, use the database at stage 3.

Done when:
- [ ] 1,600 fake files: every picture shows once, no broken tile, right space used
- [ ] Second browser, sign in: all pictures visible; tap one: photo and settings are back
- [ ] Delete "from this phone": gone here after a restart, still in the cloud. "Everywhere": all 3 files gone
- [ ] Picture 31: nothing without a full cloud copy disappears silently
- [ ] FR + ES for every new text (`t23`)

## 6. Part 3: clean up the doubles (owner said yes, 2026-12-23)

Only after part 1 is live **and** each device has been opened once with it. Beta and the GitHub link both count: an old tab keeps making doubles.

- **A double** = same account, byte-identical photo **and** byte-identical settings (`eTag` of `.src` and `.json`). Similar is not enough.
- **Keep** the copy with the sharpest look (largest `.png`), then the oldest. Point Roll items to the kept copy first.
- **Never delete** a picture with a missing file (22 today), or anything unsure: list those for the owner.
- **How:** a "Find doubles" button in My cloud, using the person's own sign-in. It shows the pictures and the number, then asks. Works for friends too, without an admin opening private pictures.
- **There is no undo.** Show the final list, get the owner's yes, delete in small groups, then check that every kept picture still opens.

Count on 2026-12-23, 18:55 (will change):

| Account | Pictures | Doubles to remove | Left |
|---|---|---|---|
| bapou | 567 | 386 | 181 (22 of them incomplete) |
| bambi | 50 | 25 | 25 (6 of them incomplete) |

bambi: only with that person's yes.

## 7. For the builder

- New code in `src/library/`; `legacy/` only gets small hooks. It has 11 bytes of room (`scripts/budget.json`), so remove the old lists in the same pull request.
- Keep `ACCT`, `historyQueue` and `loadRollItem` working: mods use them. IndexedDB `fotita` stays version 1 if possible; otherwise a migration and a test.
- Do not build the new database here. `cid` becomes the `RollItem.id` of `ARCHITECTURE-REVIEW.md` §2, so this work is kept at stage 3.
- `reviewer` before the owner is asked to merge (cloud and saved data).
- Open for stage 3, not now: the 2026-12-17 decision says backup starts **off**; today it is always on.

## 8. Test with the owner (once, when part 1 is ready)

1. Export the Roll at the GitHub link first.
2. Open the test link, sign in, take 2 pictures, wait for ☁✓.
3. Close and reopen 3 times. My cloud must show 2 new pictures, not more.
4. Sign out, take 1 picture, sign in: it must ask, and keep it.
