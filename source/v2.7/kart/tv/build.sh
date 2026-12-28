#!/usr/bin/env bash
# Usage: ANDROID_HOME=/path/to/sdk ./tv/build.sh
# For the portable toolchain set TOOLS, ANDROID_JAR and ECJ_JAR instead.
set -euo pipefail
cd "$(dirname "$0")"
: "${TOOLS:=${ANDROID_HOME:-}/build-tools/35.0.0}"
: "${ANDROID_JAR:=${ANDROID_HOME:-}/platforms/android-35/android.jar}"
: "${TV_SIGNING_DIR:=$HOME/.lucaskart-signing}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{assets,classes,dex}
python3 ../build.py
cp ../LucasKart.html "$tmp/assets/"
"$TOOLS/aapt" package -f -M AndroidManifest.xml -S res -A "$tmp/assets" -I "$ANDROID_JAR" -F "$tmp/base.apk"
if [[ -n "${ECJ_JAR:-}" ]]; then
 java -jar "$ECJ_JAR" -1.8 -warn:none -proc:none -bootclasspath "$ANDROID_JAR" -d "$tmp/classes" src/KartActivity.java
else
 javac -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d "$tmp/classes" src/KartActivity.java
fi
"$TOOLS/d8" --release --min-api 23 --lib "$ANDROID_JAR" --output "$tmp/dex" "$tmp/classes/au/longbaygames/lucaskart/"*.class
zip -qj "$tmp/base.apk" "$tmp/dex/classes.dex"
"$TOOLS/zipalign" -f 4 "$tmp/base.apk" "$tmp/aligned.apk"
(
 umask 077
 mkdir -p "$TV_SIGNING_DIR"
 if [[ ! -e "$TV_SIGNING_DIR/kart.p12" ]]; then
  openssl rand -hex 32 > "$TV_SIGNING_DIR/password"
  keytool -genkeypair -alias lucaskart -keyalg RSA -keysize 3072 -validity 10000 -keystore "$TV_SIGNING_DIR/kart.p12" -storetype PKCS12 -storepass:file "$TV_SIGNING_DIR/password" -dname "CN=LucasKart Family TV"
 fi
)
"$TOOLS/apksigner" sign --ks "$TV_SIGNING_DIR/kart.p12" --ks-key-alias lucaskart --ks-pass "file:$TV_SIGNING_DIR/password" --out "$tmp/LucasKart-TV.apk" "$tmp/aligned.apk"
"$TOOLS/apksigner" verify --verbose --print-certs "$tmp/LucasKart-TV.apk"
"$TOOLS/zipalign" -c 4 "$tmp/LucasKart-TV.apk"
cp "$tmp/LucasKart-TV.apk" ../LucasKart-TV.apk
