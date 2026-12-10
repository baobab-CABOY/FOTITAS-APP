#!/usr/bin/env python3
"""Compare the OpenTLP Table of Hardware with the FOTITAS printer registry.

Read-only research tool (2026-12-09). It changes nothing in the app.

Usage:
  git clone --depth 1 https://github.com/opentlp/opentlp /tmp/opentlp
  python3 -I scripts/compare-opentlp.py /tmp/opentlp/packages/hardware index.html > /tmp/report.md

What it does:
  * parses every device record (front matter) under packages/hardware/devices/
  * extracts FOTITAS's PRINTERS name lists, PICKER_SVCS and SERVICES from index.html
  * predicts, for each upstream device, what FOTITAS main would do:
      - shown in the filtered picker? (name prefix or advertised printer service)
      - service reachable after connect? (in optionalServices)
      - which driver detectModel() would pick (approximation of the scoring rules)
      - whether that driver speaks the device's protocol family
It is a static prediction from catalogue data, NOT a hardware test.
"""
import json, os, re, sys

try:
    import yaml
except ImportError:
    sys.exit('needs PyYAML (pip install pyyaml)')

# Which FOTITAS main-app driver speaks each OpenTLP protocol family (None = no FOTITAS driver).
FAMILY_TO_FOTITAS = {
    'tiny': 'gb0x', 'catprinter-v5g': 'gb0x?', 'catprinter-v5x': 'cat',
    'phomemo-m02': 'm02x?', 'phomemo-m110': 'm110', 'niimbot': 'niimbot',
}

def f16(h): return '0000%s-0000-1000-8000-00805f9b34fb' % h.lower()
def full(u):
    u = str(u).lower()
    return f16(u) if len(u) == 4 else u

def load_toh(root):
    recs = []
    for dp, _, fs in os.walk(os.path.join(root, 'devices')):
        for f in sorted(fs):
            if not f.endswith('.md'):
                continue
            t = open(os.path.join(dp, f), encoding='utf-8').read()
            m = re.match(r'^---\n(.*?)\n---', t, re.S)
            if m:
                d = yaml.safe_load(m.group(1)); d['_file'] = os.path.relpath(os.path.join(dp, f), root); recs.append(d)
    return sorted(recs, key=lambda d: ((d.get('protocol') or {}).get('family', ''), d['id']))

def load_fotitas(path):
    src = open(path, encoding='utf-8').read()
    block = re.search(r'const PRINTERS = \[(.*?)\n\];', src, re.S).group(1)
    printers = []
    for m in re.finditer(r"\{id: '(\w+)',.*?names: \[(.*?)\]\}", block):
        printers.append((m.group(1), re.findall(r"'([^']*)'", m.group(2))))
    svc_block = re.search(r'const SERVICES = \[(.*?)\];', src, re.S).group(1)
    services = {f16('ff00'), f16('ae30'), 'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
                '49535343-fe7d-4ae5-8fa9-9fafd205e455'}
    for short in re.findall(r"'([0-9a-f]{4})'", svc_block):
        services.add(f16(short))
    picker = {f16('ae30'), f16('af30'), f16('18f0'), 'e7810a71-73ae-499d-8c15-faa9aef0c3f2'}
    return printers, services, picker

def sample_name(d):
    ble = ((d.get('connectivity') or {}).get('ble') or {})
    ex = ble.get('name_examples')
    if ex:
        return str(ex[0])
    return str(d.get('model', '')).replace(' ', '')

def name_hit(printers, name):
    for pid, names in printers:
        if any(name.lower().startswith(n.lower()) for n in names):
            return pid
    return None

