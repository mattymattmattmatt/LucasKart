# LucasKart

Open LucasKart.html in a recent browser. On phones turn sideways. Everything runs locally. Sound starts on interaction.

## Road to the AFL

Press Enter for Story Mode. Follow Lucas from the Westminster Dragons juniors to his Brisbane debut. Finish ahead of the featured rival to unlock the next stop. Each chapter has two short conversations. Choose Skip to Race to go straight to the starting grid. Harry faces Lu at Adelaide Oval.

Harry is available in Quick Race immediately. Finish Lu’s story to open Harry’s 15 chapters in Family Stories. Win Harry’s Brisbane showdown with Lu to meet Bessica and unlock her in both modes. She grows from one to five through 15 chapters. Her Lion Roar gives her a shield and a burst of speed. Beat both brothers at Adelaide Oval to unlock the five-play AFLW exhibition. Stop the marker in green to kick a goal or spoil a shot. Replay the exhibition from Family Stories.

Each campaign saves stars, stage times and paint choices separately. Tour Codes include stages and stars for every unlocked story. Earlier LK codes still merge into Lu’s story.

The kart holds its heading when you release the steering. Turn through the bend and straighten up when you face the exit. Earlier saves keep their stars and unlocked chapters. Select Mum to replay the opening. The star gates change lanes each lap.

On phones, allow motion access and hold the phone level during countdown. Tilt to steer, tap left during a turn for a timed powerslide and tap right to use your item. Tap left again to exit the slide early. Pause to centre the phone again. Sensors may require HTTPS. Without sensors, drag horizontally to steer and tap with another finger.

Settings (S) offers tilt sensitivity, steering mode, rival pace (Club, Pro or Ace), minimap, music and effects.

Each lap has one gold star. Finish all three laps to bank your finds, even on a loss. Replay stages for missing stars. Seven preset liveries fit automatically until you choose a custom build. Press G on the tour or Quick Race driver screen to enter the garage. Progress saves in browser storage when available. Keep the same file path and browser profile for automatic saving.

To move your campaign to a new HTML file, open Settings → Tour Code and choose Copy mine. Keep that code in your notes. In the new build, open the same screen, paste it and tap Merge. This combines cleared stages and stars, and keeps existing unlocks. Best times and settings stay local. Builds from before the Tour Code feature rely on browser storage.

The garage has 72 parts across paint, graphics, trim, wings, rims, tyres, lamps, exhausts and boost trails. Nineteen are free. Your best star total in a single tour unlocks the rest for everyone. Locked parts can be previewed, but cannot be fitted. Each driver has three local build slots shared between modes. Fitting a build saves over the selected slot. Back discards previews. Tour codes transfer unlock progress, while saved builds stay on the device. All upgrades are cosmetic.

In the driver picker or tour, press Triangle to enter the garage. D-pad up and down selects a part, left and right changes it. L1 and R1 select a build, Square changes the view, Triangle shuffles unlocked parts, Cross fits the build and Circle exits. Keyboard controls are G, arrows, Q/E, V, R, Enter and Escape. On touch, use the arrows and tap the camera label to change the view.

## Reset Story Mode

Choose **Settings → Reset Story**. Cancel is highlighted first. **Tour Code** lets you record your stage and star progress before you start over. **Reset All Stories** returns you to Lu’s first stage and clears every campaign’s results, times and stars. Story unlocks and earned parts lock again. Your saved kart designs, Quick Race times and preferences stay on the device. Earn the stars again or merge your Tour Code to refit locked parts. A Tour Code does not include campaign times.

## Quick Race

Press Q on the title screen to pick any family driver and circuit. The course card names its special event. Follow glowing rails at Glenelg, catch berries at Hahndorf or collect a red footy at the Oval and kick it straight ahead. A full item slot gives a short boost instead. Events also appear during Story Mode.

Race three laps on your chosen circuit. Collect glowing question blocks to charge your driver's special. Short courses have two item rows per lap and the rest have three. You and the AI pack can each claim one box per row. A hit gives 3.5 seconds of protection after the spin ends. Ride the turquoise arrows for a boost. Hold a turn and drift until the bar turns yellow, then release for a burst. Sand slows you down. Your best total time is stored locally when the browser allows it.

- Arrow keys or WASD to drive and brake
- Tap Shift for a short hop, or hold Shift while turning to powerslide. Steer into the bend to tighten the turn or countersteer to widen it. Release on gold for a boost. A well-timed hop clears oil.
- Space to use your power
- E to toggle automatic throttle
- P or Escape to pause, Enter to resume, M to mute
- R to reset your heading at your current track position. On phones a reset button appears at the edge or when facing backwards.
- Touch controls include automatic throttle

To rebuild from the original Lu's Clues project, run python3 kart/build.py. The embedded game contains illustrated characters only. Please keep the family copy private.

## Two-player split screen

Connect two controllers and select **2 Player** on the title screen. In a browser, press a button on each standard gamepad so the browser can see it. Use the sticks or D-pads to pick different drivers, then press Cross on each pad. Player 1 chooses the circuit. Both players race three laps against each other and six computer drivers. Gold marks Player 1 on the left and cyan marks Player 2 on the right.

Each player gets a separate set of coins and hoops. Item boxes are shared. The results show each player's position in the field, best lap and total time, plus the winning margin between players. Split-screen races leave solo records and story saves alone.

