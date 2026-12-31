import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const source = file => readFile(new URL(file, import.meta.url), 'utf8');
const filenames = [
  'QR8bitByte', 'QRBitBuffer', 'QRErrorCorrectLevel', 'QRMaskPattern', 'QRMath',
  'QRMode', 'QRPolynomial', 'QRRSBlock', 'QRUtil', 'index'
];
const cards = JSON.parse(await source('cards.json'));
if (!Array.isArray(cards) || cards.length < 16 || cards.length > 1296 ||
    cards.some(card => !/^[0-9A-Z]{2}$/.test(card.id) || !card.en?.trim() || !card['zh-Hant']?.trim()) ||
    new Set(cards.map(card => card.id)).size !== cards.length) {
  throw Error('Use 16–1,296 bilingual cards with unique two-character IDs.');
}
const json = JSON.stringify(cards);
const version = createHash('sha256').update(json).digest('hex').slice(0, 12);
const modules = await Promise.all(filenames.map(async name =>
  `'./${name}': function(module, require) {\n${await source('vendor/' + name + '.js')}\n}`));
const encoder = `
const QRCode = (() => {
  const modules = {${modules.join(',\n')}};
  const loaded = new Map();
  function require(name) {
    if (!loaded.has(name)) {
      const module = { exports: {} };
      loaded.set(name, module);
      modules[name](module, require);
    }
    return loaded.get(name).exports;
  }
  return require('./index');
})();`;
const wasm = await readFile(new URL('vendor/reader.wasm', import.meta.url), 'base64');
const reader = `
const readQr = (() => {
  ${await source('vendor/reader.js')}
  let initialized = false;
  return async image => {
    if (!initialized) {
      const bytes = Uint8Array.from(atob('${wasm}'), char => char.charCodeAt(0));
      d$({ overrides: { wasmBinary: bytes.buffer } });
      initialized = true;
    }
    const results = await p$(image, { formats: ['QRCode'], maxNumberOfSymbols: 2 });
    return results.length === 1 && results[0].isValid ? results[0].text : null;
  };
})();`;
// Use the latest source revision, since a Pages build is committed separately.
const resultFromGit = spawnSync('git', [
  'log', '-1', '--format=%H%n%cs', '--',
  'app.js', 'build.mjs', 'cards.json', 'game.js', 'page.html', 'style.css',
  'THIRD_PARTY.md', 'vendor', 'docs/icons', 'docs/manifest.webmanifest'
], { cwd: new URL('.', import.meta.url), encoding: 'utf8' });
const [revision, date] = resultFromGit.stdout?.trim().split('\n') ?? [];
const release = {
  revision: /^[0-9a-f]{40}$/.test(revision) ? revision : null,
  year: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.slice(0, 4) : String(new Date().getUTCFullYear())
};
const notices = await source('THIRD_PARTY.md') + '\n' + await source('vendor/Apache-2.0.txt');
const script = [
  '/*\n' + notices + '\n*/',
  'const CARDS = ' + json.replaceAll('<', '\\u003c') + ';',
  'const LIBRARY_VERSION = ' + JSON.stringify(version) + ';',
  'const RELEASE = ' + JSON.stringify(release) + ';',
  encoder, reader, await source('game.js')
].join('\n').replace(/<\/script/gi, '<\\/script');
const [template, css, app] = await Promise.all([source('page.html'), source('style.css'), source('app.js')]);
const favicon = await readFile(new URL('docs/icons/favicon.png', import.meta.url), 'base64');
const result = template
  .replace('/* FAVICON */', () => favicon)
  .replace('/* CSS */', () => css)
  .replace('/* ENGINE */', () => script)
  .replace('/* APP */', () => app);
await writeFile(new URL('index.html', import.meta.url), result);