def predict(d, printers, services, picker):
    conn = d.get('connectivity') or {}
    fam = (d.get('protocol') or {}).get('family')
    if 'ble' not in conn:
        return dict(picker='no (not BLE)', reach='no', driver='-', verdict='unreachable: ' + '/'.join(conn) + ' only')
    ble = conn['ble'] or {}
    svc = full(ble['service_uuid']) if ble.get('service_uuid') else None
    if fam == 'niimbot':
        # NiimBlueLib (BleDefaultConfiguration.SERVICES) talks to every model through this one GATT
        # service; OpenTLP's FEE0 on D-series records is treated as an advertised UUID (conflict, see doc).
        svc = 'e7810a71-73ae-499d-8c15-faa9aef0c3f2'
    name = sample_name(d)
    hit = name_hit(printers, name)
    in_picker = bool(hit) or (svc in picker)
    reach = (svc in services) if svc else None
    # detectModel() approximation (see index.html "function detectModel")
    short = svc[4:8] if svc and svc.endswith('-0000-1000-8000-00805f9b34fb') else svc
    has_ae03 = fam == 'catprinter-v5x'
    is_ = lambda pid: name_hit([p for p in printers if p[0] == pid], name) is not None
    sc = {}
    if short == 'ae30':
        sc['cat'] = (3 if is_('cat') else 2) if has_ae03 else 0
        sc['gb0x'] = 0 if has_ae03 else (3 if is_('gb0x') else 2)
    if short == 'ff00' or svc == 'e7810a71-73ae-499d-8c15-faa9aef0c3f2':
        sc['m110'] = 3 if is_('m110') else 0
        sc['m02x'] = 2 if is_('m02x') else 1
    if svc == 'e7810a71-73ae-499d-8c15-faa9aef0c3f2':
        sc['niimbot'] = 3 if is_('niimbot') else 0
    if short in ('18f0', 'ffe0', 'fff0') or svc == '49535343-fe7d-4ae5-8fa9-9fafd205e455':
        sc['escpos'] = 2 if is_('escpos') else 1
    best = max(sc, key=sc.get) if sc and max(sc.values()) > 0 else None
    if not best and hit:
        best = hit + ' (name only)'
    want = FAMILY_TO_FOTITAS.get(fam)
    if svc is None:
        reach_s = 'unknown (no UUID in record)'
    else:
        reach_s = 'yes' if reach else 'NO (service not in optionalServices)'
    b = (best or '').split(' ')[0]
    if not best:
        verdict = 'no FOTITAS driver' if not want else 'not detected (driver exists)'
    elif want and b == want.rstrip('?'):
        verdict = 'family match' + (' (variant caveat)' if want.endswith('?') else '')
    elif want is None:
        verdict = 'WRONG DRIVER RISK: would get ' + b
    else:
        verdict = 'WRONG DRIVER RISK: would get ' + b + ', needs ' + want.rstrip('?')
    if reach is False and best:
        verdict += '; service unreachable'
    # head width: FOTITAS prints 384 px everywhere except Niimbot (nbWidth() name table in index.html)
    dots = (d.get('print') or {}).get('width_dots')
    if b == 'niimbot':
        fw = 384 if re.match(r'^(B1|B21|B203|B3S|B50)', name, re.I) else 192 if re.match(r'^B18', name, re.I) else 96
    elif b:
        fw = 384
    else:
        fw = None
    if fw and dots and dots != fw:
        verdict += '; width: FOTITAS %d vs record %d' % (fw, dots)
    if (d.get('protocol') or {}).get('variant') == 'prefixed':
        verdict += '; prefixed 12 51 78 dialect not in FOTITAS'
    if fam == 'niimbot' and b == 'niimbot':
        verdict += '; one FOTITAS job sequence vs 7 NiimBlueLib print tasks'
    return dict(picker='yes' if in_picker else 'no (needs ALL)', reach=reach_s, driver=best or '-', verdict=verdict)

def main():
    root, html = sys.argv[1], sys.argv[2]
    recs = load_toh(root)
    printers, services, picker = load_fotitas(html)
    rows, counts = [], {}
    for d in recs:
        p = predict(d, printers, services, picker)
        v = p['verdict']
        key = v.split(':')[0].split(' (')[0].split(';')[0]
        if key == 'family match':
            key = 'family match, with caveat' if (';' in v or 'variant' in v) else 'family match, no known caveat'
        counts[key] = counts.get(key, 0) + 1
        ble = ((d.get('connectivity') or {}).get('ble') or {})
        sv = ble.get('service_uuid') or ''
        sv = sv[4:8] if sv.endswith('-0000-1000-8000-00805f9b34fb') else (sv[:8] + '…' if sv else '—')
        pr = d.get('print') or {}
        rows.append('| `%s` | %s %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (
            d['id'], d.get('brand', ''), d.get('model', ''), (d.get('protocol') or {}).get('family', ''),
            '/'.join((d.get('connectivity') or {}).keys()), pr.get('width_dots') or '?', sv,
            d.get('status', ''), p['picker'], p['driver'], p['verdict']))
    print('Generated by scripts/compare-opentlp.py from %d OpenTLP records.\n' % len(recs))
    print('| Verdict | Devices |\n|---|---|')
    for k, v in sorted(counts.items(), key=lambda kv: -kv[1]):
        print('| %s | %d |' % (k, v))
    print('\n| OpenTLP id | Model | Family | Transport | Dots | Service | Upstream status | FOTITAS picker | FOTITAS driver | Prediction |')
    print('|---|---|---|---|---|---|---|---|---|---|')
    print('\n'.join(rows))
    print('\n(json) ' + json.dumps({'fotitas_names': dict(printers)}))

if __name__ == '__main__':
    main()
