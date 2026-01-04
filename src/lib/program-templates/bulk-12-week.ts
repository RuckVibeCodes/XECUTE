import { ProgramTemplate } from '@/lib/types';

export const BULK_PROGRAM: ProgramTemplate = {
  id: 'bulk-12-week',
  name: '12-Week Muscle Building',
  description: 'Maximize muscle gain with a structured calorie surplus',
  duration_weeks: 12,
  goal_type: 'bulk',
  stepGoal: 6000,

  macros: {
    // Default macros (will be overridden by personalized calculation)
    calories: 2800,
    protein: 190,
    carbs: 320,
    fat: 80,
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
      points: 30,
      is_primary: true,
    },
    {
      name: 'Protein Target Hit',
      points: 25,
      is_primary: true,
    },
    {
      name: 'Steps/Cardio',
      points: 10,
      is_primary: true,
    },
    {
      name: 'Sleep ≥ 7h',
      points: 25,
      is_primary: true,
    },
    {
      name: 'Hydration Target Hit',
      points: 10,
      is_primary: false,
    },
  ],

  rules: [
    'Progressive overload every session—add weight or reps',
    'Eat in a surplus—you cannot build muscle in a deficit',
    'Prioritize compound movements and recovery',
    'Accept some fat gain—it comes with the territory',
  ],

  weeklyGuidance: {
    1: {
      title: 'Foundation Week',
      message: "Time to grow. Eat big, lift heavy, sleep hard. The surplus is your friend—embrace the extra food and fuel your gains.",
      missedYesterday: "First week sets the tone. Missing workouts now creates bad habits. Get back in the gym.",
    },
    2: {
      title: 'Fueling Growth',
      message: "Week 2: The surplus might feel like a lot of food. That's good—your body needs the fuel to build. Push harder in the gym.",
      missedYesterday: "Muscles grow from stimulus + fuel. You have the fuel—don't skip the stimulus.",
    },
    3: {
      title: 'Progressive Overload',
      message: "Three weeks in. Every session should be slightly harder than the last. More weight, more reps, more intensity. That's how we grow.",
      missedYesterday: "A missed workout is a missed growth opportunity. They don't come back. Execute today.",
    },
    4: {
      title: 'First Gains Visible',
      message: "One month of bulking complete. You should feel fuller, stronger, bigger. The scale should be creeping up. Keep pushing.",
      missedYesterday: "A month of work builds momentum. Don't throw it away with consecutive misses.",
    },
    5: {
      title: 'Strength Climbing',
      message: "Week 5: Your lifts should be noticeably heavier than Week 1. If not, eat more and sleep more. The body grows during recovery.",
      missedYesterday: "Growth phase demands consistency. Get back under the bar.",
    },
    6: {
      title: 'Halfway to Bigger',
      message: "Six weeks of dedicated growth. Compare your current strength to Day 1. That progress is new muscle. Keep feeding the machine.",
      missedYesterday: "Halfway through your bulk. Don't coast now—this is where gains accelerate.",
    },
    7: {
      title: 'Embrace the Process',
      message: "You might feel less lean—that's part of bulking. The muscle underneath is growing. Trust the process and keep lifting heavy.",
      missedYesterday: "One bad day doesn't kill a bulk. But letting it become a habit will. Refocus.",
    },
    8: {
      title: 'Peak Performance',
      message: "Week 8: You should be hitting PRs regularly. The surplus and consistent training are compounding. Ride the wave.",
      missedYesterday: "You're in peak building mode. Missing workouts now wastes the fuel you're consuming.",
    },
    9: {
      title: 'Final Quarter Push',
      message: "Last 4 weeks. This is where serious size gets built. Every workout is an opportunity to grow. Don't leave gains on the table.",
      missedYesterday: "Three weeks left of dedicated growth. Make every session count.",
    },
    10: {
      title: 'Maximum Effort',
      message: "Two weeks after this one. Push for new PRs. The strength you build now stays with you long after the bulk ends.",
      missedYesterday: "So close to finishing strong. Don't let up now.",
    },
    11: {
      title: 'Cementing Gains',
      message: "Penultimate week. Your body has grown significantly. One more week to cement these gains before the bulk ends.",
      missedYesterday: "One week left. Finish your bulk with the intensity you started with.",
    },
    12: {
      title: 'Bulk Complete',
      message: "Final week. You've eaten, lifted, and grown for 12 weeks. Compare your strength and size to Day 1. That transformation is yours.",
      missedYesterday: "Last days of your bulk. Leave nothing behind. Finish with a PR.",
    },
  },
};

