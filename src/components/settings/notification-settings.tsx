'use client';

import { useState, useEffect, useTransition } from 'react';
import { Bell, BellOff, Clock, Trophy, Flame, Calendar, Moon, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  savePushSubscription,
  removePushSubscription,
  getNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences,
  type PushSubscriptionData,
} from '@/lib/actions/notifications';

interface NotificationSettingsProps {
  initialSubscribed: boolean;
  vapidPublicKey: string | undefined;
}

export function NotificationSettings({
  initialSubscribed,
  vapidPublicKey,
}: NotificationSettingsProps) {
  const [isSubscribed, setIsSubscribed] = useState(initialSubscribed);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [isPending, startTransition] = useTransition();
  const [permissionState, setPermissionState] = useState<NotificationPermission | 'unsupported'>('default');
  const [showSuccess, setShowSuccess] = useState(false);

  // Check notification permission on mount
  useEffect(() => {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setPermissionState('unsupported');
      return;
    }
    setPermissionState(Notification.permission);

    // Load preferences
    getNotificationPreferences().then(setPreferences);
  }, []);

  const handleEnableNotifications = async () => {
    if (!vapidPublicKey) {
      console.error('VAPID public key not configured');
      return;
    }

    try {
      // Request permission
      const permission = await Notification.requestPermission();
      setPermissionState(permission);

      if (permission !== 'granted') {
        return;
      }

      // Get service worker registration
      const registration = await navigator.serviceWorker.ready;

      // Subscribe to push
      const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey.buffer as ArrayBuffer,
      });

      const subscriptionData: PushSubscriptionData = {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: arrayBufferToBase64(subscription.getKey('p256dh')!),
          auth: arrayBufferToBase64(subscription.getKey('auth')!),
        },
      };

      startTransition(async () => {
        const result = await savePushSubscription(subscriptionData);
        if (result.success) {
          setIsSubscribed(true);
          setShowSuccess(true);
          setTimeout(() => setShowSuccess(false), 2000);
        }
      });
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
    }
  };

  const handleDisableNotifications = async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        await subscription.unsubscribe();

        startTransition(async () => {
          await removePushSubscription(subscription.endpoint);
          setIsSubscribed(false);
        });
      }
    } catch (error) {
      console.error('Failed to unsubscribe:', error);
    }
  };

  const handlePreferenceChange = (key: keyof NotificationPreferences, value: boolean | string) => {
    if (!preferences) return;

    const newPrefs = { ...preferences, [key]: value };
    setPreferences(newPrefs);

    startTransition(async () => {
      await updateNotificationPreferences({ [key]: value });
    });
  };

  if (permissionState === 'unsupported') {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
        <div className="flex items-center gap-3 text-zinc-500">
          <BellOff className="h-5 w-5" />
          <span>Push notifications are not supported on this device</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Toggle */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full',
              isSubscribed ? 'bg-sky-500/20' : 'bg-zinc-800'
            )}>
              {isSubscribed ? (
                <Bell className="h-5 w-5 text-sky-400" />
              ) : (
                <BellOff className="h-5 w-5 text-zinc-500" />
              )}
            </div>
            <div>
              <h3 className="font-medium text-white">Push Notifications</h3>
              <p className="text-sm text-zinc-500">
                {isSubscribed ? 'Enabled' : 'Disabled'}
              </p>
            </div>
          </div>

          <button
            onClick={isSubscribed ? handleDisableNotifications : handleEnableNotifications}
            disabled={isPending}
            className={cn(
              'px-4 py-2 rounded-xl text-sm font-medium transition-all',
              isSubscribed
                ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                : 'bg-sky-500 text-white hover:bg-sky-600'
            )}
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : showSuccess ? (
              <Check className="h-4 w-4" />
            ) : isSubscribed ? (
              'Disable'
            ) : (
              'Enable'
            )}
          </button>
        </div>

        {permissionState === 'denied' && !isSubscribed && (
          <p className="mt-3 text-sm text-red-400">
            Notifications are blocked. Please enable them in your browser settings.
          </p>
        )}
      </div>

      {/* Preferences (only show when subscribed) */}
      {isSubscribed && preferences && (
        <>
          {/* Workout Reminder */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-amber-400" />
                <span className="font-medium text-white">Workout Reminder</span>
              </div>
              <ToggleSwitch
                enabled={preferences.workoutReminderEnabled}
                onChange={(v) => handlePreferenceChange('workoutReminderEnabled', v)}
              />
            </div>

            {preferences.workoutReminderEnabled && (
              <div className="ml-8">
                <label className="text-sm text-zinc-400 block mb-2">Remind me at:</label>
                <input
                  type="time"
                  value={preferences.workoutReminderTime}
                  onChange={(e) => handlePreferenceChange('workoutReminderTime', e.target.value)}
                  className="px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm"
                />
              </div>
            )}
          </div>

          {/* Celebrations */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-4">
            <h4 className="text-sm font-medium text-zinc-400">Celebrations</h4>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Trophy className="h-5 w-5 text-amber-400" />
                <span className="text-white">PR Celebrations</span>
              </div>
              <ToggleSwitch
                enabled={preferences.prCelebrationEnabled}
                onChange={(v) => handlePreferenceChange('prCelebrationEnabled', v)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Flame className="h-5 w-5 text-orange-400" />
                <span className="text-white">Streak Milestones</span>
              </div>
              <ToggleSwitch
                enabled={preferences.streakMilestoneEnabled}
                onChange={(v) => handlePreferenceChange('streakMilestoneEnabled', v)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-sky-400" />
                <span className="text-white">Weekly Summary</span>
              </div>
              <ToggleSwitch
                enabled={preferences.weeklySummaryEnabled}
                onChange={(v) => handlePreferenceChange('weeklySummaryEnabled', v)}
              />
            </div>
          </div>

          {/* Quiet Hours */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <Moon className="h-5 w-5 text-violet-400" />
                <span className="font-medium text-white">Quiet Hours</span>
              </div>
              <ToggleSwitch
                enabled={preferences.quietHoursEnabled}
                onChange={(v) => handlePreferenceChange('quietHoursEnabled', v)}
              />
            </div>

            {preferences.quietHoursEnabled && (
              <div className="ml-8 flex items-center gap-3">
                <div>
                  <label className="text-sm text-zinc-400 block mb-1">From</label>
                  <input
                    type="time"
                    value={preferences.quietHoursStart}
                    onChange={(e) => handlePreferenceChange('quietHoursStart', e.target.value)}
                    className="px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-sm text-zinc-400 block mb-1">To</label>
                  <input
                    type="time"
                    value={preferences.quietHoursEnd}
                    onChange={(e) => handlePreferenceChange('quietHoursEnd', e.target.value)}
                    className="px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// Toggle switch component
function ToggleSwitch({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!enabled)}
      className={cn(
        'relative w-11 h-6 rounded-full transition-colors',
        enabled ? 'bg-sky-500' : 'bg-zinc-700'
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform',
          enabled && 'translate-x-5'
        )}
      />
    </button>
  );
}

// Utility functions for Web Push
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}
