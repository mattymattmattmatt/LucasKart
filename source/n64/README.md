# LucasKart 64

A native Nintendo 64 port of LucasKart v2.7, written in C on
[libdragon](https://github.com/DragonMinded/libdragon) (preview branch) and
[Tiny3D](https://github.com/HailToDodongo/tiny3d).

Please keep the artwork, recordings and ROM private, as START-HERE.md asks.

## Play it

- SummerCart64: copy `LucasKart64.z64` to the SD card and launch it from the N64 menu,
  or run `sc64deployer upload LucasKart64.z64`. If a save type is asked for, pick EEPROM 4k.
- EverDrive 64: copy it to the SD card and load it. The header carries a valid checksum and a PAL region code.
- No Expansion Pak needed. With one, kart frames stay in memory instead of streaming from the cartridge, which cuts small hitches. Runs on PAL and NTSC consoles: it measures the console's video clock at power-on, so it
  does not depend on the flashcart menu guessing the TV standard.
- Race messages (Settings) turns off the pop-up text during races. The countdown and wrong-way help stay.
- Multiplayer is for 2, 3 or 4 drivers. On the driver screen each extra controller presses Start to join, and B leaves.
  Two players split the screen top and bottom, three and four get a quarter each. With three, the spare quarter shows the live running order.
- Grand Prix: five cups of three races, 10-8-6-5-4-3-2-1 points, a podium and a trophy for the top three. One to four players (Multiplayer, Cup).
  Gold in all five cups opens a secret circuit. The Trophy room (Z on the title screen) shows what is left to win.
- Time trial: alone with three turbos against a family ghost that the console drives itself while the screen is covered. Beat it and your run becomes the ghost.
- Three sizes of drift turbo (gold, orange, violet sparks), tricks (R in the air), slipstreams (tuck in behind a kart) and a horn (C-Right).
- After a race, Z on the results plays it back through television cameras. Leave the title screen alone for half a minute and it plays a demo.
- Battle mode: Multiplayer, pick drivers, Start, then Battle. On your own, lock in and press Start to battle the computer.
  Three balloons each, one item at a time, one hit pops one balloon, last one floating wins. C-Left/Right on the arena screen turns computer drivers on or off.
  Arenas: Henley Square, City Skate, Bonython Park and Ice Arena. Each has a walled-off crate or two that only the basketball shoe reaches.
  Items: basketball (bounces off walls), yellow footy (homes in), bar of soap (slip), chocolate bar (speed), soft drink (invincible, ram to pop),
  basketball shoe (huge jump), balaclava (vanish and steal an item; the driver wears it while carrying it).
- Cheats: hold L on the title screen and tap a code, or earn each one with a challenge. Settings then gains a Cheats page.
  Codes and challenges are in `src/cheat.c`. Times and story progress are not saved while a cheat that changes the race is on.
- PAL 60 Hz (Settings) is optional. If a TV shows no picture with it, hold L while the game starts to turn it off.

| Control | Race |
|---|---|
| Stick / D-pad | Steer |
| A / B | Accelerate / brake |
| R | Tap to hop, hold in a turn to drift |
| Z or L | Use item |
| Down + Z, Up + Z | In battle: throw or drop behind, lob soap ahead |
| B when stopped | In battle: reverse |
| R in the air | Trick, for a boost on landing |
| C-Down | Look behind |
| C-Right | Horn: rivals ahead move over |
| C-Up | Back on track |
| C-Left | Next song |
| Start | Pause |
| L + R + D-pad Up | Show frame rate, CPU time and memory |

## Build it

Needs libdragon (preview), Tiny3D and the N64 toolchain, with `N64_INST` set and `T3D_INST` pointing at your built Tiny3D folder (default `../tiny3d`).
The compiled game assets are in `filesystem/` and `assets/`, so `make NAME=LucasKart64` is enough (Python 3 writes the header checksum at the end).
`tools/half.py` makes the half-size scenery used by the three and four player views (`filesystem/bb/h`, `filesystem/sky/h*`).
`tools/` holds the converters that turn the original LucasKart source into those assets;
their paths point at the machine they were written on.

- `src/race.c` physics, rivals, items, track events
- `src/render.c` / `src/track.c` 3D circuits, sky, weather, camera
- `src/menu.c` / `src/hud.c` / `src/match.c` menus, HUD, footy
- `src/snd.c` / `src/save.c` audio and EEPROM saves
- `src/cine.c` fly-bys, victory lap, demo cameras, dust and tyre marks; `src/trial.c` time trials, ghosts and replays; `src/menu_more.h` cups, podium, trophy room, splash
- `tools/aurora.py` builds the secret circuit from nothing (path, road, city lights, sky, sprites, map); `tools/polish_sounds.py` the synthesised horns, trick and trophy sounds; `tools/battle/trophies.py` the cups
- `src/cheat.c` cheat codes, challenges and their save bits; `tools/farts.py` makes the fart sounds
- `src/battle.c` battle rules, driving, items, computer drivers, HUD; `src/arena.c` arena loading and collision; `src/battle_view.h` arena drawing
- `tools/battle/` builds the arenas (`arenas.py`), wall textures (`mats.py`), item art (`items.py`, `sdf.c`) and sounds (`sounds.py`).
  Battle sounds are ElevenLabs effects in `assets/battle_sounds/`
- `src/data.c` generated from the original game data

Test flags: `make EXTRA="-DDEV -DDEMO -DDEV_UNLOCK=7"` (log, autopilot, everything unlocked). `-DDEV -DDEV_SIM=1` races every circuit three times without drawing and logs the times, for balancing.
