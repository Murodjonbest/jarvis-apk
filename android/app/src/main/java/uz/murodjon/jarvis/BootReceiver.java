package uz.murodjon.jarvis;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** Telefon qayta yoqilganda "Jarvis" tinglashni o'zi tiklaydi (agar yoqilgan bo'lsa). */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        if (!c.getSharedPreferences("jarvis", 0).getBoolean("wake", false)) return;
        if (Build.VERSION.SDK_INT >= 34) {
            // Android 14+: qayta yoqilgandan keyin mikrofon xizmatini o'zi boshlashga ruxsat yo'q — bitta bosish kifoya
            try {
                android.app.NotificationManager nm = (android.app.NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
                nm.createNotificationChannel(new android.app.NotificationChannel("jarvis_boot", "Jarvis ishga tushishi", android.app.NotificationManager.IMPORTANCE_DEFAULT));
                Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                android.app.PendingIntent pi = android.app.PendingIntent.getActivity(c, 9, open, android.app.PendingIntent.FLAG_IMMUTABLE | android.app.PendingIntent.FLAG_UPDATE_CURRENT);
                nm.notify(79, new android.app.Notification.Builder(c, "jarvis_boot").setSmallIcon(R.mipmap.ic_launcher)
                    .setContentTitle("JARVIS").setContentText("Telefon qayta yoqildi. \"Jarvis\" so'zini yoqish uchun shu yerga bir marta bosing.")
                    .setContentIntent(pi).setAutoCancel(true).build());
            } catch (Exception ignored) {}
            return;
        }
        try {
            Intent i = new Intent(c, WakeService.class);
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        } catch (Exception ignored) {}
    }
}
