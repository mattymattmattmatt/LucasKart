# Android app, native half

`recovered-2.10/` is the Java for the released 2.10 Arcade app, decompiled from
its own `classes.dex` because that project was never exported: controllers, TV
remote, Back button, and the Wi-Fi host other phones join. It compiles against
Android platform 35, but it hasn't been run on a device. The Wi-Fi host
(`Wire`, `BrowserPeer`) was also run on desktop Java, with three browsers joining
and racing. Names and comments are the decompiler's.

`tools/android/build.py` doesn't compile it. It ships the original 2.10 native
code unchanged.
