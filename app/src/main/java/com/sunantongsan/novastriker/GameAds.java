package com.sunantongsan.novastriker;

import android.content.SharedPreferences;
import android.os.SystemClock;
import android.webkit.JavascriptInterface;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.*;
import com.google.android.ump.*;

/** Banner and rewarded ads only (no interstitials). Rewarded ads only after an explicit tap. No reward on dismissal. */
final class GameAds {
    private final MainActivity activity;
    private final SharedPreferences prefs;
    private final ConsentInformation consent;
    // Only the UI thread owns SDK objects. WebView reads the volatile deadline.
    private RewardedAd rewardReady, spare;
    private long spareLoadedAt, fillAfter;
    private boolean singleSlot, baseBusy = true;
    private void advanceReward() {
        rewardReady = spare;
        rewardLoadedAt = spareLoadedAt;
        spare = null;
        rewardCacheExpiresAt = rewardReady == null ? 0 : rewardLoadedAt + REWARD_TTL_MS;
    }
    private void expireRewards(long now) {
        while (rewardReady != null && now - rewardLoadedAt >= REWARD_TTL_MS) advanceReward();
    }
    void trimRewardCache() {
        singleSlot = true;
        spare = null;
    }
    @JavascriptInterface public void baseBusy66(boolean busy) {
        activity.runOnUiThread(() -> {
            if (destroyed) return;
            baseBusy = busy;
            if (busy) adHandler.removeCallbacks(rewardRetry);
            else preloadReward();
        });
    }
    private boolean rewardLoading;
    private int rewardAttempt, transientFailures;
    private final Runnable rewardWatchdog = () -> {
        if (!rewardLoading) return;
        rewardAttempt++; // stale SDK callbacks must not overwrite a newer cached ad
        rewardLoading = false;
        recordRewardFailure("load", null);
        finishRewardLoad();
    };

    private boolean endRewardAttempt(int attempt) {
        if (attempt != rewardAttempt || !rewardLoading) return false;
        adHandler.removeCallbacks(rewardWatchdog);
        rewardLoading = false;
        return true;
    }

    // Only transient SDK/network failures get an early retry. Never loop on no fill.
    private long rewardDelay(AdError error) {
        if (error == null || ("com.google.android.gms.ads".equals(error.getDomain()) &&
                (error.getCode() == AdRequest.ERROR_CODE_INTERNAL_ERROR ||
                 error.getCode() == AdRequest.ERROR_CODE_NETWORK_ERROR))) {
            transientFailures = Math.min(6, transientFailures + 1);
            return new long[]{0, 5000, 15000, 30000, 60000, 90000, 120000}[transientFailures];
        }
        transientFailures = 0;
        return REWARD_RETRY_MS;
    }

