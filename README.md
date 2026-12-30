# Zen

Cronus Zen scripts by [Vaporsoft](https://www.vaporsoft.dev/), with a site to try them in the browser: [corderro-artz.github.io/zen](https://corderro-artz.github.io/zen/).

## Fortnite

[FN] Vaporsoft Launcher is a menu on the Zen screen for PC, with a keyboard and mouse or an Xbox controller.

- Recoil control with presets for 239 guns and items, sorted by type, and five slots
- Every gun has a preset worked out from the game data, and room for your own tuning. Switch between them at any time.
- The pull is worked out from the gun data and the Fortnite sensitivity you enter
- Slots change with their own buttons, so the Zen never switches guns in the game
- Aim assist that keeps the game's own aim assist active. It cannot see enemies or make that assist stronger. Aiming and hip fire have separate strengths.
- Rapid fire that taps single-shot guns at their own fire rate while you hold the trigger, with recoil control and aim assist still running
- Everything that changes your aim starts off

Get it from the [Fortnite page](https://corderro-artz.github.io/zen/fortnite/), which can open it straight in Zen Studio Live.

> **Disclaimer:** Epic lists the Cronus Zen as [restricted hardware](https://www.epicgames.com/help/fortnite-battle-royale-c-34254770/player-behavior-c-40491939/why-am-i-receiving-a-restricted-hardware-warning-in-fortnite-a23729985) in Fortnite, so using one can lead to a warning or a ban. Use it at your own discretion.

The script compiles in Zen Studio Live 1.0.13 and is tested in a simulator. Version 0.1.0-alpha has not been tested on a Cronus Zen yet.

## Work on it

You need Node 22 or later.

```sh
npm ci
npm test         # runs the script in the simulator
npm run build    # builds the site into dist/
npm run check    # checks the pages against the design system
```

| Path | What it is |
|---|---|
| `scripts/vaporsoft-launcher.gpc` | The script |
| `tools/gpc-sim.js` | The simulator, used by the tests and the site |
| `tools/gun-names.mjs` | Run it after changing a gun name in the script |
| `tools/oled_images.py` | Draws the logo and icons into the script |
| `site/` | The pages |
| `docs/zen-scripting-guide.md` | What works on a Zen, and how the presets were chosen |

Not affiliated with Epic Games or Collective Minds.
