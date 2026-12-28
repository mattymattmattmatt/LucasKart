# Race QA

Needs Node with Playwright and Chromium. Nothing here ships with the game.

| Command | What it does |
| --- | --- |
| `node tools/qa/check.js [filter]` | Pass/fail suite: driving rules, saves, menus, touch, keyboard, story, split-screen, two-device race, no-GPU fallback, graphics-memory loss |
| `node tools/qa/shots.js out [courses] [seconds]` | Screenshots of every circuit |
| `node tools/qa/moments.js out [filter]` | Screenshots of staged moments: turbos, tricks, item roulette, finish, phone layout |
| `node tools/qa/balance.js [skill 0/1] [races]` | Simulated races: times, places and rival gaps on every circuit |
| `node tools/qa/frames.js` | Script time per frame. Set `LK_ROOT` to compare another build |

These cannot judge a real phone's frame rate, tilt, sound or Wi-Fi. Test those by hand.
