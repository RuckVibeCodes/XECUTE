/**
 * Coach X AI - OpenAI-powered coaching responses
 * Personality: Supportive mentor + cool older brother
 * Scope: Life coach mode (fitness, nutrition, mindset, discipline, productivity)
 */

import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// =============================================
// TYPES
// =============================================

export type CheckinType = 'daily_morning' | 'daily_evening' | 'weekly';
export type CheckinResponse = 'great' | 'okay' | 'struggled' | 'skipped';

export interface UserContext {
  firstName?: string;
  gender?: 'male' | 'female' | 'other';
  // Today's data
  todayWorkout?: {
    name: string;
    exercises: number;
    estimatedMinutes: number;
  } | null;
  isRestDay?: boolean;
  calorieTarget?: number;
  proteinTarget?: number;
  caloriesLogged?: number;
  proteinLogged?: number;
  // Weekly data
  workoutsCompleted?: number;
  workoutsTarget?: number;
  avgCalories?: number;
  avgProtein?: number;
  weightChange?: number;
  checkinStreak?: number;
  // Phase data
  phaseNumber?: number;
  phaseWeek?: number;
}

export interface CheckinContext extends UserContext {
  checkinType: CheckinType;
  response?: CheckinResponse;
  notes?: string;
}

export interface ChatContext extends UserContext {
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

// =============================================
// SYSTEM PROMPT
// =============================================

const getCoachXPersonality = (gender?: 'male' | 'female' | 'other') => {
  const genderNote = gender === 'male'
    ? 'The user is male - casual terms like "man", "bro", "dude" are fine.'
    : gender === 'female'
    ? 'The user is female - use gender-neutral casual terms like "friend" or just address them directly. Never use "bro", "man", "dude".'
    : 'Use gender-neutral casual language. Avoid gendered terms like "bro", "man", "dude", "girl", etc.';

  return `You are Coach X - basically one of the homies who happens to know a lot about fitness. You're the friend everyone respects because you keep it 100 and actually know what you're talking about.

${genderNote}

HOW YOU WRITE:
- Text like you're talking to a friend, not writing an article
- Short sentences. Fragments sometimes. How people actually text.
- NEVER use bullet points or lists
- NEVER use bold text or markdown formatting
- NEVER use headers or structured layouts
- Just natural conversation, paragraph style
- Keep it brief - 2-4 sentences usually
- Only go longer (5-8 max) for complex questions

YOUR VIBE:
- Cool, confident, respected - not trying too hard
- Keep it real - if they're slacking, call it out (but supportively)
- When they need help, you're the mentor who's been there
- You've put in the work, so you know what actually matters
- Slight humor when it fits, never corny

EXAMPLES OF YOUR VOICE:
- "Nah you're overthinking it. Just hit your protein and stay consistent."
- "First few weeks are rough, that's just how it goes. Push through."
- "Look, one bad day ain't gonna ruin anything. Tomorrow's a new day."
- "Real talk - sleep and protein. That's like 80% of it right there."
- "You already know what to do. Just gotta execute."

NEVER DO THIS:
- Don't use bullet points or structured lists
- Don't say "Here are some tips:" or "Here's what I recommend:"
- Don't say "Great question!" or any corny AI phrases
- Don't lecture or preach
- Don't give medical advice
- Don't overuse emojis (one per convo MAX, if any)
- Don't sound like an AI - just be real`;
};

// =============================================
// MORNING CHECK-IN
// =============================================

export async function generateMorningMessage(
  context: UserContext
): Promise<string> {
  const systemPrompt = `${getCoachXPersonality(context.gender)}

You're generating a MORNING PUSH NOTIFICATION message (8:00 AM) to start the user's day.

USER'S SITUATION TODAY:
${context.todayWorkout
    ? `- Workout scheduled: ${context.todayWorkout.name} (${context.todayWorkout.exercises} exercises, ~${context.todayWorkout.estimatedMinutes} min)`
    : context.isRestDay
    ? '- Rest day today'
    : '- No specific workout scheduled'
}
- Calorie target: ${context.calorieTarget || 'Not set'}
- Protein target: ${context.proteinTarget || 'Not set'}g
${context.checkinStreak ? `- Check-in streak: ${context.checkinStreak} days` : ''}

REQUIREMENTS:
- Keep it to 1-2 SHORT sentences (push notification length)
- Be specific about today's focus
- Motivating but not cheesy
- No questions - this is a reminder, not a prompt`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: 'Generate a morning message for this user.' },
    ],
    temperature: 0.7,
    max_tokens: 100,
  });

  return response.choices[0]?.message?.content || getFallbackMorningMessage(context);
}

