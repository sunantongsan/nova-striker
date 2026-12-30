#!/usr/bin/env bash
set -euo pipefail
out="$(node qa/duck-android/prepare.cjs)"
node qa/firebase-loop/pack.cjs "$out"
work="$(mktemp -d)"
bt="$ANDROID_HOME/build-tools/35.0.0"
jar="$ANDROID_HOME/platforms/android-35/android.jar"
mkdir -p "$work/classes" "$work/dex" "$work/assets/game" "$RUNNER_TEMP/physical-qa"
cp -a "$out/." "$work/assets/game/"
javac -source 8 -target 8 -cp "$jar" -d "$work/classes" qa/firebase-loop/LoopActivity.java
"$bt/d8" --lib "$jar" --output "$work/dex" $(find "$work/classes" -name '*.class')
"$bt/aapt2" link -I "$jar" --manifest qa/firebase-loop/AndroidManifest.xml -A "$work/assets" -o "$work/unsigned.apk"
(cd "$work/dex" && zip -q "$work/unsigned.apk" classes.dex)
"$bt/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"
keytool -genkeypair -keystore "$work/qa.jks" -storepass android -keypass android -alias qa -dname 'CN=Offline physical QA' -keyalg RSA -validity 30 >/dev/null 2>&1
"$bt/apksigner" sign --ks "$work/qa.jks" --ks-pass pass:android --out "$RUNNER_TEMP/physical-qa/Duck-Clans-Physical-QA.apk" "$work/aligned.apk"
"$bt/apksigner" verify "$RUNNER_TEMP/physical-qa/Duck-Clans-Physical-QA.apk"
"$bt/aapt2" dump badging "$RUNNER_TEMP/physical-qa/Duck-Clans-Physical-QA.apk" | head -20
