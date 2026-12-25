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
  const pull = z.get('pull'), screens = new Set(); let most = 0, taps = 0, was = 0;
  for (const step of DEMOS[name][input]) {
    if (/fire$/.test(step)) z.pad.LT = z.pad.RT = step[0] === '+' ? 100 : 0;
    else {
      assert.ok(page.includes(`data-${input}="${step}"`), `the page has no ${step} button`);
      for (const k of step.split(' ')) z[input === 'key' ? 'keys' : 'pad'][k] = 100;
      z.tick(3); for (const k of step.split(' ')) z[input === 'key' ? 'keys' : 'pad'][k] = 0;
    }
    for (let i = 0; i < 40; i++) { z.tick(); screens.add(z.get('screen')); most = Math.max(most, z.out.RY || 0); if (z.out.RT && !was) taps++; was = z.out.RT; }
  }
  return { z, screens, most, taps, raised: z.get('pull') - pull };
}
test('the page can ask its built program everything it needs', () => {
  const program = new Function('return ' + read('tools/build-site.mjs').match(/toFunction\((src.*?)\), GUNS/)[1].replace(/^src,?\s*/, '').replace(/^$/, '{}'))();
  const z = GpcSim.create(new Function('return ' + GpcSim.toFunction(src, program))()); z.run(3000);
  const asked = [...read('site/fortnite/site.js').matchAll(/zen\.get\('([^']+)'\)/g)].map(m => m[1]); assert.ok(asked.length);
  for (const n of asked) assert.equal(typeof z.get(n), 'number', n);
});
for (const input of ['key', 'pad']) {
  test(`the demos do what they say (${input})`, () => {
    const on = play('on', input); assert.deepEqual([on.z.get('value[RECOIL_ON]'), on.z.get('value[ASSIST_ON]'), on.z.get('screen')], [1, 1, 0]); assert.ok(on.most > 8);
    const tune = play('tune', input); assert.equal(tune.raised, 15); assert.equal(tune.z.get('side'), -1); assert.ok(tune.screens.has(tune.z.get('TUNE'))); assert.equal(tune.z.get('screen'), 0); assert.equal(tune.z.get('value[ASSIST_ON]'), 0);
    const rapid = play('rapid', input); assert.equal(rapid.z.get('value[FIRE_RAPID]'), 1); assert.equal(rapid.z.get('GUN[gun_row][KIND]'), rapid.z.get('PISTOL')); assert.ok(rapid.taps > 2, `${rapid.taps} taps`);
    const gun = play('gun', input); assert.equal(gun.z.get('slots[0]'), gun.z.get('LIST[2]')); assert.equal(gun.z.get('screen'), 0);
  });
}
