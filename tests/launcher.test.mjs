import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../tools/gpc-sim.js';
import { encode } from '../tools/gun-names.mjs';

const src = readFileSync(new URL('../scripts/vaporsoft-launcher.gpc', import.meta.url), 'utf8');
const make = (old = {}) => GpcSim.create(src, { vars: { ...old.vars }, bvars: { ...old.bvars } });
const fresh = old => make(old).run(3000);
// Recoil control starts off, so most tests switch it on first.
const ready = old => { const z = fresh(old); z.get('value[RECOIL_ON] = 1'); return z; };
const lit = z => z.px.reduce((a, b) => a + b, 0);
const keys = (z, list) => { for (const k of list.split(' ').filter(Boolean)) z.press(k); return z; };
const setting = (z, name) => z.get(`value[${name}]`);
const nameOf = row => String.fromCharCode(...row.slice(1, row[0] + 1));
const gunName = z => (z.get('slots[slot]') ? nameOf(z.get('NAME[gun_row]')) : 'None');
const is = (z, screen) => assert.equal(z.get('screen'), z.get(screen));
const NAMES = make().get('NAME').map(nameOf);
const pick = (z, name) => { const id = NAMES.indexOf(name) + 1; assert.ok(id, name); z.get(`put_gun(slot, ${id})`); z.get('wake()'); z.tick(); return z; };
const pad = (z, b, v = 100) => { z.pad[b] = v; z.tick(2); z.pad[b] = 0; return z.tick(2); };

// Holds View, presses another button, then lets both go.
const combo = (z, b) => { z.pad.VIEW = 100; z.tick(2); pad(z, b); z.pad.VIEW = 0; return z.tick(10); };

