# LucasKart 2.7 source

This is the family edition for browsers and Android TV. Please keep the artwork and recordings private.

## Run in a browser

Extract the whole ZIP. Keep the game and kart folders together. From the directory containing this file, run the following command with Python 3.

    python3 kart/build.py

Open kart/LucasKart.html in a modern browser. The build embeds the fonts, artwork and mastered audio. It works offline and needs no API key.

## Build for Android TV

See kart/tv/README.md for the required Android and Java tools. From this directory run the following with Bash.

    bash kart/tv/build.sh

The output is kart/LucasKart-TV.apk. The build creates a new signing key if it cannot find one. Keep that key safe for subsequent builds. Android requires the original signing key and a higher version code to update the installed family edition. This ZIP excludes that private key. To test a separately signed copy alongside the family edition, give the test app its own package name in both the manifest and Java source.

## Project guide

* kart/README.md covers gameplay, controls, audio tools and the Tour Code.
* kart/build.py lists the JavaScript modules and art used by the offline game.
* game/data/characters/family.json supplies the driver names.
* kart/tv contains the Android activity, app resources, manifest and build script.
* kart/mix contains the mastered audio. kart/audio-takes contains the original recordings for optional remastering. The game build requires only the masters.
* kart/Barlow-OFL.txt contains the font licence.

Private credentials, player saves and generated app builds are excluded.
