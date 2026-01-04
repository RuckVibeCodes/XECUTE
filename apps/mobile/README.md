# XECUTE Mobile App

Native iOS and Android shells for the XECUTE web app using Capacitor.

## Overview

This project wraps the hosted XECUTE web app (https://xecute.fit) in native iOS and Android shells, providing:
- Native app store distribution
- Native camera access for Proof Mode
- System browser for external links
- Native splash screen and status bar

## Prerequisites

### For iOS
- macOS with Xcode 15+
- iOS Simulator or physical device
- Apple Developer account (for App Store distribution)

### For Android
- Android Studio
- Android SDK 33+
- Android Emulator or physical device

## Setup

1. Install dependencies:
   ```bash
   cd apps/mobile
   npm install
   ```

2. Initialize platforms (first time only):
   ```bash
   npx cap add ios
   npx cap add android
   ```

## Development

### iOS

```bash
# Sync web assets and native config
npm run sync:ios

# Open in Xcode
npm run open:ios

# Or run directly
npm run run:ios
```

### Android

```bash
# Sync web assets and native config
npm run sync:android

# Open in Android Studio
npm run open:android

# Or run directly
npm run run:android
```

## Configuration

The app is configured to load from the hosted URL (`https://xecute.fit`). This means:
- No build step needed for content changes
- Always loads the latest version
- Requires internet connection

### Switching to Local Development

For testing with a local dev server, update `capacitor.config.ts`:

```typescript
server: {
  url: 'http://YOUR_LOCAL_IP:3000',
  cleartext: true, // Allow HTTP for local dev
}
```

Then run `npm run sync` to apply changes.

## Native Features

### Camera (Proof Mode)
The app uses Capacitor's Camera plugin for native photo capture. The web app detects native context and shows a "Take Photo" button.

### External Links
Links to external sites (Ladder, Withings OAuth, Terra OAuth) open in the system browser rather than the WebView.

### Haptic Feedback
Native haptic feedback is available for UI interactions.

## Deep Links

The app is configured to handle the `xecute://` URL scheme for OAuth callbacks:
- `xecute://callback/withings`
- `xecute://callback/terra`

## App Store Submission

### iOS
1. Open Xcode: `npm run open:ios`
2. Configure signing in Xcode
3. Set app icons in `ios/App/App/Assets.xcassets`
4. Archive and upload to App Store Connect

### Android
1. Open Android Studio: `npm run open:android`
2. Configure signing in `android/app/build.gradle`
3. Set app icons in `android/app/src/main/res`
4. Build signed APK/AAB for Play Store

## Troubleshooting

### iOS Simulator not working
- Ensure Xcode command line tools are installed: `xcode-select --install`
- Run `npx cap sync ios` to ensure latest config

### Android build fails
- Ensure Android SDK is up to date
- Check `android/local.properties` has correct SDK path
- Run `npx cap sync android` to reset

### WebView not loading
- Check internet connection
- Verify `https://xecute.fit` is accessible
- Check for any CORS issues in browser dev tools

## File Structure

```
apps/mobile/
├── android/          # Android project (generated)
├── ios/              # iOS project (generated)
├── public/           # Placeholder for web assets
├── capacitor.config.ts
├── package.json
└── README.md
```

## Related Files

The native bridge utilities are in the main web app:
- `src/lib/native-bridge.ts` - Platform detection and native API wrappers
- `src/components/proof/photo-capture.tsx` - Uses native camera when available
