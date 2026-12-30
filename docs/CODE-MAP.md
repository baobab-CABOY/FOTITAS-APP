# FOTITAS code map (generated 2026-12-30, `scripts/code-map.py`)

Read this instead of the code. Line numbers move; names do not. Find a name: `grep -rn 'function NAME' legacy src | cut -c1-200`.

`index.html` (markup only since task 1.7): 79 KB, 976 lines.

| File (load order) | id | KB | Lines | Top-level functions |
|---|---|---|---|---|
| `css/app.css` | – | 159 | 1441 | – |
| `vendor/timini/catalog.js` | – | 41 | 4 | (data / vendor) |
| `src/app/channel.js` | – | 1 | 19 | 1: channelOf |
| `src/engine/transport/web.js` | – | 7 | 146 | 8: createQueue, bt, copy, rawWrite, listen, known, createLegacyBT, createWebTransport |
| `src/engine/transport/serial.js` | – | 3 | 50 | 2: serial, wrap |
| `src/core/shared.js` | – | 2 | 31 | 7: armed, pillBtn, monoToCanvas, fitCanvas, hdRecipe, hdCopyOf, showsColour |
| `src/core/hd-canvas.js` | – | 11 | 93 | 18: hdProto, hdSize, hdSource, hdWatch, hdRaw, hdCopy, hdFlat, hdStill, hdDraw, hdOf, hdHeld, hdKeep, hdFn, hdScale, hdPixels, hdBig, hdReplay, hdRegion |
| `src/core/premium.js` | – | 0 | 13 | 0:  |
| `src/core/framing.js` | – | 5 | 62 | 21: viewOnlyZoom, canvasAllowed, cvF, frameHalf, frameClamp, clampCrop, cropRect, frameMode, frameAxis, frameMove, frameZoom, frameReset, frameNew, frameChanged, liveRect, stageW, stageMaxH, fitView, applyZoom, zoomChanged, pxView |
| `src/core/frame.js` | – | 17 | 195 | 4: getStampText, drawFrameDeco, box, composeWithFrame |
| `src/core/mods/controls.js` | – | 2 | 17 | 2: modControl, make |
| `src/core/mods/host.js` | – | 5 | 49 | 10: defineMod, modList, modOnMap, modHelp, modOff, modLoaded, modSet, modShapes, modPictureBack, modResetAll |
| `src/mods/look/mod.js` | – | 5 | 67 | 0:  |
| `src/mods/frame/mod.js` | – | 5 | 74 | 0:  |
| `src/mods/strip/mod.js` | – | 5 | 78 | 0:  |
| `src/mods/mural/mod.js` | – | 5 | 79 | 0:  |
| `src/mods/dexp/mod.js` | – | 4 | 91 | 0:  |
| `src/mods/sticker/mod.js` | – | 8 | 126 | 0:  |
| `src/mods/optical/mod.js` | – | 6 | 101 | 0:  |
| `src/mods/zine/mod.js` | – | 8 | 90 | 0:  |
| `src/mods/decoupage/mod.js` | – | 4 | 56 | 0:  |
| `src/mods/pixel/mod.js` | – | 6 | 70 | 0:  |
| `src/mods/endless/mod.js` | – | 3 | 52 | 0:  |
| `src/mods/stereo/mod.js` | – | 6 | 101 | 0:  |
| `src/mods/sticker-sheet/mod.js` | – | 3 | 33 | 0:  |
| `src/mods/receipts/mod.js` | – | 2 | 27 | 0:  |
| `src/mods/smear/mod.js` | – | 2 | 24 | 0:  |
| `src/mods/sketch/mod.js` | – | 2 | 30 | 0:  |
| `src/mods/haiku/mod.js` | – | 2 | 27 | 0:  |
| `src/mods/doodle/mod.js` | – | 3 | 33 | 0:  |
| `src/mods/blend/mod.js` | – | 5 | 42 | 0:  |
| `src/mods/connect/mod.js` | – | 0 | 15 | 0:  |
| `src/mods/mirror/mod.js` | – | 2 | 30 | 0:  |
| `src/mods/selfomaton/mod.js` | – | 3 | 44 | 0:  |
| `src/mods/kid/mod.js` | – | 2 | 33 | 0:  |
| `src/mods/banner/mod.js` | – | 2 | 26 | 0:  |
| `src/mods/useful/mod.js` | – | 3 | 29 | 0:  |
| `src/mods/paper/mod.js` | – | 4 | 42 | 0:  |
| `src/mods/fonts/mod.js` | – | 1 | 20 | 0:  |
| `src/mods/skin/mod.js` | – | 4 | 40 | 0:  |
| `src/mods/story/mod.js` | – | 2 | 33 | 0:  |
| `src/mods/mask/mod.js` | – | 4 | 50 | 0:  |
| `src/mods/video/mod.js` | – | 1 | 18 | 0:  |
| `src/mods/diy/mod.js` | – | 2 | 24 | 0:  |
| `src/mods/store/mod.js` | – | 2 | 26 | 0:  |
| `src/mods/autotest/mod.js` | – | 2 | 25 | 0:  |
| `src/mods/testprints/mod.js` | – | 3 | 32 | 0:  |
| `src/mods/thermocolor/mod.js` | – | 4 | 40 | 0:  |
| `legacy/01a-helpers.js` | – | 3 | 87 | 9: log, hex, short, errStr, scrollToStage, triggerFlash, setLiveCountdown, tabToggleClick, wireTabToggle |
| `legacy/01b-printer-table.js` | – | 49 | 605 | 49: f16, fullU, modelMatches, timiniMatch, hit, timiniReady, printerById, printerByName, pickerFilters, getC, heatBudget, heatHalf, heatTick, heatAdd, monoDots, headTemp, heatRefresh, updBurn, setPrinterNote, setLabelLock, labelSensor, labelPan, LBL, lblSave, labelNativeOK, labelFit, lighterFor, lighterNow, darkComp, heatWait, renderFuseIcon, updateCamSign, setHeatAlert, setBatteryPct, setState, attachDevice, autoReconnectKnown, detectModelScores, is, detectModel, fits, fillVariant, autoPickModel, connect, discover, fillWritable, sendHex, disconnect, copyLog |
| `legacy/01c-picture-engine.js` | – | 38 | 715 | 28: BAYER, updSplitDots, updTabDots, syncSoftSliderVisibility, schedule, blank, ditherGrayToMono, add, kidFace, renderBitmapToView, srcMip, viewDims, srcBoxFor, computeGrayForSize, lookExtras, renderTile, buildPosterStrips, pickPosterStrip, drawRegionColor, offAdjust, drawOff, drawFx, draw, renderHD, isTouchDevice, exportCurrentImage, exportCanvas, exportBlob |
| `src/mods/look/presets.js` | – | 2 | 56 | 3: setLookUI, refreshLookBadge, applyLook |
| `legacy/01d-camera.js` | – | 13 | 323 | 12: stopCam, updateVideoPreviewTransform, startCam, setCameraFacing, toggleSelfie, grabFrameCanvas, shot, runPhotoBooth, runFastSlitForBooth, startScanOnce, fillCells, tick |
| `src/mods/endless/endless.js` | – | 9 | 191 | 8: endlessAppend, startWeirdPrint, grabWeirdSlice, queueWeirdImg, startWeirdScan, tailAppend, tick, finishSlitScan |
| `src/mods/mural/mural.js` | – | 17 | 334 | 17: frameStats, renderPanoFrames, nudgeFrame, autoAlignMural, edges, at, moveFrame, removeFrame, frRes, frescoLayout, updFrescoStatus, addPanoCanvas, snapPanoFrame, composeFresco, stitchPanorama, stitchSoon, panoOpen |
| `legacy/01e-load.js` | – | 4 | 133 | 8: loadFile, syncDualSlotLiveVideos, startDualSlotLive, stopDualSlotLive, grabFromSlotVideo, drawThumb, normStereo, normalizeLandscapeCanvas |
| `src/mods/stereo/stereo.js` | – | 16 | 343 | 20: setStereoSide, clearStereoSlot, captureStereoSlot, runAutoStereo, computeStereoAlignment, getGray, tryAt, rng, autoAlignAndComposeStereo, stereoCompose, stereoTrim, lum, flatRow, flatCol, stereoSplit, half, mpoSplit, stereoBlobImg, importStereoFile, g |
| `src/mods/dexp/dexp.js` | – | 8 | 176 | 8: drawThumbContain, rawCanvas, setDexpSide, clearDexpSlot, captureDexpSlot, combineDoubleExposure, dexpCombine, dexpFromCurrent |
| `src/mods/optical/optical.js` | – | 19 | 408 | 17: stickerTab, wrapCanvasText, drawQrFinder, buildCipherSlipCanvas, isFinderArea, opticParams, opticLenCm, opticPatternCanvas, applyOverallTextOverlay, opticMapping, buildOpticArtCanvas, opticDice, R, opticFadeRows, opticRowsCanvas, yNext, opticFullCanvas |
| `src/mods/sticker/art.js` | – | 32 | 378 | 12: stkRR, stkStarPath, sk, skC, skE, skP, skL, skFace, skArrowUp, stkIconCanvas, stkHalo, stkFrame |
| `src/mods/sticker/sticker.js` | – | 22 | 275 | 22: stkPad, stkRememberPhoto, stkKindEff, stkFrameEff, buildStickerCanvas, font, stkSync, stkRand, stkSetKeys, stkIconAtFn, stkRenderPicker, lblFit, buildLabelCanvas, lblRows, vals, favLoad, favSave, favAdd, favRender, zineShowTab, updateZineLivePreview, isOpen |
| `legacy/01f-wiring.js` | – | 12 | 171 | 15: capPanel, liveShutterSync, stripSuspend, stripResume, stripCardSync, lfStripRestore, asciiSync, stereoEyeOp, tf, collectForm, applyForm, makeThumb, snapshotState, saveToHistory, loadRollItem |
| `src/core/icons.js` | – | 5 | 57 | 8: iconLibRender, iconLibOpen, alLoad, alSvg, esc, tbEnsure, tbSearch, tbFilter |
| `legacy/01g-roll.js` | – | 10 | 126 | 20: rollAutoTags, rollTags, rollItemCanvas, cloudMonoCanvas, cloudItemSettings, rollAsk, workInProgress, rollLoadAsked, go, renderHistory, encodeEl, packMono, unpackMono, loadImgEl, canvasFrom, dim, serializeItem, deserializeItem, exportRoll, importRollFile |
| `legacy/01h-print.js` | – | 64 | 968 | 76: sleep, crc8, pkt, wr, onNotify, waitCmd, packRows, decodeStatus, getStatus, testPattern, m02xHeader, m02xFooter, m02xBlock, frescoPace, restSleep, m02xWrite, rot180Mono, m02xNote, m02xEndJob, regDry, regStop, regInten, regRot, regWait, regFire, regOut, regChunks, regChunk, regDryEnd, regBands, regFit, regPack, crc8p7, p51, nbPkt, findFF, nbWidth, tinyRle, tinyEnergy, tinyHead, tinyRow, tinyTail, tinyJob, modelOf, labelMedia, regHeatGate, regResample, fitHead, gsv0, regPause, findFF02, nbOnBytes, nbWait, nbAsk, nbCounts, nbImagePackets, flush, nbIdentify, nbTask, p56, crc32s, ppgPkt, regChar, regRx, regListen, modelReady, curDriver, updPrint, probeSize, doPrint, cookCanvas, applyPreset, printerReady, sessionOpen, sessionClose, masterStop |
| `legacy/01i-live-reset.js` | – | 11 | 213 | 12: liveFxSync, liveFxStart, liveFxTick, appReset, keep, fotiAsk, lumToMono, canvasLum, makeSink, flush, panicStop, printOpticContinuous |
| `src/app/starter.js` | – | 1 | 13 | 3: starterNew, starterOff, starterApply |
| `legacy/01j-shell.js` | – | 15 | 161 | 13: restoreLabelPrefs, saveLabelPrefs, setTheme, modsApply, kitsRender, kitSaveNow, kitEdit, kitDone, idleMin, bmOn, fxOn, modSwSync, decorateTabToggle |
| `legacy/01k-profiles.js` | – | 11 | 158 | 20: acctDb, idb, acctGet, acctPut, acctHash, acctKey, acctKeep, acctForm, acctSettings, sorted, acctSaveSettings, acctSoon, acctSettingsSoon, acctLoad, acctInfo, acctShow, acctMsg, acctSignIn, acctSignOut, acctDelete |
| `legacy/01l-help.js` | – | 17 | 157 | 13: HSVG, helpApply, helpOpen, plAll, plSaveAll, plActive, plRead, plWrite, plHex, plCheck, plU, plApplyActive, plRender |
| `src/mods/decoupage/decoupage.js` | – | 28 | 351 | 21: cutChamfer, cutMorph, cutAutoMask, cd2, isBg, cutFindFaces, cutHull, cutAlgoMask, read, cutoutCanvas, cutOpts, cutAIRun, T, cutHD, cutRun, cutEditSync, cutEnsureEdits, pos, dab, line, end |
| `legacy/01m-community.js` | – | 77 | 679 | 62: badWords, ideaOnePager, mono, wrap, commSettingsText, commOpenShare, commPost, commOpen, commClose, commDate, activeModNames, commToRoll, commReportPicker, commCard, commLoadMore, commRender, musOpts, musApply, musShow, musClockDraw, hand, musHideOn, musIsColour, musItemsFilterAsync, musHideRender, musItemsFilter, musSevenSeg, dig, museumStart, museumShow, museumBar, museumStop, musTagsOn, musTagsRender, musDemo, musPreviewStart, step, musPreviewStop, agreeKey, agreeHas, agreeAsk, done, noServer, needCloudUser, profileOpen, profileRender, profClose, pubLoad, savedRender, chalPick, chalToday, chalOpenCard, chalGo, chalOn, chalDone, chalRender, voteRender, voteSuggest, sw, addC, voteList, votePoll |
| `legacy/01n-cloud.js` | – | 34 | 395 | 28: cloudOn, cloudLib, cloud, sbOk, dataUrlBlob, cloudUuid, cloudMsg, cloudApply, setKey, cloudPushSettings, mb, blobToCanvas, cloudSaveCurrent, cloudRoles, admUrl, admPostCard, admBanForm, cloudSweep, admPosts, admStats, cnt, adminRender, cloudStart, cloudUname, cloudAuth, cloudSignOut, cloudDeleteAccount, T |
| `src/mods/selfomaton/selfomaton.js` | – | 10 | 128 | 13: soSync, soStart, soStatus, soTick, soCountdown, kidFrameNow, soFrame, soFlash, soStrip, soScan, soGo, soStop, soUnlock |
| `src/mods/pixel/pixel.js` | – | 16 | 205 | 24: pxPal, pxHex, pxLum, pxDarkest, pxNearest, pxPush, pxCellPx, pxRender, pxSwatches, pxCanvasOut, pxSync, pxNew, pxGrabPhoto, pxFromPhoto, pick, pxCell, pxPaint, put, pxLine, pxFill, pxTools, pxSetColour, pxPower, pxLiveStop |
| `src/mods/kid/kid.js` | – | 7 | 72 | 7: kidStart, kidFxStart, kidFxStop, kidFxTick, kidNext, kidTheme, kidEnd |
| `legacy/01o-end.js` | – | 5 | 99 | 12: updEmptyArt, reset, memUsed, add, memCap, memRoom, memSkipSrc, memFitImage, memDenied, memAllow, memRefresh, setMemMode |
| `src/core/lab-kit.js` | – | 7 | 121 | 18: msg, mk, rnd, guard, cover, scaleTo, send, current, fileToCanvas, pick, snap, countdown, runCam, thumbs, be_shapePath, heart, star, gridSheet |
| `src/mods/sticker-sheet/sheet.js` | – | 0 | 16 | 1: stickerSheet |
| `src/mods/receipts/slip.js` | – | 2 | 39 | 3: receipt, center, dash |
| `legacy/02a-old-strip.js` | – | 1 | 29 | 1: photoStrip |
| `src/mods/smear/smear.js` | – | 4 | 69 | 8: smPix, smBg, smStrobe, smTrails, smFinish, smear, smRender, smRender0 |
| `legacy/02b-old-lab.js` | – | 3 | 54 | 2: collage, asciiArt |
| `src/mods/sketch/sketch.js` | – | 2 | 26 | 2: boxBlur, sketch |
| `src/mods/haiku/haiku.js` | – | 17 | 34 | 3: haikuPick, hkFS, haikuCard |
| `src/mods/sticker-sheet/builder.js` | – | 4 | 47 | 6: stickerSheet2, stkOpts, stkList, stkRebuild, stkA4, stkPdf |
| `src/mods/receipts/receipts.js` | – | 2 | 28 | 8: rcLoad, rcSave, rcTill, rcTotal, rcText, rcAddLine, rcUi, rcLive |
| `src/mods/smear/more.js` | – | 1 | 11 | 3: smLong, smSlices, smRadial |
| `legacy/02c-old-ascii.js` | – | 0 | 4 | 0:  |
| `src/mods/sketch/sketch2.js` | – | 3 | 29 | 4: minF, despeck, sketch2, skOptions |
| `src/mods/haiku/haiku2.js` | – | 3 | 35 | 3: haikuCard2, pic, fit |
| `src/mods/mirror/mirror.js` | – | 12 | 97 | 13: fmEl, fmKeep, fmPicture, fmWindow, fmKaleido, fmTunnel, smp, fmSlices, funnyMirror, fmMake1, fmUi, v, fmPick |
| `src/mods/doodle/doodle.js` | – | 7 | 63 | 11: dpOverlay, dpShow, dpZoom, dpSync, dpPt, dpDot, dpSeg, dpWire2, end, dpKeep, dpBake |
| `legacy/02d-lab-wiring.js` | – | 10 | 101 | 10: showMod, on, init, rcAdd, skApply, hkRender, hkNew, fmMake, fmApply, backToPhoto |
| `src/mods/blend/blend.js` | – | 26 | 383 | 34: fbMsg, mkc, absUrl, now, L, simFrom, simApply, simInv, delaunay, circ, affTri, hull, cr, blurMask, blendFaces, side, samp, soft, loadScript, ensureModel, detect, toCanvas, fileToCanvas, pickFile, thumb, opts, pixels, render, setSlot, stagePhoto, snapSlot, init, fbVis, restore |
| `src/mods/zine/zine.js` | – | 26 | 145 | 24: makeText, makePage, download, current, ensurePage, wrapLines, demoArt, drawPage, syncLayers, sync, pageCanvas, sheetCanvas, iconLayer, demo, setCurrent, clearDemo, updateImage, readSync, hasWork, stack, topZ, moveLayer, movePage, copy |
| `src/core/shapes.js` | – | 5 | 51 | 7: heartPath, shapePath, coverInto, star5, bow, daisy, photoStrip9 |
| `legacy/05-dec9b.js` | – | 2 | 33 | 4: boothCompose, grabFx, capOpen, capLiveLabel |
| `src/core/codes.js` | – | 10 | 98 | 14: FQR, raw, dataCw, gmul, rsDiv, rsRem, bit, make, FBAR, code128, ean13, upca, draw, fqrDraw |
| `src/mods/fonts/fonts.js` | – | 9 | 75 | 17: fontActive, fontCss, toStage, keepScroll, fontOpts, fontOpts0, fdb, fdbAll, fdbPut, fdbDel, fontAdd, fnPreview, fnPreview0, fontsRefresh, fontGlobalSet, fontTestPage, fontTestPage0 |
| `src/mods/banner/banner.js` | – | 4 | 38 | 3: buildBanner, icon, bnApply |
| `src/mods/useful/useful.js` | – | 6 | 54 | 4: unFont, buildUseful, unApply, unTplSet |
| `src/mods/paper/label-pictures.js` | – | 5 | 48 | 6: ppSize, ppOne, buildPaper, ppSheet, ppApply, ppSync |
| `legacy/06a-first-print.js` | – | 1 | 12 | 1: wzTest |
| `src/mods/sticker/packs.js` | – | 7 | 42 | 2: EMO, mineSync |
| `legacy/06b-wiring.js` | – | 3 | 35 | 3: wire, deb, on2 |
| `legacy/07-dec9c.js` | dec9c | 9 | 76 | 6: envInfo, btList, scanAll, buildReport, wnMsg, openWN |
| `legacy/08a-ideas.js` | – | 38 | 288 | 23: tagList, jumpSnap, jumpApply, IDEA_GO, chMine, chMineSave, chActLabel, chMineList, chal9Render, chReminder, youStar, youOpen, go, urlToCanvas, youSection, youTile, youRender, cloudNameTags, cloudTagSuffix, I, ideaActLabel, ideasDecorate, ideasFilter |
| `legacy/08b-printer-wizard.js` | – | 19 | 154 | 15: addPrinterProfile, REG_OK, myPrinters, wzLog, wzCandidates, wzTestBitmap, wzUseDriver, wzPrint, wzSay, wzAsk, wzRender, wzStep, wzProfile, wzReport, wzSend |
| `src/mods/generators/kit.js` | – | 5 | 42 | 11: T_, genFont, genCv, genPhoto, genCover, genWrap, genRnd, genShuffle, defineGen, opts, run |
| `src/mods/generators/coloring.js` | – | 2 | 18 | 0:  |
| `src/mods/generators/journal.js` | – | 3 | 19 | 0:  |
| `src/mods/generators/reflect.js` | – | 3 | 22 | 1: genSymbol |
| `src/mods/generators/badge.js` | – | 2 | 15 | 0:  |
| `src/mods/generators/bingo.js` | – | 2 | 13 | 0:  |
| `src/mods/generators/calendar.js` | – | 1 | 13 | 0:  |
| `src/mods/generators/postcard.js` | – | 2 | 15 | 0:  |
| `src/mods/generators/song.js` | – | 2 | 15 | 0:  |
| `src/mods/generators/jigsaw.js` | – | 1 | 12 | 0:  |
| `src/mods/generators/memory.js` | – | 1 | 12 | 0:  |
| `src/mods/generators/shader.js` | – | 7 | 36 | 0:  |
| `legacy/08c-lab-list.js` | – | 0 | 5 | 0:  |
| `src/mods/paper/paper.js` | – | 6 | 47 | 4: lpSetSize, lpSync, lpLoad, lpOrient |
| `legacy/08d-search.js` | – | 7 | 56 | 7: srchNorm, srchBuild, srchRender, srchOpen, srchClose, rowOf, setM |
| `src/mods/stereo/adjust.js` | – | 2 | 26 | 2: stCardCanvas, stShow |
| `src/mods/diy/engine.js` | – | 22 | 170 | 22: UMOD, has, N, bad, str, NAMES, fromOpen, parse, num, clamp, ref, val, cv, ctx, px, lum, lut, conv, remap, draw, run, hdSide |
| `src/mods/diy/diy.js` | – | 9 | 78 | 10: umLoad, umSave, umInstall, umPick, umRun, umRender, umLive, umImportClick, umShare, cmodsRender |
| `src/mods/video/photobooth.js` | – | 6 | 62 | 10: pbBuild, pbCam, pbOpen, pbClose, pbFrame, pbCompose, pbTick, pbDemo, tick, pbSnap |
| `src/mods/video/record.js` | – | 3 | 31 | 6: vrStart, pick, loop, vrStop, vrBadge, vrDone |
| `legacy/08e-welcome.js` | – | 9 | 84 | 11: obDemo, scene, tick, obShow, T, done, acctGuessLangs, acctLangRender, acctFlow, acctStep, T |
| `src/mods/diy/guide.js` | – | 11 | 18 | 2: umOnOffSync, addModSwitch |
| `legacy/08f-tour.js` | – | 8 | 72 | 7: tourCloseOpened, tourStop, tourKey, tourStart, tourGo, T, tourPlace |
| `src/mods/mask/mask.js` | – | 19 | 144 | 21: mfCv, mfFrame, mfWorked, mfRebase, fit, mfLoadBase, mfFxImg, mfMaskSoft, mfCompose, limit, mfShow, mfApply, mfPt, mfDab, mfCircle, mfStroke, up, mfSegmenter, mfMaskFromSeg, mfRollPic, mfRollRender |
| `legacy/08g-end.js` | – | 1 | 12 | 0:  |
| `i18n/data.js` | – | 357 | 5585 | (data / vendor) |
| `legacy/09-i18n.js` | i18n | 4 | 45 | 7: I18N, trCore, tr, I18N_SKIP, i18nNode, i18nAll, setLang |
| `legacy/10a-session.js` | – | 5 | 63 | 9: allModsOff, sessId, sessHash, sessionOpenCards, sessionSave, sessionClear, sessionGet, sessionOffer, T |
| `src/mods/story/story.js` | – | 9 | 86 | 8: ssThumb, ssAddEl, ssRender, ssFont, ssPanel, ssStrip, ssApply, T |
| `src/mods/video/video.js` | – | 8 | 58 | 11: vdb, vdbDo, vidAll, vidPoster, vidKeep, vidListRender, vidPlayerEl, vidPlay, vidClose, vidCountEl, vidMode |
| `src/mods/skin/skin.js` | – | 11 | 75 | 6: skinSmall, skinClean, num, skinApply, skinUI, skinSavedRender |
| `legacy/10b-end.js` | – | 1 | 15 | 1: autoCloudOn |
| `legacy/11a-shell.js` | – | 9 | 89 | 5: T, toast, useChal, modOrder, filt |
| `src/mods/video/player.js` | – | 1 | 11 | 0:  |
| `src/mods/paper/catalog.js` | – | 29 | 227 | 11: PAPER_CAT, paperById, paperCurrent, paperApply, shapeIn, SHAPED, lfIntegral, drawLabelGuide, path, paperTileSvg, tiles |
| `src/mods/look/looks.js` | – | 17 | 119 | 14: v9_SHADERS, V, hash, blur, each, ordered, CL, screen, myLooks, myLooksSave, myLookNow, myLookApply, myLooksRender, use |
| `legacy/11b-roll.js` | – | 3 | 34 | 4: signedCloud, rollCap, cloudLostSet, rollUsage |
| `legacy/11c-live.js` | – | 2 | 16 | 1: capOpenSafe |
| `src/mods/sticker/start.js` | – | 0 | 9 | 0:  |
| `src/mods/pixel/frame.js` | – | 1 | 11 | 2: put, same |
| `src/mods/story/roll.js` | – | 2 | 11 | 0:  |
| `src/mods/frame/keep.js` | – | 2 | 15 | 0:  |
| `legacy/11d-printers.js` | – | 13 | 92 | 2: fam, tsplInv |
| `legacy/11e-tour.js` | – | 7 | 61 | 3: tourDemo, sphere, person |
| `src/mods/sticker/phone.js` | – | 2 | 14 | 2: fromBlob, add |
| `src/app/peripage.js` | – | 10 | 163 | 13: B, L, onFlow, onReply, check, room, send, firmware, headFor, adler32, packed, HEAD_LEN, printJob |
| `src/printers/known.js` | – | 0 | 8 | 0:  |
| `src/printers/core.js` | – | 16 | 186 | 13: B, txt, starts, L, heard, find, context, job, refused, add, norm, hits, learn |
| `src/printers/deflate.js` | – | 3 | 46 | 3: zlib10, lzmaLiterals, lzoLiterals |
| `src/printers/timini.js` | – | 16 | 149 | 22: pkt, row, gs, z, tiny, v5g, v5c, v5x, phomemo, luck, PAPER3, hprt, inv, tspl, toprint, eleph, elephEsc, insta, yk, recipe, models, build |
| `src/printers/pocket.js` | – | 13 | 109 | 5: gs, pic, marklife, receipt, crc16 |
| `src/printers/labels.js` | – | 26 | 179 | 16: pick3, pack, inkTiles, tspl, count, zplData, zpl, cpcl, pm290, sh, mk, svCmd, svData, svBuffers, ix, jpeg |
| `src/printers/rongta.js` | – | 10 | 118 | 11: crc, pack, unpack, dataOf, tlv, md5, proof, tree, image, is, status |
| `src/app/unknown.js` | – | 3 | 42 | 5: read, known, kiosk, ask, allowed |
| `src/app/paper.js` | – | 6 | 52 | 10: paperKey, paperRead, paperWrite, locked, now, read, askPaper, chip, roll, paperFields |
| `src/app/tune.js` | – | 11 | 102 | 13: mdl, read, write, head, width, onRoll, drawAt, same, redraw, place, coolOff, T, show |
| `src/core/print-plan.js` | – | 4 | 33 | 5: PLAN_K, softDots, runPlan, gone, dotsOf |
| `src/app/classic.js` | – | 1 | 18 | 0:  |
| `src/app/picker.js` | – | 3 | 32 | 0:  |
| `src/library/sync.js` | – | 51 | 330 | 69: T, uuid, mine, acctUid, inCloud, touch, onDisk, thumbOf, small, basesOf, packBases, unpackBases, hydrate, slim, round, lookOf, lookCanvas, sure, etag, ownPhoto, modsOf, weigh, space, binName, gonePhone, toBin, sweepOnce, revive, again2, orphans, lift, bin, back, purge, box, listAll, cloudIndex, trashRows, metaRows, putMeta, isRaw, readIndex, hasPhoto, alive, allThere, stemOf, sizeOf, equal, metaOf, adopt, putRaw, rawOf, sendRaw, room, toBlob, already, put, waiting, same, isFull, photoHash, photoId, edits, printed, usedMods, takeLook, older, isSigned, note |
| `src/core/mods/hd.js` | – | 2 | 22 | 4: modPicture, hdLiveMod, modHasHD, hdWith |
| `src/core/mods/stack.js` | – | 13 | 97 | 13: grab, quietly, bake, cut, outOf, inOf, lastOn, asSrc, inked, cropInside, show, boardAway, penDown |
| `src/mods/autotest/autotest.js` | – | 12 | 63 | 12: atPhoto, atGrey, atSample, atNums, atSheet, atJobs, atJoin, atShow, atMarks, atTick, atGroups, atSoft |
| `src/mods/testprints/testprints.js` | – | 7 | 39 | 6: tpSteps, tpWord, tpSheet, tpBase, tpRun, tpPick |
| `src/mods/thermocolor/thermocolor.js` | – | 10 | 48 | 8: tcRgb, tcSet, tcTable, tcLayers, tcTogether, tcPlate, tcName, tcRun |
| `src/mods/thermocolor/back.js` | – | 9 | 50 | 11: tcSpots, tcCorners, tcPersp, tcGreyOf, tcFlat, at, strip, tcMeet, tcRebuild, tcTake, tcBackUI |
| `src/mods/look/auto.js` | – | 3 | 30 | 4: lookAuto, pct, step, lookAutoRun |
| `src/app/hd-switch.js` | – | 5 | 43 | 2: show, set |
| `src/core/mods/panel.js` | – | 4 | 37 | 6: modPanel, only, show, add, put, modReveal |
| `src/app/undo.js` | – | 13 | 100 | 24: grid, fields, extra, chosen, isBox, same, alpha, paint, slot, strip, place, snap, flat, equal, trim, undoPush, undoLater, doodle, undoSync, quiet, release, undoGo, goTo, inText |
| `src/app/blocks.js` | – | 7 | 82 | 9: el, side, openCard, nameOf, iconOf, toggle, layout, place, state |
| `src/library/roll.js` | – | 17 | 105 | 31: cidOf, localOf, madeAt, rows, stale, nameOf, setOf, info, raws, fresh, links, rawEl, fileOf, fetchItem, dotsOf, sig, openItem, again, open, busy, keep, offPhone, safe, printCanvas, openRaw, settingsOf, hdCanvas, setTags, trash, binned, refresh |
| `src/library/page.js` | – | 33 | 165 | 47: draw1, svg, glyph, btn, isOpen, dayOf, modName, why, daysLeft, paint, work, img, dots, remote, picture, sigOf, tile, shown, sync, links, empty, head, chips, note, open, close, trap, sheet, hideView, doing, show, strip, saveTags, openMain, canvasFor, saveSheet, make, hand, drop, del, binSheet, emptyBin, clearAll, picked, foot, phone, choose |
| `src/library/account.js` | – | 2 | 19 | 2: ended, wake |
| `src/app/stage.js` | – | 13 | 100 | 13: doodling, room, look, loupeSet, special, oldMirrorZoom, sync, show, toPhoto, pxTurn, lay, painting, mfView |
