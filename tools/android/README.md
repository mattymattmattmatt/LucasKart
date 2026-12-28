# Building the Android app

`build.py` packs the web game from the repository root into the LucasKart app.
Phones and TV boxes use the same file.

1. `python3 tools/restore_archives.py` fetches the released 2.10 app, which supplies the native code and icon. `banner.png` here replaces its banner, which had the wrong number on Harry's kart.
2. Unpack Android build-tools 35.0.0 and platform 35, then set `TOOLS` and `ANDROID_JAR` (or `ANDROID_HOME`).
3. `python3 tools/android/build.py` writes `dist/LucasKart-<version>-unsigned.apk`. Phones won't install it until it is signed.
4. Put the original `kart.p12` and `password` in a folder outside the repository, set `TV_SIGNING_DIR` to it and add `--sign`.

The script never creates a key. It checks the finished app against the original
certificate and keeps nothing if it differs, because Android would refuse the
update and removing the old app deletes its saves.

Raise `versionCode` in `AndroidManifest.xml` for every release. Released so far: 24 (2.7), 26 (2.9), 27 (2.10), 28 (2.11), 29 (2.12), 30 (2.13), 31 (2.14), 32 (2.14.1), 33 (2.14.2).
