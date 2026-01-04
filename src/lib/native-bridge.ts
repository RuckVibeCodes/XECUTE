'use client';

/**
 * Native Bridge Utility
 *
 * Provides platform detection and native API wrappers for Capacitor.
 * Falls back gracefully to web APIs when not running in native context.
 */

// Dynamic imports to avoid SSR issues
let Capacitor: typeof import('@capacitor/core').Capacitor | null = null;
let Camera: typeof import('@capacitor/camera').Camera | null = null;
let Browser: typeof import('@capacitor/browser').Browser | null = null;
let Haptics: typeof import('@capacitor/haptics').Haptics | null = null;

// Initialize on client side only
if (typeof window !== 'undefined') {
  import('@capacitor/core').then((mod) => {
    Capacitor = mod.Capacitor;
  }).catch(() => {
    // Capacitor not available (web-only mode)
  });

  import('@capacitor/camera').then((mod) => {
    Camera = mod.Camera;
  }).catch(() => {});

  import('@capacitor/browser').then((mod) => {
    Browser = mod.Browser;
  }).catch(() => {});

  import('@capacitor/haptics').then((mod) => {
    Haptics = mod.Haptics;
  }).catch(() => {});
}

/**
 * Check if running in native Capacitor context (iOS/Android)
 */
export function isNative(): boolean {
  if (typeof window === 'undefined') return false;
  return Capacitor?.isNativePlatform() ?? false;
}

/**
 * Get the current platform
 */
export function getPlatform(): 'ios' | 'android' | 'web' {
  if (typeof window === 'undefined') return 'web';
  return (Capacitor?.getPlatform() as 'ios' | 'android' | 'web') ?? 'web';
}

/**
 * Open a URL in the system browser (native) or new tab (web)
 */
export async function openExternalLink(url: string): Promise<void> {
  if (isNative() && Browser) {
    await Browser.open({ url });
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

/**
 * Take a photo using the native camera
 * Returns base64 string or null if cancelled/failed
 */
export async function takePhoto(): Promise<string | null> {
  if (!isNative() || !Camera) return null;

  try {
    const { Camera: CameraPlugin, CameraResultType, CameraSource } = await import('@capacitor/camera');

    const photo = await CameraPlugin.getPhoto({
      quality: 80,
      resultType: CameraResultType.Base64,
      source: CameraSource.Camera,
      correctOrientation: true,
      width: 1200,
      height: 1600,
    });

    return photo.base64String || null;
  } catch (error) {
    console.error('Camera error:', error);
    return null;
  }
}

/**
 * Pick a photo from the gallery
 * Returns base64 string or null if cancelled/failed
 */
export async function pickPhoto(): Promise<string | null> {
  if (!isNative() || !Camera) return null;

  try {
    const { Camera: CameraPlugin, CameraResultType, CameraSource } = await import('@capacitor/camera');

    const photo = await CameraPlugin.getPhoto({
      quality: 80,
      resultType: CameraResultType.Base64,
      source: CameraSource.Photos,
      correctOrientation: true,
      width: 1200,
      height: 1600,
    });

    return photo.base64String || null;
  } catch (error) {
    console.error('Photo picker error:', error);
    return null;
  }
}

/**
 * Trigger haptic feedback (native only)
 */
export async function hapticFeedback(style: 'light' | 'medium' | 'heavy' = 'medium'): Promise<void> {
  if (!isNative() || !Haptics) return;

  try {
    const { Haptics: HapticsPlugin, ImpactStyle } = await import('@capacitor/haptics');

    const impactStyle = {
      light: ImpactStyle.Light,
      medium: ImpactStyle.Medium,
      heavy: ImpactStyle.Heavy,
    }[style];

    await HapticsPlugin.impact({ style: impactStyle });
  } catch (error) {
    console.error('Haptics error:', error);
  }
}

/**
 * Trigger success notification haptic
 */
export async function hapticSuccess(): Promise<void> {
  if (!isNative() || !Haptics) return;

  try {
    const { Haptics: HapticsPlugin, NotificationType } = await import('@capacitor/haptics');
    await HapticsPlugin.notification({ type: NotificationType.Success });
  } catch (error) {
    console.error('Haptics error:', error);
  }
}

/**
 * Convert base64 string to Blob for upload
 */
export function base64ToBlob(base64: string, mimeType: string = 'image/jpeg'): Blob {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);

  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }

  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}

/**
 * Convert base64 to File object for form uploads
 */
export function base64ToFile(base64: string, filename: string, mimeType: string = 'image/jpeg'): File {
  const blob = base64ToBlob(base64, mimeType);
  return new File([blob], filename, { type: mimeType });
}
