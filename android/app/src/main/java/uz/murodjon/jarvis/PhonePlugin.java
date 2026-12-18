package uz.murodjon.jarvis;

import android.Manifest;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.os.SystemClock;
import android.provider.AlarmClock;
import android.provider.CallLog;
import android.provider.ContactsContract;
import android.provider.Settings;
import android.telephony.SmsManager;
import android.text.TextUtils;
import android.util.Base64;
import android.view.KeyEvent;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** JARVIS: telefonni boshqarish — ilovalar, chiroq, ovoz, budilnik, kontaktlar, qo'ng'iroq, SMS, xabarlar, ekran. */
@CapacitorPlugin(name = "Phone")
public class PhonePlugin extends Plugin {
    private static boolean torchOn = false;

    private Context ctx() { return getContext(); }
    private boolean has(String p) { return ContextCompat.checkSelfPermission(ctx(), p) == PackageManager.PERMISSION_GRANTED; }
    private void start(Intent i) { i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); ctx().startActivity(i); }
    private JSObject ok() { JSObject r = new JSObject(); r.put("ok", true); return r; }
    private JSObject err(String m) { JSObject r = new JSObject(); r.put("error", m); return r; }

    private boolean accEnabled() {
        try { android.view.accessibility.AccessibilityManager am = (android.view.accessibility.AccessibilityManager) ctx().getSystemService(Context.ACCESSIBILITY_SERVICE);
            for (android.accessibilityservice.AccessibilityServiceInfo i : am.getEnabledAccessibilityServiceList(android.accessibilityservice.AccessibilityServiceInfo.FEEDBACK_ALL_MASK))
                if (i.getResolveInfo() != null && i.getResolveInfo().serviceInfo != null && ctx().getPackageName().equals(i.getResolveInfo().serviceInfo.packageName)) return true;
        } catch (Exception ignored) {}
        String s = Settings.Secure.getString(ctx().getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        return s != null && s.contains(ctx().getPackageName() + "/");
    }
    private boolean accOn() { return accEnabled() && JarvisAccessibility.I != null; }
    private ComponentName notifCn() { return new ComponentName(ctx(), JarvisNotifListener.class); }
    private boolean notifOn() {
        try { if (androidx.core.app.NotificationManagerCompat.getEnabledListenerPackages(ctx()).contains(ctx().getPackageName())) return true; } catch (Exception ignored) {}
        String s = Settings.Secure.getString(ctx().getContentResolver(), "enabled_notification_listeners");
        return s != null && s.contains(notifCn().flattenToString());
    }
    private void rebind() { try { if (notifOn() && JarvisNotifListener.I == null && Build.VERSION.SDK_INT >= 24) android.service.notification.NotificationListenerService.requestRebind(notifCn()); } catch (Exception ignored) {} }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        rebind();
        r.put("accessibility", accOn()); r.put("accEnabled", accEnabled()); r.put("notifications", notifOn()); r.put("notifBound", JarvisNotifListener.I != null);
        r.put("contacts", has(Manifest.permission.READ_CONTACTS)); r.put("call", has(Manifest.permission.CALL_PHONE));
        r.put("sms", has(Manifest.permission.SEND_SMS)); r.put("readSms", has(Manifest.permission.READ_SMS)); r.put("callLog", has(Manifest.permission.READ_CALL_LOG));
        r.put("sdk", Build.VERSION.SDK_INT); r.put("model", Build.MANUFACTURER + " " + Build.MODEL);
        call.resolve(r);
    }

    @PluginMethod
    public void openSetting(PluginCall call) {
        String w = call.getString("which", "accessibility");
        try {
            Intent i;
            switch (w) {
                case "notifications":
                    if (Build.VERSION.SDK_INT >= 30) { i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS); i.putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, notifCn().flattenToString());
                        if (i.resolveActivity(ctx().getPackageManager()) == null) i = new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS"); }
                    else i = new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS"); break;
                case "accDetail": i = new Intent("android.settings.ACCESSIBILITY_DETAILS_SETTINGS"); i.putExtra(Intent.EXTRA_COMPONENT_NAME, new ComponentName(ctx(), JarvisAccessibility.class).flattenToString());
                    if (i.resolveActivity(ctx().getPackageManager()) == null) i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS); break;
                case "app": i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx().getPackageName())); break;
                case "write": i = new Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:" + ctx().getPackageName())); break;
                default: i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            }
            try { start(i); call.resolve(ok()); }
            catch (Exception first) { // masalan Android 15: ACCESSIBILITY_DETAILS faqat tizimga ruxsat — umumiy sahifani ochamiz
                Intent f = "notifications".equals(w) || "notifListener".equals(w) ? new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")
                         : ("app".equals(w) || "write".equals(w)) ? new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx().getPackageName()))
                         : new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
                try { start(f); call.resolve(ok().put("fallback", true)); } catch (Exception second) { start(new Intent(Settings.ACTION_SETTINGS)); call.resolve(ok().put("fallback", true)); }
            }
        } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void requestPerms(PluginCall call) {
        List<String> l = new ArrayList<>();
        JSArray a = call.getArray("list"); String[] all = { "contacts", "call", "sms", "callLog" };
        try { List<String> want = a != null ? a.toList() : null;
            for (String k : all) { if (want != null && !want.contains(k)) continue;
                switch (k) { case "contacts": l.add(Manifest.permission.READ_CONTACTS); break; case "call": l.add(Manifest.permission.CALL_PHONE); break;
                    case "sms": l.add(Manifest.permission.SEND_SMS); l.add(Manifest.permission.READ_SMS); break; case "callLog": l.add(Manifest.permission.READ_CALL_LOG); break; } }
        } catch (Exception ignored) {}
        if (getActivity() != null && !l.isEmpty()) ActivityCompat.requestPermissions(getActivity(), l.toArray(new String[0]), 7301);
        call.resolve(ok());
    }

    /* ---------- ekran (Accessibility) ---------- */
    @PluginMethod
    public void screen(PluginCall call) {
        JarvisAccessibility s = JarvisAccessibility.I;
        if (s == null) { call.resolve(err("no_access")); return; }
        try { call.resolve(JSObject.fromJSONObject(s.dump(call.getInt("max", 140)))); } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void act(PluginCall call) {
        final JarvisAccessibility s = JarvisAccessibility.I;
        if (s == null) { call.resolve(err("no_access")); return; }
        final String op = call.getString("op", "");
        final int idx = call.getInt("index", -1);
        final String text = call.getString("text", "");
        final boolean after = call.getBoolean("screen", true);
        new Thread(() -> {
            String r;
            try {
                switch (op) {
                    case "tap": r = idx >= 0 ? s.clickIndex(idx) : !TextUtils.isEmpty(text) ? s.clickText(text) : s.tap(call.getInt("x", 0), call.getInt("y", 0)); break;
                    case "type": r = s.setText(idx, text); break;
                    case "scroll_down": r = s.scroll(true); break;
                    case "scroll_up": r = s.scroll(false); break;
                    case "swipe": r = s.swipe(call.getInt("x1", 0), call.getInt("y1", 0), call.getInt("x2", 0), call.getInt("y2", 0), call.getInt("ms", 300)); break;
                    default: r = s.global(op);
                }
                SystemClock.sleep(call.getInt("wait", 900));
                JSObject o = new JSObject(); o.put("result", r);
                if (after) o.put("screen", JSObject.fromJSONObject(s.dump(140)));
                call.resolve(o);
            } catch (Exception e) { call.resolve(err(e.getMessage())); }
        }).start();
    }

    /* ---------- ilovalar ---------- */
    @PluginMethod
    public void apps(PluginCall call) {
        PackageManager pm = ctx().getPackageManager();
        Intent m = new Intent(Intent.ACTION_MAIN); m.addCategory(Intent.CATEGORY_LAUNCHER);
        JSArray a = new JSArray(); Set<String> seen = new HashSet<>();
        for (ResolveInfo ri : pm.queryIntentActivities(m, 0)) { String p = ri.activityInfo.packageName; if (!seen.add(p)) continue;
            JSObject o = new JSObject(); o.put("name", ri.loadLabel(pm).toString()); o.put("pkg", p); a.put(o); }
        JSObject r = new JSObject(); r.put("apps", a); call.resolve(r);
    }

    @PluginMethod
    public void view(PluginCall call) {
        try { Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("url", ""))); String p = call.getString("pkg", "");
            if (!p.isEmpty()) i.setPackage(p); start(i); call.resolve(ok()); }
        catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void launch(PluginCall call) {
        String pkg = call.getString("pkg", "");
        Intent i = ctx().getPackageManager().getLaunchIntentForPackage(pkg);
        if (i == null) { call.resolve(err("Ilova topilmadi: " + pkg)); return; }
        try { start(i); call.resolve(ok()); } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void share(PluginCall call) {
        try {
            String pkg = call.getString("pkg", null), text = call.getString("text", null), b64 = call.getString("b64", null);
            Intent i = new Intent(Intent.ACTION_SEND);
            if (b64 != null) {
                String name = call.getString("name", "fayl").replaceAll("[\\\\/:*?\"<>|]", "_");
                File dir = new File(ctx().getCacheDir(), "share"); dir.mkdirs(); File f = new File(dir, name);
                try (FileOutputStream os = new FileOutputStream(f)) { os.write(Base64.decode(b64, Base64.DEFAULT)); }
                Uri u = FileProvider.getUriForFile(ctx(), ctx().getPackageName() + ".fileprovider", f);
                i.setType(call.getString("mime", "application/octet-stream")); i.putExtra(Intent.EXTRA_STREAM, u); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                if (text != null) i.putExtra(Intent.EXTRA_TEXT, text);
            } else { i.setType("text/plain"); i.putExtra(Intent.EXTRA_TEXT, text == null ? "" : text); }
            if (pkg != null && !pkg.isEmpty()) { i.setPackage(pkg); start(i); } else start(Intent.createChooser(i, "Yuborish"));
            call.resolve(ok());
        } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    /* ---------- qurilma ---------- */
    @PluginMethod
    public void torch(PluginCall call) {
        try {
            CameraManager cm = (CameraManager) ctx().getSystemService(Context.CAMERA_SERVICE);
            Boolean want = call.getBoolean("on", null); boolean on = want != null ? want : !torchOn;
            for (String id : cm.getCameraIdList()) { Boolean f = cm.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                if (f != null && f) { cm.setTorchMode(id, on); torchOn = on; JSObject r = ok(); r.put("on", on); call.resolve(r); return; } }
            call.resolve(err("Chiroq (flesh) topilmadi"));
        } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void volume(PluginCall call) {
        try {
            AudioManager am = (AudioManager) ctx().getSystemService(Context.AUDIO_SERVICE);
            String st = call.getString("stream", "music");
            int s = "ring".equals(st) ? AudioManager.STREAM_RING : "alarm".equals(st) ? AudioManager.STREAM_ALARM : "call".equals(st) ? AudioManager.STREAM_VOICE_CALL : AudioManager.STREAM_MUSIC;
            int max = am.getStreamMaxVolume(s), cur = am.getStreamVolume(s);
            Integer lvl = call.getInt("level", null), delta = call.getInt("delta", null);
            if (lvl == null && delta == null) { JSObject r = ok(); r.put("level", Math.round(cur * 100f / max)); call.resolve(r); return; }
            int v = lvl != null ? Math.round(lvl / 100f * max) : cur + Math.round(delta / 100f * max);
            v = Math.max(0, Math.min(max, v)); am.setStreamVolume(s, v, call.getBoolean("quiet", false) ? 0 : AudioManager.FLAG_SHOW_UI);
            JSObject r = ok(); r.put("level", Math.round(v * 100f / max)); call.resolve(r);
        } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void ringer(PluginCall call) {
        try { AudioManager am = (AudioManager) ctx().getSystemService(Context.AUDIO_SERVICE); String m = call.getString("mode", "normal");
            am.setRingerMode("silent".equals(m) ? AudioManager.RINGER_MODE_SILENT : "vibrate".equals(m) ? AudioManager.RINGER_MODE_VIBRATE : AudioManager.RINGER_MODE_NORMAL); call.resolve(ok());
        } catch (Exception e) { call.resolve(err("Jim rejim uchun «Bezovta qilmaslik» ruxsati kerak: " + e.getMessage())); }
    }

    @PluginMethod
    public void media(PluginCall call) {
        try { AudioManager am = (AudioManager) ctx().getSystemService(Context.AUDIO_SERVICE); String c = call.getString("cmd", "toggle");
            int k = "next".equals(c) ? KeyEvent.KEYCODE_MEDIA_NEXT : "previous".equals(c) ? KeyEvent.KEYCODE_MEDIA_PREVIOUS : "play".equals(c) ? KeyEvent.KEYCODE_MEDIA_PLAY : "pause".equals(c) ? KeyEvent.KEYCODE_MEDIA_PAUSE : KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
            am.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, k)); am.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, k)); call.resolve(ok());
        } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void alarm(PluginCall call) {
        try { Intent i = new Intent(AlarmClock.ACTION_SET_ALARM); i.putExtra(AlarmClock.EXTRA_HOUR, call.getInt("hour", 7)); i.putExtra(AlarmClock.EXTRA_MINUTES, call.getInt("minute", 0));
            String m = call.getString("message", null); if (m != null) i.putExtra(AlarmClock.EXTRA_MESSAGE, m); i.putExtra(AlarmClock.EXTRA_SKIP_UI, true); start(i); call.resolve(ok());
        } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void timer(PluginCall call) {
        try { Intent i = new Intent(AlarmClock.ACTION_SET_TIMER); i.putExtra(AlarmClock.EXTRA_LENGTH, call.getInt("seconds", 60));
            String m = call.getString("message", null); if (m != null) i.putExtra(AlarmClock.EXTRA_MESSAGE, m); i.putExtra(AlarmClock.EXTRA_SKIP_UI, true); start(i); call.resolve(ok());
        } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void settings(PluginCall call) {
        String p = call.getString("page", "main"); String a;
        if ("appinfo".equals(p)) { try { start(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx().getPackageName()))); call.resolve(ok()); return; } catch (Exception e) { } }
        switch (p) { case "wifi": a = Settings.ACTION_WIFI_SETTINGS; break; case "bluetooth": a = Settings.ACTION_BLUETOOTH_SETTINGS; break; case "location": a = Settings.ACTION_LOCATION_SOURCE_SETTINGS; break;
            case "display": a = Settings.ACTION_DISPLAY_SETTINGS; break; case "sound": a = Settings.ACTION_SOUND_SETTINGS; break; case "battery": a = Intent.ACTION_POWER_USAGE_SUMMARY; break;
            case "data": a = Settings.ACTION_DATA_ROAMING_SETTINGS; break; case "apps": a = Settings.ACTION_APPLICATION_SETTINGS; break; case "airplane": a = Settings.ACTION_AIRPLANE_MODE_SETTINGS; break;
            case "hotspot": a = "android.settings.TETHER_SETTINGS"; break; case "nfc": a = Settings.ACTION_NFC_SETTINGS; break; default: a = Settings.ACTION_SETTINGS; }
        try { start(new Intent(a)); call.resolve(ok()); } catch (Exception e) { try { start(new Intent(Settings.ACTION_SETTINGS)); call.resolve(ok()); } catch (Exception x) { call.resolve(err(x.getMessage())); } }
    }

    @PluginMethod
    public void brightness(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 23 && !Settings.System.canWrite(ctx())) { call.resolve(err("no_write_settings")); return; }
        try { int l = Math.max(1, Math.min(255, Math.round(call.getInt("level", 50) / 100f * 255)));
            Settings.System.putInt(ctx().getContentResolver(), Settings.System.SCREEN_BRIGHTNESS_MODE, Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL);
            Settings.System.putInt(ctx().getContentResolver(), Settings.System.SCREEN_BRIGHTNESS, l); call.resolve(ok());
        } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    /* ---------- kontaktlar, qo'ng'iroq, SMS ---------- */
    @PluginMethod
    public void contacts(PluginCall call) {
        if (!has(Manifest.permission.READ_CONTACTS)) { call.resolve(err("no_perm_contacts")); return; }
        JSArray a = new JSArray(); Set<String> seen = new HashSet<>();
        try (Cursor c = ctx().getContentResolver().query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                new String[]{ ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, ContactsContract.CommonDataKinds.Phone.NUMBER }, null, null, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " ASC")) {
            while (c != null && c.moveToNext() && a.length() < 4000) { String n = c.getString(0), num = c.getString(1); if (n == null || num == null) continue;
                String k = n + "|" + num.replaceAll("[^\\d+]", ""); if (!seen.add(k)) continue; JSObject o = new JSObject(); o.put("name", n); o.put("num", num); a.put(o); }
        } catch (Exception e) { call.resolve(err(e.getMessage())); return; }
        JSObject r = new JSObject(); r.put("list", a); call.resolve(r);
    }

    @PluginMethod
    public void call(PluginCall call) {
        String n = call.getString("number", "").replaceAll("[^\\d+*#]", "");
        if (n.isEmpty()) { call.resolve(err("Raqam yo'q")); return; }
        try { boolean direct = has(Manifest.permission.CALL_PHONE);
            start(new Intent(direct ? Intent.ACTION_CALL : Intent.ACTION_DIAL, Uri.fromParts("tel", n, null)));
            JSObject r = ok(); r.put("direct", direct); call.resolve(r);
        } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void sms(PluginCall call) {
        String n = call.getString("number", "").replaceAll("[^\\d+]", ""), t = call.getString("text", "");
        if (n.isEmpty() || t.isEmpty()) { call.resolve(err("Raqam yoki matn yo'q")); return; }
        if (!has(Manifest.permission.SEND_SMS)) { try { Intent i = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + n)); i.putExtra("sms_body", t); start(i); JSObject r = ok(); r.put("opened", true); call.resolve(r); } catch (Exception e) { call.resolve(err(e.getMessage())); } return; }
        try { SmsManager sm = Build.VERSION.SDK_INT >= 31 ? ctx().getSystemService(SmsManager.class) : SmsManager.getDefault();
            ArrayList<String> parts = sm.divideMessage(t); sm.sendMultipartTextMessage(n, null, parts, null, null); JSObject r = ok(); r.put("sent", true); call.resolve(r);
        } catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    @PluginMethod
    public void smsInbox(PluginCall call) {
        if (!has(Manifest.permission.READ_SMS)) { call.resolve(err("no_perm_sms")); return; }
        JSArray a = new JSArray(); int lim = call.getInt("limit", 30);
        try (Cursor c = ctx().getContentResolver().query(Uri.parse("content://sms/inbox"), new String[]{ "address", "body", "date", "read" }, null, null, "date DESC")) {
            while (c != null && c.moveToNext() && a.length() < lim) { JSObject o = new JSObject(); o.put("from", c.getString(0)); String b = c.getString(1); o.put("text", b != null && b.length() > 500 ? b.substring(0, 500) : b); o.put("at", c.getLong(2)); o.put("read", c.getInt(3) == 1); a.put(o); }
        } catch (Exception e) { call.resolve(err(e.getMessage())); return; }
        JSObject r = new JSObject(); r.put("list", a); call.resolve(r);
    }

    @PluginMethod
    public void callLog(PluginCall call) {
        if (!has(Manifest.permission.READ_CALL_LOG)) { call.resolve(err("no_perm_calllog")); return; }
        JSArray a = new JSArray(); int lim = call.getInt("limit", 20);
        try (Cursor c = ctx().getContentResolver().query(CallLog.Calls.CONTENT_URI, new String[]{ CallLog.Calls.NUMBER, CallLog.Calls.CACHED_NAME, CallLog.Calls.TYPE, CallLog.Calls.DATE, CallLog.Calls.DURATION }, null, null, CallLog.Calls.DATE + " DESC")) {
            while (c != null && c.moveToNext() && a.length() < lim) { JSObject o = new JSObject(); o.put("num", c.getString(0)); o.put("name", c.getString(1)); int t = c.getInt(2);
                o.put("type", t == CallLog.Calls.MISSED_TYPE ? "o'tkazib yuborilgan" : t == CallLog.Calls.OUTGOING_TYPE ? "chiquvchi" : t == CallLog.Calls.REJECTED_TYPE ? "rad etilgan" : "kiruvchi");
                o.put("at", c.getLong(3)); o.put("sec", c.getLong(4)); a.put(o); }
        } catch (Exception e) { call.resolve(err(e.getMessage())); return; }
        JSObject r = new JSObject(); r.put("list", a); call.resolve(r);
    }

    /* ---------- ilovani oldinga chiqarish va bir martalik ovozli javob (ha/yo'q) ---------- */
    @PluginMethod
    public void front(PluginCall call) {
        try { Intent i = new Intent(ctx(), MainActivity.class).putExtra("jarvis_front", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            if (getActivity() instanceof MainActivity) getActivity().runOnUiThread(() -> ((MainActivity) getActivity()).overLock(true));
            try { PowerManager pm = (PowerManager) ctx().getSystemService(Context.POWER_SERVICE); @SuppressWarnings("deprecation") PowerManager.WakeLock w = pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP, "jarvis:front"); w.acquire(6000); } catch (Exception ignored) {}
            ctx().startActivity(i); call.resolve(ok()); }
        catch (Exception e) { call.resolve(err(e.getMessage())); }
    }

    private android.speech.SpeechRecognizer once;
    @PluginMethod
    public void listenOnce(PluginCall call) {
        if (!has(Manifest.permission.RECORD_AUDIO)) { call.resolve(err("no_mic")); return; }
        WakeService.hold(true);
        final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
        final boolean[] done = { false };
        final java.util.function.Consumer<String> fin = t -> h.post(() -> { if (done[0]) return; done[0] = true;
            try { if (once != null) { once.destroy(); once = null; } } catch (Exception ignored) {}
            WakeService.hold(false); JSObject r = new JSObject(); r.put("text", t == null ? "" : t); call.resolve(r); });
        h.postDelayed(() -> {
            try {
                once = android.speech.SpeechRecognizer.createSpeechRecognizer(ctx());
                Intent it = new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                it.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                it.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, call.getString("lang", "uz-UZ"));
                it.putExtra(android.speech.RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                once.setRecognitionListener(new android.speech.RecognitionListener() {
                    public void onReadyForSpeech(android.os.Bundle b) {} public void onBeginningOfSpeech() {} public void onRmsChanged(float v) {} public void onBufferReceived(byte[] b) {}
                    public void onEndOfSpeech() {} public void onPartialResults(android.os.Bundle b) {} public void onEvent(int t, android.os.Bundle b) {}
                    public void onError(int e) { fin.accept(""); }
                    public void onResults(android.os.Bundle b) { java.util.ArrayList<String> r = b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION); fin.accept(r != null && !r.isEmpty() ? r.get(0) : ""); }
                });
                once.startListening(it);
                h.postDelayed(() -> fin.accept(""), call.getInt("timeout", 9000));
            } catch (Exception e) { fin.accept(""); }
        }, 300);
    }

    /* ---------- xabarlar (bildirishnomalar) ---------- */
    @PluginMethod
    public void messages(PluginCall call) {
        JSObject r = new JSObject();
        rebind();
        try { r.put("json", JarvisNotifListener.list(ctx()).toString()); r.put("listener", notifOn());
            if (!notifOn()) r.put("acc", JarvisAccessibility.notifications().toString());
        } catch (Exception e) { r.put("error", e.getMessage()); }
        call.resolve(r);
    }

    @PluginMethod
    public void reply(PluginCall call) {
        String r = JarvisNotifListener.reply(ctx(), call.getString("key", ""), call.getString("text", ""));
        call.resolve("ok".equals(r) ? ok() : err(r));
    }
}
