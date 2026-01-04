'use server';

import { auth } from '@clerk/nextjs/server';
import { createServerClient } from '@/lib/db/supabase';
import { PhotoSession, PhotoSessionWithPhotos, PhotoView } from '@/lib/types';
import { format, addWeeks, differenceInWeeks } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { parseLocalDate } from '@/lib/utils';
import { revalidatePath } from 'next/cache';

export async function getPhotoSessions(): Promise<PhotoSessionWithPhotos[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  // Get user's active program
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return [];

  const { data: program } = await supabase
    .from('programs')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return [];

  // Get all photo sessions with photos
  const { data: sessions } = await supabase
    .from('photo_sessions')
    .select(`
      *,
      photos(*)
    `)
    .eq('program_id', program.id)
    .order('session_date', { ascending: true });

  return (sessions || []) as PhotoSessionWithPhotos[];
}

export async function getOrCreatePhotoSession(date: string): Promise<PhotoSession | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get user's active program
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return null;

  const { data: program } = await supabase
    .from('programs')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return null;

  // Check if session exists for this date
  const { data: existingSession } = await supabase
    .from('photo_sessions')
    .select('*')
    .eq('program_id', program.id)
    .eq('session_date', date)
    .single();

  if (existingSession) {
    return existingSession as PhotoSession;
  }

  // Create new session
  const { data: newSession, error } = await supabase
    .from('photo_sessions')
    .insert({
      program_id: program.id,
      session_date: date,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating photo session:', error);
    return null;
  }

  return newSession as PhotoSession;
}

export async function uploadPhoto(
  sessionId: string,
  view: PhotoView,
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();
  const file = formData.get('photo') as File;

  if (!file) {
    return { success: false, error: 'No file provided' };
  }

  // Validate file type
  if (!file.type.startsWith('image/')) {
    return { success: false, error: 'File must be an image' };
  }

  // Validate file size (max 10MB)
  if (file.size > 10 * 1024 * 1024) {
    return { success: false, error: 'File must be less than 10MB' };
  }

  // Get user ID for storage path
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { success: false, error: 'User not found' };

  // Generate unique filename
  const ext = file.name.split('.').pop() || 'jpg';
  const filename = `${user.id}/${sessionId}/${view}-${Date.now()}.${ext}`;

  // Upload to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from('progress-photos')
    .upload(filename, file, {
      cacheControl: '3600',
      upsert: true,
    });

  if (uploadError) {
    console.error('Upload error:', uploadError);
    return { success: false, error: 'Failed to upload photo' };
  }

  // Check if photo for this view already exists
  const { data: existingPhoto } = await supabase
    .from('photos')
    .select('id, storage_path')
    .eq('session_id', sessionId)
    .eq('view', view)
    .single();

  if (existingPhoto) {
    // Delete old photo from storage
    await supabase.storage
      .from('progress-photos')
      .remove([existingPhoto.storage_path]);

    // Update existing record
    const { error: updateError } = await supabase
      .from('photos')
      .update({ storage_path: filename })
      .eq('id', existingPhoto.id);

    if (updateError) {
      console.error('Update error:', updateError);
      return { success: false, error: 'Failed to save photo record' };
    }
  } else {
    // Create new photo record
    const { error: insertError } = await supabase
      .from('photos')
      .insert({
        session_id: sessionId,
        view,
        storage_path: filename,
      });

    if (insertError) {
      console.error('Insert error:', insertError);
      return { success: false, error: 'Failed to save photo record' };
    }
  }

  revalidatePath('/proof');
  return { success: true };
}

export async function getPhotoUrl(storagePath: string): Promise<string | null> {
  const supabase = createServerClient();

  const { data } = supabase.storage
    .from('progress-photos')
    .getPublicUrl(storagePath);

  return data?.publicUrl || null;
}

export async function deletePhoto(photoId: string): Promise<{ success: boolean; error?: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Get photo details
  const { data: photo } = await supabase
    .from('photos')
    .select('storage_path')
    .eq('id', photoId)
    .single();

  if (!photo) return { success: false, error: 'Photo not found' };

  // Delete from storage
  await supabase.storage
    .from('progress-photos')
    .remove([photo.storage_path]);

  // Delete record
  const { error } = await supabase
    .from('photos')
    .delete()
    .eq('id', photoId);

  if (error) {
    console.error('Delete error:', error);
    return { success: false, error: 'Failed to delete photo' };
  }

  revalidatePath('/proof');
  return { success: true };
}

