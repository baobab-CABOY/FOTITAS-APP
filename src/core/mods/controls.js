'use strict';
/* ONE CONTROL, made the same way everywhere (generators, DIY mods, and every new mod). No raw HTML: names come from people's files too.
   modControl({id?, type, label, value, min?, max?, step?, options?, placeholder?, maxLength?}, change?) → {el, input, get, set}
     type     'range' | 'select' | 'check' | 'text' | 'area'
     options  for select: [value, 'words'] pairs, or plain values
     change   called with the new value. Moving a slider calls it all the time, the others once.
   el goes on the page. A slider shows its number. Example: box.append(modControl({type: 'range', label: 'Size', min: 1, max: 9, value: 3}, v => draw()).el) */
function modControl(c, change){
  const make = (t, k) => { const e = document.createElement(t); if(k) e.className = k; return e; }, el = make('label', c.type === 'check' ? 'chk' : 'sl'), name = make('span'); name.textContent = c.label;
  const input = make(c.type === 'select' ? 'select' : c.type === 'area' ? 'textarea' : 'input'); if(c.id) input.id = c.id; let get = () => input.value, set = v => { input.value = v; }, when = 'input';
  if(c.type === 'check'){ input.type = 'checkbox'; get = () => input.checked; set = v => { input.checked = !!v; }; when = 'change'; el.append(input, ' ', name); }
  else if(c.type === 'select'){ const all = (c.options || []).map(o => Array.isArray(o) ? o : [o, String(o)]); all.forEach(([v, t]) => { const o = make('option'); o.value = String(v); o.textContent = t; input.append(o); });
    get = () => { const o = all.find(z => String(z[0]) === input.value); return o ? o[0] : input.value; }; set = v => { input.value = String(v); }; when = 'change'; el.append(name, input); }
  else if(c.type === 'range'){ const n = make('b'); input.type = 'range'; input.min = c.min; input.max = c.max; input.step = c.step || 1; get = () => +input.value; set = v => { input.value = v; n.textContent = input.value; }; input.addEventListener('input', () => { n.textContent = input.value; }); el.append(name, ' ', n, input); }
  else { if(c.type === 'area') input.rows = 3; input.placeholder = c.placeholder || ''; if(c.maxLength) input.maxLength = c.maxLength; el.append(name, input); }
  set(c.value === undefined ? '' : c.value); if(change) input.addEventListener(when, () => change(get())); return {el, input, get, set}; }
