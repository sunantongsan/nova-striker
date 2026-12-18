#!/bin/bash
set -eu
# Ephemeral debug checkout only, with the official AdMob demo unit and no real claims.
python3 - <<'PY'
from pathlib import Path
p=Path('app/src/main/java/com/sunantongsan/novastriker/MainActivity.java')
s=p.read_text().replace('ads.begin();','''ads.begin();
        if(BuildConfig.DEBUG) game.postDelayed(new Runnable(){
            int ticks=0;
            public void run(){
                if(ads.rewardCached()){
                    android.util.Log.i("Duck65","DEMO_READY");
                    ads.showDuckRewarded();
                }else if(++ticks<120) game.postDelayed(this,1000);
                else android.util.Log.e("Duck65","DEMO_LOAD_TIMEOUT "+ads.rewardProblem254());
            }
        },5000);''')
s=s.replace('void duckRewardResult(String status) {','''void duckRewardResult(String status) {
        if(BuildConfig.DEBUG) android.util.Log.i("Duck65","RESULT "+status);''')
assert 'DEMO_READY' in s
p.write_text(s)
p=p.with_name('GameAds.java')
s=p.read_text()
assert 'BuildConfig.DEBUG ? "ca-app-pub-3940256099942544/5224354917"' in s
s=s.replace('stats.count("reward", "impression");','android.util.Log.i("Duck65","DEMO_IMPRESSION");')
s=s.replace('earned[0] = true','earned[0] = markDemoEarned()')
s=s.replace('final class GameAds {','''final class GameAds {
    private boolean markDemoEarned(){android.util.Log.i("Duck65","DEMO_EARNED");return true;}''')
assert 'earned[0] = markDemoEarned()' in s
p.write_text(s)
PY
gradle --no-daemon :app:assembleDebug
sudo setfacl -m u:"$(id -un)":rw /dev/kvm || sudo chown "$(id -un)" /dev/kvm
echo no | avdmanager create avd --force -n duck -k 'system-images;android-33;google_apis;x86_64'
"$ANDROID_HOME/emulator/emulator" -avd duck -no-window -no-boot-anim -gpu swiftshader_indirect -noaudio -no-snapshot -no-metrics > /tmp/avd.log 2>&1 &
trap 'adb logcat -d -s Duck65 NovaReward AndroidRuntime | tail -60; tail -8 /tmp/avd.log; adb emu kill || true' EXIT
timeout 180 adb wait-for-device
for i in {1..90}; do if adb shell getprop sys.boot_completed | grep -q 1; then break; fi; sleep 2; done
adb shell input keyevent 82
adb install app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.sunantongsan.novastriker/.MainActivity
for i in {1..100}; do
  adb logcat -d -s Duck65 >/tmp/demo
  if grep -q DEMO_EARNED /tmp/demo; then adb shell input keyevent 4; fi
  if grep -q 'RESULT earned' /tmp/demo; then grep DEMO_IMPRESSION /tmp/demo; exit 0; fi
  if grep -Eq 'DEMO_LOAD_TIMEOUT|RESULT closed|RESULT unavailable' /tmp/demo; then exit 1; fi
  sleep 2
done
exit 1