## Circuit update

Each gold coin adds 0.3% to your normal top speed for the rest of the race. Collect five for 2.1 seconds of turbo, even if you pick them up over several laps. Missed coins stay in place. Collected coins only return when you start a new race or retry. The counter includes the three coins in each golden bumper at Semaphore. Paid bumpers turn blue and still give a boost. Pause to check your current top speed bonus.

Clouds gather before a shower and the road gradually dries after it passes. On other circuits, petals, dust, sunset light or the fireworks build as you cover more of the race. Weather is cosmetic and leaves steering and grip unchanged. Hit the red ramps at speed to jump over hazards. The turquoise arrows still boost your speed.

The five ticks below the coin total track the next boost. Fly through all three turquoise hoops during a lap for another turbo. The route through the hoops changes each lap. Lap splits appear briefly below the standings. Quick Race highlights your fastest lap and shows the previous course record.

## South Australia update

Choose a driver, select Circuits, then choose a route with left or right and press Enter. You can also tap the cards and Race. Encounter Bay, Adelaide Hills and Lockleys are imagined circuits inspired by local landmarks. Each keeps its own best time.

Pickups mix your family special with six shared items. Press Space or tap the right half of the screen to activate.

The rotating minimap shows your direction at the top, a yellow arrow for your kart and coloured dots for the other drivers. Your story rival has a gold ring. Hide it in Settings.

- Twin Turbo gives two separate bursts.
- Ricochet fires three discs that rebound from the sides.
- Bubble Guard shields you for five seconds.
- Oil Slick drops a trap behind you.
- Shockwave spins nearby opponents.
- Vacuum pulls coins in for nine seconds.

## 2D driver animation

The offline build uses four painted views per driver and 48 projected kart headings. The illustrations, track panoramas and item sheets are embedded as WebP. The garage shows the full turnaround. In a race, turning, drifting, jumping, item use, boosting and hits select different poses.

Run python3 kart/build.py from the project root to rebuild. Saved circuit times retain the original storage keys.


## Title screen

Version 2.3 opens on a sunset grid with Lu and Harry. Story Mode starts the most recently selected campaign, defaulting to the newest story when it first unlocks. The Family Stories button lets you switch. Once unlocked, Bessica joins the centre lane whichever story is selected. Quick Race sends the brothers out first, then Bessica drives straight towards the camera. The driver grid uses four columns for the original cast and six columns for the expanded roster. Use the D-pad and Cross, arrow keys and Enter, or tap a button. Q selects Quick Race and S opens Settings.

The title and menus render at 1920 by 1080 on TV and up to that resolution in browsers. The 16 circuit illustrations and Barlow fonts are embedded for offline use. See Barlow-OFL.txt for the font licence. Racing uses its original 640 by 360 buffer. The four extra ElevenLabs recordings in slots 80–83 accompany the arrivals, launch, logo and transition.

## Race audio

Version 2.7 adds 36 mastered effects from ElevenLabs. Three different boot strikes accompany both footy items and the Adelaide Oval story scenes. The impact briefly lowers the engine, crowd and music. A slow-motion replay reuses the original kick. A mark, spoil, post hit and near miss each have their own cue. Wet road spray, wind and loose gravel respond to the track conditions and kart speed.

Run `python3 stadium_mix.py` to remaster the new recordings in `audio-takes`. The source prompts are in `stadium-cues.json`. The raw recordings and finished effects have separate numbering because several takes can make up a single effect. Use `python3 build.py` to rebuild the offline game directly from the included masters.

Version 2.1 adds 12 music tracks and 40 sound effects generated with ElevenLabs. The 16 circuits have three-song rotations, with a new song for the last lap. Pause a race and choose **Next Song** with Cross on the controller or press N on the keyboard to override the automatic selection for the rest of that attempt. The garage, family tour, result screens and credits have their own themes.

Every five coins add 1.5% to both normal top speed and engine pitch for that race. There is also a short rev at pickup. Effects and music have separate volume controls. The game works offline with the supplied mixes, using Web Audio synthesis for additional layers and fallback sounds.

Run `python3 build.py` to package the included mix directory. For remastering, `python3 prepare_audio.py` processes the original ElevenLabs takes, `python3 finale_audio.py` remixes three stadium cues and `python3 prepare_audio.py --radio` processes slots 28–83 from the private audio-takes directory. These steps use NumPy, SciPy and FFmpeg.

`python3 radio_batch.py` checks for missing originals without contacting ElevenLabs. Adding `--generate` spends credits on missing takes using the ELEVENLABS_API_KEY environment secret. The key is never needed at build time or during play.

## Adelaide Oval endings

Lu’s first AFL goal and Harry’s first senior game each have a replay button after the shot. Cross advances to the next scene and Circle skips the film. The keyboard shortcuts are Enter to advance and R to replay.

After Bessica’s campaign, select **Family Stories → AFLW Exhibition** for a rematch. Bessica has three kicks. Lu and Harry each take one. Lock the moving target between the tall posts, or steer it with the stick, D-pad or arrow keys. The solid target accounts for wind. Press Cross or Space again in the green power band. On touchscreens you can tap between the posts to aim.

In defence, press Ready, then jump as the rings meet to spoil the shot. A perfect mark widens the power band on the next kick. Choose Replay after a play, or press Triangle or R, to see it again in slow motion. Replays never change the score.
