package com.sunantongsan.novastriker;

import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.JavascriptInterface;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.interstitial.*;
import com.google.android.gms.ads.rewarded.*;
import com.google.ads.mediation.admob.AdMobAdapter;
import com.google.android.ump.*;

/** Interstitials only at transitions; rewarded ads only after an explicit request. No reward on dismissal. */
final class GameAds {
    private final MainActivity activity;
    private final SharedPreferences prefs;
    private final ConsentInformation consent;
    private InterstitialAd ready;
    private RewardedAd rewardReady;
    private boolean rewardLoading;
    private long rewardLoadedAt;
    // Read from the WebView bridge thread; SDK ad objects stay on the UI thread.
    private volatile long rewardCacheExpiresAt;
    @JavascriptInterface public boolean rewardCached() {
        return !showing && SystemClock.elapsedRealtime() < rewardCacheExpiresAt;
    }
    private static final long REWARD_TTL_MS = 3500000L;
    private static final long REWARD_RETRY_MS = 30000L;
    private long rewardRetryAt;
    private final android.os.Handler adHandler = new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable rewardRetry = this::preloadReward;
    private boolean privacyFormOpen, consentAttemptFinished, currentConsent;
    private boolean adult;
    private boolean knownMinor;
    private android.app.AlertDialog ageDialog;
    private final SharedPreferences cmpPrefs;
    private static final String AGE_GROUP = "adAgeGroup";
    private boolean personalizedRequest() {
        return AdPersonalization.allowsMediation(adult,
                currentConsent && consent.getConsentStatus() == ConsentInformation.ConsentStatus.OBTAINED,
                cmpPrefs.getString("IABTCF_PurposeConsents", ""),
                cmpPrefs.getString("IABTCF_VendorConsents", ""),
                cmpPrefs.getString("IABTCF_AddtlConsent", ""));
    }
    private AdRequest mediationRequest() {
        AdRequest.Builder request = new AdRequest.Builder();
        if (!personalizedRequest()) {
            Bundle extras = new Bundle();
            extras.putString("npa", "1");
            request.addNetworkExtrasBundle(AdMobAdapter.class, extras);
        }
        return request.build();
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
            if (!foreground || !enabled() || !adsPermitted() || showing || rewardReady == null
                    || SystemClock.elapsedRealtime() - rewardLoadedAt >= REWARD_TTL_MS) {
                activity.duckRewardResult("unavailable");
                preloadReward();
                return;
            }
            RewardedAd ad = takeRewardAndPreloadNext();
            boolean[] earned = {false};
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override public void onAdDismissedFullScreenContent() {
                    showing = false;
                    activity.duckRewardResult(earned[0] ? "earned" : "closed");
                    preloadReward();
                }
                @Override public void onAdFailedToShowFullScreenContent(AdError error) {
                    showing = false;
                    activity.duckRewardResult("unavailable");
                    recordRewardFailure("show", error);
                }
            });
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
            if (!enabled() || !adsPermitted()) { rewardStatus("disabled"); return; }
            long now = SystemClock.elapsedRealtime();
            if (rewardReady == null || now - rewardLoadedAt >= REWARD_TTL_MS) {
                rewardCacheExpiresAt = 0;
                rewardReady = null;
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
                @Override public void onAdDismissedFullScreenContent(){showing=false;if(!earned[0])rewardStatus("closed");deliverPending();preloadReward();}
                @Override public void onAdFailedToShowFullScreenContent(AdError error){showing=false;recordRewardFailure("show",error);rewardStatus("unavailable");}
            });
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
        rewardRetryAt = SystemClock.elapsedRealtime() + REWARD_RETRY_MS;
        scheduleReward(REWARD_RETRY_MS);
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
        rewardCacheExpiresAt = 0;
        rewardReady = null;
        // Start one replacement request before fullscreen playback pauses the host.
        preloadReward();
        showing = true;
        return current;
    }
    private void preloadReward() {
        long now = SystemClock.elapsedRealtime();
        if (!consentAttemptFinished || !sdkReady || duckBattle || destroyed || privacyFormOpen || !foreground || !adsPermitted() || showing || rewardLoading) return;
        long nextLoad = rewardReady == null ? rewardRetryAt : rewardLoadedAt + REWARD_TTL_MS;
        if (nextLoad > now) {
            scheduleReward(nextLoad - now);
            return;
        }
        rewardCacheExpiresAt = 0;
        rewardReady = null;
        rewardLoading = true;
        int gen = generation;
        String unit = BuildConfig.DEBUG ? "ca-app-pub-3940256099942544/5224354917" : REWARD_UNIT;
        try {
            RewardedAd.load(activity, unit, mediationRequest(), new RewardedAdLoadCallback() {
                @Override public void onAdLoaded(RewardedAd ad) {
                    rewardLoading = false;
                    if (destroyed) return;
                    if (gen != generation) { preloadReward(); return; }
                    if (adsPermitted()) {
                        rewardReady = ad;
                        rewardLoadedAt = SystemClock.elapsedRealtime();
                        rewardCacheExpiresAt = rewardLoadedAt + REWARD_TTL_MS;
                        rewardProblem = "";
                        scheduleReward(REWARD_TTL_MS);
                    }
                    finishRewardLoad();
                }
                @Override public void onAdFailedToLoad(LoadAdError error) {
                    rewardLoading = false;
                    if (destroyed) return;
                    if (gen != generation) { preloadReward(); return; }
                    recordRewardFailure("load", error);
                    finishRewardLoad();
                }
            });
        } catch (RuntimeException e) {
            rewardLoading = false;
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
    private static final String TEST_BANNER = "ca-app-pub-3940256099942544/6300978111", TEST_INTERSTITIAL = "ca-app-pub-3940256099942544/1033173712";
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
            @Override public void onAdLoaded() {
                if (banner!=view || destroyed || gen!=generation) return;
                if (!enabled() || !adsPermitted()) { clearBanner(); return; }
                bannerLoaded=true;
                if (foreground) activity.showBanner(view);
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (banner!=view || destroyed) return;
                clearBanner();
                long delay = error.getCode() == AdRequest.ERROR_CODE_NETWORK_ERROR ? 15000L : 60000L;
                bannerRetryAt = SystemClock.elapsedRealtime() + delay;
                if (foreground && bannerAllowed) adHandler.postDelayed(bannerRetry, delay);
            }
        });
        view.loadAd(mediationRequest());
    }
    private volatile boolean showing;
    private boolean sdkReady, initialized, loading, destroyed, foreground;
    private long consentRetryAt;
    private final Runnable consentRetry = this::requestConsent;
    private long lastShown = SystemClock.elapsedRealtime();
    private int generation;
    GameAds(MainActivity activity) {
        this.activity = activity;
        prefs = activity.getSharedPreferences("ads", 0);
        cmpPrefs = android.preference.PreferenceManager.getDefaultSharedPreferences(activity);
        consent = UserMessagingPlatform.getConsentInformation(activity);
    }
    void begin() {
        startConsent(prefs.getString(AGE_GROUP, "unspecified"), false);
    }
    private void askAge() {
        if (destroyed || ageDialog != null) return;
        android.widget.EditText input = new android.widget.EditText(activity);
        input.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
        input.setSingleLine(true);
        input.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(3)});
        input.setSaveEnabled(false);
        input.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO);
        input.setHint(R.string.ad_age_hint);
        ageDialog = new android.app.AlertDialog.Builder(activity)
                .setTitle(R.string.ad_age_title).setMessage(R.string.ad_age_message).setView(input)
                .setPositiveButton(android.R.string.ok, null)
                .setNegativeButton(R.string.ad_age_skip, (d, w) -> startConsent("unspecified", false))
                .setOnCancelListener(d -> startConsent("unspecified", false))
                .setOnDismissListener(d -> ageDialog = null).create();
        ageDialog.show();
        ageDialog.getButton(android.app.AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            String value = input.getText().toString().trim();
            if (!value.matches("[0-9]{1,3}") || Integer.parseInt(value) > 120) {
                input.setError(activity.getString(R.string.ad_age_hint));
                return;
            }
            String band = Integer.parseInt(value) >= 18 ? "adult" : "minor";
            ageDialog.dismiss();
            startConsent(band, "adult".equals(band));
        });
    }
    private void startConsent(String band, boolean openSettingsAfterUpdate) {
        prefs.edit().putString(AGE_GROUP, band).apply();
        adult = "adult".equals(band);
        knownMinor = "minor".equals(band);
        consentAttemptFinished = false;
        currentConsent = false;
        RequestConfiguration.Builder configuration = MobileAds.getRequestConfiguration().toBuilder()
                .setMaxAdContentRating(adult ? RequestConfiguration.MAX_AD_CONTENT_RATING_PG
                        : RequestConfiguration.MAX_AD_CONTENT_RATING_G)
                .setTagForChildDirectedTreatment(adult ? RequestConfiguration.TAG_FOR_CHILD_DIRECTED_TREATMENT_UNSPECIFIED
                        : RequestConfiguration.TAG_FOR_CHILD_DIRECTED_TREATMENT_TRUE);
        MobileAds.setRequestConfiguration(configuration.build());
        requestConsent(openSettingsAfterUpdate);
    }
    void deliverGameEvents() {
        deliverTest248();
        deliverPending();
    }
    private boolean enabled() { return !destroyed && !privacyFormOpen; }
    // Only a player opening privacy settings can launch a consent or age form.
    @JavascriptInterface public boolean privacyRequired() {
        return "unspecified".equals(prefs.getString(AGE_GROUP, "")) || consent.getConsentStatus() == ConsentInformation.ConsentStatus.REQUIRED
                || consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }
    @JavascriptInterface public void settings() {
        activity.runOnUiThread(() -> {
            if (!consentAttemptFinished || !enabled() || showing || !privacyRequired()) return;
            if (waitingReward != null) rewardStatus("closed");
            privacyFormOpen=true;
            adHandler.removeCallbacks(rewardRetry);
            waitingReward=null; ready=null; rewardCacheExpiresAt=0; rewardReady=null; generation++; clearBanner();
            currentConsent = false;
            consentAttemptFinished = false;
            if ("unspecified".equals(prefs.getString(AGE_GROUP, ""))
                    && consent.getConsentStatus() != ConsentInformation.ConsentStatus.OBTAINED) {
                privacyFormOpen = false;
                askAge();
                return;
            }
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
        ConsentRequestParameters.Builder params = new ConsentRequestParameters.Builder();
        if (adult || knownMinor) params.setTagForUnderAgeOfConsent(knownMinor);
        consent.requestConsentInfoUpdate(activity, params.build(),
            () -> {
                if (destroyed) return;
                if (openSettingsAfterUpdate && foreground && privacyRequired()) openPrivacyForm();
                else finishConsentRequest(null);
            },
            this::finishConsentRequest);
    }
    private boolean adsPermitted() {
        return currentConsent && consent.canRequestAds();
    }
    private void finishConsentRequest(FormError error) {
        if (destroyed) return;
        consentAttemptFinished = true;
        currentConsent = error == null;
        if (adsPermitted()) {
            initialize();
        } else if (error != null && (error.getErrorCode() == FormError.ErrorCode.INTERNET_ERROR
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
        if (!adult) MobileAds.disableMediationAdapterInitialization(activity);
        new Thread(() -> MobileAds.initialize(activity, status -> activity.runOnUiThread(() -> { sdkReady = true; load(); }))).start();
    }
    private void load() {
        preloadReward();
        loadBanner();
        // An interstitial without a TC string may display a fallback consent form.
        if (duckBattle || !enabled() || !adsPermitted() || loading || ready!=null) return;
        if (knownMinor || cmpPrefs.getString("IABTCF_TCString", "").isEmpty()) return;
        loading=true;
        final int requestGeneration=generation;
        Bundle extras = new Bundle(); extras.putString("npa", "1");
        AdRequest request = new AdRequest.Builder().addNetworkExtrasBundle(AdMobAdapter.class, extras).build();
        String unit = liveAds() ? "ca-app-pub-4585492700643566/3978484391" : TEST_INTERSTITIAL;
        InterstitialAd.load(activity, unit, request, new InterstitialAdLoadCallback() {
            @Override public void onAdLoaded(InterstitialAd ad) {
                loading=false;
                if (enabled() && generation==requestGeneration) ready=ad;
            }
            @Override public void onAdFailedToLoad(LoadAdError error) { loading=false; ready=null; }
        });
    }
    @JavascriptInterface public void levelComplete() {
        activity.runOnUiThread(() -> {
            if (showing || destroyed) return;
            if (!enabled() || !foreground || !adsPermitted() || ready==null || SystemClock.elapsedRealtime()-lastShown<90000) {
                done(); if (enabled() && initialized) load(); return;
            }
            InterstitialAd ad=ready; ready=null; showing=true;
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override public void onAdDismissedFullScreenContent() { showing=false; lastShown=SystemClock.elapsedRealtime();done();load(); }
                @Override public void onAdFailedToShowFullScreenContent(AdError error) { showing=false;done();load(); }
            });
            try { ad.show(activity); }
            catch (RuntimeException error) { showing=false;done(); }
        });
    }
    private void done() { if (!destroyed) activity.adFinished(); }
    void resume() { foreground=true; scheduleConsentRetry(); preloadReward(); resumeBanner(); }
    void pause() { if (waitingReward != null) rewardStatus("closed"); waitingReward=null; foreground=false; adHandler.removeCallbacks(consentRetry); adHandler.removeCallbacks(rewardRetry); adHandler.removeCallbacks(bannerRetry); if(banner!=null) banner.pause(); activity.showBanner(null); }
    void destroy() { destroyed=true; if (ageDialog != null) ageDialog.dismiss(); adHandler.removeCallbacksAndMessages(null); generation++; ready=null; rewardCacheExpiresAt=0; rewardReady=null; clearBanner(); }
}



