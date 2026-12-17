import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'at.disasterstocks.app',
  appName: 'Disaster Stocks',
  webDir: 'dist',
  android: {
    // Erlaubt Verbindungen zum Heimserver per http:// (z. B. http://192.168.1.10:8080)
    allowMixedContent: true,
  },
  plugins: {
    // Native HTTP: Anfragen an den unraid-Server laufen ohne CORS-/Mixed-Content-Probleme
    CapacitorHttp: { enabled: true },
  },
};

export default config;
