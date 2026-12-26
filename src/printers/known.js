'use strict';
/* Printers whose name looked like another printer's, so they got the wrong commands. Known by name, no driver here: nothing is sent.
   Nelko P21 / P22 were read as "P2…" = Phomemo P2 (docs/PRINTERS.md §2). They speak TSPL text on a 96-dot head (merlinschumacher/nelko-p21-capture). Plain script, needs legacy/. */
{
  const m = {id: 'nk_p21', label: 'Nelko P21 / P22 (12 mm labels)', drv: 'none', names: ['P21', 'P22', 'Nelko'], w: 96, dpi: 203, ev: 'none', note: 'known printer, driver not released yet'};
  m.res = m.names.map(n => ({len: n.length, re: new RegExp('^' + n, 'i')})); PRINTER_MODELS.push(m); MODEL_BY_ID[m.id] = m;
}
