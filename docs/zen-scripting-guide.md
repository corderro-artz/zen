# Cronus Zen scripting: what works, as of 25 December 2026

For PC, with mouse and keyboard first and an Xbox controller second. Technical facts come from pages dated July to December 2026. Two publisher policies are older (February and March 2026) and are kept because they still apply.

## The short version

- **The Zen only outputs a controller.** With mouse and keyboard, your mouse becomes a right stick. You lose raw mouse aim, and the game's maximum turn speed caps every flick.
- **On PC, an Xbox controller through the Zen is the better-supported setup.** Cronus lists only consoles for mouse and keyboard, and gives no official PC support.
- **Recoil control and timed macros work well. Aim assist scripts do the least.** They cannot make aim assist stronger, only keep the game's own assist active.
- **Online shooters ban for this, and PC is covered.** See [Ban risk](#ban-risk) before choosing a game.
- **Most older scripts and tutorials are out of date.** The compiler, editor and storage all changed in July 2026.

## Current versions

| Item | Version | Date | Why it matters |
|---|---|---|---|
| Firmware | 2.4.2 | 1 Dec 2026 | 2.4.0 or newer is required for full use of the editor |
| Zen Studio Live | 1.0.13 | 1 Dec 2026 | Runs in Chrome. Replaces the desktop app |
| Trigonometry functions | Firmware 2.3.2 | 18 Aug 2026 | `sin`, `cos`, `atan2` for stick shapes |
| BVARs | Firmware 2.3.0 | 2 Jul 2026 | 1,024 extra saved values per slot, enough for weapon tables |
| Stricter compiler | Live 1.0.10 and 1.0.11 | 28 Oct and 16 Nov 2026 | Some older scripts no longer compile |

Limits: 65,519 bytes per script, 1,020 variables, 64 private saved values, a 128 × 64 screen.

## Your setup options

| Setup | Do scripts work? | Aim feel | Notes |
|---|---|---|---|
| Xbox controller → Zen → PC | Yes, all types | Normal controller | Set the output protocol to Xbox One X/S. Turn Steam Input off for that game |
| Mouse and keyboard → Zen → PC | Yes, all types | Converted to a stick | Keyboard in A2, mouse in A3. They stop working in Windows, so you need a second set or a USB switch |
| Mouse and keyboard → PC directly | No | Raw mouse | The Zen never sees your input |

Unplug the PROG cable before you start a game.

## Script types: what works for what

| Type | Good for | How well it works | What breaks it |
|---|---|---|---|
| Recoil control | Automatic weapons with a repeatable kick | Strong, with one table per weapon | Weapon patches, attachments, sensitivity or zoom changes |
| Rapid fire | Semi-automatic weapons | Strong and simple | The weapon's own fire-rate cap |
| Button macros | Fixed sequences such as build, edit or quickscope | Strong, among the most stable | Changed key binds or game settings |
| Fast multi-input | Two or more buttons in one report | Strong | Games that ignore simultaneous presses |
| Movement macros | Auto sprint, slide cancel, bunny hop | Good, if timings are tuned | Movement patches, unstable frame rate |
| Aim assist | Controller aim in games that already have assist | Limited | Any change to the game's assist rules |

## How to build each type

Working examples are in [snippets/patterns.gpc](snippets/patterns.gpc). They compile with 0 errors and 0 warnings in Zen Studio Live 1.0.13. They have not run on a device.

**Recoil control**
- Add a pull to your own stick input. Never replace it.
- Use a table of values over time, not one constant, because recoil changes during a burst.
- Reset the timer when you stop firing. Run only while aiming and firing.
- You must select the weapon yourself. Automatic weapon recognition works only on PS5.

**Rapid fire**
- Use a press, wait, release, wait combo. Stop it when the trigger is released.
- Make hold and release times adjustable. Cronus's own script uses 10 to 500 ms.
- Going faster than the weapon's cap drops shots.

**Button macros and fast multi-input**
- For one report, set every button before the first `wait`.
- For a sequence, hold each step for at least two game frames, about 33 ms at 60 fps, then shorten it. This is my starting point, not a published figure.
- Use `combo_run` to ignore repeat presses and `combo_restart` to start again.

**Movement macros**
- Trigger on a clear intent, such as stick forward plus a button press.
- Give every sequence a cancel, so firing or aiming stops it.

**Aim assist**
- Games usually apply assist while a stick is moving. Scripts add a small movement to keep it active.
- Cronus says of its own version that making assist stronger "isn't possible".
- Too much movement shakes the aim. Start small, and only while aiming.
- With a mouse, tune the mouse profile first. Deadzone, then sensitivity, then curve.

## Fortnite presets

The launcher lists 239 guns and items. They cover the five seasons between March and December 2026 (Chapter 7 Seasons 2, 3 and 4, Treasure Hunters and Infinite Season 1), Reload since its launch, and OG, which left the game on 5 December 2026. A gun that came back is listed once. An OG gun is only listed apart, with OG after its name, when its numbers differ from the newer gun's. In the menu, open Guns, then pick the type, gun and slot. Each type runs from A to Z, and names too long for the screen scroll.

**Everything starts off.** A fresh install changes nothing about your aim. Turn on Recoil → Control for recoil control, Aim → Assist for aim assist, and Fire → Rapid fire for rapid fire.

**Fortnite settings to match**

The script's defaults expect these controller settings. Epic does not publish its factory defaults, so set the numbers yourself.

| Fortnite setting | Value | Same setting on the Zen |
|---|---|---|
| Advanced Options | On | |
| Look speed, horizontal and vertical | 42% | Game: Look X 42, Look Y 42 |
| ADS look speed, horizontal and vertical | 13% | Game: ADS X 13, ADS Y 13 |
| Every turning boost | 0% | |
| Look input curve | Linear | |
| Look dampening time | 0 | |
| Right stick deadzone | 8% | Game: Deadzone 8 |
| Aim assist strength | 100% | |

- The numbers come from the [tapin.gg guide](https://tapin.gg/blogs/best-fortnite-controller-settings-2026), checked for update 42.10. If you prefer other speeds, keep them and enter the same numbers on the Zen's Game page.
- X is horizontal and Y is vertical. The downward pull uses Y, and the side push uses X. Aiming uses the ADS pair, and hip fire uses the Look pair.
- With mouse and keyboard, leave these alone and change how fast you turn with the mouse sensitivity in Zen Studio.
- If the camera drifts, raise the deadzone in Fortnite and on the Zen by the same amount.

**Changing slots**
- A slot is a profile on the Zen. Pick it with 1 to 5, or hold View and tap LB or RB. The game receives none of these buttons.
- LB and RB alone go straight to the game, and the Zen ignores them. Fortnite can skip empty slots and also uses LB and RB to build, so a script that counts them loses its place.
- The cost is one extra press when you swap guns. With a keyboard, map LB and RB to two free keys in Zen Studio, because 1 to 5 no longer switch guns in the game.

**How the pull is worked out**

`stick % = recoil per shot × scale ÷ (vertical sensitivity % × milliseconds per shot) × Strength × Pull`

- The scale is 5 while aiming and 10 from the hip.
- Milliseconds per shot counts as 130 at most, so a slow gun is pulled once per shot and then let go.
- Fortnite turns by stick times sensitivity, so half the sensitivity needs twice the stick. The script does that division with the numbers on the Game page. This holds for the Linear curve only.
- Example: the Striker AR has 3.51 recoil at 127 ms. It pulls 1.1% at 13% ADS, and 0.5% at 26%.
- The deadzone is added on top, because Fortnite ignores movement inside it. So a 1.1% pull leaves the Zen as 9.1% with a deadzone of 8. The stick only takes whole percents, so the script switches between 9 and 10 to average 9.1. If the number on the Game page is higher than the one in Fortnite, the difference drags every gun down.
- A side push of 1 is 0.1% of the stick at 13% ADS.
- After an empty magazine the pull waits for the gun's reload time, then starts again if you are still firing.

**Why the pull fades**
- On a real Zen, some guns stayed level until about two thirds of the magazine and then sank. They had stopped climbing, and the script was still pulling.
- So the pull now holds for the first 60% of the magazine, then fades to nothing over the next 15%. Letting go of the trigger or reloading starts it again at full.
- Fade at on the Recoil page moves the 60%. Lower it if guns sink near the end, raise it if they climb near the end. 100 turns the fade off.
- It counts a share of the magazine, and one setting covers every gun. That comes from one player's test, so some guns may need another value.
- Only guns you hold the trigger for fade. Pistols, DMRs and other tapped guns kick anew with each shot.

**How each preset is chosen**
- Vertical recoil, fire rate, magazine and reload come from [fndb.gg](https://fndb.gg/weapons/), and from [fortnite.gs](https://fortnite.gs/weapons/) for guns fndb.gg does not have, both read on 25 December 2026. Both say they read the game files, and they agree on every gun I compared except the 9mm Baba Yaga (3.4 or 4). Which guns each season, [Reload](https://fortnite.weirdgloop.org/w/Fortnite_Reload) and [OG](https://fortnite.weirdgloop.org/w/Fortnite_OG) had is from the [Fortnite Wiki](https://fortnite.weirdgloop.org/w/Seasons).
- Not listed from Reload: most boss and exotic versions, such as the Enhanced Spire Rifle. Start from the gun they are based on. The Bass Boost is missing because its fire rate is not published.
- The numbers are for the best version of each gun. Common versions kick up to about a fifth more.
- Pull is recoil per shot divided by the time between shots, so guns are balanced against each other from data.
- The preset cancels the average climb, because that is all a script can cancel. Sideways recoil is listed without a direction and spread is random, so neither has an average to pull against. Side therefore stays at 0.
- Fast guns, 200 ms or less per shot, get 100%. A slower gun settles partly by itself before the next shot, so it gets only what is left: `100 × e^(-6 × (ms − 200) ÷ 1000)`, to the nearest 5. That is 70% at 256 ms, 25% at 444 ms and 5% at 667 ms.
- The settling speed is an estimate. fndb.gg does not list it. The 6 comes from one [unverified list of game values](https://pastebin.com/LL2285yd), and the 200 ms is my own choice.
- Guns with zero or no listed recoil start off. You can still tune them by hand.
- The Knock Tally Shotgun's magazine grows during a match, so the script counts 20 shots instead of 12.

**Preset or Custom**
- Every gun has a Preset, worked out as above, and can have a Custom tuning of your own. The screen shows which one is in use.
- Changing Pull or Side makes the tuning Custom. It starts from the preset, or from your last Custom values.
- Switch between them with Enter in live tuning, or by holding View and tapping D-pad left or right. Each gun remembers both.

**The overall strength comes from one test**
- Nobody publishes how fast Fortnite turns at each sensitivity, so the scale cannot be worked out. 0.2.0-alpha guessed 48, which was far too strong. The 5 comes from one player's test on a real Zen with a controller, at 25% Look and 18% ADS. Your sensitivity and the gun data set the proportions; Strength corrects the scale once for every gun.
- Guides disagree on whether the ADS percentage stands alone or multiplies Look speed. The script treats it as standing alone. If you change only Look speed and the ADS pull feels different, adjust Strength.
- Hip fire gets twice the scale, because the game cuts recoil while you aim. One [unverified list of game values](https://pastebin.com/LL2285yd) has that cut as 0.5 and 0.65 on the two guns it covers. Hip fire has not been tested on a Zen.
- The same list has a separate controller reduction of 0.5 for one scoped rifle. I left it out, because nothing shows which other guns have it.
- The pull is small: about 0.5% to 2.5% of the stick for most automatic guns, on top of the deadzone. Too little leaves some climb you can correct. Too much drags your aim down.
- The script never pulls more than 60%, whatever the settings.

**Calibrate once**
1. Check that Deadzone, ADS X and ADS Y on the Game page match Fortnite exactly.
2. Turn on Recoil → Control. In Creative, aim the Striker AR at a wall and empty a magazine without touching your aim.
3. Judge the first half of the magazine. If the shots climb, raise Strength by 10. If they sink, lower it by 10. Repeat until they stay level. This adjusts every gun.
4. Now judge the end of the magazine. If the shots sink there, lower Fade at by 5 or 10. If they climb, raise it.
5. Every preset now matches your setup. Make a Custom tuning (F3) only for a gun that still feels wrong.

**Aim assist page**
- Assist moves the right stick in a small circle while you aim, so Fortnite's own aim assist stays active. The circle adds up to no movement and fades out as you move the stick.
- It cannot see enemies and cannot make Fortnite's assist stronger.
- ADS size (3) is how far the stick moves past the deadzone while you aim, in percent. Lower it if your crosshair shakes. Hip size (off) is the same for shooting without aiming, and 0 turns either one off. ADS speed and Hip speed (5) are circles per second. The starting values are estimates that nobody has published figures for.
- The size is not adjusted for sensitivity, so the same size moves the crosshair further from the hip. That is why the two are separate.
- Fire only limits the aiming half to when you also shoot. The hip half always needs you to be shooting.

**Rapid fire page**
- Hold the trigger and the script taps it for you. It cannot beat a gun's own fire rate, so it times the taps to it: one tap lands 15 ms after the listed time for the next shot, and shorter ones in between catch a shot the game missed.
- It taps pistols, shotguns, DMRs and snipers. Rifles and SMGs are automatic, so they are simply held. Special items are held too, because they are drawn, charged or thrown. All guns taps everything.
- Exceptions: both Knock Tally Shotguns are automatic, and the Bank Shot Pistol, the Charge Shotgun and the Foundation's Rift Rifle fire when you let go, so all five are held.
- fortnite.gs lists a trigger type, but it calls even pump shotguns automatic. I only relied on it for rifles, SMGs and guns that fire on release.
- Tap ms (40) is how long each press lasts, and roughly the gap after it. Sellers of similar scripts use anything from 10 to 45. Raise it if shots go missing.
- Recoil control and aim assist read your own trigger, not the taps, so both keep running. Each pull meets its shot, on Preset or Custom.
- On shotguns that load one shell at a time, holding the trigger while empty fires each shell as soon as it is in.
- Slots without a gun are left alone. Pick one before you build, or the taps place pieces.
- Fortnite is reported to have its own Continuous Fire setting under Combat, slower than tapping. I have only one player's post for that.

**Limits**
- The Surgical Burst Rifle's preset is only 1%, so expect to raise it. The source does not say how its bursts are counted.
- The Combat Assault Rifles kick about three times as hard as other rifles in the data, so their preset moves the stick 4.7%, more than any other gun. Lower Pull if they sink.
- Miniguns and the Sideways Rifle have no magazine in the data, because they overheat instead of reloading, so they are entered with a magazine that never runs out. Their pull never fades either.
- Spread and sideways recoil are random. No script can remove them.
- In build modes, pressing aim and fire together also triggers the pull.

**Adding a gun**: put it at the end of `NAME` and `GUN` in [vaporsoft-launcher.gpc](../scripts/vaporsoft-launcher.gpc), raise `GUN_COUNT`, then run `node tools/gun-names.mjs`, which sorts the menu. Never insert or remove one in the middle, because saved tuning goes by its place.

## Rules for reliable scripts

1. **One writer per stick.** Read the raw input, add each feature, then write once. The last write in a cycle wins, and combos write after `main`.
2. **Never block the loop.** Use combos or `get_rtime()` for timing.
3. **Redraw the screen only when something changes.** Constant redraws make input sluggish.
4. **Save only on an action,** such as leaving the menu. Store a version number with the settings.
5. **Let an open menu own everything.** Block all output while it is open.
6. **Keep CPU load under 80%** in the Device Monitor.
7. **Track key state yourself.** `get_keyboard()` reports only whether a key is held, not when it was pressed.

## Tuning loop

1. Copy your in-game sensitivity, zoom sensitivity and deadzone into the script.
2. Lock your frame rate and use wired devices.
3. In the firing range, tune one value at a time against a wall: vertical first, then sideways, then timing.
4. Test the feature alone, then with the others on.
5. Repeat after every weapon patch.

## Ban risk

| Game | Publisher position | Date |
|---|---|---|
| Call of Duty | Zen "not permitted". Detection looks at how inputs behave, on every platform. Account and hardware bans | 2 Feb and 25 Sep 2026 |
| Battlefield 6 | Zen named as prohibited. Macros and aim assist on mouse and keyboard are also named | 28 Aug 2026 |
| Apex Legends | Zen named. Permanent bans | 4 Mar 2026 |
| Fortnite | Zen named as restricted hardware. Bypassing the block may mean a permanent ban | Undated, read by Cronus Wiki 7 Oct 2026 |
| Rainbow Six Siege | Recoil-macro detection announced for PC first | 7 Aug 2026 |

- Mouse and keyboard with aim assist through the Zen is one of the uses publishers name directly.
- No setting makes a script safe online, and I won't build features meant to hide one.
- Single-player games, private practice and games without these rules are the safe places to use it.

## Not confirmed yet

- Whether scripts can read mouse movement after conversion. Open Setup, Input test, and move the mouse. If the ALL column moves, recoil works with your mouse.
- How fast Fortnite turns at a given sensitivity. A timed full turn at a known stick position would replace the estimate in the pull formula.
- Added input delay. Cronus publishes no figure.
- Any publisher change after October 2026. I searched and found none.

## Sources

- Cronus: [2026 changelog](https://guide.cronuszen.com/changelogs/changelog-26), [GPC script guide](https://guide.cronuszen.com/gpcscripting/gpc-script-guide), [mouse and keyboard](https://guide.cronuszen.com/mouse-and-keyboard/native-vs-emulation), [aim macros](https://guide.cronuszen.com/shooter-studio/shooter-studio-navigation/macro-menu/aim-macros)
- Publishers: [Call of Duty, Feb](https://www.callofduty.com/blog/2026/02/call-of-duty-black-ops-7-ricochet-anti-cheat-season-02), [Call of Duty, Sep](https://x.com/CallofDuty/status/2103492459447660998), [Battlefield 6](https://www.ea.com/games/battlefield/battlefield-6/news/battlefield-6-anticheat-update-season-4), [Apex Legends](https://www.ea.com/games/apex-legends/apex-legends/news/breach-anti-cheat-update), [Rainbow Six Siege](https://news.ubisoft.com/en-ca/article/4CHPYPn72TtqMJoYJRUU2m/rainbow-six-siege-community-checkpoint-new-anticheat-measures-balancing-updates-more), [Fortnite](https://www.epicgames.com/help/fortnite-battle-royale-c-34254770/player-behavior-c-40491939/why-am-i-receiving-a-restricted-hardware-warning-in-fortnite-a23729985)
- Independent: Cronus Wiki on [PC setup](https://cronuswiki.com/docs/cronus-zen-pc-setup), [mouse and keyboard](https://cronuswiki.com/docs/cronus-zen-mouse-and-keyboard), [recoil](https://cronuswiki.com/docs/call-of-duty-anti-recoil-scripts-explained) and [detection](https://cronuswiki.com/docs/is-the-cronus-zen-detectable)

I read the Call of Duty February, Battlefield, Apex and Siege posts directly. The Fortnite page blocked me and I saw the September Call of Duty post only in search results, so those two rows rest on Cronus Wiki's quotes. I left out script sellers' performance claims because none showed test evidence.
