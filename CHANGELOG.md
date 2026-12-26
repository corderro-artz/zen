# Changelog

## 0.3.0-alpha

Follows more testing on a real Cronus Zen. This version is tested in the simulator and compiled in Zen Studio Live 1.0.13. Settings, slots and tuning carry over, except Strength, which starts at 100 again because its scale changed.

**Added**

- **Fade at**, on the Recoil page: how far into the magazine the pull starts to fade, in percent. It starts at 60. Lower it if guns sink near the end, raise it if they climb. 100 turns the fade off.

**Fixed**

- **Recoil control pulled far too hard on every gun.** Halving it in 0.2.1-alpha was not enough. At Strength 100 it now pulls about a fifth of what 0.2.1-alpha did, set from a test on a Zen. Hip fire is reduced to match, but is not tested yet.
- **Guns sank late in the magazine.** Automatic guns stop climbing there, but the script kept pulling. The pull now fades out.
- **Small pulls were rounded off.** The pull is now worked out in steps of 0.01%, so every step of Strength counts.

**Changed**

- Side pushes are a tenth of what they were, to stay in proportion with the pull. Custom tunings shrink with it.

## 0.2.1-alpha

Follows the first test on a real Cronus Zen. This version is tested in the simulator and compiled in Zen Studio Live 1.0.13. Settings, slots and tuning carry over.

**Fixed**

- **Recoil control pulled too hard on every gun while aiming.** The listed recoil does not include the game's reduction while you aim, so the aimed pull is now half of what it was. Half is an estimate. Custom tunings are halved too. If you lowered Strength to make up for it, set it back to 100.

## 0.2.0-alpha

Tested in the simulator and compiled in Zen Studio Live 1.0.13. Not yet tested on a Cronus Zen. Your settings, slots and gun tuning carry over. If you used both seasons, you keep the slots of the one you had selected.

**Added**

- **185 more guns**, 239 in all:
  - 98 from Chapter 7 Seasons 2, 3 and 4: Showdown, Runners and Override.
  - 65 from Reload, past and present.
  - 22 from OG, which left the game on 5 December 2026. Their names end in OG if a newer gun has the same name.
- Snipers have their own type.
- **Credits**, at the bottom of the Setup page.

**Changed**

- **No more seasons.** Guns are sorted by type and then A to Z, and each one is listed once. There is one set of five slots.
- **Rapid fire** now holds every rifle and SMG, because the data lists them as automatic. It also holds guns that fire when you let go of the trigger.
- The Where We Droppin Pistol has a preset, now that its recoil is listed.

## 0.1.0-alpha

Tested in the simulator and compiled in Zen Studio Live 1.0.13. Not yet tested on a Cronus Zen. Your settings and gun tuning carry over from 0.0.0-alpha.

**Added**

- **Rapid fire**, on the Fire page and off by default. Hold the trigger and it taps single-shot guns in time with their fire rate. Recoil control and aim assist keep running through it.

**Changed**

- **Slots no longer follow LB and RB.** Hold View and tap LB or RB, or press 1 to 5. The game receives none of it, so changing the slot never switches guns. The number keys no longer tap LB and RB either, so map those to two other keys if you play with a keyboard.
- **New Game page** for your Fortnite sensitivity: horizontal and vertical, for looking and for aiming, plus the deadzone. The pull and the side push are worked out from it.
- **Aim assist has separate sizes and speeds** for aiming and hip fire. A size of 0 turns that half off.
- **Preset or Custom for every gun.** The preset is worked out from the gun data to cancel its average climb. Your own tuning is kept next to it, and you can switch between them with Enter in live tuning, or by holding View and tapping D-pad left or right. Tuning from 0.0.0-alpha opens as Custom.
- Presets for guns slower than 200 ms per shot now follow a smooth curve instead of one step at 50%, so 9 of them changed.
- The pull starts again after a reload while you keep firing, using each gun's listed reload time.
- Tuning saves itself two seconds after the last change.

**Fixed**

- The side push ignored sensitivity and Strength.
- A side push did nothing on a gun with its pull at 0.
- Closing the menu with LT + Menu could open Fortnite's own menu if you let go of LT first.
- Long names did not scroll in the menu or in live tuning after the screen had gone to sleep.
- A D-pad left or right press could reach the game after a View combination.
- Rounding left over from one pull could carry into the next.
- **Site:** the emulator froze if you fired with recoil control off, and the controller demo for tuning opened the wrong page.

## 0.0.0-alpha

First version. Tested in the emulator and compiled in Zen Studio Live 1.0.13. Not yet tested on a Cronus Zen or in Fortnite.

- **Launcher:** a menu on the Zen screen for keyboard and controller, with saved settings.
- **Recoil control:** presets for 54 guns and items in two Fortnite seasons, five slots per season, and live tuning for each gun.
- **Aim assist:** a small stick movement that keeps the game's own aim assist active.
- Everything that changes your aim starts off.
- **Site:** a game picker and a Fortnite page with an emulator, instructions, the script and a link that opens it in Zen Studio Live.
