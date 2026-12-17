package uz.murodjon.jarvis;

import android.content.Intent;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.StatFs;
import android.provider.Settings;
import android.system.Os;
import android.system.StructStat;
import android.webkit.MimeTypeMap;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** Telefondagi hujjatlar: ro'yxat, hajm, oxirgi ishlatilgan vaqt, tasdiq bilan o'chirish, xotira holati. */
@CapacitorPlugin(name = "Files")
public class FilesPlugin extends Plugin {
    private static final Set<String> DOC = new HashSet<>(java.util.Arrays.asList("pdf","doc","docx","xls","xlsx","xlsm","ppt","pptx","txt","rtf","odt","ods","odp","csv","zip","rar","7z","apk","dwg","dxf","djvu","epub","xml","json","html","htm","md"));
    private static final Set<String> IMG = new HashSet<>(java.util.Arrays.asList("jpg","jpeg","png","webp","heic","gif","bmp"));
    private static final Set<String> VID = new HashSet<>(java.util.Arrays.asList("mp4","mkv","mov","3gp","avi","webm"));
    private static final Set<String> AUD = new HashSet<>(java.util.Arrays.asList("mp3","m4a","ogg","opus","wav","aac","amr","flac"));

    private File root() { return Environment.getExternalStorageDirectory(); }
    private boolean allAccess() { return Build.VERSION.SDK_INT < 30 || Environment.isExternalStorageManager(); }
    private static String ext(String n) { int i = n.lastIndexOf('.'); return i < 0 ? "" : n.substring(i + 1).toLowerCase(Locale.ROOT); }
    private static String kind(String e) { return DOC.contains(e) ? "doc" : IMG.contains(e) ? "img" : VID.contains(e) ? "vid" : AUD.contains(e) ? "aud" : "other"; }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject(); r.put("allFiles", allAccess());
        try { StatFs s = new StatFs(root().getPath()); r.put("total", s.getTotalBytes()); r.put("free", s.getAvailableBytes()); } catch (Exception ignored) {}
        call.resolve(r);
    }

    @PluginMethod
    public void requestAll(PluginCall call) {
        try {
            Intent i;
            if (Build.VERSION.SDK_INT >= 30) { i = new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:" + getContext().getPackageName())); }
            else i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); call.resolve(new JSObject().put("ok", true));
        } catch (Exception e) {
            try { Intent i = new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(i); call.resolve(new JSObject().put("ok", true)); }
            catch (Exception x) { call.resolve(new JSObject().put("error", x.getMessage())); }
        }
    }

    /** kinds: "doc,img,vid,aud,other" — qaysi turlar. */
    @PluginMethod
    public void scan(PluginCall call) {
        if (!allAccess()) { call.resolve(new JSObject().put("error", "no_access")); return; }
        final String kinds = call.getString("kinds", "doc");
        final int max = call.getInt("max", 4000);
        new Thread(() -> {
            List<File> out = new ArrayList<>(); Map<String, long[]> byKind = new HashMap<>();
            walk(root(), out, kinds, 0, max, byKind);
            JSArray a = new JSArray();
            for (File f : out) {
                JSObject o = new JSObject(); String e = ext(f.getName());
                o.put("path", f.getAbsolutePath()); o.put("name", f.getName()); o.put("size", f.length()); o.put("mod", f.lastModified()); o.put("kind", kind(e)); o.put("ext", e);
                try { StructStat st = Os.stat(f.getAbsolutePath()); long at = st.st_atime * 1000L; if (at > f.lastModified()) o.put("acc", at); } catch (Exception ignored) {}
                String rel = f.getParent() != null ? f.getParent().replace(root().getAbsolutePath(), "") : ""; o.put("dir", rel.isEmpty() ? "/" : rel);
                a.put(o);
            }
            JSObject r = new JSObject(); r.put("files", a); r.put("truncated", out.size() >= max);
            JSObject k = new JSObject(); for (Map.Entry<String, long[]> en : byKind.entrySet()) k.put(en.getKey(), new JSObject().put("n", en.getValue()[0]).put("bytes", en.getValue()[1])); r.put("byKind", k);
            try { StatFs s = new StatFs(root().getPath()); r.put("total", s.getTotalBytes()); r.put("free", s.getAvailableBytes()); } catch (Exception ignored) {}
            call.resolve(r);
        }).start();
    }

    private void walk(File d, List<File> out, String kinds, int depth, int max, Map<String, long[]> byKind) {
        if (d == null || depth > 9 || out.size() >= max) return;
        String p = d.getAbsolutePath();
        if (p.contains("/Android/data") || p.contains("/Android/obb") || d.getName().startsWith(".")) return;
        File[] l = d.listFiles(); if (l == null) return;
        for (File f : l) {
            if (out.size() >= max) return;
            if (f.isDirectory()) { walk(f, out, kinds, depth + 1, max, byKind); continue; }
            if (f.getName().startsWith(".")) continue;
            String k = kind(ext(f.getName()));
            long[] s = byKind.get(k); if (s == null) { s = new long[2]; byKind.put(k, s); } s[0]++; s[1] += f.length();
            if (kinds.contains(k)) out.add(f);
        }
    }

    @PluginMethod
    public void delete(PluginCall call) {
        if (!allAccess()) { call.resolve(new JSObject().put("error", "no_access")); return; }
        JSArray a = call.getArray("paths"); int n = 0; long freed = 0; JSArray failed = new JSArray(); List<String> done = new ArrayList<>();
        String rootP = root().getAbsolutePath() + "/";
        try {
            for (Object o : a.toList()) { String p = String.valueOf(o); File f = new File(p);
                if (!p.startsWith(rootP) || p.contains("..") || !f.isFile()) { failed.put(p); continue; }
                long sz = f.length(); if (f.delete()) { n++; freed += sz; done.add(p); } else failed.put(p); }
        } catch (Exception e) { call.resolve(new JSObject().put("error", e.getMessage())); return; }
        if (!done.isEmpty()) try { MediaScannerConnection.scanFile(getContext(), done.toArray(new String[0]), null, null); } catch (Exception ignored) {}
        call.resolve(new JSObject().put("deleted", n).put("freed", freed).put("failed", failed));
    }

    @PluginMethod
    public void open(PluginCall call) {
        try { File f = new File(call.getString("path", ""));
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            String mt = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext(f.getName())); if (mt == null) mt = "*/*";
            Intent i = new Intent(Intent.ACTION_VIEW); i.setDataAndType(u, mt); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(Intent.createChooser(i, "Ochish").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); call.resolve(new JSObject().put("ok", true));
        } catch (Exception e) { call.resolve(new JSObject().put("error", e.getMessage())); }
    }
}