// Aggressive tone variations for goal_rate='aggressive' (full bulk)
export const BULK_PROGRAM_AGGRESSIVE_GUIDANCE: Record<number, { title: string; message: string; missedYesterday: string }> = {
  1: {
    title: 'Week 1: Go Big',
    message: "Full bulk mode. 15% surplus means you eat like you mean it. Every workout should leave you destroyed. Growth demands sacrifice.",
    missedYesterday: "You chose full bulk for maximum gains. Missing Day 1 workouts? Unacceptable. Get in the gym.",
  },
  2: {
    title: 'Week 2: Feed the Machine',
    message: "Full bulk means full commitment. The food might feel excessive—it's not. Your body is a furnace. Feed it.",
    missedYesterday: "Full bulk with missed workouts is just getting fat. Get back to lifting.",
  },
  3: {
    title: 'Week 3: Intensity Up',
    message: "Three weeks of full bulk. Your lifts should already be climbing fast. The surplus is working—now match it with effort.",
    missedYesterday: "Full bulk demands full consistency. No excuses. Lift today.",
  },
  4: {
    title: 'Week 4: Visible Growth',
    message: "One month of aggressive bulking. You should look noticeably bigger. The strength gains should be significant. Keep pushing.",
    missedYesterday: "A month of full bulk wasted by inconsistency? Not on your watch. Execute.",
  },
  5: {
    title: 'Week 5: No Ceiling',
    message: "Full bulk is about testing limits. What's your bench now vs Week 1? Squat? Deadlift? The numbers should be climbing fast.",
    missedYesterday: "Missing workouts on full bulk is leaving size on the table. Get after it.",
  },
  6: {
    title: 'Week 6: Halfway Beast',
    message: "Six weeks of full bulk. You're bigger, stronger, and more powerful. Don't slow down—the second half builds on this foundation.",
    missedYesterday: "Halfway through full bulk. The gains are compounding. Don't break the chain.",
  },
  7: {
    title: 'Week 7: Own the Surplus',
    message: "Full bulk isn't for everyone. You're doing what most won't—eating big and lifting bigger. The size you're building is earned.",
    missedYesterday: "Full bulk with missed sessions is just eating extra. Get back to earning it.",
  },
  8: {
    title: 'Week 8: Peak Strength',
    message: "Week 8 of aggressive bulking. You should be hitting lifetime PRs. The combination of surplus and consistency is unstoppable.",
    missedYesterday: "Peak building phase. Every missed workout is gains left behind. Not today.",
  },
  9: {
    title: 'Week 9: Final Push',
    message: "Last quarter of full bulk. This is where champions are made. Max effort, max food, max recovery. Leave nothing in reserve.",
    missedYesterday: "Three weeks left of full bulk. Make them count or the surplus was wasted.",
  },
  10: {
    title: 'Week 10: All Out',
    message: "Two weeks after this. Full bulk demands full commitment until the end. Push for PRs every single session.",
    missedYesterday: "So close to the finish. Full bulk rewards those who finish strong.",
  },
  11: {
    title: 'Week 11: Final Form',
    message: "Penultimate week of full bulk. Your body has transformed. One more week to cement the size you've built.",
    missedYesterday: "One week left. Finish your full bulk like you started—with intensity.",
  },
  12: {
    title: 'Week 12: Maximum Size',
    message: "Final week of full bulk. You chose the aggressive path and walked it. Compare your size and strength to Day 1. That's all you.",
    missedYesterday: "Last days of full bulk. Every rep counts. Finish with your biggest PR.",
  },
};
