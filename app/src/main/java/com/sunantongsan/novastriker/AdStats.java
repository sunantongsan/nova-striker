package com.sunantongsan.novastriker;

import android.content.SharedPreferences;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Anonymous ad funnel counters (request, loaded, failed, show, impression, earned...).
 * Counts are kept per install and sent in small batches to Supabase so the owner can
 * compare app requests with real impressions. No ad content or personal data is sent.
 */
final class AdStats {
    private static final String KEY_DEVICE = "statsDevice", KEY_PENDING = "statsPending";
    private static final int FLUSH_AT = 40, MAX_KEYS = 40;
    private final SharedPreferences prefs;
    private final Map<String, Integer> counts = new HashMap<>();
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final String device;
    private int unsent;
    private boolean sending;

    AdStats(SharedPreferences prefs) {
        this.prefs = prefs;
        String id = prefs.getString(KEY_DEVICE, "");
        if (!id.matches("[0-9a-f-]{36}")) {
            id = UUID.randomUUID().toString();
            prefs.edit().putString(KEY_DEVICE, id).apply();
        }
        device = id;
        try {
            JSONObject saved = new JSONObject(prefs.getString(KEY_PENDING, "{}"));
            for (java.util.Iterator<String> it = saved.keys(); it.hasNext();) {
                String key = it.next();
                int n = saved.optInt(key, 0);
                if (n > 0) { counts.put(key, n); unsent += n; }
            }
        } catch (Exception ignored) { prefs.edit().remove(KEY_PENDING).apply(); }
    }

    /** format: reward or banner. code: SDK error code, or -1. Call on the UI thread. */
    void count(String format, String event, int code) {
        String key = format + "|" + event + "|" + Math.max(-1, Math.min(99, code));
        if (!counts.containsKey(key) && counts.size() >= MAX_KEYS) return;
        Integer n = counts.get(key);
        counts.put(key, n == null ? 1 : Math.min(500, n + 1));
        if (++unsent >= FLUSH_AT) flush();
    }
    void count(String format, String event) { count(format, event, -1); }

    /** Sends everything counted so far. Unsent counts survive until the next flush. */
    void flush() {
        if (sending || counts.isEmpty()) { save(); return; }
        final Map<String, Integer> batch = new HashMap<>(counts);
        counts.clear();
        unsent = 0;
        sending = true;
        save();
        prefs.edit().putString(KEY_PENDING, toJson(batch).toString()).apply();
        worker.execute(() -> {
            boolean ok = send(batch);
            android.os.Handler main = new android.os.Handler(android.os.Looper.getMainLooper());
            main.post(() -> {
                sending = false;
                if (!ok) for (Map.Entry<String, Integer> e : batch.entrySet()) {
                    Integer n = counts.get(e.getKey());
                    counts.put(e.getKey(), Math.min(500, (n == null ? 0 : n) + e.getValue()));
                }
                save();
            });
        });
    }

    private void save() {
        prefs.edit().putString(KEY_PENDING, toJson(counts).toString()).apply();
    }

    private static JSONObject toJson(Map<String, Integer> map) {
        JSONObject o = new JSONObject();
        try { for (Map.Entry<String, Integer> e : map.entrySet()) o.put(e.getKey(), e.getValue()); }
        catch (Exception ignored) {}
        return o;
    }

    private boolean send(Map<String, Integer> batch) {
        if (!BuildConfig.NOVA_CLOUD_ENABLED || BuildConfig.DEBUG) return true;
        HttpsURLConnection c = null;
        try {
            JSONArray events = new JSONArray();
            for (Map.Entry<String, Integer> e : batch.entrySet()) {
                String[] p = e.getKey().split("\\|", -1);
                events.put(new JSONObject().put("f", p[0]).put("e", p[1])
                        .put("c", Integer.parseInt(p[2])).put("n", e.getValue()));
            }
            JSONObject body = new JSONObject().put("device", device)
                    .put("app_version", BuildConfig.VERSION_CODE).put("events", events);
            c = (HttpsURLConnection) new URL(BuildConfig.NOVA_CLOUD_URL + "/rest/v1/rpc/nova_ad_events_log").openConnection();
            c.setConnectTimeout(15000); c.setReadTimeout(15000); c.setInstanceFollowRedirects(false);
            c.setRequestMethod("POST"); c.setDoOutput(true);
            c.setRequestProperty("apikey", BuildConfig.NOVA_CLOUD_KEY);
            c.setRequestProperty("Content-Type", "application/json");
            byte[] bytes = body.toString().getBytes(StandardCharsets.UTF_8);
            try (OutputStream out = c.getOutputStream()) { out.write(bytes); }
            int status = c.getResponseCode();
            // 4xx means the server rejected this batch; drop it instead of retrying forever.
            return status < 500;
        } catch (Exception e) {
            return false;
        } finally {
            if (c != null) c.disconnect();
        }
    }
}
