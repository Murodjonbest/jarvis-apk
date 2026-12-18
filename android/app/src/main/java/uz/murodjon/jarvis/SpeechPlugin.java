package uz.murodjon.jarvis;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;

/**
 * Telefonning o'zidagi nutqni tanish (Google) — gapirayotganda so'zlar darhol chiqadi (partial),
 * gap tugashi bilan to'liq matn (final). Yozib olib internetga yuborish shart emas — tez va aniq.
 * Hodisalar: partial {text}, final {text}, state {state: listening|idle, reason}, level {rms}.
 */
@CapacitorPlugin(name = "Speech")
public class SpeechPlugin extends Plugin {
    private SpeechRecognizer rec;
    private final Handler main = new Handler(Looper.getMainLooper());
    private String lang = "uz-UZ";
    private boolean active = false;

    @PluginMethod
    public void available(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", SpeechRecognizer.isRecognitionAvailable(getContext()));
        r.put("mic", ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED);
        call.resolve(r);
    }

    @PluginMethod
    public void start(PluginCall call) {
        lang = call.getString("lang", "uz-UZ");
        final int silence = call.getInt("silenceMs", 1400);
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { call.reject("not_granted"); return; }
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) { call.reject("unavailable"); return; }
        main.post(() -> {
            try {
                destroy();
                WakeService.setBusy(true);
                rec = SpeechRecognizer.createSpeechRecognizer(getContext());
                rec.setRecognitionListener(new RecognitionListener() {
                    public void onReadyForSpeech(Bundle b) { state("listening", "ready"); }
                    public void onBeginningOfSpeech() { state("listening", "speech"); }
                    public void onRmsChanged(float v) { JSObject o = new JSObject(); o.put("rms", v); notifyListeners("level", o); }
                    public void onBufferReceived(byte[] b) {}
                    public void onEndOfSpeech() { state("processing", "end"); }
                    public void onError(int e) {
                        // 6 = jim (timeout), 7 = hech narsa tanilmadi — oddiy holat
                        JSObject o = new JSObject(); o.put("code", e); notifyListeners("error", o);
                        finish(e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? "silence" : "error_" + e);
                    }
                    public void onResults(Bundle b) {
                        String t = best(b); if (t != null && !t.isEmpty()) { JSObject o = new JSObject(); o.put("text", t); notifyListeners("final", o); }
                        finish("done");
                    }
                    public void onPartialResults(Bundle b) { String t = best(b); if (t != null) { JSObject o = new JSObject(); o.put("text", t); notifyListeners("partial", o); } }
                    public void onEvent(int t, Bundle b) {}
                });
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
                i.putExtra("android.speech.extra.EXTRA_ADDITIONAL_LANGUAGES", new String[] { "ru-RU", "en-US" });
                i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, silence);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, silence);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 1500);
                i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
                active = true;
                rec.startListening(i);
                call.resolve();
            } catch (Exception ex) { finish("error"); call.reject(ex.getMessage()); }
        });
    }

    @PluginMethod
    public void stop(PluginCall call) { main.post(() -> { try { if (rec != null) rec.stopListening(); } catch (Exception ignored) {} call.resolve(); }); }

    @PluginMethod
    public void cancel(PluginCall call) { main.post(() -> { finish("cancel"); call.resolve(); }); }

    private static String best(Bundle b) {
        ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return (l != null && !l.isEmpty()) ? l.get(0) : null;
    }
    private void state(String s, String reason) { JSObject o = new JSObject(); o.put("state", s); o.put("reason", reason); notifyListeners("state", o); }
    private void finish(String reason) { boolean was = active; active = false; destroy(); WakeService.setBusy(false); if (was) state("idle", reason); }
    private void destroy() { try { if (rec != null) { rec.cancel(); rec.destroy(); } } catch (Exception ignored) {} rec = null; }

    @Override
    protected void handleOnDestroy() { destroy(); }
}