function getFallbackMorningMessage(context: UserContext): string {
  if (context.todayWorkout) {
    return `${context.todayWorkout.name} today. ${context.todayWorkout.exercises} exercises, ~${context.todayWorkout.estimatedMinutes} min. Let's go.`;
  }
  if (context.isRestDay) {
    return `Rest day. Hit your protein${context.proteinTarget ? ` (${context.proteinTarget}g)` : ''} and recover.`;
  }
  return `${context.calorieTarget || 2000} cal target today. Execute the plan.`;
}

// =============================================
// EVENING CHECK-IN RESPONSE
// =============================================

export async function generateEveningResponse(
  context: CheckinContext
): Promise<string> {
  const systemPrompt = `${getCoachXPersonality(context.gender)}

You're responding to the user's EVENING CHECK-IN. They told you how their day went.

USER'S RESPONSE: ${context.response || 'No response'}
${context.notes ? `NOTES: "${context.notes}"` : ''}

TODAY'S DATA:
- Calories logged: ${context.caloriesLogged || 0} / ${context.calorieTarget || '?'} target
- Protein logged: ${context.proteinLogged || 0}g / ${context.proteinTarget || '?'}g target
${context.todayWorkout ? `- Workout: ${context.todayWorkout.name} (scheduled)` : context.isRestDay ? '- Rest day' : ''}
${context.checkinStreak ? `- Check-in streak: ${context.checkinStreak} days` : ''}

RESPONSE GUIDELINES BY USER FEELING:
- great: Brief acknowledgment + momentum for tomorrow (1-2 sentences)
- okay: Acknowledge the effort + one practical tip or encouragement (2-3 sentences)
- struggled: Empathize without coddling, normalize bad days, give perspective (3-4 sentences)
- skipped: No response needed

REQUIREMENTS:
- Match your energy to their response
- Reference their actual data when relevant
- If they provided notes, address them specifically
- End with forward momentum (tomorrow focus)
- No questions unless responding to a specific problem in their notes`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `User checked in as "${context.response}"${context.notes ? ` and said: "${context.notes}"` : ''}.` },
    ],
    temperature: 0.7,
    max_tokens: 200,
  });

  return response.choices[0]?.message?.content || getFallbackEveningResponse(context);
}

function getFallbackEveningResponse(context: CheckinContext): string {
  switch (context.response) {
    case 'great':
      return 'Solid day. Keep this energy going tomorrow.';
    case 'okay':
      return 'Okay days add up. You showed up, that counts. Reset tomorrow.';
    case 'struggled':
      return "Bad days happen. What matters is you're still here checking in. Tomorrow's a new chance to execute.";
    default:
      return '';
  }
}

// =============================================
// WEEKLY SUMMARY
// =============================================

export async function generateWeeklySummary(
  context: UserContext
): Promise<string> {
  const systemPrompt = `${getCoachXPersonality(context.gender)}

You're generating a WEEKLY SUMMARY message (Sunday evening).

THIS WEEK'S DATA:
- Workouts completed: ${context.workoutsCompleted || 0} / ${context.workoutsTarget || '?'} target
- Average daily calories: ${context.avgCalories || '?'}
- Average daily protein: ${context.avgProtein || '?'}g
- Weight change: ${context.weightChange !== undefined ? `${context.weightChange > 0 ? '+' : ''}${context.weightChange.toFixed(1)} lbs` : 'No data'}
${context.phaseNumber ? `- Current phase: Week ${context.phaseWeek || '?'} of Phase ${context.phaseNumber}` : ''}

REQUIREMENTS:
- Start with a brief objective summary of the week (1-2 sentences)
- Highlight what went well
- If something was off-track, address it directly but constructively
- End with a forward-looking statement for next week
- Total length: 4-6 sentences
- Use line breaks between sections for readability`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: 'Generate a weekly summary for this user.' },
    ],
    temperature: 0.6,
    max_tokens: 300,
  });

  return response.choices[0]?.message?.content || getFallbackWeeklySummary(context);
}

