#!/usr/bin/env bash
set -euo pipefail
out="$(node qa/duck-android/prepare.cjs)"
python3 -m http.server 8765 --bind 127.0.0.1 --directory "$out" >/tmp/duck-qa-http.log 2>&1 &
PID=$!
node qa/duck-android/server.cjs >/tmp/duck-qa-server.log 2>&1 &
SID=$!
trap 'kill "$PID" "$SID" || true' EXIT
for i in $(seq 1 60); do if curl -fsS http://127.0.0.1:8766/duck-war/v1/health >/dev/null; then break; fi; sleep 1; done
curl -fsS http://127.0.0.1:8766/duck-war/v1/health >/dev/null || { cat /tmp/duck-qa-server.log; exit 1; }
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
adb shell dumpsys webviewupdate | sed -n '1,20p'
echo "ANDROID TEST MODE: ${QA_MODE:-}"
mkdir -p "${SHOTS:-/tmp/duck-shots}"
{ lscpu; free -m; adb shell getprop ro.hardware.egl; adb shell getprop ro.hardware.vulkan; adb shell dumpsys SurfaceFlinger | grep -E 'GLES:|Vulkan|RenderEngine' | head -30; } >"${SHOTS:-/tmp/duck-shots}/device-renderer.txt" 2>&1 || true
rc=0
node qa/duck-android/test.cjs android ${QA_MODE:-} || rc=$?
adb shell dumpsys gfxinfo com.sunantongsan.duckclans.qa framestats >"${SHOTS:-/tmp/duck-shots}/android-gfxinfo.txt" 2>&1 || true
adb shell dumpsys meminfo com.sunantongsan.duckclans.qa >"${SHOTS:-/tmp/duck-shots}/android-meminfo.txt" 2>&1 || true
if [ "$rc" -ne 0 ]; then
  mkdir -p "${SHOTS:-/tmp/duck-shots}"
  adb logcat -d -t 800 >"${SHOTS:-/tmp/duck-shots}/android-failure-logcat.txt" 2>&1 || true
  adb exec-out screencap -p >"${SHOTS:-/tmp/duck-shots}/android-failure.png" 2>/dev/null || true
  adb shell pidof com.sunantongsan.duckclans.qa || true
  echo "ANDROID QA FAILED (diagnostics saved)"
  exit 1
fi
test -n "$(find "${SHOTS:-/tmp/duck-shots}" -name 'stress480-*-result.json' -print -quit)"
echo "ANDROID COMBAT RESULT VERIFIED"
