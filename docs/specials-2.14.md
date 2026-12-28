# The three specials new in 2.14

What changed, with the numbers, so that another edition (the N64 one first) can
match it. Distances are road units: the road runs from -61 to 61 with barriers
at 65, and two karts touch within 12 along the road and 11 across. Speeds are
units a second; a kart at full speed does about 170 to 190. Times are seconds.

## Archie: rocket boosters (looks and sound only)

The rule is unchanged: 2.7 s of boost, no damage taken, throttle held for you.

- One booster on each flank. They swing out over .24 with a small overshoot and tuck in over the last .22.
- Flame from each nozzle: four nested tongues (red, orange, yellow, white), flickering, twice as long at ignition and settling over the first .3. Three bright shock diamonds show from the side.
- Two smoke puffs every .03, a burst of 22 at ignition and 10 at burnout, and an orange glow on the road.
- Kart shake .85 at ignition. Pale orange speed lines for the driver.
- Sound: ignition (take 130), roar loop (131) fading out over 210 units, burnout (132).
- Art: `rocket`, 48 headings of the right-hand booster in 8 x 6 cells of 216 x 160. Mirror it for the left.

## Nina: Lights Out (replaces Sun Shield)

- Starts 10 ahead of her, pointing where the kart points. Speed 335, lasts 4.2, no homing. It keeps one compass heading, so it flies straight while the road bends.
- Off a barrier it leaves at the angle it arrived, never shallower than .11 radians. Spark burst and `tink` each time.
- Hits the first other racer within 12 along and 11 across. Passes under a jumping kart. A shield bursts it with no effect.
- On a hit: sparks spell LIGHTS OUT! for 1.7, nine glass shards, glass pop. No spin and no change to speed or steering.
- The hit racer's view goes dark in about .1, holds for 2.5, then eases back over .5. The surroundings are at about a tenth of normal brightness, with a lighter pool on the road ahead. Another hit restarts the clock and is no darker.
- Draw the dark over that racer's view only, before their display, so the display, map, item and pause menu stay bright.
- A computer racer who is hit slows for bends by up to 36 per cent, does not drift, and carries a dead, flickering bulb for the same time.
- A computer Nina fires when somebody is 16 to 230 ahead and within .075 radians of her aim, or after 5 of waiting.
- Sound: switch click on firing (133), tink (134), glass pop (135).
- Art: `bulb`. Twelve tumbling frames, 4 x 3 cells of 160, played at 17 a second. Then the item icon at 640,0 (256), the dead bulb at 656,256 (224) and Archie's icon at 896,0 (256).

## Matty: Bud Attack (replaces AI Overdrive)

Bud follows Lu's Golden Footy rule for rule. If the footy's code is shared, only the drawing and sound differ.

- Starts 10 ahead of Matty. Speed is 211 + 345 x age, up to 335. Lasts 4.
- Chases the next kart up the road that has not finished. Sideways speed is ten times the sideways gap, limited to 164.
- Hits within 12 along and 11 across. The victim keeps 68 per cent of their speed, spins for .52, then cannot be hit for another 3.5 (player) or 1.6 (computer).
- Shield: blocked. Jumping: he misses. Either way he is gone in a puff of dust.
- Launch: .34 in the air, height 9(1-u) + 17u(1-u).
- Gallop: ten frames for every 43.5 units of road covered. Time it by distance, not by the clock, and the planted paws do not slide. Hind paws land at .03 of the stride, fore paws at .49.
- Pounce: starts 53 short of the target and lands at 12, which is the hit. With d = (gap - 8) / 45: crouch to d = .87, spring to .62, reach to .30, then paws down. Height 8.5 sin(.82 pi w), where w = (.87 - d) / .78.
- After a hit he scuffles on the back of the kart for .85: dust, stars and claw strokes, then he hops off.
- A blue paw badge floats over the kart he is chasing, for everyone else to see.
- The racer being chased, by Bud or by the footy, gets a red INCOMING! plate with an arrow pointing back at him from 270 away, and one warning whistle (take 139).
- Sound: chirrup on release (152), one soft tap (153) for each pair of paws that lands, scuffle on the hit (154).
- Art: `bud`, 17 frames at each of 12 headings (0, 9, 19, 30, 43, 58, 75, 92, 112, 134, 157, 180 degrees; 0 is from behind). Mirror for the other side. The cell table is `cells` in the `bud` block of `index.html`. `budFace` is the icon.
- In a Wi-Fi room the host picks the target and decides the hit, and sends the target with each snapshot.

## Getting the files

    python3 tools/art/export.py out/

writes every picture in `art.js` and every sound in `sound.js` as ordinary files.
The models behind them are in `tools/art`, and can be rendered at any size.
