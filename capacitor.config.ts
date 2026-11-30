import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Android wrapper around the built web client. The game talks to the Node
 * server over the LAN, so the WebView must allow cleartext HTTP/WS traffic.
 */
const config: CapacitorConfig = {
  appId: 'com.miniknights.game',
  appName: 'MiniKnights',
  webDir: 'client/dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#0b0e14',
  },
  server: {
    // http origin so ws://<lan-ip>:8080 is not blocked as mixed content.
    androidScheme: 'http',
  },
  plugins: {
    // The embedded Node server boots only when the player hosts on the phone.
    Nodejs: {
      startMode: 'manual',
    },
  },
};

export default config;
