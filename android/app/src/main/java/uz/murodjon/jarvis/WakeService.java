package uz.murodjon.jarvis;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;
import org.json.JSONObject;
import org.vosk.Model;
import org.vosk.Recognizer;
import org.vosk.android.RecognitionListener;
import org.vosk.android.SpeechService;
import org.vosk.android.StorageService;

/**
 * Ekran o'chiq yoki ilova yopiq bo'lsa ham "Jarvis" so'zini telefon ichida (internetsiz, Vosk) tinglaydi.
 * So'z eshitilganda Jarvis'ni ekranga chiqaradi va buyruqni tinglashni boshlaydi.
 */
public class WakeService extends Service implements RecognitionListener {
    static final String TAG = "JarvisWake";
    static final String CH = "jarvis_wake";
    static volatile boolean running = false;
    static volatile boolean appVisible = false;
    static volatile boolean busy = false;
    static volatile long busyAt = 0, heardAt = 0;
    static volatile String lastError = "";
    static volatile long lastHit = 0;
    static volatile String lastHeard = "";
    static volatile boolean ready = false;
    static WakeService self;

    private Model model;
    private SpeechService speech;
    private PowerManager.WakeLock cpu;

    @Override
    public void onCreate() {
        super.onCreate();
        self = this;
        running = true;
        startFg();
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        cpu = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "jarvis:wake");
        cpu.setReferenceCounted(false);
        cpu.acquire();
        main.postDelayed(watchdog, 20000);
        StorageService.unpack(this, "vosk-model", "model", m -> {
            model = m;
            startListening();
        }, e -> {
            lastError = "Model yuklanmadi: " + e.getMessage();
            Log.e(TAG, lastError);
        });
    }

    private void startFg() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel c = new NotificationChannel(CH, "Jarvis tinglash", NotificationManager.IMPORTANCE_LOW);
            c.setDescription("\"Jarvis\" so'zini kutish");
            c.setShowBadge(false);
            nm.createNotificationChannel(c);
            NotificationChannel c2 = new NotificationChannel(CH + "_hit", "Jarvis chaqirildi", NotificationManager.IMPORTANCE_HIGH);
            nm.createNotificationChannel(c2);
        }
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Intent stop = new Intent(this, WakeService.class).setAction("STOP");
        PendingIntent ps = PendingIntent.getService(this, 2, stop, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        b.setContentTitle("JARVIS tinglayapti")
            .setContentText("\"Jarvis\" deng — ekran o'chiq bo'lsa ham eshitaman")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setOngoing(true)
            .setContentIntent(pi)
            .addAction(new Notification.Action.Builder(null, "To'xtatish", ps).build());
        Notification n = b.build();
        try {
            if (Build.VERSION.SDK_INT >= 30) startForeground(77, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            else startForeground(77, n);
        } catch (Exception e) { lastError = "Fon xizmati ochilmadi (ilovani bir marta oching): " + e.getMessage(); Log.e(TAG, lastError); }
    }

    /** Har 20 soniyada: "band" holatida qotib qolgan bo'lsa — bo'shatamiz; tinglash to'xtagan bo'lsa — qayta yoqamiz. */
    private final Runnable watchdog = new Runnable() { @Override public void run() {
        try {
            long now = System.currentTimeMillis();
            if (busy && cmdRec == null && now - busyAt > 45000) { busy = false; Log.w(TAG, "busy qotib qolgan — bo'shatildi"); if (speech != null) speech.setPause(false); }
            if (!busy && model != null && speech == null) startListening();
            if (cpu != null && !cpu.isHeld()) cpu.acquire();
        } catch (Exception ignored) {}
        main.postDelayed(this, 20000);
    } };

    private long notAt = 0;
    /** Bildirishnomada holat: nima eshitildi — "Jarvis" ishlayotganini ko'rish uchun. */
    private void status(String line) {
        long now = System.currentTimeMillis(); if (now - notAt < 2500) return; notAt = now;
        try {
            Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pi = PendingIntent.getActivity(this, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Intent stop = new Intent(this, WakeService.class).setAction("STOP");
            PendingIntent ps = PendingIntent.getService(this, 2, stop, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
            b.setContentTitle("JARVIS tinglayapti").setContentText(line).setSmallIcon(R.mipmap.ic_launcher).setOngoing(true).setOnlyAlertOnce(true)
                .setContentIntent(pi).addAction(new Notification.Action.Builder(null, "To'xtatish", ps).build());
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(77, b.build());
        } catch (Exception ignored) {}
    }

    private void startListening() {
        try {
            if (speech != null) { speech.stop(); speech.shutdown(); }
            Recognizer rec = new Recognizer(model, 16000.0f, "[\"jarvis\", \"hey jarvis\", \"jervis\", \"[unk]\"]");
            speech = new SpeechService(rec, 16000.0f);
            speech.startListening(this);
            speech.setPause(busy);
            lastError = ""; ready = true;
        } catch (Exception e) {
            lastError = "Mikrofon ochilmadi: " + e.getMessage();
            Log.e(TAG, lastError);
        }
    }

    static void setAppVisible(boolean v) { appVisible = v; }

    /** Boshqa joyda mikrofon kerak (bir martalik tinglash): Vosk'ni butunlay bo'shatamiz yoki qayta yoqamiz. */
    static void hold(boolean h) {
        busy = h; WakeService s = self; if (s == null) return;
        s.main.post(() -> { try { if (h) { if (s.speech != null) { s.speech.stop(); s.speech.shutdown(); s.speech = null; } } else if (s.speech == null) s.startListening(); } catch (Exception ignored) {} });
    }

    /** Ilova o'zi mikrofonni ishlatayotganda (buyruq yozib olish) — vaqtincha to'xtaymiz. */
    static void setBusy(boolean b) {
        busy = b; busyAt = System.currentTimeMillis();
        WakeService s = self;
        if (s != null && s.speech != null) {
            try { s.speech.setPause(b); } catch (Exception ignored) {}
        } else if (s != null && !b && s.model != null) s.main.post(() -> { if (s.speech == null && !busy) s.startListening(); });
    }

    private void check(String json, String field) {
        try {
            String t = new JSONObject(json).optString(field, "").trim();
            if (!t.isEmpty() && !"partial".equals(field)) lastHeard = t + " (" + new java.text.SimpleDateFormat("HH:mm:ss").format(new java.util.Date()) + ")";
            // soxta ishga tushishni kamaytirish: oraliq natijada faqat aniq "jarvis", yakuniyda — tarkibida bo'lsa
            boolean j = "partial".equals(field) ? t.matches("^(hey )?(jarvis|jervis)( \\[unk\\])*$") || t.startsWith("jarvis ") || t.startsWith("jervis ") : (t.contains("jarvis") || t.contains("jervis"));
            if (!"partial".equals(field) && !t.isEmpty()) { heardAt = System.currentTimeMillis(); status(j ? "✓ «Jarvis» eshitildi — buyruqni ayting" : "«Jarvis» deng — eshitib turibman (" + new java.text.SimpleDateFormat("HH:mm").format(new java.util.Date()) + ")"); }
            if (j) hit();
        } catch (Exception ignored) {}
    }

    private void hit() {
        long now = System.currentTimeMillis();
        if (now - lastHit < 4000 || busy) return;
        lastHit = now;
        if (appVisible && WakePlugin.instance != null) { WakePlugin.instance.fireWake(); return; }
        // ilova ko'rinmayapti: buyruqni shu yerning o'zida tinglaymiz (ilovani ochmasdan)
        if (android.speech.SpeechRecognizer.isRecognitionAvailable(this)) { listenCommand(); return; }
        openApp(null);
    }

    private android.speech.SpeechRecognizer cmdRec;
    private final android.os.Handler main = new android.os.Handler(android.os.Looper.getMainLooper());
    private void beep(int tone) { try { android.media.ToneGenerator tg = new android.media.ToneGenerator(android.media.AudioManager.STREAM_MUSIC, 85); tg.startTone(tone, 160); main.postDelayed(tg::release, 400); } catch (Exception ignored) {} }

    /** "Jarvis" dan keyin aytilgan buyruqni Android nutqni tanish orqali yozib olamiz. */
    private void listenCommand() {
        busy = true;
        try { if (speech != null) { speech.stop(); speech.shutdown(); speech = null; } } catch (Exception ignored) {}
        beep(android.media.ToneGenerator.TONE_PROP_BEEP2);
        main.postDelayed(() -> {
            try {
                if (cmdRec != null) { try { cmdRec.destroy(); } catch (Exception ignored) {} }
                cmdRec = android.speech.SpeechRecognizer.createSpeechRecognizer(this);
                Intent it = new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                it.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                it.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, "uz-UZ");
                it.putExtra(android.speech.RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                it.putExtra(android.speech.RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1600L);
                it.putExtra(android.speech.RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1400L);
                cmdRec.setRecognitionListener(new android.speech.RecognitionListener() {
                    @Override public void onReadyForSpeech(android.os.Bundle b) {}
                    @Override public void onBeginningOfSpeech() {}
                    @Override public void onRmsChanged(float v) {}
                    @Override public void onBufferReceived(byte[] b) {}
                    @Override public void onEndOfSpeech() {}
                    @Override public void onPartialResults(android.os.Bundle b) {}
                    @Override public void onEvent(int t, android.os.Bundle b) {}
                    @Override public void onError(int e) {
                        Log.w(TAG, "cmd err " + e);
                        if (e == android.speech.SpeechRecognizer.ERROR_NO_MATCH || e == android.speech.SpeechRecognizer.ERROR_SPEECH_TIMEOUT) finishCmd(null);
                        else main.post(() -> { try { if (cmdRec != null) { cmdRec.destroy(); cmdRec = null; } } catch (Exception ignored) {} busy = false; openApp(null); main.postDelayed(() -> { if (speech == null && !busy) startListening(); }, 25000); });
                    }
                    @Override public void onResults(android.os.Bundle b) {
                        java.util.ArrayList<String> r = b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION);
                        finishCmd(r != null && !r.isEmpty() ? r.get(0) : null);
                    }
                });
                cmdRec.startListening(it);
                main.postDelayed(() -> { if (cmdRec != null && busy) { try { cmdRec.stopListening(); } catch (Exception ignored) {} } }, 12000);
                main.postDelayed(() -> { if (cmdRec != null && busy) finishCmd(null); }, 16000);
            } catch (Exception e) { Log.e(TAG, "cmd: " + e.getMessage()); finishCmd(null); }
        }, 250);
    }

    private void finishCmd(String text) {
        main.post(() -> {
            try { if (cmdRec != null) { cmdRec.destroy(); cmdRec = null; } } catch (Exception ignored) {}
            busy = false;
            String t = text == null ? "" : text.trim().replaceFirst("(?i)^(hey\\s+)?(jarvis|джарвис|жарвис)[\\s,.!]*", "");
            if (t.length() < 2) { beep(android.media.ToneGenerator.TONE_PROP_NACK); startListening(); return; }
            lastHeard = "buyruq: " + t;
            WakePlugin w = WakePlugin.instance;
            android.app.KeyguardManager km = (android.app.KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            boolean locked = km != null && km.isKeyguardLocked();
            android.os.PowerManager pm = (android.os.PowerManager) getSystemService(POWER_SERVICE);
            boolean screenOff = pm != null && !pm.isInteractive();
            // qulf/ekran o'chiq: Jarvis qulf ustida ochiladi (javob va tasdiq ko'rinsin); aks holda fonda bajaradi
            if (w != null && w.alive() && !locked && !screenOff) { w.fireCommand(t); beep(android.media.ToneGenerator.TONE_PROP_ACK); }
            else openApp(t);
            startListening();
        });
    }

    /** Ilovani oldinga chiqarish (buyruq bo'lsa — birga yuboriladi). */
    private void openApp(String cmd) {
        try { if (speech != null) speech.setPause(true); } catch (Exception ignored) {}
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        @SuppressWarnings("deprecation")
        PowerManager.WakeLock screen = pm.newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP, "jarvis:screen");
        screen.acquire(8000);
        Intent i = new Intent(this, MainActivity.class).putExtra("jarvis_wake", true);
        if (cmd != null) i.putExtra("jarvis_cmd", cmd);
        i
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        try { startActivity(i); } catch (Exception e) { Log.e(TAG, "activity: " + e.getMessage()); }
        // zaxira: to'liq ekranli bildirishnoma (fon cheklovi bo'lsa)
        try {
            PendingIntent pi = PendingIntent.getActivity(this, 3, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH + "_hit") : new Notification.Builder(this);
            b.setContentTitle("JARVIS").setContentText("Eshitaman, ser…").setSmallIcon(R.mipmap.ic_launcher)
                .setCategory(Notification.CATEGORY_CALL).setAutoCancel(true)
                .setFullScreenIntent(pi, true).setContentIntent(pi);
            if (Build.VERSION.SDK_INT >= 26) b.setTimeoutAfter(6000);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(78, b.build());
        } catch (Exception ignored) {}
    }

    @Override public void onPartialResult(String h) { check(h, "partial"); }
    @Override public void onResult(String h) { check(h, "text"); }
    @Override public void onFinalResult(String h) { check(h, "text"); }
    @Override public void onError(Exception e) { lastError = e.getMessage(); startListening(); }
    @Override public void onTimeout() { startListening(); }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "STOP".equals(intent.getAction())) {
            getSharedPreferences("jarvis", MODE_PRIVATE).edit().putBoolean("wake", false).apply();
            stopSelf();
            return START_NOT_STICKY;
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        running = false; ready = false; main.removeCallbacksAndMessages(null);
        self = null;
        try { if (speech != null) { speech.stop(); speech.shutdown(); } } catch (Exception ignored) {}
        try { if (cpu != null && cpu.isHeld()) cpu.release(); } catch (Exception ignored) {}
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent i) { return null; }
}
