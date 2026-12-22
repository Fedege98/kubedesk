// Copies xterm into the app folder, so the terminal does not depend on the internet.
const fs = require('fs');
const path = require('path');
const dest = path.join(__dirname, '..', 'app', 'vendor');
fs.mkdirSync(dest, { recursive: true });
for (const [pkg, file] of [['xterm', 'lib/xterm.js'], ['xterm-addon-fit', 'lib/xterm-addon-fit.js']]) {
  const src = require.resolve(path.join(pkg, file));
  fs.copyFileSync(src, path.join(dest, path.basename(file)));
  console.log('copiato', path.basename(file));
}
