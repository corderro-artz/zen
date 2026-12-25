(() => {
  const $ = id => document.getElementById(id), all = (q, r = document) => [...r.querySelectorAll(q)];
  const ON = [242, 237, 230], OFF = [7, 8, 11];
  let zen = GpcSim.create(PROGRAM), last = 0, due = 0, sx = 0, sy = 0, said = '', clock = 0, down = 0, taps = [];

  // Emulator: one tick is 10 ms, as on the Zen.
  const ctx = $('scr').getContext('2d'), image = ctx.createImageData(128, 64);
  // Trigger presses the game would see in the last second.
  function count() {
    const on = (zen.out.RT || 0) > 50; clock += 10;
    if (on && !down) taps.push(clock);
    down = on; taps = zen.pad.RT ? taps.filter(t => t > clock - 1000) : [];
  }
  function frame(now) {
    due += Math.min(100, now - (last || now)); last = now;
    while (due >= 10) { zen.tick(); due -= 10; count(); sx += ((zen.out.RX || 0) - sx) * .12; sy += ((zen.out.RY || 0) - sy) * .12; }
    for (let i = 0; i < 8192; i++) image.data.set(zen.px[i] ? ON : OFF, i * 4), image.data[i * 4 + 3] = 255;
    ctx.putImageData(image, 0, 0);
    $('led').style.background = `rgb(${zen.light})`;
    const x = Math.round(sx), y = Math.round(sy);
    const say = x || y ? `Right stick ${y >= 0 ? 'down' : 'up'} ${Math.abs(y)}%${x ? `, ${x > 0 ? 'right' : 'left'} ${Math.abs(x)}%` : ''}` : zen.pad.LT && zen.pad.RT && !zen.get('RECOIL_ON') ? 'No pull. Turn on Recoil in the menu.' : 'Right stick is centred';
    const all = taps.length > 1 ? `${say}. Trigger: ${taps.length} taps a second` : say;
    if (all !== said) { $('out').textContent = said = all; $('dot').setAttribute('transform', `translate(${x * .21} ${y * .21})`); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Buttons on the page. A button can hold several inputs, such as LT and Menu.
  const set = (b, on) => {
    for (const k of (b.dataset.key || '').split(' ').filter(Boolean)) zen.keys[k] = on ? 1 : 0;
    for (const k of (b.dataset.pad || '').split(' ').filter(Boolean)) zen.pad[k] = on ? 100 : 0;
    b.classList.toggle('is-down', on);
  };
  const buttons = all('#emu [data-key],#emu [data-pad]');
  for (const b of buttons) {
    let since = 0;
    const down = () => { stopDemo(); since = performance.now(); set(b, true); };
    const up = () => { if (since) { setTimeout(set, Math.max(0, 60 - (performance.now() - since)), b, false); since = 0; } };
    b.addEventListener('pointerdown', down);
    for (const n of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(n, up);
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('keydown', e => { if (e.key === ' ' && !e.repeat) { e.preventDefault(); down(); } });
    b.addEventListener('keyup', e => { if (e.key === ' ') { e.preventDefault(); up(); } });
  }

  // Your keyboard, only while the emulator has the focus.
  const KEYS = { F1: 'F1', F2: 'F2', F3: 'F3', 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Enter: 'ENTER', Backspace: 'BACKSPACE' };
  const button = k => buttons.find(b => b.dataset.key === k);
  $('emu').addEventListener('keydown', e => {
    const k = KEYS[e.key]; if (!k || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('[role=tab]')) return;
    e.preventDefault(); if (e.repeat) return; stopDemo(); set(button(k), true);
  });
  addEventListener('keyup', e => { const k = KEYS[e.key]; if (k) set(button(k), false); });
  addEventListener('blur', () => buttons.forEach(b => set(b, false)));
  $('scr').addEventListener('pointerdown', () => $('emu').focus({ preventScroll: true }));

  // Keyboard or controller: one choice for the whole page.
  let input = 'key';
  function choose(to) {
    input = to; stopDemo();
    all('[data-show]').forEach(e => { e.hidden = e.dataset.show !== to; });
    all('[data-input] [role=tab]').forEach(t => { t.setAttribute('aria-selected', t.dataset.to === to); t.tabIndex = t.dataset.to === to ? 0 : -1; });
  }
  document.addEventListener('click', e => { const t = e.target.closest('[data-input] [role=tab]'); if (t) setTimeout(choose, 0, t.dataset.to); });

  // Demos press the same buttons you would.
  const DEMOS = {
    gun: {
      key: ['F1', 'ENTER', 'ENTER', 'ENTER', 'DOWN', 'DOWN', 'ENTER', 'ENTER', 'F1'],
      pad: ['LT MENU', 'A', 'A', 'A', 'DOWN', 'DOWN', 'A', 'A', 'LT MENU'], text: 'Menu, season, type, gun, slot, done.',
    },
    on: {
      key: ['F1', 'DOWN', 'DOWN', 'DOWN', 'ENTER', 'ENTER', 'BACKSPACE', 'DOWN', 'ENTER', 'ENTER', 'F1', '+fire', '-fire'],
      pad: ['LT MENU', 'DOWN', 'DOWN', 'DOWN', 'A', 'A', 'B', 'DOWN', 'A', 'A', 'LT MENU', '+fire', '-fire'], text: 'Recoil on, Aim assist on, saved. Watch the stick.',
    },
    rapid: {
      on: ['F1', 'DOWN', 'DOWN', 'DOWN', 'ENTER', 'ENTER', 'F1', '3', 'F2', 'F2', 'F2', 'F2'],
      key: ['F1', 'DOWN', 'DOWN', 'ENTER', 'ENTER', 'F1', '+fire', '-fire'], pad: ['LT MENU', 'DOWN', 'DOWN', 'A', 'A', 'LT MENU', '+fire', '-fire'], text: 'Rapid fire on, then one long pull with a pistol.',
    },
    tune: {
      on: ['F1', 'DOWN', 'DOWN', 'DOWN', 'ENTER', 'ENTER', 'F1'],
      key: ['F3', '+fire', 'UP', 'UP', 'UP', 'LEFT', '-fire', 'F3'], pad: ['LT MENU', 'UP', 'UP', 'A', 'A', '+fire', 'UP', 'UP', 'UP', 'LEFT', '-fire', 'LT MENU'], text: 'Pull goes up while firing, then it saves.',
    },
  };
  const HINT = $('hint').textContent; let run = 0;
  function stopDemo() { if (!run) return; run = 0; buttons.forEach(b => set(b, false)); $('hint').textContent = HINT; }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function demo(name) {
    stopDemo(); buttons.forEach(b => set(b, false));
    const me = run = performance.now();
    zen = GpcSim.create(PROGRAM); zen.run(3000);
    // Tuning needs recoil control on.
    for (const k of DEMOS[name].on || []) zen.press(k); $('hint').textContent = DEMOS[name].text;
    document.getElementById(innerWidth > 900 ? 'start' : 'emu').scrollIntoView();
    await wait(1300);
    for (const step of DEMOS[name][input]) {
      if (run !== me) return;
      if (step === '+fire' || step === '-fire') { set($('fire'), step === '+fire'); await wait(name === 'tune' ? 700 : name === 'on' ? 1500 : 2500); continue; }
      const b = buttons.find(x => x.id !== 'fire' && x.dataset[input] === step);
      set(b, true); await wait(180); if (run !== me) return; set(b, false); await wait(620);
    }
    if (run === me) { run = 0; await wait(2500); if (!run) $('hint').textContent = HINT; }
  }
  all('[data-demo]').forEach(b => b.addEventListener('click', () => demo(b.dataset.demo)));

  // Gun presets.
  const pick = { season: 0, kind: 'AR' };
  const tab = (text, on) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, role: 'tab', ariaSelected: String(on), tabIndex: on ? 0 : -1 });
  function tabs(id, names, now, then) {
    $(id).replaceChildren(...names.map((n, i) => { const t = tab(n, n === now); t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', n === now); t.addEventListener('click', () => { then(n, i); guns(); $(id).children[i].focus({ preventScroll: true }); }); return t; }));
  }
  function guns() {
    const s = SEASONS[pick.season], kinds = s.kinds.map(k => k[0]);
    if (!kinds.includes(pick.kind)) pick.kind = kinds[0];
    tabs('season', SEASONS.map(x => x.name), s.name, (_, i) => { pick.season = i; });
    tabs('kind', kinds, pick.kind, n => { pick.kind = n; });
    $('guns-body').replaceChildren(...s.kinds.find(k => k[0] === pick.kind)[1].map(row => {
      const tr = document.createElement('tr');
      row.forEach((v, i) => { const td = document.createElement('td'); td.textContent = v; if (i) td.className = 'm r'; tr.append(td); });
      return tr;
    }));
  }
  guns();

  // Section numbers, the pager and the current link.
  const secs = all('.sec'), two = n => String(n).padStart(2, '0');
  secs.forEach((s, i) => {
    s.insertAdjacentHTML('afterbegin', `<div class="s-id"><div class="in"><span class="lab"><b>${two(i + 1)}</b> / ${two(secs.length)} · ${s.dataset.name}</span></div></div>`);
    document.querySelector('.pager').insertAdjacentHTML('beforeend', `<a href="#${s.id}"><span>${two(i + 1)} · ${s.dataset.name}</span><i></i></a>`);
  });
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) all('.pager a,.nav a.l').forEach(a => { if (a.hash === '#' + e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }), { rootMargin: '-50% 0px -50% 0px' });
  secs.forEach(s => seen.observe(s));
})();
