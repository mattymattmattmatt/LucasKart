# LucasKart 2.9 — Road to the AFL

[Play LucasKart](https://mattymattmattmatt.github.io/LucasKart/)

Browser edition with mobile controls and multiplayer crossplay. Up to eight racers can join a room.

## Play

- Open the game in your browser (Safari on iPhone, or Chrome on Android).
- Choose Wi-Fi Race to host or join a room. Browser-hosted rooms require internet access for their connection service.
- On the Android APK, hosting a local Wi-Fi race and sharing its invite QR is a separate option.

## Deployment

GitHub Pages publishes the root of `main`. The web distribution is `index.html`, `art.js`, `sound.js` and `peerjs.min.js`. These files should remain together.

The Android APK and Overdrive are separate releases.

## Editable source backup

[Original v2.7 source code](source/v2.7/) includes the JavaScript project, build tools and Android TV project. Private artwork and recordings are kept separately in the complete private archive. To rebuild v2.7, restore those assets and follow its original build instructions. The current v2.9 browser files remain at the root.
