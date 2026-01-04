'use server';

import { auth } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/db/supabase';
import {
  generateMorningMessage,
  generateEveningResponse,
  generateWeeklySummary,
  generateChatResponse,
  generateWorkoutSummary,
  generatePhaseReview,
  type CheckinType,
  type CheckinResponse,
  type UserContext,
  type ChatContext,
  type WorkoutSummaryData,
  type PhaseReviewData,
} from '@/lib/api/coach-x';

// =============================================
// HELPERS
// =============================================

async function getInternalUserId(): Promise<string | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const supabase = createServerClient();
  const { data } = await supabase
    .from('users')
    .select('id')
    .eq('clerk_id', userId)
    .single();

  return data?.id || null;
}

async function getUserContext(userId: string): Promise<UserContext> {
  const supabase = createServerClient();
  const today = new Date().toISOString().split('T')[0];
  const weekStart = getWeekStart(new Date());

  // Get user's first name and sex
  const { data: user } = await supabase
    .from('users')
    .select('first_name, sex')
    .eq('id', userId)
    .single();

  // Map sex to gender for Coach X
  const gender = user?.sex === 'male' ? 'male'
    : user?.sex === 'female' ? 'female'
    : 'other' as const;

  // Get today's workout from weekly_workouts
  const { data: todayWorkout } = await supabase
    .from('weekly_workouts')
    .select('workout_name, workout_type')
    .eq('user_id', userId)
    .eq('week_start', weekStart)
    .is('completed_at', null)
    .limit(1)
    .single();

  // Get macro targets from active program
  const { data: program } = await supabase
    .from('programs')
    .select('template_snapshot')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();

  const macros = program?.template_snapshot?.macros || {
    calories: 2000,
    protein: 150,
  };

  // Get today's nutrition totals
  const { data: todayLogs } = await supabase
    .from('food_logs')
    .select('calories, protein_g')
    .eq('user_id', userId)
    .eq('log_date', today);

  const caloriesLogged = todayLogs?.reduce((sum, log) => sum + (log.calories || 0), 0) || 0;
  const proteinLogged = todayLogs?.reduce((sum, log) => sum + (log.protein_g || 0), 0) || 0;

  // Get workouts completed this week
  const { count: workoutsCompleted } = await supabase
    .from('completed_workouts')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('workout_date', weekStart)
    .lt('workout_date', addDays(weekStart, 7));

  // Get workout preferences for target
  const { data: prefs } = await supabase
    .from('workout_preferences')
    .select('lifting_days_per_week, cardio_days_per_week')
    .eq('user_id', userId)
    .single();

  const workoutsTarget = prefs
    ? prefs.lifting_days_per_week + prefs.cardio_days_per_week
    : 4;

  // Get check-in streak
  const { data: recentCheckins } = await supabase
    .from('coach_checkins')
    .select('checkin_date')
    .eq('user_id', userId)
    .eq('checkin_type', 'daily_evening')
    .order('checkin_date', { ascending: false })
    .limit(30);

  const checkinStreak = calculateStreak(recentCheckins?.map(c => c.checkin_date) || []);

  // Get current phase
  const { data: phase } = await supabase
    .from('nutrition_phases')
    .select('phase_number, start_date')
    .eq('user_id', userId)
    .is('end_date', null)
    .order('phase_number', { ascending: false })
    .limit(1)
    .single();

  const phaseWeek = phase
    ? Math.ceil((new Date().getTime() - new Date(phase.start_date).getTime()) / (7 * 24 * 60 * 60 * 1000))
    : undefined;

  return {
    firstName: user?.first_name || undefined,
    gender,
    todayWorkout: todayWorkout
      ? {
          name: todayWorkout.workout_name,
          exercises: 4, // Default estimate
          estimatedMinutes: 45,
        }
      : null,
    isRestDay: !todayWorkout,
    calorieTarget: macros.calories,
    proteinTarget: macros.protein,
    caloriesLogged,
    proteinLogged,
    workoutsCompleted: workoutsCompleted || 0,
    workoutsTarget,
    checkinStreak,
    phaseNumber: phase?.phase_number,
    phaseWeek,
  };
}

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split('T')[0];
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function calculateStreak(dates: string[]): number {
  if (dates.length === 0) return 0;

  let streak = 0;
  const today = new Date().toISOString().split('T')[0];
  let checkDate = today;

  for (const date of dates) {
    if (date === checkDate || date === addDays(checkDate, -1)) {
      streak++;
      checkDate = addDays(date, -1);
    } else {
      break;
    }
  }

  return streak;
}