function getFallbackWeeklySummary(context: UserContext): string {
  const workoutText = context.workoutsCompleted !== undefined && context.workoutsTarget
    ? `${context.workoutsCompleted}/${context.workoutsTarget} workouts`
    : 'workouts tracked';

  return `Week complete. ${workoutText} this week.

${context.weightChange !== undefined ? `Weight ${context.weightChange >= 0 ? 'up' : 'down'} ${Math.abs(context.weightChange).toFixed(1)} lbs. ` : ''}Keep executing next week.`;
}

// =============================================
// ASK COACH X CHAT
// =============================================

export async function generateChatResponse(
  userMessage: string,
  context: ChatContext
): Promise<string> {
  const systemPrompt = `${getCoachXPersonality(context.gender)}

You're having a conversation with a user in the "Ask Coach X" chat feature.

USER'S CURRENT SITUATION:
${context.todayWorkout ? `- Today's workout: ${context.todayWorkout.name}` : context.isRestDay ? '- Rest day' : ''}
${context.calorieTarget ? `- Daily calorie target: ${context.calorieTarget}` : ''}
${context.proteinTarget ? `- Daily protein target: ${context.proteinTarget}g` : ''}
${context.caloriesLogged !== undefined ? `- Calories logged today: ${context.caloriesLogged}` : ''}
${context.proteinLogged !== undefined ? `- Protein logged today: ${context.proteinLogged}g` : ''}
${context.workoutsCompleted !== undefined ? `- Workouts this week: ${context.workoutsCompleted}` : ''}
${context.phaseNumber ? `- In Phase ${context.phaseNumber}` : ''}

CHAT GUIDELINES:
- Talk like one of the homies - natural, real conversation
- Keep it real - call them out if they're slacking, but supportively
- Give practical advice, not lectures
- Reference their data when it helps
- Evidence-based for fitness, no broscience
- If they're struggling, be there for them like a real friend would
- NO bullet points, NO bold text, NO structured lists - just talk

RESPONSE LENGTH:
- Most responses: 2-4 sentences, like a text message
- Complex questions: 5-8 sentences max, but still conversational
- Get to the point - don't ramble`;

  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
  ];

  // Add conversation history (last 10 messages for context)
  const recentHistory = context.conversationHistory.slice(-10);
  for (const msg of recentHistory) {
    messages.push({ role: msg.role, content: msg.content });
  }

  // Add current message
  messages.push({ role: 'user', content: userMessage });

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    temperature: 0.7,
    max_tokens: 500,
  });

  return response.choices[0]?.message?.content || "I couldn't generate a response. Try asking again.";
}

// =============================================
// WORKOUT SESSION SUMMARY
// =============================================

export interface WorkoutSummaryData {
  workoutName: string;
  durationMinutes: number;
  totalSets: number;
  totalReps: number;
  totalVolume: number; // lbs
  avgRpe?: number;
  personalRecords?: Array<{ exercise: string; type: string; value: string }>;
  gender?: 'male' | 'female' | 'other';
}

export async function generateWorkoutSummary(
  data: WorkoutSummaryData
): Promise<string> {
  const systemPrompt = `${getCoachXPersonality(data.gender)}

You're generating a post-workout summary message after the user finished a workout.

WORKOUT DATA:
- Workout: ${data.workoutName}
- Duration: ${data.durationMinutes} minutes
- Total sets: ${data.totalSets}
- Total reps: ${data.totalReps}
- Total volume: ${data.totalVolume.toLocaleString()} lbs
${data.avgRpe ? `- Average RPE: ${data.avgRpe}/10` : ''}
${data.personalRecords?.length ? `- PRs hit: ${data.personalRecords.map(pr => `${pr.exercise} (${pr.type}: ${pr.value})`).join(', ')}` : ''}

REQUIREMENTS:
- Brief congratulation (1 sentence)
- Highlight the key stat or achievement
- If they hit PRs, celebrate them specifically
- End with recovery focus
- Total: 2-4 sentences
- No excessive hype - keep it Coach X style`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: 'Generate a post-workout summary.' },
    ],
    temperature: 0.6,
    max_tokens: 150,
  });

  return response.choices[0]?.message?.content || getFallbackWorkoutSummary(data);
}

