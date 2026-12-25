# Zen

Cronus Zen scripts by [Vaporsoft](https://www.vaporsoft.dev/), with a site to try them in the browser: [vaporsoft.dev/zen](https://www.vaporsoft.dev/zen/).

## Fortnite

[FN] Vaporsoft Launcher is a menu on the Zen screen for PC, with a keyboard and mouse or an Xbox controller.

- Recoil control with presets for 54 guns and items in two seasons, five slots, and live tuning
- Aim assist that keeps the game's own aim assist active. It cannot see enemies or make that assist stronger.
- Everything that changes your aim starts off

Get it from the [Fortnite page](https://www.vaporsoft.dev/zen/fortnite/), which can open it straight in Zen Studio Live.

> **Disclaimer:** Epic lists the Cronus Zen as [restricted hardware](https://www.epicgames.com/help/fortnite-battle-royale-c-34254770/player-behavior-c-40491939/why-am-i-receiving-a-restricted-hardware-warning-in-fortnite-a23729985) in Fortnite, so using one can lead to a warning or a ban. Use it at your own discretion.

The script compiles in Zen Studio Live 1.0.13 and is tested in a simulator. It has not been tested on a Cronus Zen or in Fortnite yet.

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
