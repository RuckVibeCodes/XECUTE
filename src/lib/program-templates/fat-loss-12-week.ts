import { ProgramTemplate } from '@/lib/types';

export const FAT_LOSS_PROGRAM: ProgramTemplate = {
  id: 'fat-loss-12-week',
  name: '12-Week Fat Loss',
  description: 'Structured fat loss program with flexible training schedule',
  duration_weeks: 12,
  goal_type: 'cut',
  stepGoal: 10000,

  macros: {
    // Default macros (will be overridden by personalized calculation)
    calories: 2300,
    protein: 200,
    carbs: 200,
    fat: 70,
  },

  schedule: {
    monday: { type: 'lift', label: 'Upper Body' },
    tuesday: { type: 'lift', label: 'Lower Body' },
    wednesday: { type: 'rest', label: 'Active Recovery' },
    thursday: { type: 'lift', label: 'Push' },
    friday: { type: 'rest', label: 'Rest' },
    saturday: { type: 'lift', label: 'Pull' },
    sunday: { type: 'cardio', label: 'Walk + Steam' },
  },

  bnns: [
    {
      name: 'Workout Completed',
      points: 25,
      is_primary: true,
      // No time constraint - complete any time during the day
    },
    {
      name: 'Protein Target Hit',
      points: 25,
      is_primary: true,
    },
    {
      name: 'Steps/Cardio',
      points: 20,
      is_primary: true,
    },
    {
      name: 'Sleep ≥ 7h',
      points: 20,
      is_primary: true,
    },
    {
      name: 'Hydration Target Hit',
      points: 10,
      is_primary: false,
    },
  ],

  rules: [
    'Complete workouts on scheduled days',
    'Hit your daily protein target',
    'No alcohol on training days',
    'Weekly weigh-in on Sunday morning',
  ],

  weeklyGuidance: {
    1: {
      title: 'Foundation Week',
      message: "Focus on building the habit. Don't chase perfection—chase consistency. Hit your workouts, nail your protein.",
      missedYesterday: 'First week wobbles are normal. Reset now and stack a clean day.',
    },
    2: {
      title: 'Settling In',
      message: 'The novelty is fading. This is where discipline starts. Your body is adapting—trust the process.',
      missedYesterday: "One day doesn't define the week. Get back on track today.",
    },
    3: {
      title: 'First Checkpoint',
      message: 'Three weeks in. You should feel a rhythm forming. If not, audit your sleep and meal prep.',
      missedYesterday: 'Momentum matters more than perfection. Today is your reset point.',
    },
    4: {
      title: 'Building Momentum',
      message: "Week 4—you're past the hardest part. The habits are forming. Now protect them.",
      missedYesterday: 'Slip-ups happen. What matters is what you do in the next 24 hours.',
    },
    5: {
      title: 'The Grind',
      message: "Middle of the program. This is where most people quit. You're not most people. Keep showing up.",
      missedYesterday: 'The grind gets everyone sometimes. Shake it off and execute today.',
    },
    6: {
      title: 'Halfway Point',
      message: "Six weeks down, six to go. Take a moment to notice what's changed—energy, clothes fit, strength.",
      missedYesterday: "Halfway there. Don't let one day derail six weeks of work.",
    },
    7: {
      title: 'Refinement Phase',
      message: 'Your body knows the routine now. Focus on execution quality—sleep timing, meal prep efficiency.',
      missedYesterday: 'Use today to refine, not recover. You know what to do.',
    },
    8: {
      title: 'Pushing Through',
      message: 'Week 8. Fatigue might be creeping in. This is mental now. Your body can handle it.',
      missedYesterday: 'Fatigue is real but temporary. One strong day rebuilds momentum.',
    },
    9: {
      title: 'Final Quarter',
      message: "Last 4 weeks start now. Everything you've built leads here. Time to sharpen up.",
      missedYesterday: 'The final stretch is no time for regret. Focus forward.',
    },
    10: {
      title: 'Locking In',
      message: 'Three weeks left. Every workout counts. Every protein target matters. No coasting.',
      missedYesterday: "You didn't come this far to fall short. Lock in today.",
    },
    11: {
      title: 'The Home Stretch',
      message: "Almost there. You can see the finish line. Don't negotiate with yourself now.",
      missedYesterday: 'One week left after this. Make these days count.',
    },
    12: {
      title: 'Final Week',
      message: "Last week. You've built something real. Finish strong and take your final photos.",
      missedYesterday: 'Final days. Leave nothing on the table. Execute.',
    },
  },
};

// Aggressive tone variations for goal_rate='aggressive'
export const FAT_LOSS_PROGRAM_AGGRESSIVE_GUIDANCE: Record<number, { title: string; message: string; missedYesterday: string }> = {
  1: {
    title: 'Week 1: No Excuses',
    message: "You chose aggressive. That means every rep, every gram of protein, every hour of sleep matters. Execute with intensity.",
    missedYesterday: 'Day one of aggressive mode and already slipping? Reset hard. Now.',
  },
  2: {
    title: 'Week 2: Prove It',
    message: "Aggressive pace requires aggressive discipline. Your body is capable. Your mind needs to match.",
    missedYesterday: "Missed days on aggressive mode compound fast. Don't let it happen twice.",
  },
  3: {
    title: 'Week 3: Momentum',
    message: "You're building speed. The deficit is working. Don't coast—accelerate.",
    missedYesterday: "Recovery is allowed. Excuses aren't. Get back to work.",
  },
  4: {
    title: 'Week 4: Intensity Check',
    message: "One month at aggressive pace. You should be seeing results. If not, audit everything.",
    missedYesterday: "Aggressive mode has no room for slip-ups. Lock back in.",
  },
  5: {
    title: 'Week 5: The Test',
    message: "This is where aggressive gets hard. Your body is adapting. Push through the plateau.",
    missedYesterday: "Fatigue is not failure. Missing again would be. Execute.",
  },
  6: {
    title: 'Week 6: Halfway',
    message: "Six weeks of aggressive effort. You're different now. Keep the pressure on.",
    missedYesterday: "Halfway through and you're slowing down? Unacceptable. Go.",
  },
  7: {
    title: 'Week 7: No Retreat',
    message: "Past the midpoint. Every workout from here shapes your final result. No wasted days.",
    missedYesterday: "You didn't choose aggressive to play it safe. Recover and attack.",
  },
  8: {
    title: 'Week 8: Mental Fortitude',
    message: "Aggressive mode tests your mind more than your body. Stay sharp. Stay hungry.",
    missedYesterday: "Week 8 fatigue is real. But so is your goal. Which matters more?",
  },
  9: {
    title: 'Week 9: Final Push Begins',
    message: "Four weeks left. Aggressive pace pays off now. Maximum effort, maximum results.",
    missedYesterday: "Final stretch. No more missed days. Period.",
  },
  10: {
    title: 'Week 10: Relentless',
    message: "Three weeks of pure execution ahead. Be relentless. Be unstoppable.",
    missedYesterday: "So close to the end. Don't throw it away now.",
  },
  11: {
    title: 'Week 11: Finish Line in Sight',
    message: "One more week after this. Everything you've sacrificed leads here. Dominate.",
    missedYesterday: "Penultimate week. Make every second count.",
  },
  12: {
    title: 'Week 12: Finish What You Started',
    message: "Final week. You chose aggressive. Now finish aggressive. Leave nothing behind.",
    missedYesterday: "Last days. Your future self is watching. Don't disappoint them.",
  },
};
