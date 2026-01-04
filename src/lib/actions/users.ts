'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { User } from '@/lib/types';
import { revalidatePath } from 'next/cache';

export async function getUserProfile(): Promise<User | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('clerk_id', userId)
    .single();

  return user as User | null;
}

export async function updateUserProfile(data: {
  sex?: 'male' | 'female' | 'prefer_not_to_say';
  current_weight_lbs?: number;
  target_weight_lbs?: number;
  height_inches?: number;
  birthdate?: string; // ISO date string YYYY-MM-DD
  activity_level?: 'sedentary' | 'light' | 'moderate' | 'high';
  goal_rate?: 'standard' | 'aggressive';
  water_goal_oz?: number;
  timezone?: string;
}): Promise<User | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  const { data: user, error } = await supabase
    .from('users')
    .update(data)
    .eq('clerk_id', userId)
    .select()
    .single();

  if (error) {
    console.error('Error updating user profile:', error);
    return null;
  }

  revalidatePath('/');
  return user as User;
}

export async function updateWeight(weight_lbs: number): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  const { error } = await supabase
    .from('users')
    .update({ current_weight_lbs: weight_lbs })
    .eq('clerk_id', userId);

  if (error) {
    console.error('Error updating weight:', error);
    return false;
  }

  revalidatePath('/');
  return true;
}

export async function completeOnboarding(): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  const { error } = await supabase
    .from('users')
    .update({ onboarding_completed: true })
    .eq('clerk_id', userId);

  if (error) {
    console.error('Error completing onboarding:', error);
    return false;
  }

  revalidatePath('/');
  return true;
}

export async function isOnboardingComplete(): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerClient();

  const { data: user } = await supabase
    .from('users')
    .select('onboarding_completed')
    .eq('clerk_id', userId)
    .single();

  return user?.onboarding_completed ?? false;
}
