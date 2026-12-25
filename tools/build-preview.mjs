// Builds docs/launcher-preview.html, a page that runs the real launcher script in the simulator.
// Run: node tools/build-preview.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import './gpc-sim.js';

const at = p => new URL('../' + p, import.meta.url);
const read = p => readFileSync(at(p), 'utf8');
const src = read('scripts/vaporsoft-launcher.gpc');
const z = GpcSim.create(src);
const icons = z.get('CAT_NAME').map((n, i) => [n, z.get('ICON_BIG')[i]]);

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

const page = read('tools/preview.html')
  .replace('/*SIM*/', () => read('tools/gpc-sim.js'))
  .replace('/*PROGRAM*/', () => GpcSim.toFunction(src))
  .replace('/*ICONS*/', () => JSON.stringify(icons))
  .replace('/*SEASONS*/', () => JSON.stringify(presets));
writeFileSync(at('docs/launcher-preview.html'), page);
