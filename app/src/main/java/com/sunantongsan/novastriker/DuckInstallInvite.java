package com.sunantongsan.novastriker;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import org.json.JSONObject;
import java.util.Arrays;
import java.util.List;

/** Installation scope survives guest play and logout. Only the server can credit a wallet. */
final class DuckInstallInvite {
    private final SharedPreferences store;
    private final Context context;
    private final Handler main = new Handler(Looper.getMainLooper());
    private InstallReferrerClient active;
    private int attempts;
    DuckInstallInvite(Context activity) {
        context=activity.getApplicationContext();
        store=context.getSharedPreferences("duck_install_invite",Context.MODE_PRIVATE);
        main.post(this::fetch);
    }
    private void fetch() {
        if(store.contains("code") || active!=null || attempts>=3)return;
        attempts++;
        try {
            final InstallReferrerClient c=InstallReferrerClient.newBuilder(context).build();
            active=c;
            main.postDelayed(()->end(c),10000);
            c.startConnection(new InstallReferrerStateListener(){
                public void onInstallReferrerServiceDisconnected(){main.post(()->end(c));}
                public void onInstallReferrerSetupFinished(int result){
                    main.post(()->{
                        if(active!=c)return;
                        if(result==InstallReferrerClient.InstallReferrerResponse.OK){
                            new Thread(()->{
                                try {
                                    String raw=c.getInstallReferrer().getInstallReferrer();
                                    String code=parse(raw);
                                    main.post(()->{
                                        if(active!=c)return;
                                        store.edit().putString("code",code).apply();
                                        end(c);
                                    });
                                }catch(Exception ignored){main.post(()->end(c));}
                            },"DuckInstall").start();
                        }else{
                            if(result==InstallReferrerClient.InstallReferrerResponse.FEATURE_NOT_SUPPORTED)
                                store.edit().putString("code","").apply();
                            end(c);
                        }
                    });
                }
            });
        }catch(RuntimeException ignored){if(active!=null)end(active);}
    }
    private void end(InstallReferrerClient c){
        if(active!=c)return;
        active=null;
        try{c.endConnection();}catch(RuntimeException ignored){}
        if(!store.contains("code") && attempts<3)main.postDelayed(this::fetch,3000L*attempts);
    }
    static String parse(String raw){
        if(raw==null || raw.length()>4096)return "";
        List<String> codes=new Uri.Builder().scheme("https").authority("localhost")
            .encodedQuery(raw).build().getQueryParameters("duck_invite");
        return codes.size()==1 && codes.get(0).matches("[A-F0-9]{12}") ? codes.get(0) : "";
    }
    synchronized String pending(String owner){
        if(!store.contains("code"))return "waiting";
        String code=store.getString("code","");
        if(code.isEmpty())return "";
        if(!store.contains("owner") && !store.edit().putString("owner",owner).commit())return "waiting";
        return owner.equals(store.getString("owner","")) ? code : "";
    }
    synchronized void finish(String owner,String code,JSONObject result){
        if(result==null || code.isEmpty() || !owner.equals(store.getString("owner","")) ||
           !code.equals(store.getString("code","")))return;
        if(Arrays.asList("credited","already","self","cycle","invalid","closed").contains(result.optString("state")))
            store.edit().putString("code","").remove("owner").commit();
    }
}
