# LucasKart for Xiaomi TV Box

This private, signed APK installs as LucasKart in the Android TV or Google TV app list. It includes the painted game, artwork and music and works offline. It uses Android System WebView with hardware acceleration. No Internet, storage or Bluetooth permission is required by the game. Bluetooth pairing is handled by Android. Use a current Android System WebView. This is a sideloaded build for Android TV, not a Play Store release.

## Install and pair

1. Download [LucasKart-TV.apk](../LucasKart-TV.apk). Transfer it to the box using a USB drive or a phone-to-TV file transfer app.
2. Open the APK with a file manager on the TV. If prompted, allow that file manager to install unknown apps, then install LucasKart. You can disable the installer permission afterwards.
3. On the TV, open **Settings → Remotes & accessories → Pair accessory** or **Add accessory**. Switch the DualShock 4 off, then hold **SHARE + PS** until its light flashes rapidly. Select **Wireless Controller**.
4. Launch LucasKart. Use **Controller** on the title screen to see the controls and check steering and trigger response. To steer more gently, select **Settings → Stick feel → Soft**.
5. If the game won't start, update Android System WebView and the TV system software and reopen the game. The exact settings labels and controller mapping depend on the box firmware.

## Two-player split screen

Pair both controllers with the TV box. Select **2 Player** when it appears on the title screen. The TV remote doesn't count as a player. Each driver uses their own stick or D-pad to choose a different character and presses Cross to confirm. Press Circle to change a locked choice before the other driver confirms. Player 1 picks a circuit and controls the results menu.

Player 1 races on the left in gold. Player 2 races on the right in cyan. Both use the usual driving controls. Either pad can pause or resume with Options. Losing a controller pauses play and keeps the other player's seat. Reconnect and press Options, or use TV Back to leave while disconnected. Split screen uses the Fast road renderer.

## DualShock 4 layout

| Input | Action |
|---|---|
| Left stick or D-pad | Steer or navigate |
| Cross (×) | Confirm, hold to accelerate, or time a kick or spoil in the exhibition |
| R2 | Accelerate |
| L2 | Brake |
| R1 | Tap to hop, hold in a turn to drift, release on gold for a boost |
| Square | Use held item |
| Triangle | Recover on track, or open Garage from the tour |
| Options | Pause or resume |
| Circle | Back or toggle pause |
| L1 / R1 | Previous / next circuit page |

Use the TV remote's Back button on the title screen to exit. A controller disconnect pauses the race. The **Fast** road mode draws fewer ground pixels while keeping drivers, trackside features and menus at game resolution. Try **Detail** if the box runs smoothly.

## Progress

In a browser build with **Settings → Tour Code**, copy or write down your code. Enter it on the TV in the same menu and choose **Merge**. This carries over stages and stars across all unlocked stories. Older LK codes merge into Lu’s story. Install over the existing app to keep your local progress. Individual course times and preferences stay local. Save the latest code before uninstalling or clearing app data.

Select **Settings → Reset Story → Reset All Stories** to start again with Lu. Cancel is selected by default. Record a Tour Code first to keep your stage and star progress. The reset clears campaign times and relocks story rewards. Quick Race records, settings and saved garage designs stay on the TV. Locked parts return as you recover the stars.

## AFLW exhibition

Use Cross to lock your aim, then Cross in the green band to kick. Use the stick or D-pad for fine adjustments. When Lu or Harry kicks, press Cross to start the play and again when the rings meet. A perfectly timed mark improves your next kick. Press Triangle after each play to watch the replay.

## Build

Use JDK 17 or later, Android SDK platform 35, Build Tools 35.0.0, Python 3, zip and OpenSSL. Set ANDROID_HOME and run ./tv/build.sh from the kart folder. TOOLS, ANDROID_JAR and ECJ_JAR can override the defaults. TV_SIGNING_DIR points to the private signing directory. Store the signing files securely outside the project. Future in-place updates require the same signing key, package name and a higher version code.
