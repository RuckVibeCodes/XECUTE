'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { Integration, WeightEntry, StepsEntry, SleepEntry } from '@/lib/types';
import { revalidatePath } from 'next/cache';

// =============================================
// INTEGRATION MANAGEMENT
// =============================================

export async function getIntegrations(): Promise<Integration[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  const { data: integrations } = await supabase
    .from('integrations')
    .select('*')
    .eq('user_id', user.id);

  return (integrations || []) as Integration[];
}

export async function getIntegration(provider: 'withings' | 'terra'): Promise<Integration | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return null;

  const { data: integration } = await supabase
    .from('integrations')
    .select('*')
    .eq('user_id', user.id)
    .eq('provider', provider)
    .single();

  return integration as Integration | null;
}

export async function disconnectIntegration(provider: 'withings' | 'terra'): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { success: false, error: 'User not found' };

  const { error } = await supabase
    .from('integrations')
    .delete()
    .eq('user_id', user.id)
    .eq('provider', provider);

  if (error) {
    console.error('Disconnect error:', error);
    return { success: false, error: 'Failed to disconnect' };
  }

  revalidatePath('/settings');
  return { success: true };
}

// =============================================
// WITHINGS
// =============================================

export async function getWithingsAuthUrl(): Promise<string | null> {
  const clientId = process.env.WITHINGS_CLIENT_ID;
  const redirectUri = process.env.NEXT_PUBLIC_APP_URL + '/api/integrations/withings/callback';

  if (!clientId) {
    console.error('WITHINGS_CLIENT_ID not configured');
    return null;
  }

  const state = Math.random().toString(36).substring(7);

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'user.metrics',
    state: state,
  });

  return `https://account.withings.com/oauth2_user/authorize2?${params.toString()}`;
}

export async function saveWithingsTokens(
  code: string
): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const clientId = process.env.WITHINGS_CLIENT_ID;
  const clientSecret = process.env.WITHINGS_CLIENT_SECRET;
  const redirectUri = process.env.NEXT_PUBLIC_APP_URL + '/api/integrations/withings/callback';

  if (!clientId || !clientSecret) {
    return { success: false, error: 'Withings not configured' };
  }

  try {
    // Exchange code for tokens
    const tokenResponse = await fetch('https://wbsapi.withings.net/v2/oauth2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        action: 'requesttoken',
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        code: code,
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (tokenData.status !== 0 || !tokenData.body) {
      console.error('Withings token error:', tokenData);
      return { success: false, error: 'Failed to get tokens' };
    }

    const { access_token, refresh_token, expires_in, userid } = tokenData.body;

    const supabase = createServerClient();

    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('clerk_id', userId)
      .single();

    if (!user) return { success: false, error: 'User not found' };

    // Upsert integration
    const expiresAt = new Date(Date.now() + expires_in * 1000).toISOString();

    const { error } = await supabase
      .from('integrations')
      .upsert({
        user_id: user.id,
        provider: 'withings',
        access_token: access_token,
        refresh_token: refresh_token,
        expires_at: expiresAt,
        external_user_id: userid.toString(),
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id,provider',
      });

    if (error) {
      console.error('Save integration error:', error);
      return { success: false, error: 'Failed to save integration' };
    }

    revalidatePath('/settings');
    return { success: true };
  } catch (err) {
    console.error('Withings OAuth error:', err);
    return { success: false, error: 'OAuth failed' };
  }
}