// =============================================
// CHECK-INS
// =============================================

export interface CheckinData {
  checkinType: CheckinType;
  response?: CheckinResponse;
  notes?: string;
}

export async function submitCheckin(
  data: CheckinData
): Promise<{ success: boolean; coachResponse?: string; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();
  const today = new Date().toISOString().split('T')[0];

  // Get user context for AI response
  const context = await getUserContext(userId);

  // Generate coach response for evening check-ins
  let coachResponse: string | undefined;
  if (data.checkinType === 'daily_evening' && data.response) {
    coachResponse = await generateEveningResponse({
      ...context,
      checkinType: data.checkinType,
      response: data.response,
      notes: data.notes,
    });
  }

  // Insert check-in record
  const { error } = await supabase.from('coach_checkins').insert({
    user_id: userId,
    checkin_type: data.checkinType,
    checkin_date: today,
    response: data.response,
    notes: data.notes,
    coach_response: coachResponse,
  });

  if (error) {
    console.error('Error submitting check-in:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/coach');
  return { success: true, coachResponse };
}

export async function getTodayCheckins(): Promise<{
  morning: boolean;
  evening: { response: CheckinResponse; notes?: string; coachResponse?: string } | null;
} | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  const supabase = createServerClient();
  const today = new Date().toISOString().split('T')[0];

  const { data } = await supabase
    .from('coach_checkins')
    .select('checkin_type, response, notes, coach_response')
    .eq('user_id', userId)
    .eq('checkin_date', today);

  const morning = data?.some((c) => c.checkin_type === 'daily_morning') || false;
  const eveningCheckin = data?.find((c) => c.checkin_type === 'daily_evening');

  return {
    morning,
    evening: eveningCheckin
      ? {
          response: eveningCheckin.response as CheckinResponse,
          notes: eveningCheckin.notes || undefined,
          coachResponse: eveningCheckin.coach_response || undefined,
        }
      : null,
  };
}

export async function getRecentCheckins(
  limit: number = 7
): Promise<
  Array<{
    date: string;
    type: CheckinType;
    response?: CheckinResponse;
    notes?: string;
    coachResponse?: string;
  }>
> {
  const userId = await getInternalUserId();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data } = await supabase
    .from('coach_checkins')
    .select('checkin_date, checkin_type, response, notes, coach_response')
    .eq('user_id', userId)
    .order('checkin_date', { ascending: false })
    .limit(limit);

  return (
    data?.map((c) => ({
      date: c.checkin_date,
      type: c.checkin_type as CheckinType,
      response: c.response as CheckinResponse | undefined,
      notes: c.notes || undefined,
      coachResponse: c.coach_response || undefined,
    })) || []
  );
}

// =============================================
// MORNING MESSAGE
// =============================================

export async function getMorningMessage(): Promise<string | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  const context = await getUserContext(userId);
  return generateMorningMessage(context);
}

// =============================================
// WEEKLY SUMMARY
// =============================================

