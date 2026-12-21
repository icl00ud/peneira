// Packs src/ into dist/sem-spam-de-resgate-<version>.zip for the stores (Chrome, Edge, Firefox).
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');
const { version } = JSON.parse(fs.readFileSync(path.join(src, 'manifest.json'), 'utf8'));
fs.mkdirSync(dist, { recursive: true });
const out = path.join(dist, `sem-spam-de-resgate-${version}.zip`);
fs.rmSync(out, { force: true });
execFileSync('zip', ['-r', '-X', out, '.', '-x', 'icons/icon512.png', '-x', '.*'], { cwd: src, stdio: 'inherit' });
console.log('Built', out);
