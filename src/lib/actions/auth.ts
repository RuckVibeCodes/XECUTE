'use server';

import { auth, currentUser } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { User } from '@/lib/types';

export async function syncUser(): Promise<User | null> {
  const { userId } = await auth();
  console.log('[syncUser] Clerk userId:', userId);
  if (!userId) return null;

  const clerkUser = await currentUser();
  console.log('[syncUser] Clerk user email:', clerkUser?.emailAddresses[0]?.emailAddress);
  if (!clerkUser) return null;

  const supabase = createServerClient();

  // Check if user exists
  const { data: existingUser, error: fetchError } = await supabase
    .from('users')
    .select('*')
    .eq('clerk_id', userId)
    .single();

  console.log('[syncUser] Existing user:', existingUser, 'Error:', fetchError);

  if (existingUser) {
    return existingUser as User;
  }

  // Create new user
  const { data: newUser, error } = await supabase
    .from('users')
    .insert({
      clerk_id: userId,
      email: clerkUser.emailAddresses[0]?.emailAddress || '',
      timezone: 'America/New_York',
      onboarding_completed: false,
    })
    .select()
    .single();

  console.log('[syncUser] New user created:', newUser, 'Error:', error);

  if (error) {
    console.error('Error creating user:', error);
    return null;
  }

  return newUser as User;
}

export async function getCurrentUser(): Promise<User | null> {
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