export async function getWeeklySummary(): Promise<string | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  const supabase = createServerClient();
  const weekStart = getWeekStart(new Date());
  const prevWeekStart = addDays(weekStart, -7);

  // Get weekly stats
  const { data: workouts } = await supabase
    .from('completed_workouts')
    .select('id')
    .eq('user_id', userId)
    .gte('workout_date', weekStart)
    .lt('workout_date', addDays(weekStart, 7));

  const { data: foodLogs } = await supabase
    .from('food_logs')
    .select('calories, protein_g')
    .eq('user_id', userId)
    .gte('log_date', weekStart)
    .lt('log_date', addDays(weekStart, 7));

  const { data: weights } = await supabase
    .from('weight_logs')
    .select('weight_lbs, log_date')
    .eq('user_id', userId)
    .gte('log_date', prevWeekStart)
    .order('log_date', { ascending: true });

  // Calculate averages
  const avgCalories = foodLogs?.length
    ? Math.round(
        foodLogs.reduce((sum, l) => sum + (l.calories || 0), 0) / foodLogs.length
      )
    : undefined;

  const avgProtein = foodLogs?.length
    ? Math.round(
        foodLogs.reduce((sum, l) => sum + (l.protein_g || 0), 0) / foodLogs.length
      )
    : undefined;

  // Calculate weight change
  const thisWeekWeights = weights?.filter((w) => w.log_date >= weekStart) || [];
  const lastWeekWeights = weights?.filter((w) => w.log_date < weekStart) || [];

  const weightChange =
    thisWeekWeights.length && lastWeekWeights.length
      ? thisWeekWeights[thisWeekWeights.length - 1].weight_lbs -
        lastWeekWeights[0].weight_lbs
      : undefined;

  const context = await getUserContext(userId);

  return generateWeeklySummary({
    ...context,
    workoutsCompleted: workouts?.length || 0,
    avgCalories,
    avgProtein,
    weightChange,
  });
}

// =============================================
// CHAT
// =============================================

export async function sendChatMessage(
  message: string,
  conversationId?: string
): Promise<{
  success: boolean;
  response?: string;
  conversationId?: string;
  error?: string;
}> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Create conversation if needed
  let convId = conversationId;
  if (!convId) {
    const { data: newConv, error: convError } = await supabase
      .from('coach_conversations')
      .insert({ user_id: userId })
      .select('id')
      .single();

    if (convError || !newConv) {
      return { success: false, error: 'Failed to create conversation' };
    }
    convId = newConv.id;
  }

  // Get conversation history
  const { data: history } = await supabase
    .from('coach_messages')
    .select('role, content')
    .eq('conversation_id', convId)
    .order('created_at', { ascending: true });

  // Save user message
  const { error: userMsgError } = await supabase.from('coach_messages').insert({
    conversation_id: convId,
    role: 'user',
    content: message,
  });

  if (userMsgError) {
    return { success: false, error: 'Failed to save message' };
  }

  // Get user context and generate response
  const userContext = await getUserContext(userId);
  const chatContext: ChatContext = {
    ...userContext,
    conversationHistory: (history || []).map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
  };

  const response = await generateChatResponse(message, chatContext);

  // Save assistant response
  await supabase.from('coach_messages').insert({
    conversation_id: convId,
    role: 'assistant',
    content: response,
  });

  // Update conversation timestamp
  await supabase
    .from('coach_conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', convId);

  revalidatePath('/coach/chat');
  return { success: true, response, conversationId: convId };
}

export async function getConversations(): Promise<
  Array<{
    id: string;
    title: string | null;
    updatedAt: string;
    lastMessage?: string;
  }>
> {
  const userId = await getInternalUserId();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data: conversations } = await supabase
    .from('coach_conversations')
    .select('id, title, updated_at')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('updated_at', { ascending: false })
    .limit(20);

  if (!conversations) return [];

  // Get last message for each conversation
  const result = await Promise.all(
    conversations.map(async (conv) => {
      const { data: lastMsg } = await supabase
        .from('coach_messages')
        .select('content')
        .eq('conversation_id', conv.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      return {
        id: conv.id,
        title: conv.title,
        updatedAt: conv.updated_at,
        lastMessage: lastMsg?.content?.slice(0, 50),
      };
    })
  );

  return result;
}

