// t24 (was t20 on main): TiMini Print catalogue + "tiny" family port (V1.7.7).
// 1. The JS job builder must be byte-for-byte equal to TiMini's own Python output (fixture made by scripts/timini_import.py).
// 2. Name lookup, detection (tiny beats gb0x when the catalogue knows the name), dry-run print through the fake BLE.
// Simulation only: it proves the port matches TiMini, not that any printer accepts the bytes.
const {JSDOM, VirtualConsole} = require('jsdom'); const fs = require('fs'); const path = require('path');
const nc = require('@napi-rs/canvas');
const html = require('./inline.js')(process.argv[2]);
const root = path.dirname(path.resolve(process.argv[2]));
const catalogJs = fs.readFileSync(path.join(root, 'vendor/timini/catalog.js'), 'utf8');
const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/timini_tiny_golden.json'), 'utf8'));
const vc = new VirtualConsole(); vc.on('jsdomError', e => { if(!/scrollTo|Not implemented/.test(e.message)) console.log('ERR', e.message); });
const d = new JSDOM(html, {runScripts: 'dangerously', virtualConsole: vc, pretendToBeVisual: true, url: 'https://x.test/', beforeParse(w){
  w.ImageData = nc.ImageData; w.TextEncoder = TextEncoder;
  const store = new WeakMap();
  w.HTMLCanvasElement.prototype.getContext = function(){ if(!store.has(this)) store.set(this, nc.createCanvas(this.width || 300, this.height || 150)); return store.get(this).getContext('2d'); };
  w.HTMLCanvasElement.prototype.toDataURL = () => 'data:,';
  w.Element.prototype.scrollIntoView = function(){};
  w.eval(catalogJs);   // jsdom does not fetch <script src>; inject the catalogue the page would load
}});
const w = d.window, ev = c => w.eval(c);
let fail = 0;
const T = (n, f) => { try{ const r = f(); console.log('OK  ', n, r === undefined ? '' : r); }catch(e){ fail++; console.log('FAIL', n, e.message); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
setTimeout(async () => {
  await wait(300);
  T('catalogue loaded', () => { const n = ev('Object.keys(TIMINI_CATALOG.models).length'); if(n < 100) throw new Error(n); return n + ' models, source ' + ev('TIMINI_CATALOG.source.commit').slice(0, 8); });
  // 1. golden bytes
  w.__px = Uint8Array.from(fx.pixels, c => c === '1' ? 1 : 0);
  for(const c of fx.cases){
    T('golden ' + c.model + ' blackening ' + c.blackening, () => {
      const got = ev(`(()=>{const b=tinyJob(TIMINI_CATALOG.models[${JSON.stringify(c.model)}], __px, ${fx.width}, ${fx.height}, ${c.blackening}); return Array.from(b, x=>x.toString(16).padStart(2,'0')).join('');})()`);
      if(got !== c.hex){ let i = 0; while(got[i] === c.hex[i]) i++; throw new Error('differs at byte ' + (i >> 1) + ' (len ' + got.length / 2 + ' vs ' + c.hex.length / 2 + ')'); }
      return (got.length / 2) + ' bytes identical';
    });
  }
  // 2. name lookup
  T('names', () => {
    const r = ev(`['GB03','gb03','X6h','MXW01','M02X','Totally Unknown'].map(n=>{const t=timiniMatch(n);return n+'='+(t?t.key+'/'+t.m.f:'none')}).join(' ')`);
    if(!/GB03=gb03\/tiny/.test(r) || !/MXW01=v5x\/v5x/.test(r) || !/Totally Unknown=none/.test(r)) throw new Error(r);
    return r;
  });
  T('ambiguous and short-prefix names are not guessed', () => {
    const r = ev(`['X6','P1234','D1 foo','A2-foo','M01x','D11'].map(n=>{const t=timiniMatch(n);return n+'='+(t&&timiniReady(t)?t.key:'-')}).join(' ')`);
    if(/=[a-z]/.test(r.replace(/X6=-|P1234=-|D1 foo=-|A2-foo=-|M01x=-|D11=-/g,''))) throw new Error(r);
    if(!/X6=- P1234=- D1 foo=- A2-foo=- M01x=- D11=-/.test(r)) throw new Error(r); return r;
  });
  T('only 384 px default-recipe tiny models are ready', () => ev(`timiniReady(timiniMatch('GB03'))===true && timiniReady(timiniMatch('MXW01'))===false`) || (() => { throw new Error('ready flags'); })());
  // 3. detection + dry-run print through a fake GB03
  ev(`(()=>{
    const B=u=>'0000'+u+'-0000-1000-8000-00805f9b34fb';
    const ch=(uuid,props)=>{const c={uuid,properties:props,log:[],_h:[],writeValueWithoutResponse:async b=>{c.log.push(new Uint8Array(b))},writeValue:async b=>{c.log.push(new Uint8Array(b))},addEventListener(n,f){c._h.push(f)},async startNotifications(){}};return c;};
    const mk=(name,chars)=>{const d={id:'d'+name,name,chars,_l:[],gatt:{connected:false,async connect(){d.gatt.connected=true;return {getPrimaryServices:async()=>[{uuid:B('ae30'),getCharacteristics:async()=>chars}],getPrimaryService:async u=>{if(u!==B('ae30')) throw new Error('no svc');return {getCharacteristic:async cu=>{const c=chars.find(x=>x.uuid===cu); if(!c) throw new Error('no char'); return c;}};}}},disconnect(){d.gatt.connected=false;d._l.forEach(f=>f())}},addEventListener(n,f){d._l.push(f)}};return d;};
    window.GB=mk('GB03',[ch(B('ae01'),{writeWithoutResponse:true,write:true}),ch(B('ae02'),{notify:true})]);
    window.SC=mk('SC03h-C1DB',[ch(B('ae01'),{writeWithoutResponse:true}),ch(B('ae02'),{notify:true}),ch(B('ae03'),{writeWithoutResponse:true})]);   /* owner 2026-12-20, box says P7 */
    window.MX=mk('MXW01',[ch(B('ae01'),{writeWithoutResponse:true}),ch(B('ae02'),{notify:true}),ch(B('ae03'),{writeWithoutResponse:true})]);
    window.ODD=mk('GizmoCat',[ch(B('ae01'),{writeWithoutResponse:true,write:true}),ch(B('ae02'),{notify:true})]);
    window.NEXT=null;
    Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>NEXT,getDevices:async()=>[]},configurable:true});
  })()`);
  ev(`NEXT=GB; connect()`); await wait(250);
  T('GB03 detected as tiny', () => { const v = ev(`$('printerModel').value`); if(v !== 'tiny') throw new Error(v); return v + ', ready ' + ev(`modelReady('tiny')`); });
  ev(`disconnect(); NEXT=SC; connect()`); await wait(250);
  T('SC03h (ae03 too) detected as tiny, not cat', () => { const v = ev(`$('printerModel').value`); if(v !== 'tiny') throw new Error(v); return v; });
  // SC03h default feed 100 rows (owner 2026-12-20) unless the field was changed; 100 blank rows = 1200 B more than none
  const scFeed = async v => { ev(`(async()=>{ window.__done=false; window.__err=null; window.__c3=[]; const o=regOut; regOut=async(ch,b,tag)=>{ __c3.push(...b); return o(ch,b,tag); };
    $('bleDry').checked=true; $('feed').value='${v}'; try{ currentPrintJobId++; isPrintingSessionActive=true; await REG.tiny.printBitmap(new Uint8Array(384*8),384,8,currentPrintJobId); }catch(e){ window.__err=e.message; }
    regOut=o; isPrintingSessionActive=false; $('bleDry').checked=false; $('feed').value=$('feed').defaultValue; window.__done=true; })()`);
    for(let i = 0; i < 100 && !ev('window.__done'); i++) await wait(50); const e = ev('window.__err'); if(e) throw new Error(e); return ev('__c3.length'); };
  const s0 = await scFeed('0'), sDef = await scFeed(ev(`$('feed').defaultValue`)), s7 = await scFeed('7');
  T('SC03h: untouched Feed rows = 100, a typed value wins', () => { if(sDef - s0 !== 1200 || s7 - s0 !== 84) throw new Error(s0 + '/' + sDef + '/' + s7); return 'default +' + (sDef - s0) + ' B, typed 7 +' + (s7 - s0) + ' B'; });
  ev(`disconnect(); NEXT=MX; connect()`); await wait(250);
  T('MXW01 still cat (owner C9)', () => { const v = ev(`$('printerModel').value`); if(v !== 'cat') throw new Error(v); return v; });
  ev(`disconnect(); NEXT=ODD; connect()`); await wait(250);
  T('unknown cat name falls back to gb0x', () => { const v = ev(`$('printerModel').value`); if(v !== 'gb0x') throw new Error(v); return v; });
  ev(`disconnect(); NEXT=GB; connect()`); await wait(250);
  ev(`$('bleDry').checked=true`);
  ev(`GB.chars[0].log.length=0`);
  ev(`(async()=>{ window.__done=false; try{ currentPrintJobId++; isPrintingSessionActive=true; const m=new Uint8Array(384*40); for(let i=0;i<m.length;i+=3) m[i]=1; await REG.tiny.printBitmap(m,384,40,currentPrintJobId); }catch(e){ window.__err=e.message; } isPrintingSessionActive=false; window.__done=true; })()`);
  for(let i = 0; i < 100 && !ev('window.__done'); i++) await wait(50);
  T('dry-run print completes', () => { const e = ev('window.__err'); if(e) throw new Error(e); return 'ok'; });
  // multi-band: dry-run writes must equal tinyJob byte for byte (heat banding on, 450 rows = 2 BD markers)
  ev(`(async()=>{ window.__done=false; window.__err=null; window.__cap=[]; const o=regOut; window.__o=o;
    regOut=async(ch,b,tag)=>{ __cap.push(...b); return o(ch,b,tag); };
    $('heatSafe').checked=true; $('inten').value=255; $('feed').value=0;   /* TiMini has no user feed */
    try{ currentPrintJobId++; isPrintingSessionActive=true; const m=new Uint8Array(384*450); for(let i=0;i<m.length;i+=5) m[i]=1; window.__m=m;
      await REG.tiny.printBitmap(m,384,450,currentPrintJobId); }catch(e){ window.__err=e.message; }
    regOut=o; isPrintingSessionActive=false; window.__done=true; })()`);
  for(let i = 0; i < 200 && !ev('window.__done'); i++) await wait(50);
  T('banded stream = tinyJob, darkness capped at 3', () => {
    const e = ev('window.__err'); if(e) throw new Error(e);
    const same = ev(`(()=>{ const m=regRot(__m), j=tinyJob(TIMINI_CATALOG.models.gb03,m,384,450,3); if(j.length!==__cap.length) return 'len '+j.length+' vs '+__cap.length; for(let i=0;i<j.length;i++) if(j[i]!==__cap[i]) return 'byte '+i; return 'ok'; })()`);
    if(same !== 'ok') throw new Error(same); return ev('__cap.length') + ' bytes, slider at max still darkness 3';
  });
  // feed rows after image (owner 2026-12-20): 40 blank rows = 40 × 12 B (one all-white RLE row = 4 B + 8 B frame), before the tail
  ev(`(async()=>{ window.__done=false; window.__err=null; window.__cap2=[]; const o=regOut;
    regOut=async(ch,b,tag)=>{ __cap2.push(...b); return o(ch,b,tag); }; $('feed').value=40;
    try{ currentPrintJobId++; isPrintingSessionActive=true; await REG.tiny.printBitmap(__m,384,450,currentPrintJobId); }catch(e){ window.__err=e.message; }
    regOut=o; isPrintingSessionActive=false; window.__done=true; })()`);
  for(let i = 0; i < 200 && !ev('window.__done'); i++) await wait(50);
  T('Feed rows after image reach tiny (+480 B)', () => { const e = ev('window.__err'); if(e) throw new Error(e); const d = ev('__cap2.length - __cap.length'); if(d !== 480) throw new Error('diff ' + d); return '+' + d + ' B'; });
  ev(`$('bleDry').checked=false`);
  T('no bytes written in dry run', () => { const n = ev(`GB.chars[0].log.length`); if(n) throw new Error(n + ' writes'); return '0 writes'; });
  console.log(fail ? 'FAILED ' + fail : 'ALL PASS');
  process.exit(fail ? 1 : 0);
}, 50);
