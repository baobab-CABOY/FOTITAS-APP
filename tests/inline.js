// Task 1.7: index.html now loads css/app.css, i18n/data.js and legacy/NN-name.js as separate files.
// jsdom (runScripts:'dangerously', no resource loader) does not fetch them, so every jsdom test reads the
// page through this helper: it puts those files back inline, in the same place and order, as the page had
// them before the split. vendor/ scripts stay as <script src> (tests never loaded them; t24 injects its own).
// A file that has no such links (an old copy from versions/) comes back unchanged.
const fs = require('fs');
const path = require('path');

const LOCAL = /^(?:legacy|i18n|css|src)\//;

function inline(htmlPath){
  const root = path.dirname(path.resolve(htmlPath));
  const html = fs.readFileSync(htmlPath, 'utf8');
  const read = href => fs.readFileSync(path.join(root, href.split('?')[0]), 'utf8');
  return html.replace('<head>', "<head><script>try{localStorage.setItem('fotitasShell','classic')}catch(_){}</script>")   /* V2.0: these tests press the buttons of the classic screens; the new ones have tests/shell.py */
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => LOCAL.test(href) ? '<style>' + read(href).replace(/url\('\.\.\//g, "url('") + '</style>' : m)
    .replace(/<script([^>]*?) src="([^"]+)"><\/script>/g, (m, attrs, href) => LOCAL.test(href) ? '<script' + attrs + '>' + read(href) + '</script>' : m);
}

module.exports = inline;

// CLI: node tests/inline.js [index.html] [out.html]   writes one self-contained copy (handy for a quick look)
if(require.main === module){
  const src = process.argv[2] || path.join(__dirname, '..', 'index.html');
  const out = process.argv[3] || path.join(__dirname, '.build', 'index.html');
  fs.mkdirSync(path.dirname(out), {recursive: true});
  fs.writeFileSync(out, inline(src));
  console.log('wrote', out);
}
