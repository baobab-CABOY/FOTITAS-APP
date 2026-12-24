# FOTITAS code map (generated 2026-12-24, `scripts/code-map.py`)

Read this instead of the code. Line numbers move; names do not. Find a name: `grep -n 'function NAME' legacy/*.js | cut -c1-200`.

`index.html` (markup only since task 1.7): 78 KB, 961 lines.

| File (load order) | id | KB | Lines | Top-level functions |
|---|---|---|---|---|
| `css/app.css` | – | 161 | 1462 | – |
| `vendor/timini/catalog.js` | – | 41 | 4 | (data / vendor) |
| `src/app/channel.js` | – | 1 | 19 | (data / vendor) |
| `src/engine/transport/web.js` | – | 7 | 146 | (data / vendor) |
| `src/engine/transport/serial.js` | – | 3 | 50 | (data / vendor) |
| `src/core/shared.js` | – | 1 | 21 | (data / vendor) |
| `src/core/framing.js` | – | 5 | 62 | (data / vendor) |
| `src/core/mods/host.js` | – | 3 | 37 | (data / vendor) |
| `src/mods/look/mod.js` | – | 5 | 66 | (data / vendor) |
| `src/mods/frame/mod.js` | – | 5 | 71 | (data / vendor) |
| `src/mods/strip/mod.js` | – | 4 | 77 | (data / vendor) |
| `src/mods/mural/mod.js` | – | 5 | 78 | (data / vendor) |
| `src/mods/dexp/mod.js` | – | 4 | 90 | (data / vendor) |
| `src/mods/sticker/mod.js` | – | 8 | 125 | (data / vendor) |
| `src/mods/optical/mod.js` | – | 6 | 100 | (data / vendor) |
| `src/mods/zine/mod.js` | – | 8 | 89 | (data / vendor) |
| `src/mods/decoupage/mod.js` | – | 4 | 55 | (data / vendor) |
| `src/mods/pixel/mod.js` | – | 6 | 71 | (data / vendor) |
| `src/mods/endless/mod.js` | – | 3 | 51 | (data / vendor) |
| `src/mods/stereo/mod.js` | – | 6 | 100 | (data / vendor) |
| `src/mods/sticker-sheet/mod.js` | – | 3 | 32 | (data / vendor) |
| `src/mods/receipts/mod.js` | – | 2 | 26 | (data / vendor) |
| `src/mods/smear/mod.js` | – | 2 | 23 | (data / vendor) |
| `src/mods/sketch/mod.js` | – | 2 | 30 | (data / vendor) |
| `src/mods/haiku/mod.js` | – | 2 | 26 | (data / vendor) |
| `src/mods/doodle/mod.js` | – | 3 | 32 | (data / vendor) |
| `src/mods/blend/mod.js` | – | 5 | 41 | (data / vendor) |
| `src/mods/connect/mod.js` | – | 0 | 14 | (data / vendor) |
| `src/mods/mirror/mod.js` | – | 2 | 28 | (data / vendor) |
| `src/mods/selfomaton/mod.js` | – | 3 | 43 | (data / vendor) |
| `src/mods/kid/mod.js` | – | 2 | 32 | (data / vendor) |
| `src/mods/banner/mod.js` | – | 2 | 25 | (data / vendor) |
| `src/mods/useful/mod.js` | – | 3 | 28 | (data / vendor) |
| `src/mods/paper/mod.js` | – | 4 | 41 | (data / vendor) |
| `src/mods/fonts/mod.js` | – | 1 | 19 | (data / vendor) |
| `src/mods/skin/mod.js` | – | 4 | 39 | (data / vendor) |
| `src/mods/story/mod.js` | – | 2 | 32 | (data / vendor) |
| `src/mods/mask/mod.js` | – | 4 | 48 | (data / vendor) |
| `src/mods/video/mod.js` | – | 1 | 17 | (data / vendor) |
| `src/mods/diy/mod.js` | – | 2 | 25 | (data / vendor) |
| `src/mods/store/mod.js` | – | 2 | 25 | (data / vendor) |
| `legacy/01a-helpers.js` | – | 3 | 87 | 9: log, hex, short, errStr, scrollToStage, triggerFlash, setLiveCountdown, tabToggleClick, wireTabToggle |
| `legacy/01b-printer-table.js` | – | 49 | 605 | 49: f16, fullU, modelMatches, timiniMatch, hit, timiniReady, printerById, printerByName, pickerFilters, getC, heatBudget, heatHalf, heatTick, heatAdd, monoDots, headTemp, heatRefresh, updBurn, setPrinterNote, setLabelLock, labelSensor, labelPan, LBL, lblSave, labelNativeOK, labelFit, lighterFor, lighterNow, darkComp, heatWait, renderFuseIcon, updateCamSign, setHeatAlert, setBatteryPct, setState, attachDevice, autoReconnectKnown, detectModelScores, is, detectModel, fits, fillVariant, autoPickModel, connect, discover, fillWritable, sendHex, disconnect, copyLog |
| `legacy/01c-picture-engine.js` | – | 55 | 911 | 33: BAYER, updSplitDots, updTabDots, syncSoftSliderVisibility, schedule, blank, getStampText, ditherGrayToMono, add, heartPath, kidFace, drawFrameDeco, box, composeWithFrame, renderBitmapToView, srcMip, viewDims, srcBoxFor, computeGrayForSize, lookExtras, renderTile, buildPosterStrips, pickPosterStrip, drawRegionColor, offAdjust, drawOff, drawFx, draw, renderHD, isTouchDevice, exportCurrentImage, exportCanvas, exportBlob |
| `src/mods/look/presets.js` | – | 2 | 56 | (data / vendor) |
| `legacy/01d-camera.js` | – | 13 | 323 | 12: stopCam, updateVideoPreviewTransform, startCam, setCameraFacing, toggleSelfie, grabFrameCanvas, shot, runPhotoBooth, runFastSlitForBooth, startScanOnce, fillCells, tick |
| `src/mods/endless/endless.js` | – | 9 | 191 | (data / vendor) |
| `src/mods/mural/mural.js` | – | 17 | 334 | (data / vendor) |
| `legacy/01e-load.js` | – | 4 | 132 | 8: loadFile, syncDualSlotLiveVideos, startDualSlotLive, stopDualSlotLive, grabFromSlotVideo, drawThumb, normStereo, normalizeLandscapeCanvas |
| `src/mods/stereo/stereo.js` | – | 16 | 349 | (data / vendor) |
| `src/mods/dexp/dexp.js` | – | 8 | 181 | (data / vendor) |
| `src/mods/optical/optical.js` | – | 19 | 420 | (data / vendor) |
| `src/mods/sticker/art.js` | – | 32 | 376 | (data / vendor) |
| `src/mods/sticker/sticker.js` | – | 22 | 274 | (data / vendor) |
| `legacy/01f-wiring.js` | – | 12 | 171 | 15: capPanel, liveShutterSync, stripSuspend, stripResume, stripCardSync, lfStripRestore, asciiSync, stereoEyeOp, tf, collectForm, applyForm, makeThumb, snapshotState, saveToHistory, loadRollItem |
| `src/core/icons.js` | – | 5 | 57 | (data / vendor) |
| `legacy/01g-roll.js` | – | 19 | 209 | 24: rollAutoTags, rollTags, rollItemCanvas, cloudSdBlob, cloudMonoCanvas, cloudUploadCanvas, cloudItemSettings, rollCloudList, rollAsk, rollAskOld, workInProgress, rollLoadAsked, go, renderHistory, encodeEl, packMono, unpackMono, loadImgEl, canvasFrom, dim, serializeItem, deserializeItem, exportRoll, importRollFile |
| `legacy/01h-print.js` | – | 64 | 968 | 76: sleep, crc8, pkt, wr, onNotify, waitCmd, packRows, decodeStatus, getStatus, testPattern, m02xHeader, m02xFooter, m02xBlock, frescoPace, restSleep, m02xWrite, rot180Mono, m02xNote, m02xEndJob, regDry, regStop, regInten, regRot, regWait, regFire, regOut, regChunks, regChunk, regDryEnd, regBands, regFit, regPack, crc8p7, p51, nbPkt, findFF, nbWidth, tinyRle, tinyEnergy, tinyHead, tinyRow, tinyTail, tinyJob, modelOf, labelMedia, regHeatGate, regResample, fitHead, gsv0, regPause, findFF02, nbOnBytes, nbWait, nbAsk, nbCounts, nbImagePackets, flush, nbIdentify, nbTask, p56, crc32s, ppgPkt, regChar, regRx, regListen, modelReady, curDriver, updPrint, probeSize, doPrint, cookCanvas, applyPreset, printerReady, sessionOpen, sessionClose, masterStop |
| `legacy/01i-live-reset.js` | – | 11 | 213 | 12: liveFxSync, liveFxStart, liveFxTick, appReset, keep, fotiAsk, lumToMono, canvasLum, makeSink, flush, panicStop, printOpticContinuous |
| `legacy/01j-shell.js` | – | 16 | 167 | 13: restoreLabelPrefs, saveLabelPrefs, setTheme, modsApply, kitsRender, kitSaveNow, kitEdit, kitDone, idleMin, bmOn, fxOn, modSwSync, decorateTabToggle |
| `legacy/01k-profiles.js` | – | 10 | 153 | 19: acctDb, idb, acctGet, acctPut, acctHash, acctKey, acctKeep, acctForm, acctSettings, acctSaveSettings, acctSoon, acctSettingsSoon, acctLoad, acctInfo, acctShow, acctMsg, acctSignIn, acctSignOut, acctDelete |
| `legacy/01l-help.js` | – | 17 | 157 | 13: HSVG, helpApply, helpOpen, plAll, plSaveAll, plActive, plRead, plWrite, plHex, plCheck, plU, plApplyActive, plRender |
| `src/mods/decoupage/decoupage.js` | – | 26 | 343 | (data / vendor) |
| `legacy/01m-community.js` | – | 77 | 679 | 62: badWords, ideaOnePager, mono, wrap, commSettingsText, commOpenShare, commPost, commOpen, commClose, commDate, activeModNames, commToRoll, commReportPicker, commCard, commLoadMore, commRender, musOpts, musApply, musShow, musClockDraw, hand, musHideOn, musIsColour, musItemsFilterAsync, musHideRender, musItemsFilter, musSevenSeg, dig, museumStart, museumShow, museumBar, museumStop, musTagsOn, musTagsRender, musDemo, musPreviewStart, step, musPreviewStop, agreeKey, agreeHas, agreeAsk, done, noServer, needCloudUser, profileOpen, profileRender, profClose, pubLoad, savedRender, chalPick, chalToday, chalOpenCard, chalGo, chalOn, chalDone, chalRender, voteRender, voteSuggest, sw, addC, voteList, votePoll |
| `legacy/01n-cloud.js` | – | 38 | 435 | 29: cloudOn, cloudLib, cloud, sbOk, dataUrlBlob, cloudUuid, cloudMsg, cloudApply, cloudPushSettings, mb, blobToCanvas, cloudSaveCurrent, cloudRender, cloudOpen, cloudClose, cloudRoles, admUrl, admPostCard, admBanForm, admPosts, admStats, cnt, adminRender, cloudStart, cloudUname, cloudAuth, cloudSignOut, cloudDeleteAccount, T |
| `src/mods/selfomaton/selfomaton.js` | – | 10 | 128 | (data / vendor) |
| `src/mods/pixel/pixel.js` | – | 16 | 204 | (data / vendor) |
| `src/mods/kid/kid.js` | – | 7 | 72 | (data / vendor) |
| `legacy/01o-end.js` | – | 5 | 99 | 12: updEmptyArt, reset, memUsed, add, memCap, memRoom, memSkipSrc, memFitImage, memDenied, memAllow, memRefresh, setMemMode |
| `src/core/lab-kit.js` | – | 7 | 118 | (data / vendor) |
| `src/mods/sticker-sheet/sheet.js` | – | 0 | 16 | (data / vendor) |
| `src/mods/receipts/slip.js` | – | 2 | 38 | (data / vendor) |
| `legacy/02a-old-strip.js` | – | 1 | 29 | 1: photoStrip |
| `src/mods/smear/smear.js` | – | 4 | 68 | (data / vendor) |
| `legacy/02b-old-lab.js` | – | 3 | 54 | 2: collage, asciiArt |
| `src/mods/sketch/sketch.js` | – | 2 | 26 | (data / vendor) |
| `src/mods/haiku/haiku.js` | – | 17 | 34 | (data / vendor) |
| `src/mods/sticker-sheet/builder.js` | – | 4 | 46 | (data / vendor) |
| `src/mods/receipts/receipts.js` | – | 2 | 28 | (data / vendor) |
| `src/mods/smear/more.js` | – | 1 | 11 | (data / vendor) |
| `legacy/02c-old-ascii.js` | – | 0 | 4 | 0:  |
| `src/mods/sketch/sketch2.js` | – | 3 | 29 | (data / vendor) |
| `src/mods/haiku/haiku2.js` | – | 3 | 34 | (data / vendor) |
| `src/mods/mirror/mirror.js` | – | 9 | 77 | (data / vendor) |
| `src/mods/doodle/doodle.js` | – | 7 | 62 | (data / vendor) |
| `legacy/02d-lab-wiring.js` | – | 11 | 101 | 10: showMod, on, init, rcAdd, skApply, hkRender, hkNew, fmMake, fmApply, backToPhoto |
| `src/mods/blend/blend.js` | – | 25 | 383 | (data / vendor) |
| `src/mods/zine/zine.js` | – | 26 | 145 | (data / vendor) |
| `src/mods/photobooth/strip.js` | – | 5 | 51 | (data / vendor) |
| `legacy/05-dec9b.js` | – | 2 | 33 | 4: boothCompose, grabFx, capOpen, capLiveLabel |
| `src/core/codes.js` | – | 10 | 98 | (data / vendor) |
| `src/mods/fonts/fonts.js` | – | 9 | 73 | (data / vendor) |
| `src/mods/banner/banner.js` | – | 4 | 37 | (data / vendor) |
| `src/mods/useful/useful.js` | – | 6 | 53 | (data / vendor) |
| `src/mods/paper/label-pictures.js` | – | 5 | 48 | (data / vendor) |
| `legacy/06a-first-print.js` | – | 1 | 12 | 1: wzTest |
| `src/mods/sticker/packs.js` | – | 7 | 42 | (data / vendor) |
| `legacy/06b-wiring.js` | – | 3 | 35 | 3: wire, deb, on2 |
| `legacy/07-dec9c.js` | dec9c | 9 | 76 | 6: envInfo, btList, scanAll, buildReport, wnMsg, openWN |
| `legacy/08a-ideas.js` | – | 41 | 304 | 23: tagList, jumpSnap, jumpApply, IDEA_GO, chMine, chMineSave, chActLabel, chMineList, chal9Render, chReminder, youStar, youOpen, go, urlToCanvas, youSection, youTile, youRender, cloudNameTags, cloudTagSuffix, I, ideaActLabel, ideasDecorate, ideasFilter |
| `legacy/08b-printer-wizard.js` | – | 19 | 154 | 15: addPrinterProfile, REG_OK, myPrinters, wzLog, wzCandidates, wzTestBitmap, wzUseDriver, wzPrint, wzSay, wzAsk, wzRender, wzStep, wzProfile, wzReport, wzSend |
| `src/mods/generators/kit.js` | – | 6 | 47 | (data / vendor) |
| `src/mods/generators/coloring.js` | – | 2 | 17 | (data / vendor) |
| `src/mods/generators/journal.js` | – | 3 | 19 | (data / vendor) |
| `src/mods/generators/reflect.js` | – | 3 | 22 | (data / vendor) |
| `src/mods/generators/badge.js` | – | 2 | 15 | (data / vendor) |
| `src/mods/generators/bingo.js` | – | 2 | 13 | (data / vendor) |
| `src/mods/generators/calendar.js` | – | 1 | 13 | (data / vendor) |
| `src/mods/generators/postcard.js` | – | 2 | 15 | (data / vendor) |
| `src/mods/generators/song.js` | – | 2 | 15 | (data / vendor) |
| `src/mods/generators/jigsaw.js` | – | 1 | 12 | (data / vendor) |
| `src/mods/generators/memory.js` | – | 1 | 12 | (data / vendor) |
| `src/mods/generators/shader.js` | – | 6 | 31 | (data / vendor) |
| `legacy/08c-lab-list.js` | – | 0 | 8 | 0:  |
| `src/mods/paper/paper.js` | – | 6 | 47 | (data / vendor) |
| `legacy/08d-search.js` | – | 7 | 56 | 7: srchNorm, srchBuild, srchRender, srchOpen, srchClose, rowOf, setM |
| `src/mods/stereo/adjust.js` | – | 2 | 26 | (data / vendor) |
| `src/mods/diy/engine.js` | – | 19 | 149 | (data / vendor) |
| `src/mods/diy/diy.js` | – | 10 | 81 | (data / vendor) |
| `src/mods/photobooth/photobooth.js` | – | 6 | 62 | (data / vendor) |
| `src/mods/video/record.js` | – | 3 | 31 | (data / vendor) |
| `legacy/08e-welcome.js` | – | 9 | 84 | 11: obDemo, scene, tick, obShow, T, done, acctGuessLangs, acctLangRender, acctFlow, acctStep, T |
| `src/mods/diy/guide.js` | – | 11 | 18 | (data / vendor) |
| `legacy/08f-tour.js` | – | 8 | 72 | 7: tourCloseOpened, tourStop, tourKey, tourStart, tourGo, T, tourPlace |
| `src/mods/mask/mask.js` | – | 17 | 137 | (data / vendor) |
| `legacy/08g-end.js` | – | 1 | 12 | 0:  |
| `i18n/data.js` | – | 318 | 4999 | (data / vendor) |
| `legacy/09-i18n.js` | i18n | 4 | 45 | 7: I18N, trCore, tr, I18N_SKIP, i18nNode, i18nAll, setLang |
| `legacy/10a-session.js` | – | 5 | 63 | 9: allModsOff, sessId, sessHash, sessionOpenCards, sessionSave, sessionClear, sessionGet, sessionOffer, T |
| `src/mods/story/story.js` | – | 9 | 85 | (data / vendor) |
| `src/mods/video/video.js` | – | 8 | 58 | (data / vendor) |
| `src/mods/skin/skin.js` | – | 11 | 75 | (data / vendor) |
| `legacy/10b-end.js` | – | 1 | 16 | 1: autoCloudOn |
| `legacy/11a-shell.js` | – | 9 | 89 | 5: T, toast, useChal, modOrder, filt |
| `src/mods/video/player.js` | – | 1 | 11 | (data / vendor) |
| `src/mods/paper/catalog.js` | – | 29 | 227 | (data / vendor) |
| `src/mods/look/looks.js` | – | 17 | 119 | (data / vendor) |
| `legacy/11b-roll.js` | – | 10 | 81 | 8: signedCloud, rollCap, cloudLostSet, rollUsage, rollHead, rollFull, close, myGallery |
| `legacy/11c-live.js` | – | 2 | 16 | 1: capOpenSafe |
| `src/mods/sticker/start.js` | – | 0 | 9 | (data / vendor) |
| `src/mods/pixel/frame.js` | – | 1 | 11 | (data / vendor) |
| `src/mods/story/roll.js` | – | 2 | 11 | (data / vendor) |
| `src/mods/frame/keep.js` | – | 1 | 12 | (data / vendor) |
| `legacy/11d-printers.js` | – | 13 | 92 | 2: fam, tsplInv |
| `legacy/11e-tour.js` | – | 7 | 61 | 3: tourDemo, sphere, person |
| `src/mods/sticker/phone.js` | – | 2 | 14 | (data / vendor) |
| `src/app/peripage.js` | – | 10 | 163 | (data / vendor) |
| `src/printers/known.js` | – | 0 | 8 | (data / vendor) |
| `src/printers/core.js` | – | 16 | 186 | (data / vendor) |
| `src/printers/deflate.js` | – | 3 | 46 | (data / vendor) |
| `src/printers/timini.js` | – | 16 | 149 | (data / vendor) |
| `src/printers/pocket.js` | – | 13 | 109 | (data / vendor) |
| `src/printers/labels.js` | – | 26 | 179 | (data / vendor) |
| `src/printers/rongta.js` | – | 10 | 118 | (data / vendor) |
| `src/app/unknown.js` | – | 3 | 42 | (data / vendor) |
| `src/app/paper.js` | – | 6 | 52 | (data / vendor) |
| `src/app/tune.js` | – | 9 | 90 | (data / vendor) |
| `src/app/classic.js` | – | 1 | 18 | (data / vendor) |
| `src/app/picker.js` | – | 3 | 32 | (data / vendor) |
| `src/library/sync.js` | – | 18 | 175 | (data / vendor) |
| `src/core/mods/hd.js` | – | 2 | 19 | (data / vendor) |
| `src/core/mods/panel.js` | – | 4 | 33 | (data / vendor) |
| `src/app/undo.js` | – | 12 | 96 | (data / vendor) |
| `src/app/blocks.js` | – | 8 | 97 | (data / vendor) |
| `src/app/stage.js` | – | 9 | 80 | (data / vendor) |
