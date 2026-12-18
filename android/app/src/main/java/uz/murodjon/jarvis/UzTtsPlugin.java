package uz.murodjon.jarvis;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * O'zbekcha ovoz: telefonga o'rnatilgan o'zbek tilini biladigan TTS dvigateli (masalan RHVoice) orqali gapiradi.
 * Android sozlamalarida asosiy dvigatelni almashtirish shart emas — Jarvis uni o'zi tanlaydi.
 */
@CapacitorPlugin(name = "UzTts")
public class UzTtsPlugin extends Plugin {
    static final String RH = "com.github.olga_yakovleva.rhvoice.android";
    private TextToSpeech tts;
    private volatile boolean ready = false;
    private String engine = null;
    private final Locale UZ = new Locale("uz", "UZ");
    private final Map<String, PluginCall> pending = new HashMap<>();
    private final Map<String, Integer> left = new HashMap<>();
    private final List<PluginCall> waiting = new ArrayList<>();

    private boolean installed(String p) { try { getContext().getPackageManager().getPackageInfo(p, 0); return true; } catch (Exception e) { return false; } }

    private synchronized void init() {
        if (tts != null) return;
        // o'zbekchani biladigan dvigatelni tanlaymiz: avval RHVoice, bo'lmasa telefondagi asosiy dvigatel
        engine = installed(RH) ? RH : null;
        tts = new TextToSpeech(getContext(), st -> {
            ready = st == TextToSpeech.SUCCESS;
            if (ready) tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) {}
                @Override public void onDone(String id) { finish(id, null); }
                @Override public void onError(String id) { finish(id, "xato"); }
                @Override public void onError(String id, int code) { finish(id, "xato " + code); }
                @Override public void onStop(String id, boolean interrupted) { finish(id, "stopped"); }
            });
            synchronized (waiting) { for (PluginCall c : waiting) status(c); waiting.clear(); }
        }, engine);
    }

    private void finish(String id, String err) {
        String root = id.contains("#") ? id.substring(0, id.indexOf('#')) : id;
        PluginCall c; boolean last;
        synchronized (pending) {
            Integer n = left.get(root); int r = n == null ? 0 : n - 1;
            last = r <= 0 || err != null;
            if (last) { c = pending.remove(root); left.remove(root); } else { left.put(root, r); c = null; }
        }
        if (c != null) { JSObject o = new JSObject(); if (err == null) o.put("ok", true); else if ("stopped".equals(err)) o.put("stopped", true); else o.put("error", err); c.resolve(o); }
    }

    @Override public void load() { init(); }

    private int uzLevel() { try { return tts.isLanguageAvailable(UZ); } catch (Exception e) { return TextToSpeech.LANG_NOT_SUPPORTED; } }

    @PluginMethod
    public void status(PluginCall call) {
        init();
        if (!ready) { synchronized (waiting) { if (!ready) { waiting.add(call); return; } } }
        JSObject r = new JSObject();
        r.put("rhvoice", installed(RH)); r.put("engine", engine != null ? engine : tts.getDefaultEngine());
        int lv = uzLevel(); r.put("uz", lv >= TextToSpeech.LANG_AVAILABLE); r.put("uzNeedsData", lv == TextToSpeech.LANG_MISSING_DATA);
        JSArray vs = new JSArray();
        try { for (Voice v : tts.getVoices()) if (v.getLocale() != null && "uz".equals(v.getLocale().getLanguage())) vs.put(v.getName()); } catch (Exception ignored) {}
        r.put("voices", vs);
        call.resolve(r);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        init();
        if (!ready) { call.resolve(new JSObject().put("error", "not_ready")); return; }
        if (uzLevel() < TextToSpeech.LANG_AVAILABLE) { call.resolve(new JSObject().put("error", "no_uz")); return; }
        String text = call.getString("text", "");
        if (text.trim().isEmpty()) { call.resolve(new JSObject().put("ok", true)); return; }
        tts.setLanguage(UZ);
        String vn = call.getString("voice", null);
        if (vn != null) try { for (Voice v : tts.getVoices()) if (v.getName().equals(vn)) { tts.setVoice(v); break; } } catch (Exception ignored) {}
        tts.setSpeechRate(call.getFloat("rate", 1f));
        tts.setPitch(call.getFloat("pitch", 1f));
        // uzun matnni gaplar bo'yicha bo'laklarga bo'lamiz (dvigatel chegarasi)
        int max = Math.min(3000, TextToSpeech.getMaxSpeechInputLength() - 10);
        List<String> parts = new ArrayList<>(); StringBuilder cur = new StringBuilder();
        for (String s : text.split("(?<=[.!?…])\\s+")) { if (cur.length() + s.length() > max && cur.length() > 0) { parts.add(cur.toString()); cur.setLength(0); } cur.append(s).append(' '); }
        if (cur.length() > 0) parts.add(cur.toString());
        String root = UUID.randomUUID().toString();
        synchronized (pending) { pending.put(root, call); left.put(root, parts.size()); }
        Bundle b = new Bundle(); b.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1f);
        for (int i = 0; i < parts.size(); i++) tts.speak(parts.get(i), i == 0 && !call.getBoolean("queue", false) ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, b, root + "#" + i);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        try { if (tts != null) tts.stop(); } catch (Exception ignored) {}
        List<PluginCall> l; synchronized (pending) { l = new ArrayList<>(pending.values()); pending.clear(); left.clear(); }
        for (PluginCall c : l) c.resolve(new JSObject().put("stopped", true));
        call.resolve(new JSObject().put("ok", true));
    }

    /** RHVoice'ni o'rnatish sahifasi yoki ovoz sozlamalari. */
    @PluginMethod
    public void open(PluginCall call) {
        String w = call.getString("which", "store");
        try {
            Intent i;
            if ("settings".equals(w)) i = new Intent("com.android.settings.TTS_SETTINGS");
            else if ("rhvoice".equals(w)) { i = getContext().getPackageManager().getLaunchIntentForPackage(RH); if (i == null) i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://f-droid.org/packages/" + RH + "/")); }
            else i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://f-droid.org/packages/" + RH + "/")); // Honor/AppGallery'da yo'q — F-Droid sahifasi (APK yuklash)
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); call.resolve(new JSObject().put("ok", true));
        } catch (Exception e) {
            try { Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://f-droid.org/packages/" + RH + "/")); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); call.resolve(new JSObject().put("ok", true)); }
            catch (Exception x) { call.resolve(new JSObject().put("error", x.getMessage())); }
        }
    }

    /** APK'ni (RHVoice, Jarvis yangilanishi) fonda yuklab, tugagach o'rnatish oynasini ochadi. Jarayon: "dl" hodisasi. */
    @PluginMethod
    public void installApk(PluginCall call) {
        final String url = call.getString("url"); final String name = call.getString("name", "app.apk"); final String title = call.getString("title", "Yuklanmoqda");
        if (url == null) { call.resolve(new JSObject().put("error", "url yo'q")); return; }
        try {
            final android.content.Context ctx = getContext();
            java.io.File old = new java.io.File(ctx.getExternalFilesDir(android.os.Environment.DIRECTORY_DOWNLOADS), name); if (old.exists()) old.delete();
            final android.app.DownloadManager dm = (android.app.DownloadManager) ctx.getSystemService(android.content.Context.DOWNLOAD_SERVICE);
            android.app.DownloadManager.Request r = new android.app.DownloadManager.Request(Uri.parse(url)).setTitle(title).setDescription("Jarvis yuklamoqda")
                .setNotificationVisibility(android.app.DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED).setMimeType("application/vnd.android.package-archive")
                .setAllowedOverMetered(true).setAllowedOverRoaming(true);
            r.setDestinationInExternalFilesDir(ctx, android.os.Environment.DIRECTORY_DOWNLOADS, name);
            final long id = dm.enqueue(r);
            final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
            h.post(new Runnable() { int ticks = 0; public void run() {
                ticks++; android.database.Cursor c = null;
                try { c = dm.query(new android.app.DownloadManager.Query().setFilterById(id));
                    if (c == null || !c.moveToFirst()) { notifyListeners("dl", new JSObject().put("name", name).put("error", "bekor qilindi")); return; }
                    int st = c.getInt(c.getColumnIndexOrThrow(android.app.DownloadManager.COLUMN_STATUS));
                    long got = c.getLong(c.getColumnIndexOrThrow(android.app.DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)), tot = c.getLong(c.getColumnIndexOrThrow(android.app.DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                    if (st == android.app.DownloadManager.STATUS_SUCCESSFUL) { notifyListeners("dl", new JSObject().put("name", name).put("done", true).put("p", 100)); openInstaller(new java.io.File(ctx.getExternalFilesDir(android.os.Environment.DIRECTORY_DOWNLOADS), name)); return; }
                    if (st == android.app.DownloadManager.STATUS_FAILED) { notifyListeners("dl", new JSObject().put("name", name).put("error", "yuklab bo'lmadi (kod " + c.getInt(c.getColumnIndexOrThrow(android.app.DownloadManager.COLUMN_REASON)) + ")")); return; }
                    notifyListeners("dl", new JSObject().put("name", name).put("p", tot > 0 ? (int) (got * 100 / tot) : -1).put("mb", Math.round(got / 104857.6) / 10.0));
                } catch (Exception e) { notifyListeners("dl", new JSObject().put("name", name).put("error", e.getMessage())); return; } finally { if (c != null) c.close(); }
                if (ticks < 2400) h.postDelayed(this, 700);
            } });
            call.resolve(new JSObject().put("ok", true));
        } catch (Exception e) { call.resolve(new JSObject().put("error", e.getMessage())); }
    }

    private void openInstaller(java.io.File f) {
        try { Uri u = androidx.core.content.FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_VIEW); i.setDataAndType(u, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i);
        } catch (Exception e) { notifyListeners("dl", new JSObject().put("error", "o'rnatish oynasi ochilmadi: " + e.getMessage())); }
    }

    /** RHVoice yangi o'rnatilgan bo'lsa, dvigatelni qayta ulaymiz. */
    @PluginMethod
    public void reload(PluginCall call) {
        synchronized (this) { try { if (tts != null) tts.shutdown(); } catch (Exception ignored) {} tts = null; ready = false; }
        init(); status(call);
    }
}
