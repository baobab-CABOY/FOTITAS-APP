# Global names in legacy/ (generated)

Made by `node scripts/dup-globals.mjs --write` (task 1.6). Do not edit by hand. Only top-level `function` / `var`
names that land on the shared page scope; names inside a file's own `(function(){ ... })()` are not listed.

## Defined more than once (the later file wins)

None.

## Per file

- `legacy/01a-helpers.js` (7): errStr, log, scrollToStage, setLiveCountdown, tabToggleClick, triggerFlash, wireTabToggle
- `legacy/01b-printer-table.js` (38): attachDevice, autoPickModel, autoReconnectKnown, connect, copyLog, darkComp, detectModel, detectModelScores, disconnect, discover, fillVariant, fillWritable, getC, headTemp, heatAdd, heatBudget, heatHalf, heatRefresh, heatTick, heatWait, labelFit, labelNativeOK, lblSave, lighterFor, lighterNow, modelMatches, monoDots, pickerFilters, renderFuseIcon, sendHex, setBatteryPct, setHeatAlert, setLabelLock, setPrinterNote, setState, timiniMatch, updBurn, updateCamSign
- `legacy/01c-picture-engine.js` (30): blank, buildPosterStrips, composeWithFrame, computeGrayForSize, ditherGrayToMono, draw, drawFrameDeco, drawFx, drawOff, drawRegionColor, exportBlob, exportCanvas, exportCurrentImage, getStampText, heartPath, isTouchDevice, kidFace, lookExtras, offAdjust, pickPosterStrip, renderBitmapToView, renderHD, renderTile, schedule, srcBoxFor, srcMip, syncSoftSliderVisibility, updSplitDots, updTabDots, viewDims
- `legacy/01d-camera.js` (10): grabFrameCanvas, runFastSlitForBooth, runPhotoBooth, setCameraFacing, shot, startCam, startScanOnce, stopCam, toggleSelfie, updateVideoPreviewTransform
- `legacy/01e-load.js` (8): drawThumb, grabFromSlotVideo, loadFile, normStereo, normalizeLandscapeCanvas, startDualSlotLive, stopDualSlotLive, syncDualSlotLiveVideos
- `legacy/01f-wiring.js` (14): applyForm, asciiSync, capPanel, collectForm, lfStripRestore, liveShutterSync, loadRollItem, makeThumb, saveToHistory, snapshotState, stereoEyeOp, stripCardSync, stripResume, stripSuspend
- `legacy/01g-roll.js` (21): canvasFrom, cloudMonoCanvas, cloudSdBlob, cloudUploadCanvas, deserializeItem, encodeEl, exportRoll, importRollFile, loadImgEl, packMono, renderHistory, rollAsk, rollAskOld, rollAutoTags, rollCloudList, rollItemCanvas, rollLoadAsked, rollTags, serializeItem, unpackMono, workInProgress
- `legacy/01h-print.js` (59): applyPreset, cookCanvas, crc32s, crc8, curDriver, decodeStatus, doPrint, fitHead, frescoPace, getStatus, m02xBlock, m02xEndJob, m02xFooter, m02xHeader, m02xNote, m02xWrite, masterStop, modelReady, nbAsk, nbCounts, nbIdentify, nbImagePackets, nbOnBytes, nbPkt, nbTask, nbWait, onNotify, p51, p56, packRows, pkt, ppgPkt, printerReady, probeSize, regBands, regChar, regChunks, regDryEnd, regFit, regHeatGate, regListen, regOut, regPack, regResample, regRx, regWait, restSleep, rot180Mono, sessionClose, sessionOpen, testPattern, tinyHead, tinyJob, tinyRle, tinyRow, tinyTail, updPrint, waitCmd, wr
- `legacy/01i-live-reset.js` (10): appReset, canvasLum, fotiAsk, liveFxStart, liveFxSync, liveFxTick, lumToMono, makeSink, panicStop, printOpticContinuous
- `legacy/01j-shell.js` (11): decorateTabToggle, idleMin, kitDone, kitEdit, kitSaveNow, kitsRender, modSwSync, modsApply, restoreLabelPrefs, saveLabelPrefs, setTheme
- `legacy/01k-profiles.js` (15): acctDb, acctDelete, acctForm, acctHash, acctInfo, acctKeep, acctLoad, acctSaveSettings, acctSettings, acctSettingsSoon, acctShow, acctSignIn, acctSignOut, acctSoon, idb
- `legacy/01l-help.js` (11): helpApply, helpOpen, plActive, plAll, plApplyActive, plCheck, plHex, plRead, plRender, plSaveAll, plWrite
- `legacy/01m-community.js` (54): activeModNames, agreeAsk, agreeHas, agreeKey, badWords, chalDone, chalGo, chalOn, chalOpenCard, chalPick, chalRender, chalToday, commCard, commClose, commDate, commLoadMore, commOpen, commOpenShare, commPost, commRender, commReportPicker, commSettingsText, commToRoll, ideaOnePager, musApply, musClockDraw, musDemo, musHideOn, musHideRender, musIsColour, musItemsFilter, musItemsFilterAsync, musOpts, musPreviewStart, musPreviewStop, musSevenSeg, musShow, musTagsOn, musTagsRender, museumBar, museumShow, museumStart, museumStop, needCloudUser, noServer, profClose, profileOpen, profileRender, pubLoad, savedRender, voteList, votePoll, voteRender, voteSuggest
- `legacy/01n-cloud.js` (23): admBanForm, admPostCard, admPosts, admStats, admUrl, adminRender, blobToCanvas, cloud, cloudApply, cloudAuth, cloudClose, cloudDeleteAccount, cloudLib, cloudOpen, cloudPushSettings, cloudRender, cloudRoles, cloudSaveCurrent, cloudSignOut, cloudStart, dataUrlBlob, mb, sbOk
- `legacy/01o-end.js` (9): memAllow, memDenied, memFitImage, memRefresh, memRoom, memSkipSrc, memUsed, setMemMode, updEmptyArt
- `legacy/02a-old-strip.js` (1): photoStrip
- `legacy/02b-old-lab.js` (2): asciiArt, collage
- `legacy/02c-old-ascii.js` (0)
- `legacy/02d-lab-wiring.js` (2): init, showMod
- `legacy/05-dec9b.js` (4): boothCompose, capLiveLabel, capOpen, grabFx
- `legacy/06a-first-print.js` (1): wzTest
- `legacy/06b-wiring.js` (1): wire
- `legacy/07-dec9c.js` (0)
- `legacy/08a-ideas.js` (19): chActLabel, chMine, chMineList, chMineSave, chReminder, chal9Render, cloudNameTags, cloudTagSuffix, ideaActLabel, ideasDecorate, ideasFilter, jumpApply, jumpSnap, tagList, youOpen, youRender, youSection, youStar, youTile
- `legacy/08b-printer-wizard.js` (15): REG_OK, addPrinterProfile, myPrinters, wzAsk, wzCandidates, wzLog, wzPrint, wzProfile, wzRender, wzReport, wzSay, wzSend, wzStep, wzTestBitmap, wzUseDriver
- `legacy/08c-lab-list.js` (0)
- `legacy/08d-search.js` (5): srchBuild, srchClose, srchNorm, srchOpen, srchRender
- `legacy/08e-welcome.js` (6): acctFlow, acctGuessLangs, acctLangRender, acctStep, obDemo, obShow
- `legacy/08f-tour.js` (6): tourCloseOpened, tourGo, tourKey, tourPlace, tourStart, tourStop
- `legacy/08g-end.js` (0)
- `legacy/09-i18n.js` (5): i18nAll, i18nNode, setLang, tr, trCore
- `legacy/10a-session.js` (6): allModsOff, sessionClear, sessionGet, sessionOffer, sessionOpenCards, sessionSave
- `legacy/10b-end.js` (0)
- `legacy/11a-shell.js` (2): modOrder, toast
- `legacy/11b-roll.js` (5): cloudLostSet, myGallery, rollFull, rollHead, rollUsage
- `legacy/11c-live.js` (0)
- `legacy/11d-printers.js` (0)
- `legacy/11e-tour.js` (1): tourDemo
