package uz.murodjon.jarvis;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Path;
import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * JARVIS telefon boshqaruvi: ekrandagi elementlarni o'qiydi, bosadi, yozadi, suradi,
 * "orqaga", "uy", bildirishnomalar kabi tizim amallarini bajaradi.
 * Xavfsizlik: bank va to'lov ilovalari ichida hech narsa bosilmaydi va yozilmaydi.
 */
public class JarvisAccessibility extends AccessibilityService {
    public static volatile JarvisAccessibility I;
    private final List<AccessibilityNodeInfo> last = new ArrayList<>();
    private static final List<JSONObject> NOTIFS = new ArrayList<>();
    private static final Pattern BLOCK = Pattern.compile("(?i)(bank|payme|click|uzum|apelsin|paynet|humo|uzcard|anor|wallet|kapital|ipak|hamkor|agrobank|xalq|davr|ofb|trustbank|asaka|pay\\b|\\.pay|upay|oson|beepul|alif)");

    @Override public void onServiceConnected() { I = this; }
    @Override public boolean onUnbind(android.content.Intent intent) { I = null; return super.onUnbind(intent); }
    @Override public void onDestroy() { I = null; super.onDestroy(); }
    @Override public void onInterrupt() {}

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e == null) return;
        if (e.getEventType() == AccessibilityEvent.TYPE_NOTIFICATION_STATE_CHANGED) {
            try {
                CharSequence pkg = e.getPackageName();
                StringBuilder sb = new StringBuilder();
                for (CharSequence t : e.getText()) { if (t != null) { if (sb.length() > 0) sb.append(" · "); sb.append(t); } }
                if (sb.length() == 0 || pkg == null) return;
                JSONObject o = new JSONObject();
                o.put("app", label(pkg.toString())); o.put("pkg", pkg.toString()); o.put("text", sb.toString()); o.put("at", System.currentTimeMillis());
                synchronized (NOTIFS) { NOTIFS.add(o); while (NOTIFS.size() > 40) NOTIFS.remove(0); }
            } catch (Exception ignored) {}
        }
    }

    String label(String pkg) {
        try { return getPackageManager().getApplicationLabel(getPackageManager().getApplicationInfo(pkg, 0)).toString(); } catch (Exception x) { return pkg; }
    }

    public static JSONArray notifications() { synchronized (NOTIFS) { JSONArray a = new JSONArray(); for (JSONObject o : NOTIFS) a.put(o); return a; } }

    public String currentPkg() {
        AccessibilityNodeInfo r = getRootInActiveWindow();
        return r != null && r.getPackageName() != null ? r.getPackageName().toString() : "";
    }

    public boolean blocked() { return BLOCK.matcher(currentPkg()).find(); }

    /** Ekrandagi ko'rinadigan elementlar ro'yxati (raqamlangan). */
    public JSONObject dump(int max) {
        JSONObject res = new JSONObject();
        last.clear();
        JSONArray arr = new JSONArray();
        try {
            AccessibilityNodeInfo root = getRootInActiveWindow();
            String pkg = root != null && root.getPackageName() != null ? root.getPackageName().toString() : "";
            res.put("pkg", pkg); res.put("app", pkg.isEmpty() ? "" : label(pkg));
            res.put("blocked", BLOCK.matcher(pkg).find());
            if (root != null) walk(root, arr, max, 0);
            res.put("items", arr);
        } catch (Exception x) { try { res.put("error", x.getMessage()); } catch (Exception ignored) {} }
        return res;
    }

    private void walk(AccessibilityNodeInfo n, JSONArray arr, int max, int depth) throws Exception {
        if (n == null || arr.length() >= max || depth > 40) return;
        if (!n.isVisibleToUser()) { return; }
        CharSequence t = n.getText(), d = n.getContentDescription();
        String hint = Build.VERSION.SDK_INT >= 26 && n.getHintText() != null ? n.getHintText().toString() : "";
        String txt = t != null ? t.toString() : (d != null ? d.toString() : "");
        boolean act = n.isClickable() || n.isEditable() || n.isScrollable() || n.isCheckable() || n.isLongClickable();
        if ((txt.trim().length() > 0 || act || hint.length() > 0)) {
            Rect b = new Rect(); n.getBoundsInScreen(b);
            if (b.width() > 2 && b.height() > 2) {
                JSONObject o = new JSONObject();
                o.put("i", last.size());
                String cls = n.getClassName() != null ? n.getClassName().toString() : "";
                o.put("c", cls.substring(cls.lastIndexOf('.') + 1));
                if (txt.length() > 0) o.put("t", txt.length() > 90 ? txt.substring(0, 90) : txt);
                if (hint.length() > 0) o.put("h", hint);
                if (n.isClickable()) o.put("click", true);
                if (n.isEditable()) o.put("edit", true);
                if (n.isScrollable()) o.put("scroll", true);
                if (n.isCheckable()) o.put("on", n.isChecked());
                if (n.isFocused()) o.put("focus", true);
                o.put("x", b.centerX()); o.put("y", b.centerY());
                last.add(AccessibilityNodeInfo.obtain(n));
                arr.put(o);
            }
        }
        for (int k = 0; k < n.getChildCount(); k++) { AccessibilityNodeInfo c = n.getChild(k); if (c != null) walk(c, arr, max, depth + 1); }
    }

    private AccessibilityNodeInfo node(int i) { return i >= 0 && i < last.size() ? last.get(i) : null; }

    private static AccessibilityNodeInfo clickableOf(AccessibilityNodeInfo n) {
        AccessibilityNodeInfo p = n; int g = 0;
        while (p != null && !p.isClickable() && g++ < 8) p = p.getParent();
        return p != null ? p : n;
    }

    public String clickIndex(int i) {
        if (blocked()) return "XAVFSIZLIK: bank/to'lov ilovasida Jarvis bosmaydi";
        AccessibilityNodeInfo n = node(i); if (n == null) return "Bunday raqamli element yo'q — avval screen bilan ekranni qayta o'qing";
        n.refresh();
        AccessibilityNodeInfo c = clickableOf(n);
        if (c.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return "ok";
        Rect b = new Rect(); n.getBoundsInScreen(b); return tap(b.centerX(), b.centerY());
    }

    public String clickText(String q) {
        if (blocked()) return "XAVFSIZLIK: bank/to'lov ilovasida Jarvis bosmaydi";
        AccessibilityNodeInfo root = getRootInActiveWindow(); if (root == null) return "ekran o'qilmadi";
        List<AccessibilityNodeInfo> l = root.findAccessibilityNodeInfosByText(q);
        AccessibilityNodeInfo best = null;
        for (AccessibilityNodeInfo n : l) { if (!n.isVisibleToUser()) continue; CharSequence t = n.getText() != null ? n.getText() : n.getContentDescription();
            if (t != null && t.toString().trim().equalsIgnoreCase(q.trim())) { best = n; break; } if (best == null) best = n; }
        if (best == null) return "\"" + q + "\" ekranda topilmadi";
        AccessibilityNodeInfo c = clickableOf(best);
        if (c.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return "ok";
        Rect b = new Rect(); best.getBoundsInScreen(b); return tap(b.centerX(), b.centerY());
    }

    public String setText(int i, String text) {
        if (blocked()) return "XAVFSIZLIK: bank/to'lov ilovasida Jarvis yozmaydi";
        AccessibilityNodeInfo n = i >= 0 ? node(i) : null;
        if (n == null) { AccessibilityNodeInfo root = getRootInActiveWindow(); if (root != null) n = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT); }
        if (n == null) { // birinchi yozish maydoni
            for (AccessibilityNodeInfo x : last) if (x.isEditable()) { n = x; break; } }
        if (n == null) return "Yozish maydoni topilmadi";
        n.refresh();
        if (!n.isFocused()) n.performAction(AccessibilityNodeInfo.ACTION_CLICK);
        Bundle a = new Bundle(); a.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text);
        return n.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, a) ? "ok" : "Matn yozilmadi";
    }

    public String scroll(boolean forward) {
        if (blocked()) return "XAVFSIZLIK: bank/to'lov ilovasi";
        AccessibilityNodeInfo s = null; int best = 0;
        for (AccessibilityNodeInfo x : last) if (x.isScrollable()) { Rect b = new Rect(); x.getBoundsInScreen(b); int a = b.width() * b.height(); if (a > best) { best = a; s = x; } }
        if (s != null && s.performAction(forward ? AccessibilityNodeInfo.ACTION_SCROLL_FORWARD : AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD)) return "ok";
        android.util.DisplayMetrics dm = getResources().getDisplayMetrics();
        int x = dm.widthPixels / 2, y1 = (int) (dm.heightPixels * (forward ? .72 : .3)), y2 = (int) (dm.heightPixels * (forward ? .3 : .72));
        return swipe(x, y1, x, y2, 350);
    }

    public String tap(int x, int y) {
        if (Build.VERSION.SDK_INT < 24) return "Android 7 dan past";
        if (blocked()) return "XAVFSIZLIK: bank/to'lov ilovasi";
        Path p = new Path(); p.moveTo(x, y);
        GestureDescription g = new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(p, 0, 60)).build();
        return dispatchGesture(g, null, null) ? "ok" : "bosilmadi";
    }

    public String swipe(int x1, int y1, int x2, int y2, int ms) {
        if (Build.VERSION.SDK_INT < 24) return "Android 7 dan past";
        if (blocked()) return "XAVFSIZLIK: bank/to'lov ilovasi";
        Path p = new Path(); p.moveTo(x1, y1); p.lineTo(x2, y2);
        GestureDescription g = new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(p, 0, Math.max(80, ms))).build();
        return dispatchGesture(g, null, null) ? "ok" : "surilmadi";
    }

    public String global(String a) {
        int act;
        switch (a) {
            case "back": act = GLOBAL_ACTION_BACK; break;
            case "home": act = GLOBAL_ACTION_HOME; break;
            case "recents": act = GLOBAL_ACTION_RECENTS; break;
            case "notifications": act = GLOBAL_ACTION_NOTIFICATIONS; break;
            case "quick_settings": act = GLOBAL_ACTION_QUICK_SETTINGS; break;
            case "lock": if (Build.VERSION.SDK_INT >= 28) { act = GLOBAL_ACTION_LOCK_SCREEN; break; } return "Android 9 dan past";
            case "screenshot": if (Build.VERSION.SDK_INT >= 28) { act = GLOBAL_ACTION_TAKE_SCREENSHOT; break; } return "Android 9 dan past";
            default: return "noma'lum amal";
        }
        return performGlobalAction(act) ? "ok" : "bajarilmadi";
    }
}
