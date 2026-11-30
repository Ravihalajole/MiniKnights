package com.miniknights.game;

import android.content.Context;
import android.net.wifi.WifiManager;
import android.os.SystemClock;
import android.util.Log;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetSocketAddress;
import java.net.SocketException;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Listens for the authoritative server's UDP room beacons (port 41234) and
 * exposes the fresh list to the Join screen. Browsers cannot do this, so the
 * JS wrapper only starts it inside the Android app.
 */
@CapacitorPlugin(name = "LanDiscovery")
public class LanDiscoveryPlugin extends Plugin {

    private static final String TAG = "MKDiscovery";
    private static final int PORT = 41234;
    private static final int VERSION = 1;
    private static final long TTL_MS = 7000L;
    private static final int MAX_PACKET = 8192;
    private static final String CODE_PATTERN = "[A-HJ-NP-Z2-9]{4}";

    private final Map<String, Room> rooms = new ConcurrentHashMap<>();
    private volatile boolean running = false;
    private volatile int generation = 0;
    private volatile DatagramSocket socket = null;
    private Thread receiver = null;
    private WifiManager.MulticastLock lock = null;

    @PluginMethod
    public void start(PluginCall call) {
        if (running) {
            call.resolve();
            return;
        }
        running = true;
        final int gen = ++generation;
        acquireLock();
        receiver = new Thread(() -> receiveLoop(gen), "mk-discovery");
        receiver.start();
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        running = false;
        generation++;
        closeSocket();
        releaseLock();
        rooms.clear();
        call.resolve();
    }

    @PluginMethod
    public void rooms(PluginCall call) {
        JSArray out = new JSArray();
        long now = SystemClock.elapsedRealtime();
        Iterator<Map.Entry<String, Room>> it = rooms.entrySet().iterator();
        while (it.hasNext()) {
            Room room = it.next().getValue();
            if (now - room.seenAt > TTL_MS) {
                it.remove();
                continue;
            }
            JSObject row = new JSObject();
            row.put("code", room.code);
            row.put("host", room.host);
            row.put("port", room.port);
            row.put("mode", room.mode);
            row.put("players", room.players);
            row.put("maxPlayers", room.maxPlayers);
            row.put("hostName", room.hostName);
            out.put(row);
        }
        JSObject ret = new JSObject();
        ret.put("rooms", out);
        call.resolve(ret);
    }

    @Override
    protected void handleOnDestroy() {
        running = false;
        generation++;
        closeSocket();
        releaseLock();
        rooms.clear();
        super.handleOnDestroy();
    }

    private void receiveLoop(int gen) {
        byte[] buffer = new byte[MAX_PACKET];
        while (running && gen == generation) {
            DatagramSocket s = null;
            try {
                s = new DatagramSocket(null);
                s.setReuseAddress(true);
                s.setBroadcast(true);
                s.setSoTimeout(1000);
                s.bind(new InetSocketAddress(PORT));
                socket = s;
                Log.i(TAG, "listening on udp:" + PORT);
                while (running && gen == generation) {
                    DatagramPacket packet = new DatagramPacket(buffer, buffer.length);
                    try {
                        s.receive(packet);
                    } catch (SocketTimeoutException timeout) {
                        continue;
                    }
                    handle(packet);
                }
            } catch (SocketException err) {
                if (running && gen == generation) {
                    Log.w(TAG, "listen failed, retrying", err);
                    sleep(1500);
                }
            } catch (IOException err) {
                if (running && gen == generation) {
                    Log.w(TAG, "receive failed, retrying", err);
                    sleep(1500);
                }
            } finally {
                if (socket == s) socket = null;
                close(s);
            }
        }
    }

    private void handle(DatagramPacket packet) {
        try {
            String text = new String(
                packet.getData(),
                packet.getOffset(),
                packet.getLength(),
                StandardCharsets.UTF_8
            );
            JSONObject obj = new JSONObject(text);
            if (!"mk-rooms".equals(obj.optString("t")) || obj.optInt("v") != VERSION) return;
            int port = obj.optInt("port", 0);
            if (port < 1 || port > 65535) return;
            JSONArray list = obj.optJSONArray("rooms");
            if (list == null) return;

            // Trust the packet source, not a host field, so a beacon cannot
            // redirect a player to a different machine.
            String host = packet.getAddress().getHostAddress();
            long now = SystemClock.elapsedRealtime();
            for (int i = 0; i < list.length() && i < 12; i++) {
                JSONObject row = list.optJSONObject(i);
                if (row == null) continue;
                String code = row.optString("code", "").trim().toUpperCase(Locale.ROOT);
                if (!code.matches(CODE_PATTERN)) continue;
                String mode = row.optString("mode", "");
                if (!"coop".equals(mode) && !"pvp".equals(mode)) continue;
                int max = row.optInt("maxPlayers", 0);
                if (max < 2 || max > 8) continue;
                int players = Math.max(0, Math.min(max, row.optInt("players", 0)));
                String name = row.optString("hostName", "").trim();
                if (name.length() > 12) name = name.substring(0, 12);
                rooms.put(
                    host + ":" + port + ":" + code,
                    new Room(code, host, port, mode, players, max, name, now)
                );
            }
        } catch (Exception err) {
            Log.d(TAG, "ignored malformed beacon", err);
        }
    }

    private void closeSocket() {
        DatagramSocket s = socket;
        socket = null;
        close(s);
    }

    private void close(DatagramSocket s) {
        if (s == null) return;
        try {
            s.close();
        } catch (Exception ignored) {}
    }

    private void acquireLock() {
        try {
            Context context = getContext().getApplicationContext();
            WifiManager wifi = (WifiManager) context.getSystemService(Context.WIFI_SERVICE);
            if (wifi == null) return;
            lock = wifi.createMulticastLock("mk-lan-discovery");
            lock.setReferenceCounted(false);
            lock.acquire();
        } catch (Exception err) {
            Log.w(TAG, "multicast lock unavailable", err);
        }
    }

    private void releaseLock() {
        if (lock == null) return;
        try {
            lock.release();
        } catch (Exception ignored) {}
        lock = null;
    }

    private void sleep(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ignored) {}
    }

    private static final class Room {

        final String code;
        final String host;
        final int port;
        final String mode;
        final int players;
        final int maxPlayers;
        final String hostName;
        final long seenAt;

        Room(String code, String host, int port, String mode, int players, int maxPlayers, String hostName, long seenAt) {
            this.code = code;
            this.host = host;
            this.port = port;
            this.mode = mode;
            this.players = players;
            this.maxPlayers = maxPlayers;
            this.hostName = hostName;
            this.seenAt = seenAt;
        }
    }
}
