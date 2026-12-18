package com.sunantongsan.novastriker;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.os.Bundle;
import android.webkit.*;
import android.view.View;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.view.Gravity;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends Activity {
    private WebView game;
    private FrameLayout root;
    private FrameLayout bannerHost;
    private int bannerSafeTop, bannerSafeRight;
    private boolean bannerLayoutAllowed;
    private com.google.android.gms.ads.AdView requestedBanner;
    void setBannerLayoutAllowed(boolean allowed) {
        if(bannerLayoutAllowed==allowed)return;
        bannerLayoutAllowed=allowed;
        updateBanner();
    }
    void showBanner(com.google.android.gms.ads.AdView view) {
        requestedBanner=view;
        updateBanner();
    }
    private void updateBanner() {
        if(bannerHost==null)return;
        boolean visible=requestedBanner!=null && bannerLayoutAllowed && !destroyed && gameReady && !inServices;
        if(bannerHost.getChildCount()>0 && (!visible || bannerHost.getChildAt(0)!=requestedBanner))bannerHost.removeAllViews();
        if(visible && bannerHost.getChildCount()==0)bannerHost.addView(requestedBanner,new FrameLayout.LayoutParams(-2,-2));
        FrameLayout.LayoutParams params=(FrameLayout.LayoutParams)bannerHost.getLayoutParams();
        params.topMargin=bannerSafeTop+dp(4);
        params.rightMargin=bannerSafeRight+dp(4);
        bannerHost.setLayoutParams(params);
        // Let the page reserve its corner before exposing a native clickable creative.
        bannerHost.setVisibility(View.GONE);
        if(!destroyed && gameReady)game.evaluateJavascript("window.novaBannerLayout39 && window.novaBannerLayout39("+visible+")",result->{
            if(!destroyed && requestedBanner!=null && bannerLayoutAllowed && !inServices && visible)bannerHost.setVisibility(View.VISIBLE);
        });
    }
    private int dp(int value) { return Math.round(value*getResources().getDisplayMetrics().density); }
    private GameAds ads;
    private NovaCloud cloud;
    private NovaBilling billing;
    void billingEvent348(String event, org.json.JSONObject data){if(!destroyed&&game!=null)serviceEvent("window.novaBilling348 && window.novaBilling348("+org.json.JSONObject.quote(event)+","+data.toString()+")");}
    void cloudEvent(String event, org.json.JSONObject data) { serviceEvent("window.novaCloudEvent && window.novaCloudEvent("+org.json.JSONObject.quote(event)+","+data.toString()+")"); }
    private boolean gameReady, destroyed, rolledBack;
    private GamePatcher patcher, basePatcher;
    private boolean baseRolledBack;
    private final PatchLaunchGate launchGate=new PatchLaunchGate();
    private FrameLayout welcome;
    private TextView updateStatus;
    private ProgressBar updateProgress;
    private static final String GAME_URL="https://appassets.androidplatform.net/assets/index.html";
    private static final String DUCK_URL="https://appassets.androidplatform.net/assets/duck/index.html";
    private boolean inServices;
    private PlayUpdates playUpdates;
    private String serviceEntry;
    private int panelGeneration;
    private boolean panelReady;
    private android.net.Uri pendingAuth;
    private void openPanel(String entry) {
        if (destroyed || inServices || !gameReady) return;
        inServices=true;
        serviceEntry=entry;
        panelReady=false;
        panelGeneration++;
        setBannerLayoutAllowed(false);
        updateBanner();
        game.evaluateJavascript("window.duckBeginPanel("+org.json.JSONObject.quote(entry)+")",null);
        loadPreparedGame();
    }
    private void closePanel() {
        if (!inServices) return;
        inServices=false;
        panelReady=false;
        panelGeneration++;
        game.evaluateJavascript("window.duckClosePanel()",changed->{
            if ("true".equals(changed) && !destroyed && !inServices) {
                gameReady=false;
                game.loadUrl(DUCK_URL);
            }
        });
    }
    private void serviceEvent(String script) {
        if (!destroyed && inServices)
            game.evaluateJavascript("(function(window){if(window){"+script+"}})(window.duckPanelWindow())",null);
    }
    private final class DuckHost {
        @JavascriptInterface public void openPlayerPanel(String entry) {
            if (!("account".equals(entry)||"wallet".equals(entry)||"shop".equals(entry)||"checkin".equals(entry))) return;
            runOnUiThread(()->openPanel(entry));
        }
        @JavascriptInterface public void backToDucks() { runOnUiThread(()->closePanel()); }
        @JavascriptInterface public void panelLoaded(int generation, boolean success) { runOnUiThread(()->{
            if (destroyed || !inServices || generation!=panelGeneration) return;
            if (!success) {
                if (!rolledBack && patcher.rollback()) { rolledBack=true; loadPreparedGame(); }
                else game.evaluateJavascript("window.duckPanelError()",null);
                return;
            }
            panelReady=true;
            patcher.bootSucceeded();
            ads.deliverGameEvents();
            if (pendingAuth!=null) { cloud.callback(pendingAuth); pendingAuth=null; }
        }); }
    }
    private void back() {
        if(inServices) closePanel();
        else game.evaluateJavascript("window.duckBack && window.duckBack()",null);
    }
    private void showProgress(String message,int percent) {
        if(destroyed)return;
        if(inServices) {
            game.evaluateJavascript("window.duckPanelProgress("+org.json.JSONObject.quote(message)+")",null);
            return;
        }
        updateStatus.setText(message);updateProgress.setIndeterminate(percent<0);
        if(percent>=0)updateProgress.setProgress(percent);
    }
    private void loadPreparedGame() {
        if (destroyed || !inServices) return;
        game.evaluateJavascript("window.duckLoadPanel("+org.json.JSONObject.quote(serviceEntry)+","+panelGeneration+")",null);
    }
    private FrameLayout createWelcome() {
        FrameLayout scene=new FrameLayout(this);scene.setBackgroundColor(0xff83c7e9);
        ImageView art=new ImageView(this);art.setScaleType(ImageView.ScaleType.FIT_CENTER);art.setContentDescription(getString(R.string.nova_duck_title));
        try(java.io.InputStream in=getAssets().open("duck/assets/welcome.webp")){art.setImageDrawable(android.graphics.drawable.Drawable.createFromStream(in,null));}catch(Exception ignored){}
        scene.addView(art,new FrameLayout.LayoutParams(-1,-1));
        int gap=(int)(10*getResources().getDisplayMetrics().density);
        LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(gap*2,gap/2,gap*2,gap);panel.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0x00081936,0x77081936,0xbb081936}));
        updateStatus=new TextView(this);updateStatus.setText("กำลังตรวจแพตช์…");updateStatus.setTextColor(Color.WHITE);updateStatus.setTextSize(12);updateStatus.setGravity(Gravity.CENTER);updateStatus.setPadding(0,0,0,gap/2);panel.addView(updateStatus,new LinearLayout.LayoutParams(-1,-2));
        updateProgress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);updateProgress.setMax(100);updateProgress.setIndeterminate(true);updateProgress.setProgressTintList(android.content.res.ColorStateList.valueOf(0xffb8ef7d));panel.addView(updateProgress,new LinearLayout.LayoutParams(-1,Math.max(4,gap/2)));
        TextView hint=new TextView(this);hint.setText("เตรียมพร้อมเข้าสู่เกม");hint.setTextColor(0xffd0efff);hint.setTextSize(10);hint.setGravity(Gravity.CENTER);hint.setPadding(0,gap/2,0,0);panel.addView(hint);
        scene.addView(panel,new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM));return scene;
    }
    void duckRewardResult(String status) {
        if (!destroyed && !inServices) game.evaluateJavascript("window.duckAdResult && window.duckAdResult("+org.json.JSONObject.quote(status)+")",null);
    }
    void rewardStatus(String status) { serviceEvent("window.novaRewardStatus && window.novaRewardStatus("+org.json.JSONObject.quote(status)+")"); }
    void rewardEarned(String id) { serviceEvent("window.novaRewardEarned && window.novaRewardEarned("+org.json.JSONObject.quote(id)+")"); }
    void testRewardEarned248(String owner,String intent) { serviceEvent("window.novaTestRewardEarned248 && window.novaTestRewardEarned248("+org.json.JSONObject.quote(owner)+","+org.json.JSONObject.quote(intent)+")"); }
    void adFinished() { serviceEvent("window.novaAdDone && window.novaAdDone()"); }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setBackgroundColor(0xff07021a);
        game.getSettings().setJavaScriptEnabled(true);
        game.getSettings().setDomStorageEnabled(true);
        game.getSettings().setAllowFileAccess(false);
        game.getSettings().setAllowContentAccess(false);
        game.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        WebViewAssetLoader assets = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        ads = new GameAds(this);
        game.addJavascriptInterface(ads, "NovaAds");
        playUpdates=new PlayUpdates(this);
        game.addJavascriptInterface(new DuckHost(),"DuckHost");
        cloud=new NovaCloud(this);
        game.addJavascriptInterface(cloud, "NovaCloud");
        billing=new NovaBilling(this,cloud);game.addJavascriptInterface(billing,"NovaBilling");
        game.setHapticFeedbackEnabled(true);game.addJavascriptInterface(new NovaHaptics(game),"NovaHaptics");
        game.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                if (url.equals(DUCK_URL) && !inServices) {
                    root.requestApplyInsets(); // the freshly loaded page needs the edge insets again
                    game.evaluateJavascript("!!window.duckReady && !window.duckError", value -> {
                        if (destroyed || inServices) return;
                        if ("true".equals(value)) {
                            basePatcher.bootSucceeded();
                            gameReady=true;
                            game.evaluateJavascript("(function(){if(window.ndWatch66)return;window.ndWatch66=true;"
                                + "let last;function sync(){let busy=!!document.getElementById('base-opening');"
                                + "if(last!==busy){last=busy;NovaAds.baseBusy66(busy)}}"
                                + "new MutationObserver(sync).observe(document.body,{childList:true});sync()})()",null);
                            welcome.setVisibility(View.GONE);
                            updateBanner();
                            if (pendingAuth!=null) openPanel("account");
                            else playUpdates.check();
                        } else if(!baseRolledBack && basePatcher.rollback()){
                            baseRolledBack=true;
                            game.reload();
                        } else showProgress("เปิด Nova Duck ไม่สำเร็จ กรุณาเปิดเกมอีกครั้ง",0);
                    });
                }

            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse response=null;
                if(patcher!=null && "https".equals(request.getUrl().getScheme()) && "appassets.androidplatform.net".equals(request.getUrl().getHost())) {
                    String path=request.getUrl().getPath();
                    if(path!=null && path.startsWith("/assets/duck/") && basePatcher!=null)
                        response=basePatcher.resource(path.substring("/assets/duck/".length()));
                    else if(path!=null && path.startsWith("/assets/"))response=patcher.resource(path.substring(8));
                }
                android.net.Uri uri = request.getUrl();
                if (!request.isForMainFrame() && "https".equals(uri.getScheme())
                        && "game.guardscan.xyz".equals(uri.getAuthority()) && uri.getPath() != null
                        && uri.getPath().startsWith("/duck-war/v1/")) return null;
                if(response==null)response = assets.shouldInterceptRequest(request.getUrl());
                return response != null ? response : new WebResourceResponse("text/plain", "UTF-8", new java.io.ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame() && GAME_URL.equals(request.getUrl().toString())) return false;
                if (request.getUrl().toString().equals("https://nova-striker-privacy.fit-rain-4305.chatgpt.site")) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl())); }
                    catch (ActivityNotFoundException ignored) { /* Offline policy remains available in the game. */ }
                }
                return true;
            }
        });
        // Render the world to every edge; reserve cutout space for HUD controls only.
        root = new FrameLayout(this);
        root.setBackgroundColor(0xff07021a);
        root.addView(game, new FrameLayout.LayoutParams(-1, -1));
        bannerHost=new FrameLayout(this);
        bannerHost.setBackgroundColor(Color.TRANSPARENT);
        bannerHost.setVisibility(View.GONE);
        root.addView(bannerHost,new FrameLayout.LayoutParams(-2,-2,Gravity.TOP|Gravity.RIGHT));
        welcome=createWelcome();root.addView(welcome,new FrameLayout.LayoutParams(-1,-1));
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int left=0,top=0,right=0,bottom=0;
            float density=getResources().getDisplayMetrics().density;
            int lt=0,lb=0,rt=0,rb=0,w=v.getWidth(),h=v.getHeight();
            if(android.os.Build.VERSION.SDK_INT>=28 && insets.getDisplayCutout()!=null){
                android.view.DisplayCutout c=insets.getDisplayCutout();
                left=c.getSafeInsetLeft();top=c.getSafeInsetTop();right=c.getSafeInsetRight();bottom=c.getSafeInsetBottom();
                lt=lb=left;rt=rb=right;
                // Corner HUD moves in only for a cutout that reaches that corner; a camera hole mid-edge leaves the corners free.
                if(w>0&&h>0){
                    lt=lb=rt=rb=0;int zone=Math.round(140*density);
                    for(android.graphics.Rect r:c.getBoundingRects()){
                        boolean nearTop=r.top<zone,nearBottom=r.bottom>h-zone;
                        if(left>0&&r.left<left){if(nearTop)lt=Math.max(lt,r.right);if(nearBottom)lb=Math.max(lb,r.right);}
                        if(right>0&&r.right>w-right){if(nearTop)rt=Math.max(rt,w-r.left);if(nearBottom)rb=Math.max(rb,w-r.left);}
                    }
                }
            }
            bannerSafeTop=top;bannerSafeRight=rt;
            updateBanner();
            String[] names={"--safe-left303","--safe-right303","--safe-top303","--safe-bottom303","--safe-l","--safe-r","--safe-t","--safe-b","--safe-lt","--safe-lb","--safe-rt","--safe-rb"};
            int[] px={left,right,top,bottom,left,right,top,bottom,lt,lb,rt,rb};
            StringBuilder js=new StringBuilder();
            for(int i=0;i<names.length;i++)js.append("document.documentElement.style.setProperty('").append(names[i]).append("','").append(px[i]/density).append("px');");
            game.evaluateJavascript(js.toString(),null);
            return insets;
        });
        setContentView(root);
        immersive303();
        root.requestApplyInsets();
        patcher=new GamePatcher(this,launchListener(false),false);
        basePatcher=new GamePatcher(this,launchListener(true),true);
        ads.begin();
        pendingAuth=getIntent().getData();
        basePatcher.start();
        patcher.start();
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        }
    }
    private GamePatcher.Listener launchListener(boolean base){
        return new GamePatcher.Listener(){
            public void progress(String text,int percent){runOnUiThread(()->{
                if(!launchGate.hasStarted())showProgress((base?"ฐานทัพ • ":"เมนู • ")+text,percent);
            });}
            public void ready(){runOnUiThread(()->{
                if(!destroyed && launchGate.ready(base)){
                    basePatcher.beginBoot();
                    showProgress("กำลังเข้าสู่ฐานทัพ…",100);
                    game.loadUrl(DUCK_URL);
                }
            });}
        };
    }
    @Override protected void onNewIntent(Intent intent) { super.onNewIntent(intent); setIntent(intent); if(cloud!=null && intent.getData()!=null) {
        if(inServices && panelReady) cloud.callback(intent.getData());
        else { pendingAuth=intent.getData(); openPanel("account"); }
    } }
    @Override public void onBackPressed() { back(); }
    @Override protected void onPause() {
        game.evaluateJavascript("window.duckPause && window.duckPause(); typeof pauseGame === 'function' && pauseGame()", null);
        ads.pause(); game.onPause(); super.onPause();
    }
    @Override protected void onResume() { super.onResume(); immersive303(); if(game != null) game.onResume(); if(ads != null) ads.resume(); if(billing!=null)billing.resume(); if(playUpdates!=null && gameReady && !inServices)playUpdates.check();
    }
    private void immersive303() {
        android.view.Window window=getWindow();
        // PhoneWindow.getInsetsController() dereferences its DecorView on Android 11.
        // Ensure decor exists before requesting the controller, including lifecycle re-entry.
        View decor=window.getDecorView();
        if(android.os.Build.VERSION.SDK_INT>=28){
            android.view.WindowManager.LayoutParams p=window.getAttributes();
            p.layoutInDisplayCutoutMode=android.os.Build.VERSION.SDK_INT>=30
                ? android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(p);
        }
        if(android.os.Build.VERSION.SDK_INT>=30){
            window.setDecorFitsSystemWindows(false);
            android.view.WindowInsetsController c=window.getInsetsController();
            if(c!=null){c.setSystemBarsBehavior(android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);c.hide(WindowInsets.Type.systemBars());}
        }else{
            decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }
    @Override public void onWindowFocusChanged(boolean focused){super.onWindowFocusChanged(focused);if(focused)immersive303();}
    @Override public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        if (ads != null && level >= TRIM_MEMORY_RUNNING_LOW && level != TRIM_MEMORY_UI_HIDDEN)
            ads.trimRewardCache();
    }
    @Override protected void onDestroy() { destroyed=true;if(billing!=null)billing.destroy();game.removeJavascriptInterface("NovaBilling");if(patcher!=null)patcher.destroy();if(basePatcher!=null)basePatcher.destroy();cloud.destroy(); game.removeJavascriptInterface("NovaCloud"); ads.destroy(); game.removeJavascriptInterface("NovaAds"); game.destroy(); super.onDestroy(); }
}