export async function getWeeklyPhotoSchedule(): Promise<{
  weeks: { weekNumber: number; date: string; hasPhotos: boolean }[];
  currentWeek: number;
}> {
  const { userId } = await auth();
  if (!userId) return { weeks: [], currentWeek: 1 };

  const supabase = createServerClient();

  // Get user and program
  const { data: user } = await supabase
    .from('users')
    .select('id, timezone')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { weeks: [], currentWeek: 1 };

  const { data: program } = await supabase
    .from('programs')
    .select('id, start_date, duration_weeks')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!program) return { weeks: [], currentWeek: 1 };

  const startDate = parseLocalDate(program.start_date);
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const currentWeek = Math.min(
    Math.max(Math.floor(differenceInWeeks(zonedNow, startDate)) + 1, 1),
    program.duration_weeks
  );

  // Get all existing photo sessions
  const { data: sessions } = await supabase
    .from('photo_sessions')
    .select('session_date')
    .eq('program_id', program.id);

  const sessionDates = new Set((sessions || []).map(s => s.session_date));

  // Generate week schedule (photos on Sunday of each week)
  const weeks = [];
  for (let i = 0; i < program.duration_weeks; i++) {
    const weekStart = addWeeks(startDate, i);
    // Sunday is end of week (6 days after Monday start)
    const photoDate = format(addWeeks(weekStart, 1), 'yyyy-MM-dd');
    weeks.push({
      weekNumber: i + 1,
      date: photoDate,
      hasPhotos: sessionDates.has(photoDate),
    });
  }

  return { weeks, currentWeek };
}

// =============================================
// CYCLE-SCOPED PHOTO FUNCTIONS
// =============================================

export interface ProgramCycleInfo {
  id: string;
  cycleNumber: number;
  name: string;
  startDate: string;
  status: 'active' | 'paused' | 'completed';
}

export interface PhotoSessionWithCycle extends PhotoSessionWithPhotos {
  programCycle: number;
  programName: string;
}

/**
 * Get all photo sessions across all program cycles for cross-cycle comparison
 */
export async function getAllPhotoSessionsAcrossCycles(): Promise<{
  sessions: PhotoSessionWithCycle[];
  cycles: ProgramCycleInfo[];
}> {
  const { userId } = await auth();
  if (!userId) return { sessions: [], cycles: [] };

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { sessions: [], cycles: [] };

  // Get all programs (all cycles)
  const { data: programs } = await supabase
    .from('programs')
    .select('id, name, cycle_number, start_date, status, template_snapshot')
    .eq('user_id', user.id)
    .order('cycle_number', { ascending: true });

  if (!programs || programs.length === 0) return { sessions: [], cycles: [] };

  const programIds = programs.map(p => p.id);

  // Get all photo sessions across all programs
  const { data: sessions } = await supabase
    .from('photo_sessions')
    .select(`
      *,
      photos(*)
    `)
    .in('program_id', programIds)
    .order('session_date', { ascending: true });

  // Map sessions to include cycle info
  const sessionsWithCycle: PhotoSessionWithCycle[] = (sessions || []).map(session => {
    const program = programs.find(p => p.id === session.program_id);
    return {
      ...session,
      photos: session.photos || [],
      programCycle: program?.cycle_number || 1,
      programName: program?.name || 'Unknown',
    };
  });

  // Build cycle info
  const cycles: ProgramCycleInfo[] = programs.map(p => ({
    id: p.id,
    cycleNumber: p.cycle_number || 1,
    name: p.name,
    startDate: p.start_date,
    status: p.status,
  }));

  return { sessions: sessionsWithCycle, cycles };
}

/**
 * Get photo sessions for a specific program/cycle
 */
export async function getPhotoSessionsByCycle(programId: string): Promise<PhotoSessionWithPhotos[]> {
  const { userId } = await auth();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data: sessions } = await supabase
    .from('photo_sessions')
    .select(`
      *,
      photos(*)
    `)
    .eq('program_id', programId)
    .order('session_date', { ascending: true });

  return (sessions || []) as PhotoSessionWithPhotos[];
}

/**
 * Get the earliest photo from the first cycle and the latest photo from the current cycle
 * for "Total Transformation" comparison
 */
export async function getTotalTransformationPhotos(): Promise<{
  earliest: { session: PhotoSessionWithPhotos; cycleNumber: number } | null;
  latest: { session: PhotoSessionWithPhotos; cycleNumber: number } | null;
}> {
  const { userId } = await auth();
  if (!userId) return { earliest: null, latest: null };

  const supabase = createServerClient();

  // Get user
  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  if (!user) return { earliest: null, latest: null };

  // Get all programs ordered by cycle
  const { data: programs } = await supabase
    .from('programs')
    .select('id, cycle_number')
    .eq('user_id', user.id)
    .order('cycle_number', { ascending: true });

  if (!programs || programs.length === 0) return { earliest: null, latest: null };

  // Get earliest session (from first cycle)
  const firstProgram = programs[0];
  const { data: earliestSessions } = await supabase
    .from('photo_sessions')
    .select(`*, photos(*)`)
    .eq('program_id', firstProgram.id)
    .order('session_date', { ascending: true })
    .limit(1);

  // Get latest session (from last cycle with photos)
  const lastProgram = programs[programs.length - 1];
  const { data: latestSessions } = await supabase
    .from('photo_sessions')
    .select(`*, photos(*)`)
    .eq('program_id', lastProgram.id)
    .order('session_date', { ascending: false })
    .limit(1);

  const earliest = earliestSessions?.[0]
    ? { session: earliestSessions[0] as PhotoSessionWithPhotos, cycleNumber: firstProgram.cycle_number || 1 }
    : null;

  const latest = latestSessions?.[0]
    ? { session: latestSessions[0] as PhotoSessionWithPhotos, cycleNumber: lastProgram.cycle_number || 1 }
    : null;

  return { earliest, latest };
}
