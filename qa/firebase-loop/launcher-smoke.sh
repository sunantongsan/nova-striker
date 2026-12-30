#!/usr/bin/env bash
set -eu
mkdir -p smoke-logs
adb install qa-apk/Duck-Clans-Physical-QA.apk
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -a com.google.intent.action.TEST_LOOP -c android.intent.category.DEFAULT -t application/javascript -n com.sunantongsan.duckclans.physicalqa/.LoopActivity --ei scenario 3
# This is a launcher/transport check. It does not waive the performance gate.
for i in $(seq 1 114); do
  adb logcat -d -s DuckPhysicalQA:I > smoke-logs/report.log
  if grep -q '"scenario":3' smoke-logs/report.log || grep -q 'QA timeout' smoke-logs/report.log; then break; fi
  sleep 5
done
adb logcat -d > smoke-logs/logcat.txt
adb shell dumpsys webviewupdate > smoke-logs/webview.txt
adb exec-out screencap -p > smoke-logs/final.png
cat smoke-logs/report.log
grep -q '"scenario":3' smoke-logs/report.log
# Only a completed full scenario or a report reaching its original
# performance assertion proves the embedded runner executed.
grep -E '"passed":true|Full-battle performance gate failed' smoke-logs/report.log
