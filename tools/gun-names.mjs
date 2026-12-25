// Turns the gun names in the script into letters the Zen can read one by one, so long names can scroll.
// The name to edit is the comment at the end of each row. Then run: node tools/gun-names.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../scripts/vaporsoft-launcher.gpc', import.meta.url);
export const encode = src => src.replace(/(\/\/ NAMES BEGIN\n)([\s\S]*?)(\n *\/\/ NAMES END)/, (_, a, body, b) => {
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
if (process.argv[1]?.endsWith('gun-names.mjs')) writeFileSync(file, encode(readFileSync(file, 'utf8')));
