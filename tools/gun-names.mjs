// Turns the gun names in the script into letters the Zen can read one by one, so long names can scroll,
// and sorts the menu's gun list by type and then A to Z.
// The name to edit is the comment at the end of each row. Then run: node tools/gun-names.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../scripts/vaporsoft-launcher.gpc', import.meta.url);
const letters = src => src.replace(/(\/\/ NAMES BEGIN\n)([\s\S]*?)(\n *\/\/ NAMES END)/, (_, a, body, b) => {
  const lines = body.split('\n'), name = l => l.match(/\}[, ] *\/\/ (.+)$/)?.[1];
  const names = lines.map(name).filter(Boolean), width = Math.max(...names.map(n => n.length));
  for (const n of names) if (!/^[ -~]+$/.test(n)) throw new Error('Plain letters only: ' + n);
  let left = names.length;
  return a + lines.map(l => {
    const n = name(l); if (!n) return l;
    const row = [n.length, ...n].map((c, i) => i ? c.charCodeAt(0) : c);
    return `    { ${[...row, ...Array(width - n.length).fill(0)].join(', ')} }${--left ? ',' : ' '} // ${n}`;
  }).join('\n') + b;
});
// The order the menu lists guns in, and where each type starts.
const sort = src => {
  const part = (a, b) => src.split(a)[1].split(b)[0], names = [...part('// NAMES BEGIN', '// NAMES END').matchAll(/\}[, ] *\/\/ (.+)$/gm)].map(m => m[1]);
  const kinds = part('enum { AR,', '}').split(',').map(k => k.trim()); kinds.unshift('AR');
  const guns = [...part('const int16 GUN[][] = {', '\n};').matchAll(/^ +\{ .*?, ([A-Z]+), \d+, [A-Z]+ \}/gm)].map((m, i) => ({ id: i + 1, kind: kinds.indexOf(m[1]), name: names[i] }));
  if (guns.length !== names.length || !src.includes(`define GUN_COUNT = ${guns.length};`)) throw new Error(`${names.length} names and ${guns.length} guns. Both must match GUN_COUNT.`);
  guns.sort((a, b) => a.kind - b.kind || a.name.localeCompare(b.name, 'en'));
  const group = kinds.map((_, k) => `{ ${guns.findIndex(g => g.kind === k)}, ${guns.filter(g => g.kind === k).length} }`);
  const list = guns.map(g => g.id).join(', ').replace(/(.{1,96})(, |$)/g, '    $1$2\n').replace(/ +\n/g, '\n').trimEnd();
  return src.replace(/(\/\/ LIST BEGIN\n)[\s\S]*?(\/\/ LIST END)/, (_, a, b) => `${a}const uint8 GROUP[][] = { ${group.join(', ')} };\nconst uint8 LIST[] = {\n${list}\n};\n${b}`);
};
export const encode = src => sort(letters(src));
if (process.argv[1]?.endsWith('gun-names.mjs')) writeFileSync(file, encode(readFileSync(file, 'utf8')));
