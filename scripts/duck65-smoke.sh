#!/bin/bash
set -eu
# Ephemeral debug checkout only, with the official AdMob demo unit and no real claims.
python3 - <<'PY'
from pathlib import Path
p=Path('app/src/main/java/com/sunantongsan/novastriker/MainActivity.java')
s=p.read_text().replace('ads.begin();','''ads.begin();
        if(BuildConfig.DEBUG) getApplication().registerActivityLifecycleCallbacks(new android.app.Application.ActivityLifecycleCallbacks(){
            public void onActivityResumed(android.app.Activity a){if(a instanceof com.google.android.gms.ads.AdActivity) demoScreen=a;}
            public void onActivityPaused(android.app.Activity a){}
            public void onActivityStarted(android.app.Activity a){}
            public void onActivityStopped(android.app.Activity a){}
            public void onActivityCreated(android.app.Activity a,android.os.Bundle b){}
            public void onActivitySaveInstanceState(android.app.Activity a,android.os.Bundle b){}
            public void onActivityDestroyed(android.app.Activity a){if(demoScreen==a)demoScreen=null;}
        });
        if(BuildConfig.DEBUG) game.postDelayed(new Runnable(){
            int ticks=0;
            public void run(){
                if(ticks%10==0) ads.debugState();
                if(ads.rewardCached() && ads.debugPrimed()){
                    ads.debugState();android.util.Log.i("Duck67","TWO_READY");
                    ads.showDuckRewarded();
                }else if(++ticks<120) game.postDelayed(this,1000);
                else android.util.Log.e("Duck67","DEMO_LOAD_TIMEOUT "+ads.rewardProblem254());
            }
        },5000);''')
s=s.replace('void duckRewardResult(String status) {','''void duckRewardResult(String status) {
        if(BuildConfig.DEBUG) {
            android.util.Log.i("Duck67","RESULT "+status);
            if("earned".equals(status) && !demoRepeated) {
                demoRepeated=true;
                game.postDelayed(new Runnable(){int tick=0; public void run(){
                    if(ads.rewardCached()){ads.debugState();ads.showDuckRewarded();}
                    else if(++tick<90)game.postDelayed(this,1000);
                }},1200);
            }
        }''')
s=s.replace('private GameAds ads;', 'private GameAds ads; private boolean demoRepeated; android.app.Activity demoScreen;')
assert 'DEMO_READY' in s
p.write_text(s)
p=p.with_name('GameAds.java')
s=p.read_text()
assert 'BuildConfig.DEBUG ? "ca-app-pub-3940256099942544/5224354917"' in s
s=s.replace('stats.count("reward", "impression");','android.util.Log.i("Duck67","DEMO_IMPRESSION");')
s=s.replace('earned[0] = true','earned[0] = markDemoEarned()')
s=s.replace('final class GameAds {','''final class GameAds {
    boolean debugPrimed(){return preloadId!=null && RewardedAdPreloader.getNumAdsAvailable(preloadId)>=2;}
    void debugState(){android.util.Log.i("Duck67","ready="+rewardCached()+" single="+singleSlot+" count="+(preloadId==null?0:RewardedAdPreloader.getNumAdsAvailable(preloadId))+" busy="+baseBusy+" memory="+activity.getSystemService(android.app.ActivityManager.class).getMemoryClass()+" battle="+duckBattle+" foreground="+foreground+" permit="+adsPermitted()+" problem="+rewardProblem);}
    private boolean markDemoEarned(){android.util.Log.i("Duck67","DEMO_EARNED"); android.app.Activity demo=activity.demoScreen; if(demo!=null)adHandler.postDelayed(()->{if(!demo.isFinishing() && demo==activity.demoScreen)demo.finish();},3500);return true;}''')
assert 'earned[0] = markDemoEarned()' in s
p.write_text(s)
PY
gradle --no-daemon :app:assembleDebug >/tmp/gradle.log || { tail -40 /tmp/gradle.log; exit 1; }
sudo setfacl -m u:"$(id -un)":rw /dev/kvm || sudo chown "$(id -un)" /dev/kvm
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
echo no | avdmanager create avd --force -d pixel_4 -n duck -p "$ANDROID_AVD_HOME/duck.avd" -k 'system-images;android-33;google_apis;x86_64'
test -f "$ANDROID_AVD_HOME/duck.avd/config.ini"
printf 'avd.ini.encoding=UTF-8\npath=%s/duck.avd\ntarget=android-33\n' "$ANDROID_AVD_HOME" > "$ANDROID_AVD_HOME/duck.ini"
echo 'vm.heapSize=384' >> "$ANDROID_AVD_HOME/duck.avd/config.ini"
emu="$ANDROID_HOME/emulator/emulator"
"$emu" -list-avds
"$emu" -avd duck -no-window -no-boot-anim -gpu swiftshader -noaudio -no-snapshot -camera-back none -memory 6144 > /tmp/avd.log 2>&1 &
pid=$!
trap 'tail -25 /tmp/avd.log; timeout 6 adb logcat -d -s Duck67 NovaReward Ads AndroidRuntime | tail -55; timeout 5 adb emu kill || true' EXIT
for i in {1..100}; do
  kill -0 "$pid" || exit 1
  if timeout 4 adb shell getprop sys.boot_completed 2>/dev/null | grep -q 1; then break; fi
  sleep 2
done
timeout 5 adb shell input keyevent 82
adb shell getprop dalvik.vm.heapgrowthlimit
adb shell wm size 720x1280
# Let boot-time pressure settle before testing the full two-slot buffer.
sleep 15
adb install app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.sunantongsan.novastriker/.MainActivity
for i in {1..130}; do
  adb logcat -d -s Duck67 >/tmp/demo
  if (( i%10==0 )); then tail -4 /tmp/demo; fi
  count=$(grep -c 'RESULT earned' /tmp/demo || true)
  if [ "$(grep -c DEMO_EARNED /tmp/demo || true)" -gt "$count" ]; then
    adb shell input keyevent 4
    sleep 2
    if [ "$(adb logcat -d -s Duck67 | grep -c 'RESULT earned' || true)" = "$count" ]; then
      adb shell uiautomator dump /sdcard/close.xml >/dev/null 2>&1 || true
      adb exec-out cat /sdcard/close.xml >/tmp/close.xml || true
      python3 - <<'CLOSE'
import re, subprocess, xml.etree.ElementTree as ET
try: root=ET.parse('/tmp/close.xml')
except Exception: exit()
for n in root.iter('node'):
    label=n.get('content-desc','') or n.get('text','')
    if label.lower() in ('close','close ad','dismiss','close video') and n.get('enabled')=='true':
        a,b,c,d=map(int,re.findall(r'\d+',n.get('bounds')))
        subprocess.run(['adb','shell','input','tap',str((a+c)//2),str((b+d)//2)])
        break
CLOSE
    fi
  fi
  if [ "$count" -eq 2 ]; then test "$(grep -c DEMO_IMPRESSION /tmp/demo)" -eq 2; cat /tmp/demo; exit 0; fi
  if grep -Eq 'DEMO_LOAD_TIMEOUT|RESULT closed|RESULT unavailable' /tmp/demo; then exit 1; fi
  sleep 2
done
exit 1
