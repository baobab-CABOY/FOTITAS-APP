#!/usr/bin/env node
// Lists every printer model the app knows, straight from the app itself (loaded in jsdom), so docs/PRINTERS.md never drifts by hand.
//   node scripts/printer-table.cjs                      rewrites the generated part of docs/PRINTERS.md
//   node scripts/printer-table.cjs --check              exit 1 when that part is out of date
//   node scripts/printer-table.cjs --json               prints the raw list
//   node scripts/printer-table.cjs --detect P21 R22     which driver a Bluetooth name gets (FF00 channel, or AE30 with "ae:NAME")
//   --root DIR                                          read another copy of the app (for example a pull request)
// It reads names and tables only. It proves nothing about real printing: that is docs/STATUS.md.
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; };
const here = path.join(__dirname, '..'), root = path.resolve(opt('--root') || here), DOC = path.join(here, 'docs/PRINTERS.md');
const {JSDOM, VirtualConsole} = require(path.join(here, 'tests/node_modules/jsdom')), nc = require(path.join(here, 'tests/node_modules/@napi-rs/canvas'));
const FULL = u => u.length === 4 ? '0000' + u + '-0000-1000-8000-00805f9b34fb' : u;
const dom = new JSDOM(require(path.join(root, 'tests/inline.js'))(path.join(root, 'index.html')), {runScripts: 'dangerously', virtualConsole: new VirtualConsole(), pretendToBeVisual: true, url: 'https://x.test/', beforeParse(w){
  w.ImageData = nc.ImageData; w.TextEncoder = TextEncoder; w.eval(fs.readFileSync(path.join(root, 'vendor/timini/catalog.js'), 'utf8'));
  w.HTMLCanvasElement.prototype.getContext = function(){ if(!this.__c) this.__c = nc.createCanvas(this.width || 300, this.height || 150); return this.__c.getContext('2d'); };
  w.Element.prototype.scrollIntoView = () => {};
}});
const w = dom.window, ev = c => w.eval(c), cell = s => String(s == null ? '' : s).replace(/\|/g, '/');

async function detect(names){
  const ch = (u, p) => ({uuid: FULL(u), properties: p, addEventListener(){}, async startNotifications(){}, async writeValueWithoutResponse(){}, async writeValue(){}}), n = {notify: true}, wr = {writeWithoutResponse: true, write: true};
  for(const a of names){
    const cat = a.startsWith('ae:'), name = a.replace(/^ae:/, ''), svcs = cat ? [['ae30', [ch('ae01', wr), ch('ae02', n)]]] : [['ff00', [ch('ff01', n), ch('ff02', wr), ch('ff03', n)]]];
    const S = svcs.map(([u, c]) => ({uuid: FULL(u), getCharacteristics: async () => c})), d = {id: name, name, addEventListener(){}, removeEventListener(){}, gatt: {connected: false, async connect(){ d.gatt.connected = true; return {getPrimaryServices: async () => S, getPrimaryService: async u => S.find(s => s.uuid === FULL(u))}; }, disconnect(){ d.gatt.connected = false; }}};
    Object.defineProperty(w.navigator, 'bluetooth', {value: {requestDevice: async () => d, getDevices: async () => []}, configurable: true});
    ev('if(dev && dev.gatt.connected) disconnect(); curModel = null; connect()'); await new Promise(r => setTimeout(r, 300));
    console.log(name.padEnd(18), ev(`$('printerModel').value + ' / ' + (curModel ? curModel.label : '(no model row)')`));
  }
}
function table(){
  const rows = JSON.parse(ev(`JSON.stringify(PRINTER_MODELS.map(m => ({id: m.id, label: m.label, drv: m.drv, names: (m.names || []).concat((m.v2 || []).map(String)), w: m.w, dpi: m.dpi, ev: m.ev})))`));
  if(args.includes('--json')) return console.log(JSON.stringify(rows, null, 1));
  const by = {}; rows.forEach(r => (by[r.drv] = by[r.drv] || []).push(r));
  let s = rows.length + ' model rows, ' + Object.keys(by).filter(k => k !== 'none').length + ' drivers.\n';
  Object.keys(by).sort((a, b) => (a === 'none') - (b === 'none') || a.localeCompare(b)).forEach(d => {
    s += '\n### ' + (d === 'none' ? 'Recognised, no driver yet' : '`' + d + '`') + '\n\n| Model | Dots | dpi | Bluetooth names (first 8) |\n|---|---|---|---|\n';
    by[d].forEach(r => { const n = [...new Set(r.names)]; s += '| ' + cell(r.label) + ' | ' + cell(r.w) + ' | ' + cell(r.dpi) + ' | ' + (n.slice(0, 8).map(x => '`' + cell(x) + '`').join(' ') || 'picked by hand') + (n.length > 8 ? ' +' + (n.length - 8) : '') + ' |\n'; });
  });
  const A = '<!-- generated:start (node scripts/printer-table.cjs) -->', Z = '<!-- generated:end -->', doc = fs.readFileSync(DOC, 'utf8'), a = doc.indexOf(A), z = doc.indexOf(Z);
  if(a < 0 || z < a) throw new Error('markers missing in docs/PRINTERS.md');
  const out = doc.slice(0, a) + A + '\n' + s + '\n' + doc.slice(z);
  if(args.includes('--check')){ if(out !== doc){ console.log('FAIL docs/PRINTERS.md is out of date: run node scripts/printer-table.cjs'); process.exitCode = 1; } else console.log('OK docs/PRINTERS.md is up to date'); return; }
  fs.writeFileSync(DOC, out); console.log('docs/PRINTERS.md: ' + rows.length + ' rows');
}
setTimeout(async () => { try{ if(args.includes('--detect')) await detect(args.slice(args.indexOf('--detect') + 1).filter((x, i, a) => x !== '--root' && a[i - 1] !== '--root')); else table(); } catch(e){ console.log('FAIL', e.message); process.exitCode = 1; } process.exit(); }, 1200);
