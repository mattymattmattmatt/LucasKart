# LucasKart handoff to Claude Code

## Start here

Run `python3 tools/restore_archives.py` from the repository root. This verifies SHA-256 hashes, downloads every original archive and reference build from [GitHub Releases](https://github.com/mattymattmattmatt/LucasKart/releases/tag/source-handoff-2026-12-28) into `.recovered-builds/`, and supplies missing source/assets to the edition folders without overwriting edits. The release assets and checksum manifest belong to this same repository; no Codex session is needed. Keep signing credentials outside the repo. The final Android signing keys themselves are **not** in this repository or the recovered ZIPs.

## Editions (do not merge accidentally)

| Location | Edition | Status |
| --- | --- | --- |
| repository root | Web game 2.14 | Live GitHub Pages; four files index.html, art.js, sound.js, peerjs.min.js; fullscreen beside Settings. Preserve this deployment. When art.js or sound.js changes, change its `?v=` in index.html too, or browsers can mix old and new files for ten minutes. Version 2.9 was live until commit `ef08a02`. |
| `source/v2.7/` | Original 2.7 editable source | JS modules, source artwork, recordings, audio masters, Android TV Java source, original build scripts. Read START-HERE.md. |
| `source/n64/` | Native LucasKart 64 | C source, libdragon preview + Tiny3D, build scripts, generated assets, tools for source conversion. Read README.md. |
| `source/arcade/` | Original 2.10 Arcade web distribution | Newer than 2.9; five cups, time trials, replay/demo, four battle arenas, eleven cheats and N64 rules; do not replace root until tested/approved. |
| `source/gbstudio/` | LucasKart Color (Game Boy Color) | Editable GB Studio source project; original archive, separate GBC ROM reference. |
| `.recovered-builds/` | Original archives, reference APKs and GBC ROM | The v2.7 TV APK, v2.9 Crossplay APK, v2.10 Arcade APK, Overdrive 3.1 APK and GBC ROM. The APKs are reference binaries, not the newer native Android Java editable project. |

The original 2.7 full modular project is the editable Android build baseline; the 2.9 and 2.10 web builds contain newer game code. A standalone editable native Android 2.9/2.10 project was not exported, so recover it from the original Codex workspace if available rather than claiming 2.7 is current. Preserve any newer native code if recovered. Overdrive 3.1 is a separate APK and has a distinct signing certificate; don't overwrite original game saves or package IDs. The N64 source is supplied as the original archive, not a Nintendo retail ROM. No original photos, signing credentials, API keys or player saves were intentionally exported.

## Build and test

- Browser game: `python3 -m http.server 8000` then open localhost:8000. Keep four distribution files together. Check title, fullscreen, settings, quick race, mobile touch controls, and two real phones joining a multiplayer room before testing all eight. Browser rooms need internet; Android-hosted local Wi-Fi crossplay has a separate QR invite flow.
- Original v2.7: `python3 source/v2.7/kart/build.py`, then open the generated `LucasKart.html`. For APK build: install JDK 17+, Android SDK platform 35/build tools 35.0.0, Python and OpenSSL; follow `source/v2.7/kart/tv/README.md`. Do not generate a replacement key for a production update.
- N64: from `source/n64/`, set `N64_INST` and `T3D_INST` for the original libdragon preview/Tiny3D toolchain, then `make NAME=LucasKart64`. Converter scripts may contain paths from the original machine; make those configurable as needed without regenerating supplied assets unnecessarily.
- Android app from the current web game: `python3 tools/android/build.py` (see `tools/android/README.md`). It reuses the 2.10 native code; the recovered Java is in `source/android/recovered-2.10/`. Avoid JavaScript newer than ES2020 in `index.html`, because older Android TV WebViews can't run it.
- GB Studio: open the hydrated project in GB Studio. Physical Chromatic testing remains unverified.

## Android signing continuity

Original 2.7 build uses `TV_SIGNING_DIR` (default `$HOME/.lucaskart-signing`), with `kart.p12`, alias `lucaskart`, and separate `password` file. Obtain both from the original Codex workspace or the owner's secure backup. Do not commit either file, environment secrets or API credentials. Do not print secret values. If the originals cannot be recovered, future APKs will require a new installation/package or removal of the existing app; do not delete existing app data. For in-place update, maintain the same package ID/signing certificate and increment versionCode.

Recovered APK certificate SHA-256 (read from embedded signing certificates):

- Original TV, Crossplay 2.9 and Arcade 2.10: `65:82:E4:8F:D5:0A:34:0F:A0:80:6B:D2:50:A4:60:27:24:B1:50:AC:29:F8:89:F3:6A:FB:CC:BF:B5:C5:C7:41`
- Overdrive 3.1: `66:E0:B4:15:77:E1:72:B3:85:00:C5:8C:1B:22:12:C0:82:AF:98:01:10:07:74:76:0E:06:7D:37:AA:B8:B7:71`

## Preserve user decisions

Original-game-first: don't substitute Overdrive. The root web version is 2.14; the owner approved 2.11 to replace 2.9, then 2.12 (rocking drift, polish pass), then 2.13 (Battle over Wi-Fi), then 2.14 (Bud Attack, Lights Out, rocket boosters; numbers in `docs/specials-2.14.md`, artwork models in `tools/art`), then 2.14.2 (kart numbers that match the story: Lu 7, Harry 12, Bessica 5; Archie 2, Grandma 17); 2.10 was delivered separately for testing. Keep fullscreen beside Settings. 2.9/2.10 mobile physical multiplayer and 2.10 Android controller testing need real-hardware verification. Use recovered assets instead of spending more ElevenLabs credits unless explicitly requested.
