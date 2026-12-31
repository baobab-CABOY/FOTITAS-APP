'use strict';
/* Only in the iPhone app (added by scripts/copy-web.mjs, right after legacy/01h-print.js).
   Same starting pace the app picks in Bluefy, today's iPhone browser: 96 bytes every 20 ms. Not yet proven on paper from this app. */
{
  const preset = document.getElementById('preset');
  if(preset){ preset.value = '96,20'; applyPreset(); }
}
