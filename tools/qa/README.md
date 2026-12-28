# Race QA

Needs Node with Playwright and Chromium. Nothing here ships with the game.

| Command | What it does |
| --- | --- |
| `node tools/qa/check.js [filter] [part] [parts]` | Pass/fail suite: driving rules, saves, menus, touch, keyboard, story, Arcade hub, Grand Prix, time trials, replay, cheats, battle, split-screen for 2 to 4, two-device race, random mashing, no-GPU fallback, graphics-memory loss. `"" 0 3` runs the first third |
| `node tools/qa/shots.js out [courses] [seconds]` | Screenshots of every circuit |
| `node tools/qa/moments.js out [filter]` | Screenshots of staged moments: turbos, tricks, item roulette, finish, phone layout |
| `node tools/qa/balance.js [skill 0/1] [races]` | Simulated races: times, places and rival gaps on every circuit |
| `node tools/qa/ghosts.js [--dry]` | Drives every circuit and stores the family's time-trial ghosts in `index.html`. Run it after changing a circuit or the driving rules |
| `node tools/qa/frames.js` | Script time per frame. Set `LK_ROOT` to compare another build |

These cannot judge a real phone's frame rate, tilt, sound or Wi-Fi. Test those by hand.
