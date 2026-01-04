import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';

// Initialize web-push
const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(
    'mailto:support@xecute.app',
    vapidPublicKey,
    vapidPrivateKey
  );
}

// Use service role for cron (no user auth context)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
  // Verify this is a legitimate cron request from Vercel
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    // In development, allow without auth
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  try {
    // Get all users with active push subscriptions who have workout reminders enabled
    const { data: subscriptions, error } = await supabase
      .from('push_subscriptions')
      .select(`
        id,
        endpoint,
        p256dh,
        auth,
        user_id,
        users!inner (
          id,
          timezone
        ),
        notification_preferences!inner (
          workout_reminder_enabled
        )
      `)
      .eq('is_active', true)
      .eq('notification_preferences.workout_reminder_enabled', true);

    if (error) {
      console.error('Error fetching subscriptions:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({ message: 'No subscriptions to notify', sent: 0 });
    }

    let sent = 0;
    let failed = 0;

    const payload = JSON.stringify({
      title: "Time to train! 💪",
      body: "Your workout is waiting. Let's crush it.",
      url: '/workout',
      tag: 'workout-reminder',
    });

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
          payload
        );
        sent++;
      } catch (err: unknown) {
        const error = err as { statusCode?: number };
        console.error('Push failed for subscription:', sub.id, error);
        failed++;

        // Mark expired subscriptions as inactive
        if (error.statusCode === 410 || error.statusCode === 404) {
          await supabase
            .from('push_subscriptions')
            .update({ is_active: false })
            .eq('id', sub.id);
        }
      }
    }

    // Log the batch notification
    await supabase.from('notification_log').insert({
      user_id: null, // Batch notification
      notification_type: 'workout-reminder-batch',
      title: 'Daily workout reminder',
      body: `Sent to ${sent} users, ${failed} failed`,
      sent_at: new Date().toISOString(),
      delivered: sent > 0,
    });

    return NextResponse.json({
      message: 'Daily reminders sent',
      sent,
      failed,
      total: subscriptions.length,
    });
  } catch (err) {
    console.error('Cron job error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
