# FOTITAS: how to test a build (owner procedure)

Every reply that ships a build ends with this procedure, filled in for that build (AGENTS.md). Takes 10–15 minutes.

## 0. Before you start
- Open the link the reply gives you, then **reload once** (test links can serve an older copy for a few minutes). The first log line must say the same build, for example "FOTITAS V1.7.9 BETA ready"; if not, reload again.
- Where to look: the lines just **under the image** (printer / label info in black, heat-guard pauses in red) and Advanced & Debug → log.
- Test builds: always a link pinned to the commit, `https://raw.githack.com/baobab-CABOY/FOTITAS-APP/<full commit hash>/index.html` (a branch link can serve an old cached copy for a long time, owner saw V1.7.8 instead of V1.7.9), live: `https://baobab-caboy.github.io/FOTITAS-APP/`). Check the version in the title (for example "V1.7.8 BETA").
- Close the printer's own app (most printers accept only one connection).
- Printer charged, paper loaded. Note the paper: **brand roll / sticker labels (size) / generic 58 mm roll**.
- In the app: Advanced & Debug → Clear log.

## 1. For each printer (one at a time)
1. **Connect.** Read the "Detected:" line. Is the model right? (If not: note what it says.)
2. **Test print** (the "F" test card). Did it print? Whole card? Straight? Dark / light?
3. **Your usual photo** (stage → Print). Same questions, plus: blank paper after it (how many cm)?
4. **Long print** (a Strip or Banner longer than 15 cm). Does it print the whole length? Any stops or pauses (where, how long)?
5. **Label printers only** (M110, Niimbot, D30): print on one label. Does it stay inside one label? Does the next print start on the next label?
6. **Copy log** and paste it in the chat, with one line per test: `OK` / `problem: …`.

## 2. What to write in the chat (copy this)
```
Build: V1.7.x (title)       Device: iPhone Bluefy / Mac Chrome
Printer: …     Paper: …
1 detect: OK / …
2 test card: OK / …
3 photo: OK / …   blank after: … cm
4 long print: OK / …
5 one label: OK / … (label size …)
+ the pasted log
```

## 2b. Software checks the agent runs (no printer)
- `cd tests && npm run test:transcripts`: printer transcripts (task 1.2). Every byte the test card and a fixed photo send through each of the 15 drivers must match `tests/transcripts/` (`ONLY=m02x,c9` runs some). A failure means what a printer receives changed: stop, it needs an owner print. Re-record (`TRANSCRIPTS=write`) only after that print.
- `cd tests && npm run test:engine`: new-engine conformance (task 2.2), fake transport, no app.
- `cd tests && npm test`: jsdom suite (t4…t24) through `tests/run-all.js`, which fails on any `FAIL` line (six old tests always exited 0). Known old failures go in `tests/known-failures.json` with a reason; it is empty today.
- GitHub CI (`.github/workflows/check.yml`) runs syntax + jsdom + `e2e_mods.py` on every push and pull request (task 1.1, 2026-12-17). Red = do not merge.
- `python3 tests/e2e_mods.py`: real headless Chrome; every mod open → OFF → reopen → slider → Reset (V1.8.4, see docs/MODS.md).
- These prove the code runs, not that a printer prints.

## 3. Rules the agent follows with your results
- A printer becomes "works" in `docs/STATUS.md` only with a real print + log + build number.
- "Printed but …" is recorded as a bug with the log, not as "works".
- Nothing is called fixed until you have printed it again on the next build.
