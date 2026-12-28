#!/usr/bin/env bash
set -euo pipefail
out="$(node qa/duck-android/prepare.cjs)"
python3 -m http.server 8765 --bind 127.0.0.1 --directory "$out" >/tmp/duck-qa-http.log 2>&1 &
PID=$!
trap 'kill "$PID" || true' EXIT
work="$(mktemp -d)"
bt="$ANDROID_HOME/build-tools/35.0.0"
jar="$ANDROID_HOME/platforms/android-35/android.jar"
mkdir -p "$work/classes" "$work/dex"
javac -source 8 -target 8 -cp "$jar" -d "$work/classes" qa/duck-android/MainActivity.java
"$bt/d8" --lib "$jar" --output "$work/dex" $(find "$work/classes" -name '*.class')
"$bt/aapt2" link -I "$jar" --manifest qa/duck-android/AndroidManifest.xml -o "$work/unsigned.apk"
(cd "$work/dex" && zip -q "$work/unsigned.apk" classes.dex)
"$bt/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"
keytool -genkeypair -keystore "$work/qa.jks" -storepass android -keypass android -alias qa -dname 'CN=Isolated QA' -keyalg RSA -validity 30 >/dev/null 2>&1
"$bt/apksigner" sign --ks "$work/qa.jks" --ks-pass pass:android --out "$work/qa.apk" "$work/aligned.apk"
adb reverse tcp:8765 tcp:8765
adb reverse tcp:8766 tcp:8766
adb shell wm size 720x1280
adb shell wm density 240
adb install "$work/qa.apk"
adb shell getprop ro.build.version.release
adb shell dumpsys webviewupdate | head -20
node qa/duck-android/test.cjs android
