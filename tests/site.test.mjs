import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../tools/gpc-sim.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = read('scripts/vaporsoft-launcher.gpc'), page = read('site/fortnite/index.html');
const DEMOS = new Function('return ' + read('site/fortnite/site.js').match(/const DEMOS = (\{[\s\S]*?\n  \});/)[1])();

// Plays a demo with the buttons the page has, and reports what happened along the way.
function play(name, input) {
  const z = GpcSim.create(src); z.run(3000); for (const k of DEMOS[name].on || []) z.press(k);
  const pull = z.get('pull'), screens = new Set(); let most = 0;
  for (const step of DEMOS[name][input]) {
    if (/fire$/.test(step)) z.pad.LT = z.pad.RT = step[0] === '+' ? 100 : 0;
    else {
      assert.ok(page.includes(`data-${input}="${step}"`), `the page has no ${step} button`);
      for (const k of step.split(' ')) z[input === 'key' ? 'keys' : 'pad'][k] = 100;
      z.tick(3); for (const k of step.split(' ')) z[input === 'key' ? 'keys' : 'pad'][k] = 0;
    }
    for (let i = 0; i < 40; i++) { z.tick(); screens.add(z.get('screen')); most = Math.max(most, z.out.RY || 0); }
  }
  return { z, screens, most, raised: z.get('pull') - pull };
}
for (const input of ['key', 'pad']) {
  test(`the demos do what they say (${input})`, () => {
    const on = play('on', input); assert.deepEqual([on.z.get('value[RECOIL_ON]'), on.z.get('value[ASSIST_ON]'), on.z.get('screen')], [1, 1, 0]); assert.ok(on.most > 8);
    const tune = play('tune', input); assert.equal(tune.raised, 15); assert.equal(tune.z.get('side'), -1); assert.ok(tune.screens.has(tune.z.get('TUNE'))); assert.equal(tune.z.get('screen'), 0); assert.equal(tune.z.get('value[ASSIST_ON]'), 0);
    const gun = play('gun', input); assert.equal(gun.z.get('slots[0]'), 3); assert.equal(gun.z.get('screen'), 0);
  });
}