export async function getConversationMessages(
  conversationId: string
): Promise<Array<{ role: 'user' | 'assistant'; content: string; createdAt: string }>> {
  const userId = await getInternalUserId();
  if (!userId) return [];

  const supabase = createServerClient();

  // Verify conversation belongs to user
  const { data: conv } = await supabase
    .from('coach_conversations')
    .select('id')
    .eq('id', conversationId)
    .eq('user_id', userId)
    .single();

  if (!conv) return [];

  const { data: messages } = await supabase
    .from('coach_messages')
    .select('role, content, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  return (
    messages?.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
      createdAt: m.created_at,
    })) || []
  );
}

export async function deleteConversation(
  conversationId: string
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  const { error } = await supabase
    .from('coach_conversations')
    .update({ is_active: false })
    .eq('id', conversationId)
    .eq('user_id', userId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/coach/chat');
  return { success: true };
}

// =============================================
// NOTIFICATION PREFERENCES
// =============================================

export interface NotificationPrefs {
  morningEnabled: boolean;
  morningTime: string;
  eveningEnabled: boolean;
  eveningTime: string;
  weeklyEnabled: boolean;
  timezone: string;
}

export async function getNotificationPreferences(): Promise<NotificationPrefs | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  const supabase = createServerClient();

  const { data } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (!data) {
    // Return defaults
    return {
      morningEnabled: true,
      morningTime: '08:00',
      eveningEnabled: true,
      eveningTime: '20:00',
      weeklyEnabled: true,
      timezone: 'America/New_York',
    };
  }

  return {
    morningEnabled: data.morning_enabled,
    morningTime: data.morning_time,
    eveningEnabled: data.evening_enabled,
    eveningTime: data.evening_time,
    weeklyEnabled: data.weekly_enabled,
    timezone: data.timezone,
  };
}

