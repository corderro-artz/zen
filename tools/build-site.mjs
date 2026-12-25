// Builds the site into dist/: the game picker, one page per game, the script to download, and the design system files it uses.
// Run: npm run build
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import './gpc-sim.js';

const at = p => new URL('../' + p, import.meta.url);
const read = p => readFileSync(at(p), 'utf8');
const DS = 'node_modules/@vaporsoft-dev/design-system/';
// Zen Studio names the script after this file, so it is also the name people see there.
const FILE = '[FN] Vaporsoft Launcher.gpc', HREF = encodeURIComponent(FILE);
// Zen Studio Live opens the script at ?url= in its editor. The address must be public.
const STUDIO = 'https://zenstudio.collectivemindsstore.com/?url=' + encodeURIComponent('https://www.vaporsoft.dev/zen/fortnite/' + HREF);
const SOURCE = 'scripts/vaporsoft-launcher.gpc';
const src = read(SOURCE), version = JSON.parse(read('package.json')).version;
if (!src.split('\n', 1)[0].endsWith('Version ' + version)) throw new Error('The script and package.json have different versions.');
const z = GpcSim.create(src);

// Ask the script for each pull, so the page cannot disagree with it.
const guns = z.get('GUN'), names = z.get('NAME').map(([n, ...c]) => String.fromCharCode(...c.slice(0, n))), kinds = z.get('KIND_NAME');
z.run(3000);
// Entered as 100 with the pull off. The source lists these as zero and has no figure for the others.
const ZERO = ['Crown Holder AR', 'Infinite Crown Holder AR', "Zoro's Three Sword Style"];
const presets = z.get('SEASON').map(([first, count], season) => {
  z.get(`value[SEASON_ID] = ${season}`); z.get('load_guns()');
  const rows = guns.slice(first, first + count).map(([vert, ms, , preset, kind], i) => {
    z.get(`put_gun(0, ${i + 1})`);
    const listed = !(vert === 100 && !preset);
    return [kind, names[first + i], listed ? (vert / 100).toFixed(2) : ZERO.includes(names[first + i]) ? '0' : 'None listed', preset ? Math.round(z.get('ads_level') / 10) + '%' : 'Off'];
  });
  return { name: ['Treasure Hunters', 'Infinite Season 1'][season], kinds: kinds.map((k, n) => [k, rows.filter(r => r[0] === n).map(r => r.slice(1))]).filter(k => k[1].length) };
}).reverse();

// Components, from the design system package.
const PARTS = ['core', 'logo', 'button', 'header', 'snap-section', 'kanji-set', 'section-head', 'product-card', 'breadcrumb', 'feature-card', 'callout', 'panel', 'table', 'tabs', 'notice', 'spec-chip', 'kbd', 'link', 'release-card', 'download-row', 'motion-sets', 'code-window', 'footer'];
const css = root => ['ds/tokens/tokens.css', ...PARTS.map(p => `ds/css/parts/${p}.min.css`)].map(h => `<link rel="stylesheet" href="${root}${h}">`).join('\n');
const glyphs = read(DS + 'icons/glyphs.svg');
const icon = name => {
  const m = glyphs.match(new RegExp(`<symbol id="${name}-16"([^>]*)>(.*?)</symbol>`, 's')); if (!m) throw new Error('No icon ' + name);
  return `<svg class="i"${m[1]} aria-hidden="true">${m[2]}</svg>`;
};
const logo = read(DS + 'components/Header/snippet.html').match(/<a class="logo"[^>]*>(<svg.*?<\/svg>)/s)[1];

// Colours for the code window. Every line keeps its line break, so Copy gives back the exact script.
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const RULE = /(\/\/.*$)|("[^"]*")|\b(define|enum|const|string|int|int8|int16|uint8|init|main|function|if|else|for|while|return|TRUE|FALSE)\b|\b(\d+|0x[\da-fA-F]+)\b|\b(\w+)(?=\()/g;
const paint = line => {
  let out = '', end = 0;
  for (const m of line.matchAll(RULE)) {
    out += esc(line.slice(end, m.index)) + `<span class="${['c', 's', 'k', 'n', 'f'][m.slice(1).findIndex(Boolean)]}">${esc(m[0])}</span>`;
    end = m.index + m[0].length;
  }
  return out + esc(line.slice(end));
};
const code = src.trimEnd().split('\n').map(l => `<span class="l">${paint(l)}\n</span>`).join('');

// The Zen screen as a picture, for the game's card. One path, one step per lit pixel.
let dots = '';
const menu = GpcSim.create(src).run(3000);
for (const k of ['F1', 'DOWN', 'DOWN', 'DOWN', 'ENTER', 'ENTER']) menu.press(k);
menu.px.forEach((on, i) => { if (on) dots += `M${i % 128} ${i >> 7}h1v1h-1z`; });
const screen = `<svg class="screen" viewBox="-3 -3 134 70" role="img" aria-label="The script on the Zen screen"><path d="${dots}"/></svg>`;

const fill = { LOGO: logo, FILE, HREF, STUDIO, VERSION: version, SIZE: Math.round(Buffer.byteLength(src) / 1024) + ' KB', CODE: code, SCREEN: screen, SIM: read('tools/gpc-sim.js'), PROGRAM: GpcSim.toFunction(src, { RECOIL_ON: 'value[RECOIL_ON]' }), SEASONS: JSON.stringify(presets), GUNS: String(presets.flatMap(s => s.kinds.flatMap(k => k[1])).length) };
const page = (path, root) => {
  const values = { ...fill, CSS: css(root) };
  writeFileSync(at('dist/' + path), read('site/' + path)
    .replace(/\{\{i:([\w-]+)\}\}/g, (_, n) => icon(n))
    .replace(/\{\{k:([^}]+)\}\}/g, (_, n) => `<kbd class="kbd">${n}</kbd>`)
    .replace(/\{\{([A-Z]+)\}\}/g, (_, n) => { if (!(n in values)) throw new Error('No value for ' + n); return values[n]; }));
};

// Empty the folder but keep it, because the local preview server may have it open.
mkdirSync(at('dist'), { recursive: true });
for (const f of readdirSync(at('dist'))) rmSync(at('dist/' + f), { recursive: true });
mkdirSync(at('dist/fortnite'));
page('index.html', '');
page('fortnite/index.html', '../');
for (const f of ['site.css', 'favicon.svg', 'fortnite/site.js']) cpSync(at('site/' + f), at('dist/' + f));
cpSync(at(SOURCE), at('dist/fortnite/' + HREF));
cpSync(at(DS + 'tokens/tokens.css'), at('dist/ds/tokens/tokens.css'));
cpSync(at(DS + 'js/vaporsoft.js'), at('dist/ds/js/vaporsoft.js'));
cpSync(at(DS + 'fonts'), at('dist/ds/fonts'), { recursive: true });
for (const p of PARTS) cpSync(at(`${DS}css/parts/${p}.min.css`), at(`dist/ds/css/parts/${p}.min.css`));
writeFileSync(at('dist/.nojekyll'), '');
console.log(`dist/ built, version ${version}`);
