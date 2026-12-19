// Build the download and its notices from the locked dependency tree.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8').replace(/\r\n?/g, '\n').trim();
const escapeText = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const fontDir = 'node_modules/@fontsource-variable/manrope';
const fontFile = fontDir + '/files/manrope-latin-wght-normal.woff2';
const check = process.argv.includes('--check');

const result = await build({
  absWorkingDir: root,
  entryPoints: ['src/decrypt-worker.js'],
  outfile: 'worker.js',
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  platform: 'browser',
  charset: 'ascii',
  target: 'es2022',
  legalComments: 'inline',
  metafile: true
});

// Include each package that contributes code, even when two versions are
// installed in different folders. The font is embedded separately below.
const packagePaths = new Set([fontDir]);
for (const input of Object.keys(result.metafile.outputs['worker.js'].inputs)) {
  if (!input.startsWith('node_modules/')) continue;
  let dir = dirname(input);
  while (dir !== '.' && !existsSync(join(root, dir, 'package.json'))) {
    dir = dirname(dir);
  }
  if (dir === '.') throw Error('Missing package metadata for ' + input);
  packagePaths.add(dir.replaceAll('\\', '/'));
}

const licenseBlocks = [];
for (const path of [...packagePaths].sort()) {
  const pkg = JSON.parse(read(path + '/package.json'));
  const filename = ['LICENSE', 'LICENSE.md', 'LICENSE.txt']
    .find(name => existsSync(join(root, path, name)));
  if (!filename || !pkg.license) throw Error('Review license for ' + pkg.name);
  const licenseText = read(path + '/' + filename);
  if (!licenseText.length) throw Error('Empty license for ' + pkg.name);
  licenseBlocks.push([
    pkg.name + ' ' + pkg.version + ' (' + pkg.license + ')',
    'https://www.npmjs.com/package/' + pkg.name + '/v/' + pkg.version,
    '',
    licenseText
  ].join('\n'));
}
const divider = '\n\n' + '='.repeat(70) + '\n\n';
const notices = [
  'Age Player | Third-party notices\n\nThe following components retain their own licenses.',
  ...licenseBlocks
].join(divider);
const allLicenses = ['Age Player | Original project files\n\n' + read('LICENSE'), notices].join(divider);

const main = [read('src/poster.js'), read('src/player.js')].join('\n');
const hash = createHash('sha256').update(main).digest('base64');
const packed = Buffer.from(result.outputFiles[0].contents).toString('base64');
const font = readFileSync(join(root, fontFile)).toString('base64');
const html = read('src/shell.html')
  .replace('@@STYLE@@', () => read('src/player.css'))
  .replace('@@FONT@@', () => font)
  .replace('@@WORKER@@', () => packed)
  .replace('@@HASH@@', () => hash)
  .replace('@@NOTICES@@', () => escapeText(allLicenses))
  .replace('@@SCRIPT@@', () => main);
if (/@@[A-Z]+@@/.test(html)) throw Error('Unfilled build template');

for (const [file, text] of [['AgePlayer.html', html], ['THIRD_PARTY_NOTICES.txt', notices]]) {
  const target = join(root, file);
  if (check) {
    if (!existsSync(target) || read(file) !== text) {
      throw Error(file + ' needs an update. Run npm run build.');
    }
    console.log('Matches source:', file);
  } else {
    writeFileSync(target, text + '\n', 'utf8');
    console.log('Wrote', file);
  }
}