    // Only log adapter names and numeric failures. Exclude bid data, IDs and raw messages.
    private void logRewardAdapters(LoadAdError failure) {
        try {
            ResponseInfo info = failure.getResponseInfo();
            if (info == null) return;
            for (AdapterResponseInfo attempt : info.getAdapterResponses()) {
                AdError error = attempt.getAdError();
                if (error != null) android.util.Log.w("NovaReward", attempt.getAdapterClassName()
                        + " " + error.getDomain() + "/" + error.getCode());
            }
        } catch (RuntimeException ignored) { /* diagnostics cannot stop recovery */ }
    }
    private long rewardLoadedAt;
    // Read from the WebView bridge thread; SDK ad objects stay on the UI thread.
    private volatile long rewardCacheExpiresAt;
    @JavascriptInterface public boolean rewardCached() {
        return !showing && SystemClock.elapsedRealtime() < rewardCacheExpiresAt;
    }
    private static final long REWARD_TTL_MS = 3500000L;
    // Default for no fill and unclassified failures.
    private static final long REWARD_RETRY_MS = 30000L;
    private long rewardRetryAt, lastFailureAt;
    private final AdStats stats;
    private final android.os.Handler adHandler = new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable rewardRetry = this::preloadReward;
    private boolean privacyFormOpen, consentAttemptFinished;
    // The Play listing already sets the audience age, so the game never asks players for theirs.
    // Where privacy law applies, Google's UMP/TCF consent string tells AdMob and Meta what they may do.
    private AdRequest mediationRequest() {
        return new AdRequest.Builder().build();
    }
    private boolean bannerAllowed;
    private long bannerRetryAt;
    private String waitingReward;
    private volatile String rewardProblem = "";
    private static final String REWARD_UNIT = "ca-app-pub-4585492700643566/9387691342"; // Nova optional reward; UI remains gated until verified rewards are ready.
    private void rewardStatus(String status) { if(!destroyed) activity.rewardStatus(status); }
    void deliverPending() {
        String pending=prefs.getString("rewardPending", "");
        if(!destroyed && !pending.isEmpty()) activity.rewardEarned(pending);
    }
    @JavascriptInterface public void acknowledgeReward(String id) {
        activity.runOnUiThread(() -> { if(id.equals(prefs.getString("rewardPending", ""))) prefs.edit().remove("rewardPending").apply(); });
    }
    private boolean duckBattle;
    @JavascriptInterface public void duckBattle(boolean active) {
        activity.runOnUiThread(() -> {
            // A fresh foreground opportunity can shorten a long background backoff,
            // never retry more often than the normal cooldown on repeated failures.
            if (!active && transientFailures >= 4 && !rewardLoading && rewardReady == null) {
                rewardRetryAt = Math.min(rewardRetryAt, lastFailureAt + REWARD_RETRY_MS);
            }
            duckBattle = active;
            scheduleConsentRetry();
            if (active) {
                adHandler.removeCallbacks(rewardRetry);
                adHandler.removeCallbacks(bannerRetry);
            } else if (!destroyed && sdkReady) { load(); preloadReward(); }
        });
    }
    @JavascriptInterface public void showDuckRewarded() {
        activity.runOnUiThread(() -> {
            if (destroyed) return;
            stats.count("reward", "tap");
            expireRewards(SystemClock.elapsedRealtime());
            if (!foreground || !enabled() || !adsPermitted() || showing || rewardReady == null) {
                stats.count("reward", "tap_unavailable");
                activity.duckRewardResult("unavailable");
                preloadReward();
                return;
            }
            RewardedAd ad = takeRewardAndPreloadNext();
            boolean[] earned = {false};
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override public void onAdImpression() { stats.count("reward", "impression"); }
                @Override public void onAdDismissedFullScreenContent() {
                    showing = false;
                    stats.count("reward", earned[0] ? "earned" : "closed");
                    activity.duckRewardResult(earned[0] ? "earned" : "closed");
                    preloadReward();
                }
                @Override public void onAdFailedToShowFullScreenContent(AdError error) {
                    showing = false;
                    activity.duckRewardResult("unavailable");
                    recordRewardFailure("show", error);
                }
            });
            stats.count("reward", "show");
            try { ad.show(activity, reward -> earned[0] = true); }
            catch (RuntimeException e) {
                showing = false;
                activity.duckRewardResult("unavailable");
                recordRewardFailure("show", null);
            }
        });
    }
    @JavascriptInterface public void reward() { rewardStatus("unconfigured"); }
    @JavascriptInterface public void rewardVerified(String owner, String intent) {
        if(owner==null || intent==null || !owner.matches("[0-9a-fA-F-]{36}") || !intent.matches("[0-9a-fA-F-]{36}")) return;
        activity.runOnUiThread(() -> {
            if (destroyed) return;
            if (!foreground || showing) { rewardStatus("closed"); return; }
            if (!prefs.getString("rewardPending", "").isEmpty()) { deliverPending(); return; }
            stats.count("reward", "tap");
            if (!enabled() || !adsPermitted()) { rewardStatus("disabled"); return; }
            long now = SystemClock.elapsedRealtime();
            expireRewards(now);
            if (rewardReady == null) {
                stats.count("reward", "tap_unavailable");
                if (now < rewardRetryAt) { rewardStatus("unavailable"); return; }
                waitingReward = intent;
                rewardStatus("loading");
                if (sdkReady) preloadReward();
                else initialize();
                return;
            }
            waitingReward = null;
            RewardedAd ad = takeRewardAndPreloadNext();
            ad.setServerSideVerificationOptions(new ServerSideVerificationOptions.Builder().setUserId(owner).setCustomData(intent).build());
            final boolean[] earned={false};
            ad.setFullScreenContentCallback(new FullScreenContentCallback(){
                @Override public void onAdImpression(){stats.count("reward","impression");}
                @Override public void onAdDismissedFullScreenContent(){showing=false;stats.count("reward",earned[0]?"earned":"closed");if(!earned[0])rewardStatus("closed");deliverPending();preloadReward();}
                @Override public void onAdFailedToShowFullScreenContent(AdError error){showing=false;recordRewardFailure("show",error);rewardStatus("unavailable");}
            });
            stats.count("reward", "show");
            try { ad.show(activity,item -> {
                if(earned[0]||destroyed) return;earned[0]=true;
                long earnedAt=System.currentTimeMillis(),earnedDay=(earnedAt+25200000L)/86400000L;
                int count=earnedDay==prefs.getLong("rewardDay",-1)?prefs.getInt("rewardCount",0):0;
                String id=java.util.UUID.randomUUID().toString();
                prefs.edit().putLong("rewardDay",earnedDay).putInt("rewardCount",count+1).putLong("rewardLast",earnedAt).putString("rewardPending",id).commit();
                deliverPending();
            }); } catch(RuntimeException error){showing=false;recordRewardFailure("show",null);rewardStatus("unavailable");}
        });
    }
    @JavascriptInterface public String rewardProblem254() { return rewardProblem; }
    @JavascriptInterface public void cancelRewardLoad254(String intent) {
        activity.runOnUiThread(() -> { if (intent != null && intent.equals(waitingReward)) waitingReward = null; });
    }
    private void recordRewardFailure(String stage, AdError error) {
        boolean google = error != null && "com.google.android.gms.ads".equals(error.getDomain());
        rewardProblem = stage + "/" + (google ? "google" : "other") + "/" + (error == null ? -1 : error.getCode());
        stats.count("reward", "load".equals(stage) ? "failed" : "show_failed", error == null ? -1 : error.getCode());
        long delay = "load".equals(stage) ? rewardDelay(error) : REWARD_RETRY_MS;
        lastFailureAt = SystemClock.elapsedRealtime();
        rewardRetryAt = lastFailureAt + delay;
        scheduleReward(delay);
    }
    private void finishRewardLoad() {
        boolean notify = waitingReward != null && foreground;
        waitingReward = null;
        if (notify) rewardStatus(rewardReady != null ? "ready" : "unavailable");
    }
    private void scheduleReward(long delay) {
        adHandler.removeCallbacks(rewardRetry);
        if (foreground && !destroyed && !privacyFormOpen) adHandler.postDelayed(rewardRetry, delay);
    }
    private RewardedAd takeRewardAndPreloadNext() {
        RewardedAd current = rewardReady;
        advanceReward();
        // Start one replacement request before fullscreen playback pauses the host.
        preloadReward();
        showing = true;
        return current;
    }
    private void preloadReward() {
        long now = SystemClock.elapsedRealtime();
        if (!consentAttemptFinished || !sdkReady || duckBattle || destroyed || privacyFormOpen || !foreground || !adsPermitted() || showing || rewardLoading) return;
        if (baseBusy) return;
        expireRewards(now);
        boolean ready = rewardReady != null;
        if (ready && (singleSlot || spare != null)) {
            scheduleReward(rewardLoadedAt + REWARD_TTL_MS - now);
            return;
        }
        long nextLoad = ready ? Math.max(fillAfter, rewardRetryAt) : rewardRetryAt;
        if (nextLoad > now) {
            scheduleReward(nextLoad - now);
            return;
        }
        if (ready) {
            android.app.ActivityManager.MemoryInfo info = new android.app.ActivityManager.MemoryInfo();
            activity.getSystemService(android.app.ActivityManager.class).getMemoryInfo(info);
            if (info.lowMemory) {
                trimRewardCache();
                scheduleReward(rewardLoadedAt + REWARD_TTL_MS - now);
                return;
            }
        }
        rewardLoading = true;
        final int attempt = ++rewardAttempt;
        adHandler.postDelayed(rewardWatchdog, 90000L);
        int gen = generation;
        String unit = BuildConfig.DEBUG ? "ca-app-pub-3940256099942544/5224354917" : REWARD_UNIT;
        stats.count("reward", "request");
        try {
            RewardedAd.load(activity, unit, mediationRequest(), new RewardedAdLoadCallback() {
                @Override public void onAdLoaded(RewardedAd ad) {
                    if (!endRewardAttempt(attempt) || destroyed) return;
                    if (gen != generation) { preloadReward(); return; }
                    if (adsPermitted()) {
                        transientFailures = 0;
                        rewardRetryAt = 0;
                        long loaded = SystemClock.elapsedRealtime();
                        expireRewards(loaded);
                        if (rewardReady == null) {
                            rewardReady = ad;
                            rewardLoadedAt = loaded;
                            rewardCacheExpiresAt = loaded + REWARD_TTL_MS;
                            fillAfter = loaded + 2500L;
                        } else if (!singleSlot && spare == null) {
                            spare = ad;
                            spareLoadedAt = loaded;
                        }
                        rewardProblem = "";
                        stats.count("reward", "loaded");
                        preloadReward();
                    }
                    finishRewardLoad();
                }
                @Override public void onAdFailedToLoad(LoadAdError error) {
                    if (!endRewardAttempt(attempt) || destroyed) return;
                    if (gen != generation) { preloadReward(); return; }
                    recordRewardFailure("load", error);
                    logRewardAdapters(error);
                    finishRewardLoad();
                }
            });
        } catch (RuntimeException e) {
            if (!endRewardAttempt(attempt)) return;
            recordRewardFailure("load", null);
            finishRewardLoad();
        }
    }
    // Explicit demo-ad path. It never emits a production rewarded/SSV callback.
    private boolean testLoading248;
    private void deliverTest248() {
        String intent=prefs.getString("testIntent248", ""), owner=prefs.getString("testOwner248", "");
        if(!destroyed&&!intent.isEmpty())activity.testRewardEarned248(owner,intent);
    }
    @JavascriptInterface public void acknowledgeTest248(String intent) {
        activity.runOnUiThread(()->{if(intent.equals(prefs.getString("testIntent248","")))prefs.edit().remove("testIntent248").remove("testOwner248").apply();});
    }
    @JavascriptInterface public void rewardTest248(String owner,String intent) {
        if(owner==null||intent==null||!owner.matches("[0-9a-fA-F-]{36}")||!intent.matches("[0-9a-fA-F-]{36}"))return;
        activity.runOnUiThread(()->{
            if(destroyed)return;
            if(!BuildConfig.DEBUG){rewardStatus("unavailable");return;}
            if(!prefs.getString("testIntent248","").isEmpty()){deliverTest248();return;}
            if(showing||testLoading248){rewardStatus("loading");return;}
            if(!enabled()||!adsPermitted()){rewardStatus("disabled");return;}
            testLoading248=true;rewardStatus("loading");final int gen=generation;
            RewardedAd.load(activity,"ca-app-pub-3940256099942544/5224354917",new AdRequest.Builder().build(),new RewardedAdLoadCallback(){
                @Override public void onAdFailedToLoad(LoadAdError error){testLoading248=false;if(!destroyed)rewardStatus("unavailable");}
                @Override public void onAdLoaded(RewardedAd ad){
                    testLoading248=false;if(destroyed)return;
                    if(!enabled()||!adsPermitted()||generation!=gen||!foreground||showing){rewardStatus("unavailable");return;}
                    showing=true;final boolean[] earned={false};rewardStatus("test_showing248");
                    ad.setFullScreenContentCallback(new FullScreenContentCallback(){
                        @Override public void onAdDismissedFullScreenContent(){showing=false;if(!earned[0])rewardStatus("closed");else deliverTest248();}
                        @Override public void onAdFailedToShowFullScreenContent(AdError error){showing=false;rewardStatus("unavailable");}
                    });
                    try{ad.show(activity,item->{if(earned[0]||destroyed)return;earned[0]=true;prefs.edit().putString("testIntent248",intent).putString("testOwner248",owner).commit();deliverTest248();});}
                    catch(RuntimeException error){showing=false;rewardStatus("unavailable");}
                }
            });
        });
    }

    // Published builds always request this account's real units; demo ads are debug-only.
    private static final String TEST_BANNER = "ca-app-pub-3940256099942544/6300978111";
    private boolean liveAds() { return !BuildConfig.DEBUG; }
    @JavascriptInterface public void liveAds399(boolean live) {
        activity.runOnUiThread(() -> {
            if (destroyed || prefs.getBoolean("liveAds399", false) == live) return;
            prefs.edit().putBoolean("liveAds399", live).apply();
            // The unit set is determined by the build. A server flag update cannot change it.
        });
    }
    @JavascriptInterface public void bannerLayoutAllowed(boolean allowed) {
        activity.runOnUiThread(() -> { if (destroyed) return;
            bannerAllowed = allowed;
            activity.setBannerLayoutAllowed(allowed);
            if (allowed) {
                resumeBanner();
            } else {
                adHandler.removeCallbacks(bannerRetry);
                if (banner != null) banner.pause();
            } });
    }
    private void resumeBanner() {
        if (!foreground || !bannerAllowed) return;
        if (banner == null) { loadBanner(); return; }
        banner.resume();
        if (bannerLoaded && enabled() && adsPermitted()) activity.showBanner(banner);
    }
    private AdView banner;
    private boolean bannerLoaded;
    private final Runnable bannerRetry = this::loadBanner;
    private void clearBanner() {
        adHandler.removeCallbacks(bannerRetry);
        bannerLoaded=false;
        activity.showBanner(null);
        if (banner!=null) { banner.destroy(); banner=null; }
    }
    private void loadBanner() {
        if (!consentAttemptFinished || !sdkReady || duckBattle || !foreground || !bannerAllowed || !enabled() || !adsPermitted() || banner!=null) return;
        adHandler.removeCallbacks(bannerRetry);
        long remaining = bannerRetryAt - SystemClock.elapsedRealtime();
        if (remaining > 0) {
            adHandler.postDelayed(bannerRetry, remaining);
            return;
        }
        final AdView view=new AdView(activity);
        final int gen=generation;
        banner=view;
        view.setAdSize(AdSize.BANNER);
        view.setAdUnitId(liveAds() ? "ca-app-pub-4585492700643566/9131827435" : TEST_BANNER);
        view.setAdListener(new AdListener() {
            @Override public void onAdImpression() { stats.count("banner", "impression"); }
            @Override public void onAdLoaded() {
                stats.count("banner", "loaded");
                if (banner!=view || destroyed || gen!=generation) return;
                if (!enabled() || !adsPermitted()) { clearBanner(); return; }
                bannerLoaded=true;
                if (foreground) activity.showBanner(view);
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                stats.count("banner", "failed", error.getCode());
                if (banner!=view || destroyed) return;
                clearBanner();
                long delay = error.getCode() == AdRequest.ERROR_CODE_NETWORK_ERROR ? 15000L : 60000L;
                bannerRetryAt = SystemClock.elapsedRealtime() + delay;
                if (foreground && bannerAllowed) adHandler.postDelayed(bannerRetry, delay);
            }
        });
        stats.count("banner", "request");
        view.loadAd(mediationRequest());
    }
    private volatile boolean showing;
    private boolean sdkReady, initialized, destroyed, foreground;
    private long consentRetryAt;
    private final Runnable consentRetry = this::requestConsent;
    private int generation;
    GameAds(MainActivity activity) {
        this.activity = activity;
        android.app.ActivityManager am = activity.getSystemService(android.app.ActivityManager.class);
        singleSlot = am == null || am.isLowRamDevice() || am.getMemoryClass() < 192;
        prefs = activity.getSharedPreferences("ads", 0);
        consent = UserMessagingPlatform.getConsentInformation(activity);
        stats = new AdStats(prefs);
    }
    void begin() {
        consentAttemptFinished = false;
        MobileAds.setRequestConfiguration(MobileAds.getRequestConfiguration().toBuilder()
                .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_PG)
                .setTagForChildDirectedTreatment(RequestConfiguration.TAG_FOR_CHILD_DIRECTED_TREATMENT_UNSPECIFIED)
                .build());
        requestConsent(false);
    }
    void deliverGameEvents() {
        deliverTest248();
        deliverPending();
    }
    private boolean enabled() { return !destroyed && !privacyFormOpen; }
    // The privacy button only exists where the law requires it (e.g. EU/UK); Thai players never see it.
    @JavascriptInterface public boolean privacyRequired() {
        return consent.getConsentStatus() == ConsentInformation.ConsentStatus.REQUIRED
                || consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }
    @JavascriptInterface public void settings() {
        activity.runOnUiThread(() -> {
            if (!consentAttemptFinished || !enabled() || showing || !privacyRequired()) return;
            if (waitingReward != null) rewardStatus("closed");
            privacyFormOpen=true;
            adHandler.removeCallbacks(rewardRetry);
            waitingReward=null; rewardCacheExpiresAt=0; rewardReady=null; spare=null; generation++; clearBanner();
            consentAttemptFinished = false;
            openPrivacyForm();
        });
    }
    private void openPrivacyForm() {
        privacyFormOpen = true;
        ConsentForm.OnConsentFormDismissedListener finished = error -> {
            privacyFormOpen = false;
            finishConsentRequest(error);
        };
        if (consent.getConsentStatus() == ConsentInformation.ConsentStatus.REQUIRED)
            UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, finished);
        else
            UserMessagingPlatform.showPrivacyOptionsForm(activity, finished);
    }
    private void requestConsent() {
        requestConsent(false);
    }
    private void requestConsent(boolean openSettingsAfterUpdate) {
        if (!enabled()) return;
        consentRetryAt = 0;
        adHandler.removeCallbacks(consentRetry);
        consent.requestConsentInfoUpdate(activity, new ConsentRequestParameters.Builder().build(),
            () -> {
                if (destroyed) return;
                if (openSettingsAfterUpdate && foreground && privacyRequired()) openPrivacyForm();
                else finishConsentRequest(null);
            },
            this::finishConsentRequest);
    }
    private boolean adsPermitted() {
        return consent.canRequestAds();
    }
    private void finishConsentRequest(FormError error) {
        if (destroyed) return;
        consentAttemptFinished = true;
        if (adsPermitted()) {
            initialize();
        }
        if (error != null && (error.getErrorCode() == FormError.ErrorCode.INTERNET_ERROR
                || error.getErrorCode() == FormError.ErrorCode.TIME_OUT)) {
            consentRetryAt = SystemClock.elapsedRealtime() + 60000L;
            scheduleConsentRetry();
        }
    }
    private void scheduleConsentRetry() {
        adHandler.removeCallbacks(consentRetry);
        if (consentRetryAt != 0 && foreground && enabled() && !duckBattle) {
            adHandler.postDelayed(consentRetry, Math.max(0, consentRetryAt - SystemClock.elapsedRealtime()));
        }
    }
    private void initialize() {
        if (!consentAttemptFinished || !enabled() || !adsPermitted()) return;
        if (initialized) { if (sdkReady) load(); return; }
        initialized=true;
        // Meta and other mediation adapters bid for every player.
        new Thread(() -> MobileAds.initialize(activity, status -> activity.runOnUiThread(() -> { sdkReady = true; load(); }))).start();
    }
    private void load() {
        preloadReward();
        loadBanner();
        // No interstitial is loaded: the game never shows one, so it only added requests.
    }
    // Kept for older game scripts. No interstitial is shown; the game continues at once.
    @JavascriptInterface public void levelComplete() {
        activity.runOnUiThread(this::done);
    }
    private void done() { if (!destroyed) activity.adFinished(); }
    void resume() { foreground=true; scheduleConsentRetry(); preloadReward(); resumeBanner(); }
    void pause() { stats.flush(); if (waitingReward != null) rewardStatus("closed"); waitingReward=null; foreground=false; adHandler.removeCallbacks(consentRetry); adHandler.removeCallbacks(rewardRetry); adHandler.removeCallbacks(bannerRetry); if(banner!=null) banner.pause(); activity.showBanner(null); }
    void destroy() { destroyed=true; adHandler.removeCallbacksAndMessages(null); generation++; stats.flush(); rewardCacheExpiresAt=0; rewardReady=null; spare=null; clearBanner(); }
}



