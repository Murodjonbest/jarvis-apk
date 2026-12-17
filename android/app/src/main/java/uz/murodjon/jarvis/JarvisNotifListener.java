package uz.murodjon.jarvis;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.RemoteInput;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.Parcelable;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Bildirishnomalarni o'qish: Telegram, Instagram, WhatsApp, SMS va boshqalarda kim nima yozgani.
 * Javob berish: bildirishnomadagi "Javob berish" (RemoteInput) orqali — ilovani ochmasdan.
 */
public class JarvisNotifListener extends NotificationListenerService {
    public static volatile JarvisNotifListener I;
    private static final Map<String, Notification.Action> REPLY = new HashMap<>();
    private static final String PREF = "jarvis_notifs";

    @Override public void onListenerConnected() { I = this; try { for (StatusBarNotification s : getActiveNotifications()) add(s); } catch (Exception ignored) {} }
    @Override public void onListenerDisconnected() { I = null; }
    @Override public void onNotificationPosted(StatusBarNotification sbn) { add(sbn); }

    private String label(String pkg) {
        try { return getPackageManager().getApplicationLabel(getPackageManager().getApplicationInfo(pkg, 0)).toString(); } catch (Exception x) { return pkg; }
    }

    private void add(StatusBarNotification sbn) {
        try {
            if (sbn == null || sbn.getPackageName().equals(getPackageName())) return;
            Notification n = sbn.getNotification(); if (n == null) return;
            if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
            if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0) return;
            Bundle ex = n.extras; if (ex == null) return;
            CharSequence title = ex.getCharSequence(Notification.EXTRA_TITLE);
            CharSequence conv = ex.getCharSequence("android.conversationTitle");
            CharSequence text = ex.getCharSequence(Notification.EXTRA_TEXT);
            CharSequence big = ex.getCharSequence(Notification.EXTRA_BIG_TEXT);
            StringBuilder msgs = new StringBuilder();
            Parcelable[] ms = ex.getParcelableArray("android.messages");
            if (ms != null) {
                int from = Math.max(0, ms.length - 6);
                for (int i = from; i < ms.length; i++) { if (ms[i] instanceof Bundle) { Bundle b = (Bundle) ms[i];
                    CharSequence s = b.getCharSequence("sender"), t = b.getCharSequence("text"); if (t == null) continue;
                    if (msgs.length() > 0) msgs.append("\n"); if (s != null) msgs.append(s).append(": "); msgs.append(t); } }
            }
            String body = msgs.length() > 0 ? msgs.toString() : big != null ? big.toString() : text != null ? text.toString() : "";
            if (body.trim().isEmpty() && title == null) return;
            Notification.Action reply = null;
            if (n.actions != null) for (Notification.Action a : n.actions) { RemoteInput[] ri = a.getRemoteInputs(); if (ri != null && ri.length > 0) { reply = a; break; } }
            String key = sbn.getKey();
            if (reply != null) synchronized (REPLY) { REPLY.put(key, reply); if (REPLY.size() > 80) REPLY.remove(REPLY.keySet().iterator().next()); }
            JSONObject o = new JSONObject();
            o.put("key", key); o.put("pkg", sbn.getPackageName()); o.put("app", label(sbn.getPackageName()));
            o.put("from", title != null ? title.toString() : ""); if (conv != null) o.put("chat", conv.toString());
            o.put("text", body.length() > 700 ? body.substring(0, 700) : body); o.put("at", sbn.getPostTime()); o.put("canReply", reply != null);
            save(o);
        } catch (Exception ignored) {}
    }

    private void save(JSONObject o) {
        try {
            SharedPreferences p = getSharedPreferences(PREF, Context.MODE_PRIVATE);
            JSONArray a = new JSONArray(p.getString("list", "[]")), out = new JSONArray();
            for (int i = 0; i < a.length(); i++) { JSONObject x = a.getJSONObject(i);
                // bir xil suhbatning eski holatini yangisi bilan almashtiramiz
                if (x.optString("key").equals(o.optString("key")) && x.optString("text").equals(o.optString("text"))) continue;
                out.put(x); }
            out.put(o);
            JSONArray trim = new JSONArray(); for (int i = Math.max(0, out.length() - 120); i < out.length(); i++) trim.put(out.get(i));
            p.edit().putString("list", trim.toString()).apply();
        } catch (Exception ignored) {}
    }

    public static JSONArray list(Context c) {
        try { return new JSONArray(c.getSharedPreferences(PREF, Context.MODE_PRIVATE).getString("list", "[]")); } catch (Exception e) { return new JSONArray(); }
    }

    public static String reply(Context c, String key, String text) {
        Notification.Action a; synchronized (REPLY) { a = REPLY.get(key); }
        if (a == null) return "Bu xabarga bildirishnoma orqali javob berib bo'lmaydi (bildirishnoma yopilgan yoki ilova ruxsat bermaydi)";
        try {
            RemoteInput[] ri = a.getRemoteInputs(); Intent in = new Intent(); Bundle b = new Bundle();
            for (RemoteInput r : ri) b.putCharSequence(r.getResultKey(), text);
            RemoteInput.addResultsToIntent(ri, in, b);
            PendingIntent pi = a.actionIntent; pi.send(c, 0, in);
            return "ok";
        } catch (Exception e) { return "Yuborilmadi: " + e.getMessage(); }
    }
}
