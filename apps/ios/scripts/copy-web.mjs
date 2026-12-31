#!/usr/bin/env node
// Copies today's web app into apps/ios/www (never edited by hand, never committed) and adds the two iPhone-only scripts.
// The web app itself is not changed. Everything is bundled: the app opens without internet.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ios = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), root = path.join(ios, '..', '..'), www = path.join(ios, 'www');
const COPY = ['index.html', 'privacy.html', 'terms.html', 'assets', 'css', 'fonts', 'i18n', 'legacy', 'src', 'vendor'];

fs.rmSync(www, {recursive: true, force: true});
fs.mkdirSync(www, {recursive: true});
for (const f of COPY) fs.cpSync(path.join(root, f), path.join(www, f), {recursive: true, filter: s => !/(^|\/)(\.DS_Store|README\.md)$/.test(s)});
fs.copyFileSync(path.join(ios, 'web', 'ios-app.js'), path.join(www, 'ios-app.js'));

/** Puts a line before or after the one script tag that matches; stops the build if the page changed shape. */
function insert(html, file, line, where) {
  const re = new RegExp('<script src="' + file.replace(/[.]/g, '\\.') + '[^"]*"></script>', 'g'), hits = html.match(re) || [];
  if (hits.length !== 1) throw new Error('copy-web: expected one script tag for ' + file + ', found ' + hits.length);
  return html.replace(hits[0], () => where === 'before' ? line + '\n' + hits[0] : hits[0] + '\n' + line);
}
let html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
html = insert(html, 'src/engine/transport/web.js', '<script src="src/engine/transport/capacitor.js"></script>', 'before');
html = insert(html, 'legacy/01h-print.js', '<script src="ios-app.js"></script>', 'after');
html = insert(html, 'src/app/channel.js', '<script>window.FOTITAS_CHANNEL = \'ios\';</script>', 'after');
fs.writeFileSync(path.join(www, 'index.html'), html);
console.log('copy-web: www ready');
