# LucasKart 2.13 — Road to the AFL

[Play LucasKart](https://mattymattmattmatt.github.io/LucasKart/)

Browser edition with mobile controls and multiplayer crossplay. Up to eight racers can join a room.

## Play

- Open the game in your browser (Safari on iPhone, or Chrome on Android).
- Choose Wi-Fi Play to host or join a room for up to eight phones. The host picks Race or Battle. Browser-hosted rooms require internet access for their connection service.
- On the Android APK, hosting a local Wi-Fi room and sharing its invite QR is a separate option.

## Deployment

GitHub Pages publishes the root of `main`. The web distribution is `index.html`, `art.js`, `sound.js` and `peerjs.min.js`. These files should remain together.

The Android APK and Overdrive are separate releases.

## Source and Claude Code handoff

See [CLAUDE.md](CLAUDE.md) for edition details, build instructions, test status and signing continuity. Run `python3 tools/restore_archives.py` after cloning to restore the exact original source archives, missing artwork/audio and reference builds from [GitHub Releases](https://github.com/mattymattmattmatt/LucasKart/releases/tag/source-handoff-2026-12-28). The root web game is v2.11. The original v2.7 source and native N64 source are in `source/v2.7` and `source/n64`; 2.10 Arcade and GB Studio are hydrated from recovered source archives. Signing credentials remain excluded.
