'use strict';
/* Task 1.5 (docs/ARCHITECTURE-REVIEW.md §10): which release channel this page is. Plain script, loaded before legacy/.
   stable  = the friends' address (Cloudflare project without "-beta", or our own domain later, task 1.5b)
   beta    = main, on the Cloudflare project ending in "-beta"
   preview = one pull request or branch (Cloudflare gives it its own sub-address, so its data never touches beta or stable)
   github  = the old GitHub Pages link (serves main until friends move, task 1.5b)
   Shown in the first log line, so a pasted log always says which build it came from. */
(function (w) {
  function channelOf(host) {
    host = String(host || '').toLowerCase();
    if (!host || host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || /\.(localhost|test)$/.test(host)) return 'local';
    if (/\.github\.io$/.test(host)) return 'github';
    if (/\.pages\.dev$/.test(host)) return host.split('.').length > 3 ? 'preview' : /-beta\.pages\.dev$/.test(host) ? 'beta' : 'stable';
    return 'stable';
  }
  w.FOTITAS_channelOf = channelOf;
  w.FOTITAS_CHANNEL = channelOf(w.location && w.location.hostname);
})(window);