export async function syncWithingsWeight(): Promise<{ success: boolean; count?: number; error?: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { success: false, error: 'User not found' };

  const { data: integration } = await supabase
    .from('integrations')
    .select('*')
    .eq('user_id', user.id)
    .eq('provider', 'withings')
    .single();

  if (!integration) return { success: false, error: 'Withings not connected' };

  try {
    // Get measurements from last 30 days
    const startDate = Math.floor((Date.now() - 30 * 24 * 60 * 60 * 1000) / 1000);
    const endDate = Math.floor(Date.now() / 1000);

    const response = await fetch('https://wbsapi.withings.net/measure', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Bearer ${integration.access_token}`,
      },
      body: new URLSearchParams({
        action: 'getmeas',
        meastype: '1', // Weight
        category: '1', // Real measurements
        startdate: startDate.toString(),
        enddate: endDate.toString(),
      }),
    });

    const data = await response.json();

    if (data.status !== 0) {
      // Token might be expired, try refresh
      if (data.status === 401) {
        const refreshed = await refreshWithingsToken(user.id, integration.refresh_token!);
        if (!refreshed) return { success: false, error: 'Token expired, please reconnect' };
        return syncWithingsWeight(); // Retry
      }
      return { success: false, error: 'Failed to fetch data' };
    }

    const measureGroups = data.body?.measuregrps || [];
    let count = 0;

    for (const group of measureGroups) {
      const date = new Date(group.date * 1000).toISOString().split('T')[0];
      const weightMeasure = group.measures.find((m: { type: number }) => m.type === 1);

      if (weightMeasure) {
        // Convert from kg to lbs (Withings stores in kg with unit multiplier)
        const weightKg = weightMeasure.value * Math.pow(10, weightMeasure.unit);
        const weightLbs = Math.round(weightKg * 2.20462 * 10) / 10;

        const { error } = await supabase
          .from('weight_entries')
          .upsert({
            user_id: user.id,
            entry_date: date,
            weight_lbs: weightLbs,
            source: 'withings',
          }, {
            onConflict: 'user_id,entry_date,source',
          });

        if (!error) count++;
      }
    }

    revalidatePath('/settings');
    return { success: true, count };
  } catch (err) {
    console.error('Withings sync error:', err);
    return { success: false, error: 'Sync failed' };
  }
}

async function refreshWithingsToken(userId: string, refreshToken: string): Promise<boolean> {
  const clientId = process.env.WITHINGS_CLIENT_ID;
  const clientSecret = process.env.WITHINGS_CLIENT_SECRET;

  if (!clientId || !clientSecret) return false;

  try {
    const response = await fetch('https://wbsapi.withings.net/v2/oauth2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        action: 'requesttoken',
        grant_type: 'refresh_token',
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
      }),
    });

    const data = await response.json();

    if (data.status !== 0 || !data.body) return false;

    const supabase = createServerClient();
    const expiresAt = new Date(Date.now() + data.body.expires_in * 1000).toISOString();

    await supabase
      .from('integrations')
      .update({
        access_token: data.body.access_token,
        refresh_token: data.body.refresh_token,
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('provider', 'withings');

    return true;
  } catch {
    return false;
  }
}

// =============================================
// TERRA
// =============================================

export async function getTerraAuthUrl(): Promise<string | null> {
  const apiKey = process.env.TERRA_API_KEY;
  const devId = process.env.TERRA_DEV_ID;
  const redirectUri = process.env.NEXT_PUBLIC_APP_URL + '/api/integrations/terra/callback';

  if (!apiKey || !devId) {
    console.error('Terra credentials not configured');
    return null;
  }

  try {
    const response = await fetch('https://api.tryterra.co/v2/auth/generateWidgetSession', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'dev-id': devId,
      },
      body: JSON.stringify({
        reference_id: Math.random().toString(36).substring(7),
        providers: 'APPLE,FITBIT,GARMIN,GOOGLE,OURA,WHOOP,SAMSUNG',
        language: 'EN',
        auth_success_redirect_url: redirectUri,
        auth_failure_redirect_url: redirectUri + '?error=failed',
      }),
    });

    const data = await response.json();
    return data.url || null;
  } catch (err) {
    console.error('Terra auth URL error:', err);
    return null;
  }
}

export async function saveTerraConnection(
  terraUserId: string,
  provider: string
): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { success: false, error: 'User not found' };

  const { error } = await supabase
    .from('integrations')
    .upsert({
      user_id: user.id,
      provider: 'terra',
      external_user_id: terraUserId,
      access_token: provider, // Store provider name for reference
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id,provider',
    });

  if (error) {
    console.error('Save Terra integration error:', error);
    return { success: false, error: 'Failed to save integration' };
  }

  revalidatePath('/settings');
  return { success: true };
}

export async function syncTerraData(): Promise<{ success: boolean; steps?: number; sleep?: number; error?: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const apiKey = process.env.TERRA_API_KEY;
  const devId = process.env.TERRA_DEV_ID;

  if (!apiKey || !devId) {
    return { success: false, error: 'Terra not configured' };
  }

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { success: false, error: 'User not found' };

  const { data: integration } = await supabase
    .from('integrations')
    .select('*')
    .eq('user_id', user.id)
    .eq('provider', 'terra')
    .single();

  if (!integration?.external_user_id) {
    return { success: false, error: 'Terra not connected' };
  }

  try {
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // Fetch daily data
    const response = await fetch(
      `https://api.tryterra.co/v2/daily?user_id=${integration.external_user_id}&start_date=${weekAgo}&end_date=${today}`,
      {
        headers: {
          'x-api-key': apiKey,
          'dev-id': devId,
        },
      }
    );

    const data = await response.json();
    let stepsCount = 0;
    let sleepCount = 0;

    if (data.data) {
      for (const day of data.data) {
        const date = day.metadata?.start_time?.split('T')[0];
        if (!date) continue;

        // Save steps
        if (day.distance_data?.steps) {
          const { error } = await supabase
            .from('steps_entries')
            .upsert({
              user_id: user.id,
              entry_date: date,
              steps: day.distance_data.steps,
              source: 'terra',
            }, {
              onConflict: 'user_id,entry_date,source',
            });
          if (!error) stepsCount++;
        }
      }
    }

    // Fetch sleep data
    const sleepResponse = await fetch(
      `https://api.tryterra.co/v2/sleep?user_id=${integration.external_user_id}&start_date=${weekAgo}&end_date=${today}`,
      {
        headers: {
          'x-api-key': apiKey,
          'dev-id': devId,
        },
      }
    );

    const sleepData = await sleepResponse.json();

    if (sleepData.data) {
      for (const night of sleepData.data) {
        const date = night.metadata?.start_time?.split('T')[0];
        if (!date) continue;

        const sleepMinutes = Math.round((night.sleep_durations_data?.asleep?.duration_asleep_state_seconds || 0) / 60);

        if (sleepMinutes > 0) {
          const { error } = await supabase
            .from('sleep_entries')
            .upsert({
              user_id: user.id,
              entry_date: date,
              sleep_minutes: sleepMinutes,
              source: 'terra',
            }, {
              onConflict: 'user_id,entry_date,source',
            });
          if (!error) sleepCount++;
        }
      }
    }

    revalidatePath('/settings');
    return { success: true, steps: stepsCount, sleep: sleepCount };
  } catch (err) {
    console.error('Terra sync error:', err);
    return { success: false, error: 'Sync failed' };
  }
}

// =============================================
// DATA RETRIEVAL
// =============================================

export async function getWeightHistory(days: number = 30): Promise<WeightEntry[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const { data } = await supabase
    .from('weight_entries')
    .select('*')
    .eq('user_id', user.id)
    .gte('entry_date', startDate)
    .order('entry_date', { ascending: true });

  return (data || []) as WeightEntry[];
}

export async function getStepsHistory(days: number = 7): Promise<StepsEntry[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const { data } = await supabase
    .from('steps_entries')
    .select('*')
    .eq('user_id', user.id)
    .gte('entry_date', startDate)
    .order('entry_date', { ascending: true });

  return (data || []) as StepsEntry[];
}

export async function getSleepHistory(days: number = 7): Promise<SleepEntry[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const { data } = await supabase
    .from('sleep_entries')
    .select('*')
    .eq('user_id', user.id)
    .gte('entry_date', startDate)
    .order('entry_date', { ascending: true });

  return (data || []) as SleepEntry[];
}
