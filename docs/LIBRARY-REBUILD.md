# One library: the Roll and the cloud, rebuilt

**Direction agreed by the owner 2026-12-23 (answers in §9). Step 0 in progress, the rest not built.** Replaces part 2 and part 3 of `ROLL-CLOUD-FIX.md`. Fits the `Library` contract in `ARCHITECTURE-REVIEW.md` §2.

## 1. Lessons kept from the old way
| What went wrong | Seen in the data on 2026-12-23 | Rule from now on |
|---|---|---|
| The phone decided whether a picture was already uploaded | 632 entries in one account, 205 different ones | The **server** decides. One id = one picture, refused twice by the database |
| A picture was 3 loose files, a list was a list of files | Settings files shown as broken tiles | A picture is one **row**; files belong to it |
| Order = upload order | Old pictures on top after each re-upload | Order = **when the picture was made**, stored in the row |
| Four views, four different lists | Roll, ⤢ All, My cloud, Community → YOU | **One list, one screen**, opened from everywhere |
| "Load" put the already dotted picture through the filter again | Ugly, tiny, original lost | A saved print is opened **as a print** and never filtered again |
| An old open tab kept uploading doubles | 151 files between 21:11 and 21:29, only 6 of them from V1.9.5 | The server refuses an app that is too old |

## 2. What a picture is
| Part | What | Size | Who |
|---|---|---|---|
| **Print** | The exact dots that go to the printer, never recompressed | 10–40 KB | everyone |
| **Small view** | For the grid | about 8 KB | everyone |
| **Settings** | Look, crop, frame, mod, paper, printer width | 5 KB | everyone |
| **Original** | To change the picture again | SD 1,024 px about 100 KB; HD whole photo 1–4 MB | question 1 |

## 3. Saving, one road only
1. The picture is made. It gets an id and its date **once**.
2. It is written on the phone. Now it is in the Roll: safe, also offline.
3. If backup is on, it waits in a line, kept on the phone too.
4. The app asks the server: "picture <id>, these files, these sizes". The server checks the person, the space and the id, and makes a row "uploading". Known id: it answers "already have it".
5. The files go up. Missing ones only, after a cut.
6. The app says "done". The server checks that every file is really there with the right size, then marks it "saved". Only now the app shows ☁✓.
7. "Uploading" for more than 24 h: removed by the server.

Nothing else can write to the cloud. Print, Save, Import, mods and Community all use this road.

## 4. Opening
- **Open** shows the print exactly as it was: same dots, no filter, filter controls resting. Print sends the same dots.
- **Change it** appears when the original is there: brings back the photo with its settings. The app draws it and compares with the saved print; if a newer version draws it differently it says so, and the print is kept.
- **Use in…** sends the original (or the print) to the main picture or into the open mod. Its result is a new picture.
- A picture made for another paper width prints at its own width, centred, never stretched.

## 5. One screen for Roll, My cloud and Community → YOU
Newest first, by day. Filters: date, mod / tag, on this phone, in the cloud, shared, starred, prints / photos / videos. Search. Select several. The same tile everywhere: open, print, share, star, delete. YOU keeps only what is public: profile, gallery, posts.

Delete = one question, "Delete from phone and cloud?", then **Trash for 30 days**. "Free space on this phone" is a separate action and never touches the cloud.

## 6. Safety
| Risk | Guard |
|---|---|
| Someone else's pictures | Private storage; every row and file checked against the signed-in person **on the server**; links that expire after an hour |
| Doubles | Unique id per person in the database, plus a fingerprint of the files |
| Filling the storage | Space, number per day, file size and type checked on the server, not in the app |
| Files without a row | Storage accepts only names that were announced in step 4 |
| A picture file carrying code | Settings are read against a fixed list of names and ranges; text is never put in the page as code |
| Stolen password | Refuse known leaked passwords (switch in Supabase, off today); "sign out everywhere" |
| A bug that deletes | The app cannot erase for good; only the 30-day clean-up on the server can |
| Changes nobody can follow | Database changes only as files in the repo, with a test that a second user and a signed-out visitor get nothing |
| Losing everything | Export of the whole library as files. Automatic backups need the paid Supabase plan |

