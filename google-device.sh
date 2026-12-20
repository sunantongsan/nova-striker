#!/bin/bash
set -eu
# Ephemeral debug-only test. Never package as a release. No real accounts, ads, rewards or server writes.
cp candidate.js features/duck-base/transition.js
python3 - <<'PY'
from pathlib import Path
d=Path("app/src/main/java/com/sunantongsan/novastriker")
j=d/'NovaCloud.java'
s=j.read_text()
pos=s.index('\n',s.index('private String request('))
s=s[:pos]+"""
        if(BuildConfig.DEBUG) {
            if(path.equals("/auth/v1/token?grant_type=pkce") && body.getString("auth_code").equals("local-test") && !body.getString("code_verifier").isEmpty()) {
                return new JSONObject().put("user",new JSONObject().put("id","local-qa")).put("access_token","offline-only").put("expires_in",3600).toString();
            }
            if(path.equals("/rest/v1/rpc/nova_test_command") && body.getJSONObject("payload").optBoolean("duck_link"))
                return new JSONObject().put("owner","local-qa").put("duck_linked",true).put("test_gems",0).toString();
            throw new java.io.IOException("Offline QA");
        }
"""+s[pos:]
s=s.replace('activity.startActivity(new Intent(Intent.ACTION_VIEW,uri));','''if(BuildConfig.DEBUG){
                if(!"google".equals(uri.getQueryParameter("provider")) || !CALLBACK.equals(uri.getQueryParameter("redirect_to")))throw new IllegalArgumentException();
                android.util.Log.i("DuckLogin","GOOGLE_OPEN");
            }else activity.startActivity(new Intent(Intent.ACTION_VIEW,uri));''',1)
j.write_text(s)
m=d/'MainActivity.java'
s=m.read_text().replace('ads.begin();','if(!BuildConfig.DEBUG) ads.begin();').replace('else playUpdates.check();','''else if(BuildConfig.DEBUG) {
    game.postDelayed(()->game.evaluateJavascript("(function(){if(SAVE_KEY.endsWith('local-qa'))return D.name && D.name.startsWith('DuckClans-') && !localStorage.getItem('duckwar.save.v1.guest') ? 'LINKED_BASE' : 'BAD_SAVE';D.tut='done';D.hasReturnedFromRaid=true;D.name='';if(!$('base-naming').open)askBaseName();let b=document.querySelector('#base-name-form button.green');if(!b||b.hidden)return 'NO_GOOGLE';b.click();b.click();return D.name?'SAVED':'NOT_SAVED'})()",v->android.util.Log.i("DuckLogin","CHECK "+v)),1500);
} else playUpdates.check();''')
m.write_text(s)
p=Path("features/duck-base/game.js")
p.write_text(p.read_text().replace('var RAID_SERVER={"enabled":true','var RAID_SERVER={"enabled":false'))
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
trap 'tail -25 /tmp/avd.log; timeout 6 adb logcat -d -s DuckLogin AndroidRuntime | tail -55; timeout 5 adb emu kill || true' EXIT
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

wait_for_state() {
  for i in {1..65}; do
    if adb logcat -d -s DuckLogin | grep "$1"; then return 0; fi
    sleep 1
  done
  return 1
}
wait_for_state GOOGLE_OPEN
test "$(adb logcat -d -s DuckLogin | grep -c GOOGLE_OPEN)" = 1
echo 'PASS one launch on rapid double tap'
adb shell am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'novastriker://auth/callback?code=local-test' -p com.sunantongsan.novastriker
wait_for_state LINKED_BASE
echo 'PASS Android deep link and guest base handoff'
adb shell am force-stop com.sunantongsan.novastriker
adb logcat -c
adb shell am start -n com.sunantongsan.novastriker/.MainActivity
wait_for_state LINKED_BASE
if adb logcat -d -s DuckLogin | grep -q GOOGLE_OPEN; then exit 1; fi
echo 'PASS cold restart without another login'