// Average right-stick output while aiming and firing.
function fire(z, ms, stick = {}) {
  Object.assign(z.pad, { LT: 100, RT: 100, ...stick });
  let x = 0, y = 0; const n = Math.ceil(ms / z.dt);
  for (let i = 0; i < n; i++) { z.tick(); x += z.out.RX || 0; y += z.out.RY || 0; }
  Object.assign(z.pad, { LT: 0, RT: 0, RX: 0, RY: 0 }); z.run(600);
  return { x: x / n, y: y / n };
}
// Expected pull past the deadzone while aiming, at the default settings.
const pullOf = (vert, ms, sens = 13) => vert * 5 / sens / ms;
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not within ${d} of ${b}`);

test('boot plays and never blocks play', () => {
  const z = make(); z.run(200); const early = lit(z);
  for (let t = 0; t < 2600; t += 10) { z.tick(); assert.equal(z.blocked, false); }
  assert.ok(early > 0 && lit(z) > early); assert.equal(z.get('booting'), 0);
});
test('F1 skips the boot and opens the menu', () => {
  const z = make().run(100); z.press('F1'); is(z, 'MENU'); assert.equal(z.get('booting'), 0);
});
test('LT + Menu opens the menu, Menu alone does not', () => {
  const z = ready(); pad(z, 'MENU'); is(z, 'PLAY');
  z.pad.LT = 100; z.pad.MENU = 100; z.tick(2); is(z, 'MENU'); assert.equal(z.blocked, true);
});
test('outputs stay blocked until the closing key is released', () => {
  const z = keys(ready(), 'F1'); z.pad.B = 100; z.tick(3); is(z, 'PLAY'); assert.equal(z.blocked, true);
  z.pad.B = 0; z.tick(); assert.equal(z.blocked, false);
});
test('the rail wraps both ways', () => {
  const z = keys(ready(), 'F1 UP'); assert.equal(z.get('cat'), z.get('CAT_COUNT') - 1);
  z.press('DOWN'); assert.equal(z.get('cat'), 0);
});
test('long pages scroll, and wrap', () => {
  const z = keys(ready(), 'F1 DOWN DOWN DOWN DOWN ENTER'); assert.equal(z.get('top'), 0);
  keys(z, 'DOWN DOWN DOWN DOWN DOWN'); assert.deepEqual([z.get('row'), z.get('top')], [5, 2]);
  z.press('DOWN'); assert.deepEqual([z.get('row'), z.get('top')], [0, 0]);
});
test('numbers clamp, and holding a key repeats', () => {
  const z = keys(ready(), 'F1 DOWN DOWN DOWN ENTER DOWN'); assert.equal(setting(z, 'RECOIL_STRENGTH'), 100);
  z.press('RIGHT'); assert.equal(setting(z, 'RECOIL_STRENGTH'), 105);
  z.keys.RIGHT = 1; z.run(5000); z.keys.RIGHT = 0; z.tick(); assert.equal(setting(z, 'RECOIL_STRENGTH'), 250);
});
test('settings survive a restart, and bad saves fall back', () => {
  const z = keys(fresh(), 'F1 DOWN DOWN DOWN ENTER ENTER BACKSPACE'); assert.equal(setting(z, 'RECOIL_ON'), 1);
  const writes = z.writes; keys(z, 'BACKSPACE'); assert.equal(z.writes, writes);
  assert.equal(setting(make(z), 'RECOIL_ON'), 1);
  assert.equal(setting(make({ vars: { ...z.vars, 2: 99 } }), 'RECOIL_ON'), 0);
});
test('light follows the palette and the Light setting', () => {
  const z = ready(); assert.deepEqual(z.light, [73, 24, 34]); z.press('F1'); assert.deepEqual(z.light, [161, 31, 49]);
  keys(z, 'UP ENTER ENTER'); assert.deepEqual(z.light, [0, 0, 0]);
});
test('screen sleeps after the delay, and a slot change wakes it', () => {
  const z = ready(); assert.ok(lit(z) > 0); z.run(10100); assert.equal(lit(z), 0); combo(z, 'RB'); assert.ok(lit(z) > 0);
});
test('an idle screen does not redraw', () => {
  const z = keys(ready(), 'F1'); let n = z.clears; z.run(3000); assert.equal(z.clears, n);
  z.press('F1'); n = z.clears; z.run(3000); assert.equal(z.clears, n);
});

// Presets
test('every gun is listed once, by type and then A to Z', () => {
  const z = ready(), guns = z.get('GUN'), list = z.get('LIST'), kinds = z.get('KIND_NAME'); let next = 0;
  assert.deepEqual([NAMES.length, guns.length, list.length], Array(3).fill(z.get('GUN_COUNT'))); assert.equal(new Set(NAMES).size, NAMES.length);
  z.get('GROUP').forEach(([first, count], kind) => {
    assert.equal(first, next); next += count; const ids = list.slice(first, next), names = ids.map(i => NAMES[i - 1]);
    assert.ok(count && ids.every(i => guns[i - 1][4] === kind), kinds[kind]); assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'en')));
  });
  assert.equal(next, list.length); assert.equal(kinds.length, z.get('KIND_COUNT')); assert.equal(encode(src), src, 'run tools/gun-names.mjs');
  assert.deepEqual(z.get('LOADOUT').map(i => NAMES[i - 1] || ''), ['Shield Breaker AR', 'Knock Tally Shotgun', 'Hailstorm', '', '']);
  assert.ok(z.get('TUNE_BASE') + NAMES.length * 2 <= 1024);
});
test('guns from every season since Chapter 7 Season 2 are there', () => {
  for (const n of ['Nemesis AR', 'Chaos Reloader Shotgun', 'Spire Rifle', 'Stinger SMG', 'Drum Gun', 'Pump Shotgun', 'Hammer Assault Rifle', 'Striker AR']) assert.ok(NAMES.includes(n), n);
});
test('presets cancel the climb that is left when the next shot fires', () => {
  const z = ready(), names = z.get('NAME').map(nameOf);
  z.get('GUN').forEach(([vert, ms, mag, preset], i) => {
    const rule = Math.round(20 * Math.exp(-6 * Math.max(0, ms - 200) / 1000)) * 5;
    assert.ok(preset === rule || (vert === 100 && preset === 0), `${names[i]} is ${preset}, expected ${rule}`); assert.ok(mag > 0);
  });
});
test('default pulls are gentle, and ordered by how hard each gun kicks', () => {
  const z = ready(), at = n => fire(pick(z, n), 1016).y - 8;
  const [shield, hail, striker, stampede, veiled] = ['Shield Breaker AR', 'Hailstorm', 'Striker AR', 'Stampede SMG', 'Veiled Precision SMG'].map(at);
  assert.ok(shield > hail && hail > striker && striker > stampede && stampede > veiled, `${[shield, hail, striker, stampede, veiled]}`);
  assert.ok(shield < 2.6 && veiled > 0.5);
});
test('a very low sensitivity cannot pull past the limit', () => {
  const z = pick(ready(), 'Shield Breaker AR'); z.get('value[GAME_ADS_Y] = 1'); z.get('value[RECOIL_STRENGTH] = 250'); z.get('prepare_gun()'); assert.ok(fire(z, 500).y <= 68);
});

// Gun browser
test('Guns goes type, gun, slot', () => {
  const z = keys(ready(), 'F1 ENTER'); assert.deepEqual([z.get('depth'), z.get('page_rows()')], [1, 7]);
  keys(z, 'DOWN ENTER'); assert.deepEqual([z.get('depth'), z.get('page_rows()'), z.get('KIND_NAME[pick_kind]')], [2, z.get('GROUP[1][COUNT]'), 'SMG']);
  keys(z, 'DOWN DOWN ENTER'); assert.equal(z.get('depth'), 3); assert.equal(z.get('row'), z.get('slot'));
  keys(z, 'DOWN DOWN DOWN ENTER'); assert.equal(z.get('slots[3]'), z.get('LIST[GROUP[1][FIRST] + 2]'));
  assert.deepEqual([z.get('depth'), z.get('row')], [2, 2]); assert.equal(make(z).get('slots[3]'), z.get('slots[3]'));
});
test('Back climbs one level and remembers the row', () => {
  const z = keys(ready(), 'F1 ENTER DOWN DOWN ENTER DOWN ENTER BACKSPACE'); assert.deepEqual([z.get('depth'), z.get('row')], [2, 1]);
  z.press('LEFT'); assert.deepEqual([z.get('depth'), z.get('row')], [1, 2]); z.press('BACKSPACE'); assert.equal(z.get('depth'), 0); is(z, 'MENU');
});
test('every gun can be reached from the menu once', () => {
  const z = keys(ready(), 'F1 ENTER'), seen = [];
  for (let k = 0; k < 7; k++) { z.press('ENTER'); const n = z.get('page_rows()'); for (let g = 0; g < n; g++) seen.push(z.get(`nth_gun(${g})`)); keys(z, 'BACKSPACE DOWN'); }
  assert.deepEqual(seen.sort((a, b) => a - b), NAMES.map((_, i) => i + 1));
});

// Recoil
test('presets pull in proportion to each gun with no tuning', () => {
  const z = ready();
  for (const [name, vert, ms] of [['Striker AR', 351, 127], ['Shield Breaker AR', 473, 82], ['Stampede SMG', 180, 77], ['Veiled Precision SMG', 180, 96]])
    near(fire(pick(z, name), 1016).y, pullOf(vert, ms) + 8, 0.1);
});
test('slow guns pull once per shot, then let go', () => {
  const z = pick(ready(), 'Infinite Lancehead Pistol'); Object.assign(z.pad, { LT: 100, RT: 100 }); let on = 0;
  for (let i = 0; i < 200; i++) { z.tick(); if (z.out.RY) on++; }
  assert.ok(on > 85 && on < 115, `${on}`);
});
test('single-shot guns ship with recoil off', () => { assert.equal(fire(pick(ready(), 'Thunder Shotgun'), 1000).y, 0); });
test('no pull unless aiming and firing, or when switched off', () => {
  const z = pick(ready(), 'Striker AR');
  z.pad.RT = 100; z.run(500); assert.equal(z.out.RY || 0, 0); z.pad.RT = 0; z.pad.LT = 100; z.run(500); assert.equal(z.out.RY || 0, 0); z.pad.LT = 0;
  keys(z, 'F1 DOWN DOWN DOWN ENTER ENTER F1'); assert.equal(fire(z, 500).y, 0);
});
test('hip fire uses look speed when it is on', () => {
  const z = pick(ready(), 'Striker AR'); keys(z, 'F1 DOWN DOWN DOWN ENTER DOWN DOWN ENTER F1'); assert.equal(setting(z, 'RECOIL_HIP'), 1);
  near(fire(z, 1016, { LT: 0 }).y, 2 * pullOf(351, 127, 42) + 8, 0.1);
});
test('the Infinite Striker keeps pulling through its bigger magazine', () => {
  const z = ready(); z.get('value[RECOIL_FADE] = 100'); pick(z, 'Infinite Striker AR'); Object.assign(z.pad, { LT: 100, RT: 100 }); z.run(30 * 127); assert.ok(z.out.RY > 0);
});
test('pull stops when the magazine would be empty', () => {
  const z = pick(ready(), 'Striker AR'); Object.assign(z.pad, { LT: 100, RT: 100 }); z.run(25 * 127 + 300); assert.equal(z.out.RY || 0, 0);
});
test('your own aim is added to, never replaced', () => {
  const z = pick(ready(), 'Striker AR');
  near(fire(z, 1016, { RY: -60 }).y, -59, 0.3); near(fire(z, 1016, { RY: 40 }).y, 41, 0.3);
  const s = fire(z, 1016, { RX: 50 }); near(s.x, 50, 2); assert.ok(s.y > 0.9);
  assert.ok(fire(z, 1016, { RY: 100 }).y <= 100);
});

// Your sensitivity
test('the Game page takes each in-game sensitivity and the deadzone', () => {
  const z = keys(ready(), 'F1 DOWN DOWN ENTER'); assert.equal(z.get('CAT_NAME[cat]'), 'Game'); assert.equal(z.get('page_rows()'), 5);
  assert.deepEqual(['GAME_LOOK_X', 'GAME_LOOK_Y', 'GAME_ADS_X', 'GAME_ADS_Y', 'GAME_DEADZONE'].map(n => setting(z, n)), [42, 42, 13, 13, 8]);
  keys(z, 'RIGHT DOWN RIGHT DOWN RIGHT DOWN RIGHT DOWN RIGHT F1');
  assert.deepEqual(['GAME_LOOK_X', 'GAME_LOOK_Y', 'GAME_ADS_X', 'GAME_ADS_Y', 'GAME_DEADZONE'].map(n => setting(fresh(z), n)), [43, 43, 14, 14, 9]);
});
test('the pull moves the camera the same amount at any vertical sensitivity', () => {
  const at = sens => { const z = pick(ready(), 'Hailstorm'); z.get(`value[GAME_ADS_Y] = ${sens}`); z.get('prepare_gun()'); return (fire(z, 1016).y - 8) * sens; };
  const base = at(13); for (const s of [8, 10, 20, 26, 40]) near(at(s) / base, 1, 0.1);
});
test('aiming halves the kick, so it needs half the pull of hip fire at the same sensitivity', () => {
  const z = ready(); z.get('value[RECOIL_HIP] = 1'); z.get('value[GAME_LOOK_Y] = 13');
  for (const gun of ['Striker AR', 'Shield Breaker AR', 'Drum Gun', 'Spire Rifle']) {
    pick(z, gun); z.get('prepare_gun()'); near(z.get('ads_level') / z.get('hip_level'), 0.5, 0.02);
  }
});
// Mean pull past the deadzone for each tenth of a magazine.
function magazine(z, gun, stick = {}) {
  pick(z, gun); const [, ms, mag] = z.get('GUN[gun_row]'), n = ms * mag / 100; Object.assign(z.pad, { LT: 100, RT: 100, ...stick });
  return Array.from({ length: 10 }, () => { let sum = 0; for (let i = 0; i < n; i++) { z.tick(); sum += Math.max(0, (z.out.RY || 0) - 8); } return sum / n; });
}
test('the pull holds for most of a magazine, then fades to nothing', () => {
  for (const gun of ['Striker AR', 'Shield Breaker AR', 'Drum Gun', 'Combat SMG', 'Hailstorm']) {
    const z = ready(), m = magazine(z, gun); for (const v of m.slice(0, 5)) near(v / m[0], 1, 0.12);
    assert.ok(m[6] < m[0] * 0.8, `${gun} ${m}`); assert.deepEqual(m.slice(8), [0, 0], `${gun} ${m}`);
  }
});
test('the pull is back at full after a reload, and as soon as you fire again', () => {
  const z = ready(), first = magazine(z, 'Striker AR'); z.run(z.get('GUN[gun_row][RELOAD]') + 200); let y = 0; for (let i = 0; i < 100; i++) { z.tick(); y += z.out.RY || 0; } near(y / 100 - 8, first[0], 0.1);
  const t = pick(ready(), 'Striker AR'); Object.assign(t.pad, { LT: 100, RT: 100 }); t.run(2800); assert.equal(t.out.RY || 0, 0); t.pad.RT = 0; t.run(150); t.pad.RT = 100; t.run(100); assert.ok(t.out.RY >= 8);
});
test('Fade at moves the fade, and 100 turns it off', () => {
  const at = share => { const z = ready(); z.get(`value[RECOIL_FADE] = ${share}`); return magazine(z, 'Striker AR'); };
  const [early, late, off] = [30, 80, 100].map(at); assert.equal(early[5], 0); assert.ok(late[7] > 0.8 && late[9] < 0.4); near(off[8] / off[0], 1, 0.12);
});
test('guns you tap keep their pull for every shot', () => {
  const z = pick(ready(), 'Lancehead Pistol'); z.get('value[FIRE_RAPID] = 1'); z.get('prepare_gun()'); const [, , mag] = z.get('GUN[gun_row]'), every = z.get('shot_every');
  Object.assign(z.pad, { LT: 100, RT: 100 }); z.run(every * (mag - 1)); let y = 0; for (let i = 0; i < every / 10 - 1; i++) { z.tick(); y = Math.max(y, z.out.RY || 0); } assert.ok(y >= 8);
});
test('each step of Strength changes the pull, even on a gun with little recoil', () => {
  const z = pick(ready(), 'Veiled Precision SMG'); let last = 0;
  for (let v = 10; v <= 250; v += 5) { z.get(`value[RECOIL_STRENGTH] = ${v}`); z.get('prepare_gun()'); const now = z.get('ads_level'); assert.ok(now > last, `${v}: ${now}`); last = now; }
});
test('the side push follows the horizontal sensitivity', () => {
  const at = (more, pad) => { const z = pick(ready(), 'Hailstorm'); z.get('side = 10'); z.get('pull = 0'); z.get('value[RECOIL_HIP] = 1'); for (const k in more) z.get(`value[${k}] = ${more[k]}`); z.get('prepare_gun()'); return fire(z, 1016, pad).x - 8; };
  near(at({}), 1, 0.05); near(at({ GAME_ADS_X: 26 }), 0.5, 0.05); near(at({ GAME_ADS_Y: 26 }), 1, 0.05);
  near(at({ GAME_LOOK_X: 26 }, { LT: 0 }), 0.5, 0.05); near(at({ RECOIL_STRENGTH: 50 }), 0.5, 0.05);
});
test('a gun with a side push and no pull still gets the side push', () => {
  const z = pick(ready(), 'Hailstorm'); z.get('pull = 0'); z.get('side = 10'); z.get('prepare_gun()'); const s = fire(z, 1016); near(s.y, 0, 0.05); near(s.x, 9, 0.1);
});

// Reloading
test('the pull starts again after a reload while you keep firing', () => {
  const z = pick(ready(), 'Striker AR'), load = z.get('GUN[gun_row][RELOAD]'); assert.ok(load > 2600 && load < 3200);
  Object.assign(z.pad, { LT: 100, RT: 100 }); z.run(25 * 127 + 300); assert.equal(z.out.RY || 0, 0);
  z.run(load - 600); assert.equal(z.out.RY || 0, 0); z.run(600); assert.ok(z.out.RY > 0);
});

// Moving between the game, the menu and the screens
test('the Menu button never reaches the game when the menu closes', () => {
  const z = ready(); Object.assign(z.pad, { LT: 100, MENU: 100 }); z.tick(3); is(z, 'MENU'); Object.assign(z.pad, { LT: 0, MENU: 0 }); z.tick(3);
  Object.assign(z.pad, { LT: 100, MENU: 100 }); z.tick(3); is(z, 'PLAY'); z.pad.LT = 0; for (let i = 0; i < 9; i++) { z.tick(); assert.equal(z.out.MENU || 0, 0); }
  z.pad.MENU = 0; z.tick(2); z.pad.MENU = 100; z.tick(); assert.equal(z.out.MENU, 100);
});
test('names scroll in tuning and the menu when the screen was asleep', () => {
  const z = pick(ready(), 'Shield Breaker AR'); z.run(10500); assert.equal(lit(z), 0); z.press('F3'); assert.ok(frames(z, 5000, 15, 18).length > 5);
  z.press('F3'); z.run(10500); keys(z, 'F1 ENTER ENTER'); assert.ok(frames(z, 5000, 13, 12).length > 3);
});
test('tuning is saved shortly after the last change, without closing the screen', () => {
  const z = keys(pick(ready(), 'Striker AR'), 'F3 UP UP'); z.run(2500); is(z, 'TUNE'); assert.equal(ready(z).get('pull'), 110);
});
test('settings from version 0.0.0-alpha carry over', () => {
  const old = [1, 0, 0, 0, 0, 0, 1, 120, 20, 50, 10, 1, 1, 7, 6, 1, 1, 0, 0, 0, 0, 30, 0, 0, 0], vars = { 1: 22102, 2: 4 }; old.forEach((v, i) => { vars[3 + i] = v; });
  const z = fresh({ vars }), want = { RECOIL_ON: 1, RECOIL_STRENGTH: 100, RECOIL_FADE: 60, GAME_ADS_X: 20, GAME_ADS_Y: 20, GAME_LOOK_X: 50, GAME_LOOK_Y: 50, GAME_DEADZONE: 10, RECOIL_HIP: 1, ASSIST_ON: 1, ASSIST_ADS: 7, ASSIST_HIP: 7, ASSIST_ADS_SPEED: 6, ASSIST_HIP_SPEED: 6, ASSIST_FIRE: 1, SETUP_LIGHT: 0, SETUP_SLEEP: 30, SETUP_LOGO: 0, FIRE_RAPID: 0, FIRE_TAP: 40, FIRE_ALL: 0 };
  for (const k in want) assert.equal(setting(z, k), want[k], k);
  vars[3 + 16] = 0; assert.equal(setting(fresh({ vars }), 'ASSIST_HIP'), 0);
  keys(z, 'F1 ENTER BACKSPACE F1'); for (const k in want) assert.equal(setting(fresh(z), k), want[k], `${k} after saving`);
});
test('settings from versions 0.1.0-alpha and 0.2.0-alpha carry over, and Strength starts again', () => {
  const now = fresh(), items = now.get('ITEM'), fade = now.get('RECOIL_FADE'), strength = now.get('RECOIL_STRENGTH');
  const want = items.map(([type, low, high, step, start], i) => i === fade || i === strength ? start : type === now.get('TOGGLE') ? +!start : type === now.get('NUMBER') ? start + step : 0);
  const before = want.map((v, i) => i === strength ? 20 : v).filter((v, i) => i !== fade);
  for (const [version, saved] of [[6, [1, ...before]], [7, before]]) {
    const vars = { 1: 22102, 2: version }; saved.forEach((v, i) => { vars[3 + i] = v; });
    const z = fresh({ vars }); assert.deepEqual(z.get('value').slice(0, items.length), want, `version ${version}`);
    keys(z, 'F1 ENTER BACKSPACE F1'); z.get(`value[${strength}] = 90`); z.get('unsaved = 1'); z.get('save_all()');
    assert.equal(setting(fresh(z), 'RECOIL_STRENGTH'), 90); assert.equal(setting(fresh(z), 'FIRE_TAP'), 45);
  }
});
test('slots and tuning saved by season carry over once', () => {
  const at = (season, n) => 16 + season * 128 + n, tune = (season, gun) => at(season, 8 + (gun - 1) * 2);
  const bvars = { 0: 22102, 1: 2, [at(0, 0)]: 13, [at(0, 1)]: 1, [at(0, 2)]: 26, [at(0, 3)]: 99, [at(1, 0)]: 4, [at(1, 1)]: 30, [tune(0, 12)]: 41, [tune(0, 12) + 1]: 104, [tune(1, 3)]: 1121, [tune(1, 3) + 1]: 96 };
  const from = season => fresh({ vars: { 1: 22102, 2: 6, 3: season }, bvars }), slots = z => z.get('slots').map(i => NAMES[i - 1] || '');
  const last = from(1), first = from(0);
  assert.deepEqual(slots(last), ['Striker AR', 'Cyclops\' Visor', 'Hailstorm', '', '']); assert.deepEqual(slots(first), ['Sentinel Pump Shotgun', '', 'Leekcapper', '', '']);
  assert.deepEqual(tuned(first), [1, 40, 3]);
  for (const z of [last, first]) { pick(z, 'Sentinel Pump Shotgun'); assert.deepEqual(tuned(z), [1, 40, 3]); pick(z, 'Striker AR'); assert.deepEqual([z.get('custom'), z.get('my_pull'), z.get('my_side')], [0, 120, -5]); }
  keys(last, 'F3 ENTER UP F3'); const again = fresh(last); assert.deepEqual(tuned(again), [1, 125, -5]); assert.equal(again.get('get_bvar(1)'), again.get('GUNS_VERSION'));
});

// Slots
test('LB and RB alone switch guns in the game and leave the Zen on its slot', () => {
  const z = ready();
  for (const b of ['RB', 'RB', 'LB']) { z.pad[b] = 100; z.tick(); assert.equal(z.out[b], 100); assert.equal(z.get('slot'), 0); z.pad[b] = 0; z.tick(2); }
});
test('View with LB or RB moves between slots, wraps, and hides both buttons from the game', () => {
  const z = ready(); const hidden = n => { for (let i = 0; i < n; i++) { z.tick(); for (const b of ['LB', 'RB', 'VIEW']) assert.equal(z.out[b] || 0, 0, b); } };
  z.pad.VIEW = 100; hidden(2); z.pad.RB = 100; hidden(5); assert.equal(z.get('slot'), 1);
  z.pad.VIEW = 0; hidden(9); z.pad.RB = 0; hidden(9); assert.equal(z.get('slot'), 1);
  combo(z, 'LB'); combo(z, 'LB'); assert.equal(z.get('slot'), 4); combo(z, 'RB'); assert.equal(z.get('slot'), 0);
});
test('number keys pick the slot and send nothing to the game', () => {
  const z = ready();
  for (const n of [4, 2, 5, 1]) { z.keys[n] = 1; for (let i = 0; i < 60; i++) { z.tick(); assert.equal((z.out.LB || 0) + (z.out.RB || 0), 0); } z.keys[n] = 0; z.tick(); assert.equal(z.get('slot'), n - 1); }
});
test('F2 changes the gun in the slot', () => { 
  const z = ready(), list = z.get('LIST'), at = () => list.indexOf(z.get('slots[slot]')), g = at(); z.press('F2'); assert.equal(at(), g + 1); assert.equal(z.get('GUN[gun_row][KIND]'), z.get('AR'));
  z.get(`put_gun(slot, ${list.at(-1)})`); z.press('F2'); assert.equal(gunName(z), 'None'); z.press('F2'); assert.equal(at(), 0);
});
test('every direction in a View combo stays away from the game until it is released', () => {
  const z = ready(); z.pad.VIEW = 100; z.tick(2); z.pad.LEFT = 100; z.tick(2); z.pad.VIEW = 0; for (let i = 0; i < 9; i++) { z.tick(); assert.equal(z.out.LEFT || 0, 0); }
});
test('a View tap still reaches the game', () => {
  const z = ready(); z.pad.VIEW = 100; z.tick(5); z.pad.VIEW = 0; let n = 0; for (let i = 0; i < 20; i++) { z.tick(); if (z.out.VIEW) n++; } assert.ok(n >= 4 && n <= 8, `${n}`);
});

// Live tuning
test('F3 tunes while you shoot, saves per gun, and Enter goes back to the preset', () => {
  const z = pick(ready(), 'Striker AR'); const base = fire(z, 1016).y; z.press('F3'); is(z, 'TUNE');
  keys(z, 'UP UP UP UP RIGHT'); assert.equal(z.blocked, false); assert.deepEqual([z.get('pull'), z.get('side')], [120, 1]);
  assert.ok(fire(z, 1016).y > base + 0.1); z.press('F3'); is(z, 'PLAY');
  const again = ready(z); assert.deepEqual([gunName(again), again.get('pull'), again.get('side')], ['Striker AR', 120, 1]);
  pick(z, 'Stampede SMG'); assert.equal(z.get('pull'), 100); pick(z, 'Striker AR'); assert.equal(z.get('pull'), 120);
  keys(z, 'F3 ENTER F3'); assert.equal(z.get('pull'), 100); assert.equal(ready(z).get('pull'), 100);
});
const tuned = z => [z.get('custom'), z.get('pull'), z.get('side')].map(Number);
test('Enter switches between the preset and your own tuning, and keeps both', () => {
  const z = keys(pick(ready(), 'Striker AR'), 'F3 UP UP LEFT'); assert.deepEqual(tuned(z), [1, 110, -1]);
  z.press('ENTER'); assert.deepEqual(tuned(z), [0, 100, 0]); z.press('F3');
  const again = ready(z); assert.deepEqual(tuned(again), [0, 100, 0]);
  keys(again, 'F3 ENTER F3'); assert.deepEqual(tuned(again), [1, 110, -1]); assert.deepEqual(tuned(ready(again)), [1, 110, -1]);
  pick(again, 'Hailstorm'); assert.deepEqual(tuned(again), [0, 100, 0]); pick(again, 'Striker AR'); assert.deepEqual(tuned(again), [1, 110, -1]);
});
test('an arrow on the preset picks your own tuning back up', () => {
  const z = keys(pick(ready(), 'Striker AR'), 'F3 UP UP LEFT ENTER UP'); assert.deepEqual(tuned(z), [1, 115, -1]);
});
test('Custom starts from the preset, and matching it leaves nothing saved', () => {
  const z = keys(pick(ready(), 'Striker AR'), 'F3 ENTER'); assert.deepEqual(tuned(z), [1, 100, 0]);
  keys(z, 'ENTER F3'); assert.ok(Object.entries(z.bvars).every(([k, v]) => k < 16 || (k - 16) % 128 < 8 || !v));
});
test('View with left or right switches preset and custom on a controller', () => {
  const z = keys(pick(ready(), 'Striker AR'), 'F3 UP F3'); combo(z, 'LEFT'); assert.deepEqual(tuned(z), [0, 100, 0]); combo(z, 'RIGHT'); assert.deepEqual(tuned(z), [1, 105, 0]);
  z.press('F3'); combo(z, 'LEFT'); assert.deepEqual(tuned(z), [0, 100, 0]); assert.equal(z.get('slot'), 0);
});
test('tuning from 0.0.0-alpha opens as Custom', () => {
  const z = pick(ready(), 'Striker AR'), at = z.get('gun_base()'); z.press('F1'); z.press('F1'); const save = (a, b) => ready({ vars: z.vars, bvars: { ...z.bvars, [at]: a, [at + 1]: b } });
  assert.deepEqual(tuned(save(121, 0)), [1, 120, 0]); assert.deepEqual(tuned(save(0, 104)), [1, 100, 3]); assert.deepEqual(tuned(save(0, 0)), [0, 100, 0]);
});
test('the screen shows which one is in use', () => {
  const z = pick(ready(), 'Striker AR'), a = z.px.slice(50 * 128).join(''); keys(z, 'F3 ENTER F3'); assert.notEqual(z.px.slice(50 * 128).join(''), a);
});
test('tuning on a controller keeps A and B for the game but not the D-pad', () => {
  const z = keys(ready(), 'F3'); pad(z, 'B'); is(z, 'TUNE'); z.pad.UP = 100; z.pad.A = 100; z.tick(); assert.equal(z.out.UP || 0, 0); assert.equal(z.out.A, 100);
});
test('Enter on a slot tunes that gun without switching guns in the game', () => {
  const z = keys(ready(), 'F1 DOWN ENTER DOWN ENTER'); is(z, 'TUNE'); assert.equal(z.get('slot'), 1);
  for (let i = 0; i < 40; i++) { z.tick(); assert.equal((z.out.LB || 0) + (z.out.RB || 0), 0); }
});
test('Reset clears settings and tuning', () => {
  const z = pick(ready(), 'Striker AR'); keys(z, 'F3 UP F3 F1 UP ENTER UP UP ENTER F1'); pick(z, 'Striker AR'); assert.equal(z.get('pull'), 100);
});
test("another script's data is not read as tuning", () => {
  const bvars = {}; for (let i = 0; i < 400; i++) bvars[i] = 7; const z = ready({ bvars }); assert.equal(z.get('pull'), 100);
});
test('the input test shows live values without blocking', () => {
  const z = keys(ready(), 'F1 UP ENTER DOWN DOWN DOWN ENTER'); is(z, 'INPUT'); z.pad.RX = -100; z.pad.RT = 100; z.run(300); assert.equal(z.blocked, false); assert.ok(lit(z)); z.press('F1'); is(z, 'PLAY');
});
test('every gun and page draws inside the display', () => {
  const z = ready();
  for (let id = 0; id <= NAMES.length; id++) { z.get(`put_gun(slot, ${id})`); z.press('F3'); const n = NAMES[id - 1] || ''; z.run(n.length > 11 ? 2 * 1500 + n.length * 200 : 200); z.press('F3'); }
  keys(z, 'F1 ENTER'); for (let k = 0; k < 7; k++) { z.press('ENTER'); for (let g = z.get('page_rows()'); g; g--) { keys(z, 'ENTER BACKSPACE DOWN'); z.run(2000); } keys(z, 'BACKSPACE DOWN'); }
  for (const end of ['LOW', 'HIGH']) {
    const z = keys(ready(), 'F1'); for (let i = 0; i < z.get('ITEM_COUNT'); i++) z.get(`value[${i}] = ITEM[${i}][${end}]`);
    for (let c = 0; c < z.get('CAT_COUNT'); c++) keys(z, 'ENTER DOWN DOWN DOWN DOWN DOWN BACKSPACE DOWN');
  }
});

// Everything off until you ask for it
test('a fresh install changes nothing about your aim', () => {
  const z = fresh();
  for (const n of ['FIRE_RAPID', 'FIRE_ALL', 'RECOIL_ON', 'RECOIL_HIP', 'ASSIST_ON', 'ASSIST_FIRE', 'ASSIST_HIP']) assert.equal(setting(z, n), 0, n);
  Object.assign(z.pad, { LT: 100, RT: 100, RX: 20, RY: -35 });
  for (let i = 0; i < 300; i++) { z.tick(); assert.deepEqual([z.out.RX, z.out.RY], [20, -35]); }
});
test('the screen says when recoil is off', () => {
  const z = fresh(), off = z.px.slice(50 * 128).join(''); keys(z, 'F1 DOWN DOWN DOWN ENTER ENTER F1'); assert.equal(setting(z, 'RECOIL_ON'), 1); assert.notEqual(z.px.slice(50 * 128).join(''), off);
});

// Aim assist
const assisted = more => { const z = fresh(); z.get('value[ASSIST_ON] = 1'); for (const [k, v] of Object.entries(more || {})) z.get(`value[${k}] = ${v}`); return z; };
// What the game sees once its own 8% deadzone is taken off.
const seen = z => { const x = z.out.RX || 0, y = z.out.RY || 0, d = Math.hypot(x, y); return d > 8 ? [x * (d - 8) / d, y * (d - 8) / d] : [0, 0]; };
const watch = (z, ms, pad) => { Object.assign(z.pad, pad); const out = []; for (let i = 0; i < ms / 10; i++) { z.tick(); out.push(seen(z)); } return out; };
const mean = (a, k) => a.reduce((t, p) => t + p[k], 0) / a.length;
test('the Aim page sets aiming and hip fire apart, and saves them', () => {
  const z = keys(fresh(), 'F1 DOWN DOWN DOWN DOWN ENTER'); assert.equal(z.get('page_rows()'), 6);
  keys(z, 'ENTER DOWN RIGHT DOWN LEFT DOWN RIGHT RIGHT DOWN RIGHT DOWN ENTER F1'); const again = fresh(z);
  assert.deepEqual(['ASSIST_ON', 'ASSIST_ADS', 'ASSIST_ADS_SPEED', 'ASSIST_HIP', 'ASSIST_HIP_SPEED', 'ASSIST_FIRE'].map(n => setting(again, n)), [1, 4, 4, 2, 6, 1]);
});
test('aiming and hip fire each use their own size and speed', () => {
  const shape = pad => { const out = watch(assisted({ ASSIST_ADS: 3, ASSIST_ADS_SPEED: 3, ASSIST_HIP: 12, ASSIST_HIP_SPEED: 8 }), 1000, pad); let turns = 0; for (let i = 1; i < out.length; i++) if (out[i - 1][1] < 0 && out[i][1] >= 0) turns++; return [out.reduce((t, p) => t + Math.hypot(...p), 0) / out.length, turns]; };
  const ads = shape({ LT: 100, RT: 100 }), hip = shape({ RT: 100 });
  near(ads[0], 3, 0.6); near(hip[0], 12, 0.6); near(ads[1], 3, 1); near(hip[1], 8, 1);
});
test('a size of 0 turns that half off', () => {
  const still = (more, pad) => watch(assisted(more), 400, pad).every(p => !p[0] && !p[1]);
  assert.ok(still({ ASSIST_ADS: 0, ASSIST_HIP: 5 }, { LT: 100, RT: 100 })); assert.ok(still({ ASSIST_HIP: 0 }, { RT: 100 }));
});
test('assist draws a full, centred circle at the chosen size and speed', () => {
  const out = watch(assisted(), 1000, { LT: 100 }), r = out.map(p => Math.hypot(...p));
  assert.ok(r.every(v => v > 1.4 && v < 4.6), `${Math.min(...r)} to ${Math.max(...r)}`); near(r.reduce((a, b) => a + b) / r.length, 3, 0.4);
  near(mean(out, 0), 0, 0.3); near(mean(out, 1), 0, 0.3);
  let turns = 0; for (let i = 1; i < out.length; i++) if (out[i - 1][1] < 0 && out[i][1] >= 0) turns++;
  assert.ok(turns >= 4 && turns <= 6, `${turns} turns a second`);
  assert.ok(Math.max(...watch(assisted({ ASSIST_ADS: 10 }), 1000, { LT: 100 }).map(p => Math.hypot(...p))) > 9);
});
test('assist only runs while aiming, and follows Fire only and the hip size', () => {
  const moves = (more, pad) => watch(assisted(more), 400, pad).some(p => p[0] || p[1]);
  assert.deepEqual([moves({}, {}), moves({}, { RT: 100 }), moves({}, { LT: 100 })], [false, false, true]);
  assert.deepEqual([moves({ ASSIST_FIRE: 1 }, { LT: 100 }), moves({ ASSIST_FIRE: 1 }, { LT: 100, RT: 100 })], [false, true]);
  assert.deepEqual([moves({ ASSIST_HIP: 1 }, { RT: 100 }), moves({ ASSIST_HIP: 1 }, {})], [true, false]);
});
test('assist fades as you move the stick, and leaves big moves alone', () => {
  const sway = rx => { const v = watch(assisted(), 1000, { LT: 100, RX: rx }).map(p => p[1]); return Math.max(...v) - Math.min(...v); };
  assert.ok(sway(0) > sway(28) && sway(28) > 0.5, `${sway(0)} ${sway(28)}`); assert.equal(sway(60), 0);
});
test('assist does not change how far recoil control pulls', () => {
  const pull = on => { const z = pick(ready(), 'Striker AR'); z.get(`value[ASSIST_ON] = ${on}`); return mean(watch(z, 1016, { LT: 100, RT: 100 }), 1); };
  near(pull(1), pull(0), 0.4);
});
test('a tuned side push stays out of the assist when you are not firing', () => {
  const z = pick(ready(), 'Striker AR'); z.get('value[ASSIST_ON] = 1'); z.get('side = 30'); near(mean(watch(z, 1000, { LT: 100 }), 0), 0, 0.3);
});

// Rapid fire
const rapid = (name, more) => { const z = pick(ready(), name); z.get('value[FIRE_RAPID] = 1'); for (const k in more) z.get(`value[${k}] = ${more[k]}`); z.get('prepare_gun()'); return z; };
// Holds the trigger and lists when each press starts and how long it lasts.
const presses = (z, ms, more = { LT: 100 }) => {
  Object.assign(z.pad, { RT: 100, ...more }); const out = []; let was = 0;
  for (let t = 0; t < ms; t += 10) { z.tick(); const on = z.out.RT > 50; if (on && !was) out.push([t, 0]); if (on) out.at(-1)[1] += 10; was = on; }
  Object.assign(z.pad, { LT: 0, RT: 0 }); return out;
};
// A game that fires once per new press, no faster than the gun allows, and only sees the trigger 60 times a second.
const shotsFired = (z, every, ms) => {
  Object.assign(z.pad, { LT: 100, RT: 100 }); let n = 0, ready = 0, was = 0, next = 0;
  for (let t = 0; t < ms; t += 10) { z.tick(); if (t < next) continue; next += 1000 / 60; const on = z.out.RT > 50; if (on && !was && t >= ready) { n++; ready = t + every; } was = on; }
  Object.assign(z.pad, { LT: 0, RT: 0 }); return n;
};
test('rapid fire starts off and saves with its two settings', () => {
  assert.equal(presses(pick(ready(), 'Lancehead Pistol'), 1000).length, 1);
  const z = keys(fresh(), 'F1 DOWN DOWN DOWN DOWN DOWN ENTER'); assert.equal(z.get('CAT_NAME[cat]'), 'Fire'); assert.equal(z.get('page_rows()'), 3);
  assert.deepEqual(['FIRE_RAPID', 'FIRE_TAP', 'FIRE_ALL'].map(n => setting(z, n)), [0, 40, 0]);
  keys(z, 'ENTER DOWN RIGHT DOWN ENTER F1'); assert.deepEqual(['FIRE_RAPID', 'FIRE_TAP', 'FIRE_ALL'].map(n => setting(fresh(z), n)), [1, 45, 1]);
});
test('holding the trigger fires single-shot guns at close to their listed rate', () => {
  for (const [name, every] of [['Lancehead Pistol', 130], ['Infinite Lancehead Pistol', 256], ['Last Gasp Pistol', 444], ['Wall Warden DMR', 500], ['Shatterpoint Shotgun', 1042]]) {
    const n = shotsFired(rapid(name), every, 8000), best = 8000 / every; assert.ok(n >= best * 0.8 && n <= best + 1, `${name}: ${n} of ${best.toFixed(1)}`);
  }
});
test('every tap and every gap is long enough for the game to see', () => {
  for (const name of ['Lancehead Pistol', 'Wall Warden DMR', 'Shatterpoint Shotgun']) for (const tap of [30, 40, 60]) {
    const p = presses(rapid(name, { FIRE_TAP: tap }), 3000).slice(0, -1); assert.ok(p.length > 5);
    p.forEach(([t, on], i) => { assert.ok(on >= tap - 10, `${name} ${tap}: ${on}`); if (i) assert.ok(t - p[i - 1][0] - p[i - 1][1] >= tap - 20, `${name} ${tap} gap ${t - p[i - 1][0] - p[i - 1][1]}`); });
  }
});
test('automatic guns and special items stay held, unless All guns is on', () => {
  for (const name of ['Striker AR', 'Crown Holder AR', 'Chaos Exploder Rifle', 'Stampede SMG', 'Bank Shot Pistol', 'Recon Bow', 'Knock Tally Shotgun', "Gambit's Deck"]) {
    assert.deepEqual(presses(rapid(name), 1000), [[0, 1000]], name); assert.ok(presses(rapid(name, { FIRE_ALL: 1 }), 1000).length > 5, name);
  }
});
test('rapid fire taps every pistol, shotgun, DMR and sniper that is not automatic', () => {
  const z = ready(), tapped = ['PISTOL', 'SHOTGUN', 'DMR', 'SNIPER'].map(k => z.get(k)), held = ['Knock Tally Shotgun', 'Infinite Knock Tally Shotgun', 'Bank Shot Pistol', 'Charge Shotgun', "The Foundation's Rift Rifle"];
  z.get('GUN').forEach((g, i) => assert.equal(g[6], +(tapped.includes(g[4]) && !held.includes(NAMES[i])), NAMES[i]));
});
test('a slot with no gun, an untouched trigger and the menu are left alone', () => {
  const z = rapid('Lancehead Pistol'); for (let i = 0; i < 50; i++) { z.tick(); assert.equal(z.out.RT || 0, 0); }
  z.pad.RT = 100; z.press('F1'); for (let i = 0; i < 50; i++) { z.tick(); assert.equal(z.out.RT || 0, 0); } z.pad.RT = 0; z.press('F1');
  z.press('4'); assert.equal(z.get('slots[slot]'), 0); assert.deepEqual(presses(z, 500), [[0, 500]]);
});
test('letting go stops at once, and the next pull fires at once', () => {
  const z = rapid('Shatterpoint Shotgun'); presses(z, 330); z.tick(); assert.equal(z.out.RT || 0, 0); z.tick(5); z.pad.RT = 100; z.tick(); assert.equal(z.out.RT, 100);
});
test('recoil control pulls the same for each shot through rapid fire, on Preset and Custom', () => {
  const pull = (on, custom) => { const z = pick(ready(), 'Lancehead Pistol'); z.get(`value[FIRE_RAPID] = ${on}`); if (custom) keys(z, 'F3 UP UP UP UP LEFT F3'); z.get('prepare_gun()'); return fire(z, 1450); };
  const [a, b, c] = [pull(0), pull(1), pull(1, true)]; assert.ok(a.y > 8.5); near(b.y * 145 / (a.y * 130), 1, 0.03); // the shots are 145 ms apart instead of 130
  assert.ok(c.y > b.y + 0.05); assert.ok(c.x < 0);
});
test('the pull lands with the shots of a slow gun', () => {
  const z = rapid('Last Gasp Pistol'); Object.assign(z.pad, { LT: 100, RT: 100 });
  let shots = 0;
  for (let t = 0; t < 1800; t += 10) { const was = z.out.RT; z.tick(); if (z.get('shot_ms') < 10) { shots++; assert.ok(!was && z.out.RT === 100 && z.out.RY >= 8, `shot at ${t}`); } }
  assert.equal(shots, 4);
});
test('aim assist keeps circling between taps', () => {
  const z = rapid('Wall Warden DMR', { ASSIST_ON: 1, ASSIST_FIRE: 1, RECOIL_ON: 0 }), out = watch(z, 1000, { LT: 100, RT: 100 }); assert.ok(out.every(p => Math.hypot(...p) > 1));
  const hip = rapid('Wall Warden DMR', { ASSIST_ON: 1, ASSIST_HIP: 6, RECOIL_ON: 0 }); assert.ok(watch(hip, 1000, { RT: 100 }).every(p => Math.hypot(...p) > 3));
});

// Long names
const strip = (z, y, h) => z.px.slice(y * 128, (y + h) * 128).join('');
const frames = (z, ms, y, h) => { const out = [[strip(z, y, h), 0]]; for (let i = 0; i < ms / 10; i++) { z.tick(); const s = strip(z, y, h); if (s !== out.at(-1)[0]) out.push([s, i * 10]); } return out; };
test('a long name rests, scrolls to its end, rests, and starts again', () => {
  const z = pick(ready(), 'Shield Breaker AR'); z.get('value[SETUP_SLEEP] = 0'); z.press('F1'); z.press('F1');
  const f = frames(z, 9000, 23, 18), over = 'Shield Breaker AR'.length - 11, step = f.map(([, t], i) => t - (f[i - 1]?.[1] ?? 0)).slice(1);
  assert.equal(new Set(f.slice(0, over + 1).map(x => x[0])).size, over + 1); assert.equal(f[over + 1][0], f[0][0]);
  assert.ok(step[0] > 1300 && step[1] <= 210 && step[over] >= 1490, `${step}`);
});
test('names that fit stay still, and a sleeping screen stays dark', () => {
  const z = pick(ready(), 'Striker AR'); assert.equal(frames(z, 6000, 23, 18).length, 1);
  pick(z, 'Shield Breaker AR'); z.run(10500); assert.equal(lit(z), 0); z.run(5000); assert.equal(lit(z), 0);
});
test('in the menu only the chosen row scrolls', () => {
  const z = keys(ready(), 'F1 ENTER ENTER'); assert.ok(frames(z, 5000, 13, 12).length > 3); assert.equal(frames(z, 5000, 26, 38).length, 1);
  keys(z, 'BACKSPACE UP ENTER DOWN'); assert.equal(nameOf(z.get('NAME[nth_gun(1) - 1]')), 'Arc Gun'); assert.equal(frames(z, 5000, 0, 64).length, 1);
});
test('long names scroll while tuning', () => { const z = keys(pick(ready(), 'Shield Breaker AR'), 'F3'); assert.ok(frames(z, 5000, 15, 18).length > 5); });
test('the line beside the icons stays one pixel wide on every page', () => {
  for (const page of ['ENTER', 'ENTER ENTER', 'DOWN ENTER', 'DOWN DOWN ENTER', 'DOWN DOWN DOWN ENTER', 'DOWN DOWN DOWN DOWN ENTER']) {
    const z = keys(ready(), 'F1 ' + page); for (let y = 0; y < 64; y++) { assert.equal(z.px[y * 128 + 29], 1); assert.equal(z.px[y * 128 + 30], 0); if (y < 18 || y > 45) assert.equal(z.px[y * 128 + 28], 0); }
  }
});

test('the guns of Reload and OG are listed, without copies of one another', () => {
  const z = make(), names = NAMES, guns = z.get('GUN');
  const row = n => { const i = names.indexOf(n); assert.ok(i >= 0, n); return guns[i]; };
  for (const n of ['Morphite Assault Rifle', 'Striker Burst Rifle', 'Pulse Rifle', 'Two-Shot Shotgun', 'Combat SMG', 'Suppressed Pistol', 'Tactical Assault Rifle', 'Heavy Sniper Rifle']) row(n);
  for (const n of ['Assault Rifle OG', 'Scoped Assault Rifle OG', 'Pump Shotgun OG', 'Bolt-Action Sniper Rifle OG', 'Tactical Submachine Gun OG', 'Drum Shotgun', 'Storm Scout Sniper Rifle']) row(n);
  assert.equal(new Set(names).size, names.length);
  // An OG gun is only listed when it behaves differently from the gun it is named after.
  for (const n of names.filter(x => x.endsWith(' OG'))) {
    const base = names.indexOf(n.slice(0, -3));
    if (base >= 0) assert.notDeepEqual(row(n).slice(0, 3), guns[base].slice(0, 3), n);
  }
  // The Tactical Assault Rifle that is in the game now, not the slow one that shares its name.
  assert.deepEqual(row('Tactical Assault Rifle').slice(0, 3), [225, 142, 30]);
  assert.equal(row('Charge Shotgun')[6], z.get('HELD')); assert.equal(row('Storm Scout Sniper Rifle')[6], z.get('TAPPED'));
  // Every gun can be tuned and saved: pull and side both fit in the Zen's 1024 saved values.
  assert.ok(z.get('TUNE_BASE') + names.length * 2 <= 1024); assert.ok(names.length < 255);
});
test('Credits, last on the Setup page, shows the logo and the copyright, and keeps input from the game', () => {
  const z = keys(ready(), 'F1 UP ENTER UP ENTER'); is(z, 'CREDITS'); z.run(300); assert.ok(lit(z) > 500);
  assert.match(src, /"Copyright"/); assert.match(src, /"Vaporsoft 2026"/);
  z.pad.RT = 100; z.run(50); assert.equal(z.blocked, true); z.pad.RT = 0;
  // Any button goes back to the same row of the menu.
  const last = z.get('CAT[cat][COUNT]') - 1;
  for (const back of ['BACKSPACE', 'ENTER']) { z.press(back); is(z, 'MENU'); assert.equal(z.get('row'), last); z.press('ENTER'); is(z, 'CREDITS'); }
  z.pad.B = 100; z.tick(3); z.pad.B = 0; z.tick(2); is(z, 'MENU'); assert.equal(z.get('row'), last); z.press('ENTER');
  z.press('F1'); is(z, 'PLAY'); z.run(100); assert.equal(z.blocked, false);
});
