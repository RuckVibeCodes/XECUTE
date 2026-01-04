'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { revalidatePath } from 'next/cache';
import webpush from 'web-push';

// Initialize web-push with VAPID keys
const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(
    'mailto:support@xecute.app',
    vapidPublicKey,
    vapidPrivateKey
  );
}

// =============================================
// PUSH SUBSCRIPTION MANAGEMENT
// =============================================

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export async function savePushSubscription(
  subscription: PushSubscriptionData
): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: 'Not authenticated' };
  }

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) {
    return { success: false, error: 'User not found' };
  }

  // Upsert subscription
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({
      user_id: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      is_active: true,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id,endpoint',
    });

  if (error) {
    console.error('Error saving push subscription:', error);
    return { success: false, error: error.message };
  }

  // Also ensure notification preferences exist
  await supabase
    .from('notification_preferences')
    .upsert({
      user_id: user.id,
    }, {
      onConflict: 'user_id',
    });

  revalidatePath('/settings');
  return { success: true };
}

export async function removePushSubscription(
  endpoint: string
): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: 'Not authenticated' };
  }

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) {
    return { success: false, error: 'User not found' };
  }

  const { error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('user_id', user.id)
    .eq('endpoint', endpoint);

  if (error) {
    console.error('Error removing push subscription:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/settings');
  return { success: true };
}

export async function getNotificationStatus(): Promise<{
  isSubscribed: boolean;
  subscriptionCount: number;
}> {
  const { userId } = await auth();
  if (!userId) {
    return { isSubscribed: false, subscriptionCount: 0 };
  }

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) {
    return { isSubscribed: false, subscriptionCount: 0 };
  }

  const { data: subscriptions } = await supabase
    .from('push_subscriptions')
    .select('id')
    .eq('user_id', user.id)
    .eq('is_active', true);

  return {
    isSubscribed: (subscriptions?.length ?? 0) > 0,
    subscriptionCount: subscriptions?.length ?? 0,
  };
}

// =============================================
// NOTIFICATION PREFERENCES
// =============================================

export interface NotificationPreferences {
  workoutReminderEnabled: boolean;
  workoutReminderTime: string;
  prCelebrationEnabled: boolean;
  streakMilestoneEnabled: boolean;
  weeklySummaryEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export async function getNotificationPreferences(): Promise<NotificationPreferences | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return null;

  const { data } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!data) {
    // Return defaults
    return {
      workoutReminderEnabled: true,
      workoutReminderTime: '06:00',
      prCelebrationEnabled: true,
      streakMilestoneEnabled: true,
      weeklySummaryEnabled: true,
      quietHoursEnabled: false,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
    };
  }

  return {
    workoutReminderEnabled: data.workout_reminder_enabled,
    workoutReminderTime: data.workout_reminder_time,
    prCelebrationEnabled: data.pr_celebration_enabled,
    streakMilestoneEnabled: data.streak_milestone_enabled,
    weeklySummaryEnabled: data.weekly_summary_enabled,
    quietHoursEnabled: data.quiet_hours_enabled,
    quietHoursStart: data.quiet_hours_start,
    quietHoursEnd: data.quiet_hours_end,
  };
}

export async function updateNotificationPreferences(
  prefs: Partial<NotificationPreferences>
): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: 'Not authenticated' };
  }

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) {
    return { success: false, error: 'User not found' };
  }

  // Map camelCase to snake_case
  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (prefs.workoutReminderEnabled !== undefined)
    updates.workout_reminder_enabled = prefs.workoutReminderEnabled;
  if (prefs.workoutReminderTime !== undefined)
    updates.workout_reminder_time = prefs.workoutReminderTime;
  if (prefs.prCelebrationEnabled !== undefined)
    updates.pr_celebration_enabled = prefs.prCelebrationEnabled;
  if (prefs.streakMilestoneEnabled !== undefined)
    updates.streak_milestone_enabled = prefs.streakMilestoneEnabled;
  if (prefs.weeklySummaryEnabled !== undefined)
    updates.weekly_summary_enabled = prefs.weeklySummaryEnabled;
  if (prefs.quietHoursEnabled !== undefined)
    updates.quiet_hours_enabled = prefs.quietHoursEnabled;
  if (prefs.quietHoursStart !== undefined)
    updates.quiet_hours_start = prefs.quietHoursStart;
  if (prefs.quietHoursEnd !== undefined)
    updates.quiet_hours_end = prefs.quietHoursEnd;

  const { error } = await supabase
    .from('notification_preferences')
    .upsert({
      user_id: user.id,
      ...updates,
    }, {
      onConflict: 'user_id',
    });

  if (error) {
    console.error('Error updating notification preferences:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/settings');
  return { success: true };
}

// =============================================
// SEND NOTIFICATIONS (internal use)
// =============================================

interface NotificationPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  actions?: Array<{ action: string; title: string }>;
}

export async function sendPushNotification(
  internalUserId: string,
  payload: NotificationPayload
): Promise<{ success: boolean; sent: number; failed: number }> {
  if (!vapidPublicKey || !vapidPrivateKey) {
    console.warn('VAPID keys not configured');
    return { success: false, sent: 0, failed: 0 };
  }

  const supabase = createServerClient();

  // Get user's active subscriptions
  const { data: subscriptions } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('user_id', internalUserId)
    .eq('is_active', true);

  if (!subscriptions || subscriptions.length === 0) {
    return { success: true, sent: 0, failed: 0 };
  }

  let sent = 0;
  let failed = 0;

  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        JSON.stringify(payload)
      );
      sent++;
    } catch (error: unknown) {
      const err = error as { statusCode?: number };
      console.error('Push notification failed:', error);
      failed++;

      // If subscription is expired or invalid, mark it inactive
      if (err.statusCode === 410 || err.statusCode === 404) {
        await supabase
          .from('push_subscriptions')
          .update({ is_active: false })
          .eq('id', sub.id);
      }
    }
  }

  // Log the notification
  await supabase.from('notification_log').insert({
    user_id: internalUserId,
    notification_type: payload.tag || 'general',
    title: payload.title,
    body: payload.body,
    url: payload.url,
    delivered: sent > 0,
    error: failed > 0 ? `${failed} delivery failures` : null,
  });

  return { success: true, sent, failed };
}

// Convenience functions for specific notification types
export async function sendWorkoutReminder(internalUserId: string) {
  return sendPushNotification(internalUserId, {
    title: "Time to train! 💪",
    body: "Your workout is waiting. Let's crush it.",
    url: '/workout',
    tag: 'workout-reminder',
  });
}

export async function sendPRCelebration(
  internalUserId: string,
  exerciseName: string,
  weight: number
) {
  return sendPushNotification(internalUserId, {
    title: "🏆 New PR!",
    body: `You just hit ${weight} lbs on ${exerciseName}!`,
    url: '/workout/history/prs',
    tag: 'pr-celebration',
  });
}

export async function sendStreakMilestone(
  internalUserId: string,
  streakDays: number
) {
  const milestoneMessages: Record<number, string> = {
    7: "One week strong! 🔥",
    14: "Two weeks of consistency! 💪",
    21: "Three weeks! Habits are forming! ⚡",
    30: "One month! You're unstoppable! 🏆",
    60: "Two months! Elite consistency! 👑",
    90: "Three months! Legend status! 🌟",
  };

  const message = milestoneMessages[streakDays] || `${streakDays} day streak! Keep going! 🔥`;

  return sendPushNotification(internalUserId, {
    title: `${streakDays} Day Streak!`,
    body: message,
    url: '/today',
    tag: 'streak-milestone',
  });
}