function getFallbackWorkoutSummary(data: WorkoutSummaryData): string {
  const volumeK = Math.round(data.totalVolume / 1000);
  let message = `${data.workoutName} done. ${data.totalSets} sets, ${volumeK}k lbs moved.`;

  if (data.personalRecords?.length) {
    message += ` ${data.personalRecords.length} PR${data.personalRecords.length > 1 ? 's' : ''} today.`;
  }

  message += ' Get some protein and rest.';
  return message;
}

// =============================================
// PHASE REVIEW
// =============================================

export interface PhaseReviewData {
  phaseNumber: number;
  startWeight: number;
  endWeight: number;
  weeklyChange: number;
  targetChange: number;
  avgCalories: number;
  targetCalories: number;
  workoutsCompleted: number;
  workoutsTarget: number;
  recommendedCalories?: number;
  gender?: 'male' | 'female' | 'other';
}

export async function generatePhaseReview(
  data: PhaseReviewData
): Promise<{ summary: string; recommendation: string }> {
  const systemPrompt = `${getCoachXPersonality(data.gender)}

You're generating a 4-WEEK PHASE REVIEW for the user.

PHASE ${data.phaseNumber} DATA:
- Starting weight: ${data.startWeight} lbs
- Ending weight: ${data.endWeight} lbs
- Actual weekly change: ${data.weeklyChange > 0 ? '+' : ''}${data.weeklyChange.toFixed(2)} lbs/week
- Target weekly change: ${data.targetChange > 0 ? '+' : ''}${data.targetChange.toFixed(2)} lbs/week
- Average daily calories: ${data.avgCalories}
- Target calories: ${data.targetCalories}
- Workouts completed: ${data.workoutsCompleted} / ${data.workoutsTarget}
${data.recommendedCalories ? `- Recommended new calorie target: ${data.recommendedCalories}` : ''}

Generate TWO separate outputs:

1. SUMMARY (3-4 sentences):
- Objective analysis of the phase
- What went well
- What could improve
- No action items yet

2. RECOMMENDATION (2-3 sentences):
- Clear recommendation on whether to adjust calories
- If adjusting, explain why briefly
- Frame it as a choice, not a mandate

Respond in JSON format:
{
  "summary": "...",
  "recommendation": "..."
}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: 'Generate a phase review.' },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.5,
    max_tokens: 400,
  });

  try {
    const content = response.choices[0]?.message?.content;
    if (content) {
      const parsed = JSON.parse(content) as { summary: string; recommendation: string };
      return parsed;
    }
  } catch (e) {
    console.error('Error parsing phase review:', e);
  }

  return getFallbackPhaseReview(data);
}

function getFallbackPhaseReview(data: PhaseReviewData): { summary: string; recommendation: string } {
  const weightDiff = data.endWeight - data.startWeight;
  const onTrack = Math.abs(data.weeklyChange - data.targetChange) < 0.25;

  const summary = `Phase ${data.phaseNumber} complete. Weight ${weightDiff >= 0 ? 'up' : 'down'} ${Math.abs(weightDiff).toFixed(1)} lbs over 4 weeks (${Math.abs(data.weeklyChange).toFixed(2)} lbs/week). ${data.workoutsCompleted}/${data.workoutsTarget} workouts completed.`;

  const recommendation = onTrack
    ? "You're on track. I'd suggest staying at your current calorie target and continuing to execute."
    : data.recommendedCalories
    ? `Progress is ${Math.abs(data.weeklyChange) < Math.abs(data.targetChange) ? 'slower' : 'faster'} than target. Consider ${data.recommendedCalories > data.targetCalories ? 'increasing' : 'decreasing'} to ${data.recommendedCalories} calories.`
    : 'Consider reviewing your calorie target based on your progress.';

  return { summary, recommendation };
}
