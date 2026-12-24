/* ---------------- FIRST PRINT: find the printer, print a test, done ---------------- */
function wzTest(){
  const c = document.createElement('canvas'); c.width = W; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, 300); x.fillStyle = '#000';
  x.font = 'bold 34px "Space Mono",monospace'; x.textAlign = 'center'; x.fillText('HELLO!', W / 2, 50);
  x.font = '14px "Space Mono",monospace'; x.fillText('FOTITAS first print · ' + new Date().toLocaleDateString(), W / 2, 76);
  for(let i = 0; i < 8; i++){ const g = Math.round(i * 255 / 7); x.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; x.fillRect(16 + i * 44, 96, 44, 50); }
  x.fillStyle = '#000'; for(let i = 0; i < W; i += 8) x.fillRect(i, 160, 4, 20); x.strokeRect(8.5, 190.5, W - 17, 96);
  x.font = 'bold 13px "Space Mono",monospace'; x.fillText('grey steps · lines · box edge', W / 2, 214); x.fillText('All 8 steps different? Box edges on paper?', W / 2, 240); x.fillText('Then your printer is ready ♥', W / 2, 266);
  return c;
}

