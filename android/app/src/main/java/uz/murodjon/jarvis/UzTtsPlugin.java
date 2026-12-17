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
            else { i = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + RH)); if (i.resolveActivity(getContext().getPackageManager()) == null) i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://f-droid.org/packages/" + RH + "/")); }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); call.resolve(new JSObject().put("ok", true));
        } catch (Exception e) {
            try { Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://f-droid.org/packages/" + RH + "/")); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); call.resolve(new JSObject().put("ok", true)); }
            catch (Exception x) { call.resolve(new JSObject().put("error", x.getMessage())); }
        }
    }

    /** RHVoice yangi o'rnatilgan bo'lsa, dvigatelni qayta ulaymiz. */
    @PluginMethod
    public void reload(PluginCall call) {
        synchronized (this) { try { if (tts != null) tts.shutdown(); } catch (Exception ignored) {} tts = null; ready = false; }
        init(); status(call);
    }
}