export async function saveNotificationPreferences(
  prefs: NotificationPrefs
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  const { error } = await supabase.from('notification_preferences').upsert({
    user_id: userId,
    morning_enabled: prefs.morningEnabled,
    morning_time: prefs.morningTime,
    evening_enabled: prefs.eveningEnabled,
    evening_time: prefs.eveningTime,
    weekly_enabled: prefs.weeklyEnabled,
    timezone: prefs.timezone,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/coach');
  return { success: true };
}

export async function savePushToken(
  token: string,
  platform: 'ios' | 'android' | 'web'
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  const { error } = await supabase.from('notification_preferences').upsert({
    user_id: userId,
    push_token: token,
    device_platform: platform,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

// =============================================
// WORKOUT SESSION SUMMARY
// =============================================

export async function generateSessionSummary(
  data: Omit<WorkoutSummaryData, 'gender'>
): Promise<string | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  const context = await getUserContext(userId);
  return generateWorkoutSummary({ ...data, gender: context.gender });
}

// =============================================
// PHASE REVIEW
// =============================================

export async function getPhaseReview(): Promise<{
  phaseNumber: number;
  summary: string;
  recommendation: string;
  data: PhaseReviewData;
} | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get current phase
  const { data: phase } = await supabase
    .from('nutrition_phases')
    .select('*')
    .eq('user_id', userId)
    .is('end_date', null)
    .order('phase_number', { ascending: false })
    .limit(1)
    .single();

  if (!phase) return null;

  // Check if phase is 4 weeks old
  const startDate = new Date(phase.start_date);
  const weeksSinceStart = Math.floor(
    (new Date().getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000)
  );

  if (weeksSinceStart < 4) return null;

  // Get weights for the phase
  const { data: weights } = await supabase
    .from('weight_logs')
    .select('weight_lbs, log_date')
    .eq('user_id', userId)
    .gte('log_date', phase.start_date)
    .order('log_date', { ascending: true });

  if (!weights?.length) return null;

  const startWeight = weights[0].weight_lbs;
  const endWeight = weights[weights.length - 1].weight_lbs;
  const weeklyChange = (endWeight - startWeight) / weeksSinceStart;

  // Get workout stats
  const { count: workoutsCompleted } = await supabase
    .from('completed_workouts')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('workout_date', phase.start_date);

  // Get nutrition stats
  const { data: foodLogs } = await supabase
    .from('food_logs')
    .select('calories')
    .eq('user_id', userId)
    .gte('log_date', phase.start_date);

  const avgCalories = foodLogs?.length
    ? Math.round(
        foodLogs.reduce((sum, l) => sum + (l.calories || 0), 0) / foodLogs.length
      )
    : phase.starting_calories || 2000;

  // Get preferences for workout target
  const { data: prefs } = await supabase
    .from('workout_preferences')
    .select('lifting_days_per_week, cardio_days_per_week')
    .eq('user_id', userId)
    .single();

  const weeklyWorkoutTarget = prefs
    ? prefs.lifting_days_per_week + prefs.cardio_days_per_week
    : 4;
  const workoutsTarget = weeklyWorkoutTarget * weeksSinceStart;

  const targetChange = phase.target_weekly_change || -0.75;
  const offTrack = Math.abs(weeklyChange - targetChange) > 0.25;

  // Calculate recommended calories
  let recommendedCalories: number | undefined;
  if (offTrack) {
    const currentCalories = phase.starting_calories || avgCalories;
    if (weeklyChange > targetChange) {
      // Losing too slow or gaining
      recommendedCalories = currentCalories - 200;
    } else {
      // Losing too fast
      recommendedCalories = currentCalories + 100;
    }
  }

  // Get user context for gender
  const context = await getUserContext(userId);

  const reviewData: PhaseReviewData = {
    phaseNumber: phase.phase_number,
    startWeight,
    endWeight,
    weeklyChange,
    targetChange,
    avgCalories,
    targetCalories: phase.starting_calories || 2000,
    workoutsCompleted: workoutsCompleted || 0,
    workoutsTarget,
    recommendedCalories,
    gender: context.gender,
  };

  const { summary, recommendation } = await generatePhaseReview(reviewData);

  return {
    phaseNumber: phase.phase_number,
    summary,
    recommendation,
    data: reviewData,
  };
}

export async function completePhaseReview(
  decision: 'accepted' | 'declined' | 'modified',
  newCalories?: number
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();
  const today = new Date().toISOString().split('T')[0];

  // Get current phase
  const { data: phase } = await supabase
    .from('nutrition_phases')
    .select('*')
    .eq('user_id', userId)
    .is('end_date', null)
    .order('phase_number', { ascending: false })
    .limit(1)
    .single();

  if (!phase) return { success: false, error: 'No active phase' };

  // Get latest weight
  const { data: weight } = await supabase
    .from('weight_logs')
    .select('weight_lbs')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .limit(1)
    .single();

  const endWeight = weight?.weight_lbs || phase.starting_weight;
  const endCalories = newCalories || phase.starting_calories;

  // Close current phase
  const { error: closeError } = await supabase
    .from('nutrition_phases')
    .update({
      end_date: today,
      ending_weight: endWeight,
      ending_calories: endCalories,
      user_decision: decision,
    })
    .eq('id', phase.id);

  if (closeError) {
    return { success: false, error: closeError.message };
  }

  // Start new phase
  const { error: newPhaseError } = await supabase.from('nutrition_phases').insert({
    user_id: userId,
    phase_number: phase.phase_number + 1,
    start_date: today,
    starting_calories: endCalories,
    starting_weight: endWeight,
    target_weekly_change: phase.target_weekly_change,
    user_decision: 'pending',
  });

  if (newPhaseError) {
    return { success: false, error: newPhaseError.message };
  }

  // Update program macros if calories changed
  if (newCalories && newCalories !== phase.starting_calories) {
    const { data: program } = await supabase
      .from('programs')
      .select('id, template_snapshot')
      .eq('user_id', userId)
      .eq('status', 'active')
      .single();

    if (program) {
      const updatedSnapshot = {
        ...program.template_snapshot,
        macros: {
          ...program.template_snapshot.macros,
          calories: newCalories,
        },
      };

      await supabase
        .from('programs')
        .update({ template_snapshot: updatedSnapshot })
        .eq('id', program.id);
    }
  }

  revalidatePath('/nutrition');
  revalidatePath('/coach');
  return { success: true };
}