## 7. The three blocks
1. **Picture**, always on top. 2. **Middle**: the list of mods, or one open mod. 3. **Roll**, a thin bar at the bottom.
- An open mod **stays** in the middle, with its own scroll and a small ✕ at its top left that never scrolls away. ✕ closes it and brings the mod list back where it was; the mod stays ON (a dot shows it).
- Tap the Roll bar: it opens to about a third. The three blocks then share the screen, about 30 / 40 / 30. Tap a picture: "To main picture" / "To <open mod>".
- Phone upright and computer: same order. Phone on its side: picture left, the rest right.

## 8. Order of work
| Step | What | Undo |
|---|---|---|
| 0 | Stop the source: V1.9.5 live; server refuses file names of older versions | one line |
| 1 | Picture rows are made from the files there today: one row per different picture, date = the **earliest** copy. Nothing deleted yet, the view is clean and in order | drop the table |
| 2 | Doubles: list shown, owner says yes, files moved out, erased after 30 days | 30 days |
| 3 | `src/library/` new: phone store, line, server calls, with tests on two fake phones and a real local database | old code still there |
| 4 | The one screen; opening as a print | |
| 5 | The three blocks | |
| 6 | Old Roll, My cloud and YOU code deleted | git |

**Easy to fix:** four small files (phone store, line, server, screen); each picture says its own state in plain words; one "Check my library" button compares phone, rows and files and repairs what is safe. Stage 3 moves the same tables to the new Montréal database.

**State, 2026-12-23 evening**
- **Step 0 done:** V1.9.5 is live (pull request 48). The server accepts only fixed-id names (`docs/supabase/v195_cloud_names.sql`). Not yet seen: an older open tab being refused.
- **Dates saved:** the earliest date of all 179 pictures that stay is in `cloud_first_seen`, for the new picture rows.
- **Step 2 done 2026-12-23, 23:25 (owner: "yes"):** 453 doubles (1,359 files, 40.9 MB) of the owner's account moved from `cloud` to the private bucket `cloud_trash`, sizes checked, none failed. 179 pictures stay (28 of them incomplete, untouched); no two complete ones share photo + print or photo + settings. The other account was not touched (25 doubles there, that person's yes needed).
- **To bring files back:** `cloud_cleanup` lists every moved file and the copy that was kept; the names are the same in both buckets.
- **To do from 2027-01-22:** empty `cloud_trash`, drop `cloud_cleanup`. Not scheduled: ask the owner first.
- **Closed up 2026-12-23, 23:50:** `pg_net` and the table `cloud_cleanup_key` are gone (checked), the `service_role` right on `cloud_cleanup` is revoked. The function `cloud-cleanup` answers "switched off" and can be deleted in the dashboard.
- **Expected side effect:** Roll pictures that pointed to a removed copy show 📱 instead of ☁✓ until step 3.
- **Step 5 built first (owner: "yes", 2026-12-23), V1.9.6:** `src/app/blocks.js`, `src/app/undo.js`, `tests/t33.js`, `tests/t34.js`. Second round after the owner's first look (2026-12-24, `DECISIONS.md`). Checked in Chromium at 1290×900, 390×844, 375×600 and 844×390, all 32 mods on a phone, 25 themes, the tour. Not yet seen on a real iPhone or in Bluefy. The Roll bar still shows the old Roll until step 4.
- **Step 4, a first version, V1.10.0 (2026-12-25):** one list on the storage of today, `src/library/roll.js`, `tests/roll_cloud.py`. Delete is at once, no 30-day Trash yet.
- **2026-12-30 (owner):** Roll = cloud, one place, no phone / cloud choice any more (replaces the 📱/☁ marks and filters of §5). Trash built (table `library_trash`).
- **2026-12-30:** YOU keeps only what is public, the old My cloud page is deleted (part of step 6), refresh and deletion repaired: `BUGS-FIXES-LOG.md`, `tests/cloud_life.py`. No new doubles on the server since V1.9.5 (checked by content).
- **2026-12-30, V1.12.0:** picture rows (step 1) = `library_meta`, photos and prints apart; the page = `src/library/page.js`, the list and actions = `roll.js`, sending = `sync.js`. Older pictures keep their form (own photo next to the print); the photo shows under Raw too.
- **Steps 3 and 6:** partly built.

## 9. The owner's answers, 2026-12-23
1. Free account: print + small original (SD). HD accounts keep the full photo.
2. Backup by itself when signed in, asked once, with an off switch.
3. Doubles of the owner's account: delete now. Same photo + same print, or same photo + same settings. Other accounts: only with that person's yes.
4. V1.9.5 goes live now, and older versions can no longer upload.
