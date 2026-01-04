import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.xecute.fit',
  appName: 'XECUTE',
  webDir: 'public',

  // Load from hosted URL (production mode)
  // This makes the native app load the live site
  server: {
    url: 'https://xecute.fit',
    cleartext: false,
  },

  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#000000',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#000000',
    },
    Camera: {
      presentationStyle: 'fullScreen',
    },
  },

  // iOS specific configuration
  ios: {
    contentInset: 'automatic',
    scheme: 'xecute',
    backgroundColor: '#000000',
    preferredContentMode: 'mobile',
  },

  // Android specific configuration
  android: {
    backgroundColor: '#000000',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false, // Set to true for debugging
  },
};

export default config;
