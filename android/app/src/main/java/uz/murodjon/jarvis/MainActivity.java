package uz.murodjon.jarvis;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LoopbackPlugin.class);
        registerPlugin(WakePlugin.class);
        registerPlugin(SpeechPlugin.class);
        registerPlugin(PhonePlugin.class);
        registerPlugin(UzTtsPlugin.class);
        registerPlugin(JarvisHealthPlugin.class);
        registerPlugin(BleHrPlugin.class);
        registerPlugin(FilesPlugin.class);
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (bridge != null && bridge.getWebView() != null) bridge.getWebView().getSettings().setMediaPlaybackRequiresUserGesture(false);
        // tizim panellari orqasi ham Jarvis foni rangida, belgilar oq
        getWindow().getDecorView().setBackgroundColor(0xFF03080F);
        new androidx.core.view.WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(false);
        new androidx.core.view.WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView()).setAppearanceLightNavigationBars(false);
        fitKeyboard();
        handleWake(getIntent(), 2500);
    }

    /* Android 15 (targetSdk 35) da oyna klaviatura ochilganda o'zi kichraymaydi —
       WebView pastini klaviatura balandligicha ko'taramiz, yozish maydoni doim ko'rinsin. */
    private void fitKeyboard() {
        if (bridge == null || bridge.getWebView() == null) return;
        final View wv = bridge.getWebView();
        ViewCompat.setOnApplyWindowInsetsListener(wv, (v, insets) -> {
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            // holat qatori (soat, belgilar) va pastki imo-ishora chizig'i ostiga kontent chiqmasin
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            ViewGroup.LayoutParams lp = v.getLayoutParams();
            if (lp instanceof ViewGroup.MarginLayoutParams) {
                ViewGroup.MarginLayoutParams mp = (ViewGroup.MarginLayoutParams) lp;
                int b = Math.max(insets.isVisible(WindowInsetsCompat.Type.ime()) ? ime.bottom : 0, bars.bottom);
                if (mp.bottomMargin != b || mp.topMargin != bars.top || mp.leftMargin != bars.left || mp.rightMargin != bars.right) {
                    mp.bottomMargin = b; mp.topMargin = bars.top; mp.leftMargin = bars.left; mp.rightMargin = bars.right; v.setLayoutParams(mp); }
            }
            return insets;
        });
        ViewCompat.requestApplyInsets(wv);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleWake(intent, 400);
    }

    /** "Jarvis" chaqirganda yoki tasdiq kerak bo'lganda — qulflangan ekran ustida ham ko'rinamiz (qulfni ochmasdan). */
    void overLock(boolean on) {
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(on); setTurnScreenOn(on); }
        else if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
    }

    @Override
    public void onStop() {
        super.onStop();
        overLock(false); // foydalanuvchi chiqib ketsa — keyingi safar oddiy rejim (xavfsizlik)
    }

    private void handleWake(Intent i, long delay) {
        if (i != null && i.getBooleanExtra("jarvis_front", false)) { i.removeExtra("jarvis_front"); overLock(true); }
        if (i == null || !i.getBooleanExtra("jarvis_wake", false)) return;
        i.removeExtra("jarvis_wake");
        // qulflangan ekran ustida ham ochilsin
        overLock(true);
        String cmd = i.getStringExtra("jarvis_cmd"); i.removeExtra("jarvis_cmd");
        if (cmd != null && !cmd.isEmpty() && WakePlugin.instance != null) { WakePlugin.instance.fireCommand(cmd); return; }
        if (bridge != null && bridge.getWebView() != null)
            bridge.getWebView().postDelayed(() -> bridge.getWebView().evaluateJavascript("window.onNativeWake&&window.onNativeWake()", null), delay);
    }

    @Override
    public void onResume() {
        super.onResume();
        WakeService.setAppVisible(true);
    }

    @Override
    public void onPause() {
        WakeService.setAppVisible(false);
        super.onPause();
    }
}
