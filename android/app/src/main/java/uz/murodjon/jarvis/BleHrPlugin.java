package uz.murodjon.jarvis;

import android.Manifest;
import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanFilter;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Collections;
import java.util.UUID;

/** Soat/bilaguzukdan standart Bluetooth "Heart Rate" (0x180D) xizmati orqali jonli puls. */
@CapacitorPlugin(name = "BleHr")
@SuppressLint("MissingPermission")
public class BleHrPlugin extends Plugin {
    static final UUID HR_SVC = UUID.fromString("0000180d-0000-1000-8000-00805f9b34fb");
    static final UUID HR_CHR = UUID.fromString("00002a37-0000-1000-8000-00805f9b34fb");
    static final UUID BAT_SVC = UUID.fromString("0000180f-0000-1000-8000-00805f9b34fb");
    static final UUID BAT_CHR = UUID.fromString("00002a19-0000-1000-8000-00805f9b34fb");
    static final UUID CCC = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    private BluetoothGatt gatt; private ScanCallback scanCb; private final Handler h = new Handler(Looper.getMainLooper());

    private String[] perms() {
        return Build.VERSION.SDK_INT >= 31 ? new String[]{ Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT }
                : new String[]{ Manifest.permission.ACCESS_FINE_LOCATION };
    }
    private boolean hasPerms() { for (String p : perms()) if (ContextCompat.checkSelfPermission(getContext(), p) != PackageManager.PERMISSION_GRANTED) return false; return true; }
    private void ev(String type, JSObject o) { notifyListeners(type, o); }

    @PluginMethod
    public void start(PluginCall call) {
        if (!hasPerms()) { if (getActivity() != null) ActivityCompat.requestPermissions(getActivity(), perms(), 7401); call.resolve(new JSObject().put("error", "no_perm")); return; }
        BluetoothManager bm = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter ad = bm != null ? bm.getAdapter() : null;
        if (ad == null) { call.resolve(new JSObject().put("error", "Bluetooth yo'q")); return; }
        if (!ad.isEnabled()) { call.resolve(new JSObject().put("error", "bt_off")); return; }
        stopAll();
        BluetoothLeScanner sc = ad.getBluetoothLeScanner();
        if (sc == null) { call.resolve(new JSObject().put("error", "skaner yo'q")); return; }
        ScanFilter f = new ScanFilter.Builder().setServiceUuid(new ParcelUuid(HR_SVC)).build();
        ScanSettings ss = new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build();
        scanCb = new ScanCallback() {
            @Override public void onScanResult(int t, ScanResult r) {
                BluetoothDevice d = r.getDevice(); try { sc.stopScan(this); } catch (Exception ignored) {} scanCb = null;
                String n = d.getName() != null ? d.getName() : "soat";
                ev("state", new JSObject().put("state", "connecting").put("name", n));
                gatt = d.connectGatt(getContext(), false, cb);
            }
            @Override public void onScanFailed(int code) { ev("state", new JSObject().put("state", "error").put("error", "qidiruv xatosi " + code)); }
        };
        sc.startScan(Collections.singletonList(f), ss, scanCb);
        ev("state", new JSObject().put("state", "scanning"));
        h.postDelayed(() -> { if (scanCb != null) { try { sc.stopScan(scanCb); } catch (Exception ignored) {} scanCb = null; ev("state", new JSObject().put("state", "notfound")); } }, 20000);
        call.resolve(new JSObject().put("ok", true));
    }

    private final BluetoothGattCallback cb = new BluetoothGattCallback() {
        @Override public void onConnectionStateChange(BluetoothGatt g, int status, int st) {
            if (st == BluetoothProfile.STATE_CONNECTED) { ev("state", new JSObject().put("state", "connected").put("name", g.getDevice().getName())); g.discoverServices(); }
            else if (st == BluetoothProfile.STATE_DISCONNECTED) { ev("state", new JSObject().put("state", "disconnected")); try { g.close(); } catch (Exception ignored) {} if (gatt == g) gatt = null; }
        }
        @Override public void onServicesDiscovered(BluetoothGatt g, int status) {
            BluetoothGattService s = g.getService(HR_SVC); if (s == null) { ev("state", new JSObject().put("state", "error").put("error", "puls xizmati yo'q")); return; }
            BluetoothGattCharacteristic c = s.getCharacteristic(HR_CHR); if (c == null) return;
            g.setCharacteristicNotification(c, true);
            BluetoothGattDescriptor d = c.getDescriptor(CCC);
            if (d != null) { if (Build.VERSION.SDK_INT >= 33) g.writeDescriptor(d, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE); else { d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE); g.writeDescriptor(d); } }
        }
        @Override public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int status) {
            BluetoothGattService b = g.getService(BAT_SVC); if (b != null && b.getCharacteristic(BAT_CHR) != null) g.readCharacteristic(b.getCharacteristic(BAT_CHR));
        }
        @Override public void onCharacteristicRead(BluetoothGatt g, BluetoothGattCharacteristic c, byte[] v, int status) { bat(c, v); }
        @SuppressWarnings("deprecation") @Override public void onCharacteristicRead(BluetoothGatt g, BluetoothGattCharacteristic c, int status) { if (Build.VERSION.SDK_INT < 33) bat(c, c.getValue()); }
        @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c, byte[] v) { hr(c, v); }
        @SuppressWarnings("deprecation") @Override public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) { if (Build.VERSION.SDK_INT < 33) hr(c, c.getValue()); }
    };
    private void bat(BluetoothGattCharacteristic c, byte[] v) { if (BAT_CHR.equals(c.getUuid()) && v != null && v.length > 0) ev("battery", new JSObject().put("level", v[0] & 0xff)); }
    private void hr(BluetoothGattCharacteristic c, byte[] v) {
        if (!HR_CHR.equals(c.getUuid()) || v == null || v.length < 2) return;
        int flags = v[0] & 0xff; int bpm = (flags & 1) != 0 && v.length >= 3 ? ((v[1] & 0xff) | ((v[2] & 0xff) << 8)) : (v[1] & 0xff);
        ev("hr", new JSObject().put("bpm", bpm).put("at", System.currentTimeMillis()));
    }

    private void stopAll() {
        try { if (scanCb != null) { BluetoothManager bm = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE); bm.getAdapter().getBluetoothLeScanner().stopScan(scanCb); } } catch (Exception ignored) {}
        scanCb = null;
        try { if (gatt != null) { gatt.disconnect(); gatt.close(); } } catch (Exception ignored) {}
        gatt = null;
    }

    @PluginMethod
    public void stop(PluginCall call) { stopAll(); call.resolve(new JSObject().put("ok", true)); }
}
