package com.miniknights.game;

import android.content.Context;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.util.Log;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Keeps the Wi-Fi radio in high-performance mode while a LAN match is running.
 * Android's default Wi-Fi power save batches packets and can add 100+ ms of
 * latency even on a local network; games hold this lock to keep the radio hot.
 */
@CapacitorPlugin(name = "NetPerf")
public class NetPerfPlugin extends Plugin {

    private static final String TAG = "MKNetPerf";
    private WifiManager.WifiLock lock = null;

    @PluginMethod
    public void setHighPerf(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        if (on) acquire();
        else release();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        release();
        super.handleOnDestroy();
    }

    private void acquire() {
        if (lock != null) return;
        try {
            Context context = getContext().getApplicationContext();
            WifiManager wifi = (WifiManager) context.getSystemService(Context.WIFI_SERVICE);
            if (wifi == null) return;
            int mode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
            lock = wifi.createWifiLock(mode, "mk-net-high-perf");
            lock.setReferenceCounted(false);
            lock.acquire();
            Log.d(TAG, "high-performance Wi-Fi lock acquired");
        } catch (Exception err) {
            Log.w(TAG, "Wi-Fi lock unavailable", err);
            lock = null;
        }
    }

    private void release() {
        WifiManager.WifiLock held = lock;
        lock = null;
        if (held == null) return;
        try {
            if (held.isHeld()) held.release();
        } catch (Exception ignored) {}
    }
}
