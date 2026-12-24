// Task 1.5: the release channel shown in the first log line (src/app/channel.js). Run: cd tests && node channel.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const w = {location: {hostname: 'fotitas-beta.pages.dev'}}; w.window = w;
vm.runInNewContext(fs.readFileSync(path.join(root, 'src/app/channel.js'), 'utf8'), w);
const cases = {'fotitas.pages.dev': 'stable', 'fotitas-beta.pages.dev': 'beta', 'abc123.fotitas-beta.pages.dev': 'preview',
  'pr-26.fotitas.pages.dev': 'preview', 'baobab-caboy.github.io': 'github', 'fotitas.app': 'stable', 'localhost': 'local', 'x.test': 'local', '': 'local'};
let fails = 0;
for (const [h, want] of Object.entries(cases)) { const got = w.FOTITAS_channelOf(h); if (got !== want) fails++; console.log(got === want ? 'OK  ' : 'FAIL', h || '(file)', '→', got); }
if (w.FOTITAS_CHANNEL !== 'beta') { fails++; console.log('FAIL FOTITAS_CHANNEL', w.FOTITAS_CHANNEL); }
const main = fs.readdirSync(path.join(root, 'legacy')).map(f => fs.readFileSync(path.join(root, 'legacy', f), 'utf8')).join('\n'), page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (!/ready \['\+self\.FOTITAS_CHANNEL\+'\]/.test(main)) { fails++; console.log('FAIL first log line does not show the channel'); }
if (page.indexOf('src/app/channel.js') < 0 || page.indexOf('src/app/channel.js') > page.indexOf('<script src="legacy/01a-helpers.js')) { fails++; console.log('FAIL channel.js must load before legacy/01a-helpers.js'); }
console.log(fails ? 'channel: ' + fails + ' FAILED' : 'channel: all passed'); process.exit(fails ? 1 : 0);
