import { ProgramTemplate } from '@/lib/types';

export const RECOMP_PROGRAM: ProgramTemplate = {
  id: 'recomp-12-week',
  name: '12-Week Body Recomp',
  description: 'Build muscle while losing fat at maintenance calories',
  duration_weeks: 12,
  goal_type: 'recomp',
  stepGoal: 8000,

  macros: {
    // Default macros (will be overridden by personalized calculation)
    calories: 2500,
    protein: 200,
    carbs: 250,
    fat: 75,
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
    },
    {
      name: 'Protein Target Hit',
      points: 25,
      is_primary: true,
    },
    {
      name: 'Steps/Cardio',
      points: 15,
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
    'Complete workouts with progressive overload focus',
    'Hit your daily protein target without fail',
    'Track measurements, not just scale weight',
    'Weekly weigh-in on Sunday morning',
  ],

  weeklyGuidance: {
    1: {
      title: 'Foundation Week',
      message: "Recomp is a marathon, not a sprint. The scale might not move much—that's the point. Focus on getting stronger and hitting protein.",
      missedYesterday: "First week is about learning the rhythm. Reset and stack a clean day.",
    },
    2: {
      title: 'Trust the Process',
      message: "Week 2: Your body is adapting. The scale may fluctuate—ignore it. Strength gains and how clothes fit matter more.",
      missedYesterday: "One off day won't derail recomp. The consistency compounds. Get back on track.",
    },
    3: {
      title: 'Building Habits',
      message: "Three weeks in. The protein habit should feel natural now. If workouts feel easier, it's time to add weight.",
      missedYesterday: "Progress isn't always linear. What matters is your response. Execute today.",
    },
    4: {
      title: 'First Month Complete',
      message: "One month of recomp done. Take progress photos—the mirror tells a better story than the scale during recomp.",
      missedYesterday: "A month of work isn't undone by one day. But two days? Don't find out.",
    },
    5: {
      title: 'The Patience Game',
      message: "Recomp rewards patience. You might not see dramatic scale changes, but your body composition is shifting. Trust the work.",
      missedYesterday: "Midway wobbles happen. The ones who push through see the best results.",
    },
    6: {
      title: 'Halfway Mark',
      message: "Six weeks—halfway there. Compare your Week 1 photos to now. The change is happening, even if the scale disagrees.",
      missedYesterday: "Halfway is not the time to slip. Recommit and finish what you started.",
    },
    7: {
      title: 'Strength Gains',
      message: "You should be noticeably stronger now. Those extra reps and heavier weights? That's new muscle being built.",
      missedYesterday: "Missing a day doesn't erase gains. But consistency accelerates them. Back to work.",
    },
    8: {
      title: 'Body Adaptation',
      message: "Your body is adapting beautifully. Clothes fitting differently? Looking leaner but same weight? That's recomp magic.",
      missedYesterday: "Week 8 fatigue is real. Push through—you're closer than you think.",
    },
    9: {
      title: 'Final Quarter Begins',
      message: "Last 4 weeks. This is where recomp really shows results. The foundation is laid—now we polish.",
      missedYesterday: "Three weeks left. Every workout counts. Don't negotiate with yourself.",
    },
    10: {
      title: 'Refinement Phase',
      message: "The muscle you've built is becoming visible. Keep protein high and workouts intense. The payoff is coming.",
      missedYesterday: "So close to the finish. One missed day is a blip—make today count.",
    },
    11: {
      title: 'Almost There',
      message: "Penultimate week. Your body has transformed even if the scale hasn't. Take measurements—they tell the real story.",
      missedYesterday: "One more week after this. Leave nothing on the table.",
    },
    12: {
      title: 'Transformation Complete',
      message: "Final week. You've built muscle and lost fat simultaneously—the hardest thing to do. Compare your Day 1 photos. That's your work.",
      missedYesterday: "Last days of the program. Finish with the intensity you started with.",
    },
  },
};

// Aggressive tone variations for goal_rate='aggressive'
export const RECOMP_PROGRAM_AGGRESSIVE_GUIDANCE: Record<number, { title: string; message: string; missedYesterday: string }> = {
  1: {
    title: 'Week 1: Set the Tone',
    message: "Aggressive recomp means aggressive consistency. Every workout, every gram of protein, every hour of sleep. No excuses from day one.",
    missedYesterday: "Day one and already slipping? Aggressive mode has no room for weak starts. Reset hard.",
  },
  2: {
    title: 'Week 2: Intensity Matters',
    message: "You chose aggressive for a reason. Push heavier, eat cleaner, sleep deeper. The slight deficit will accelerate fat loss while you build.",
    missedYesterday: "Aggressive recomp punishes missed days harder. Make up for it with intensity today.",
  },
  3: {
    title: 'Week 3: Feel the Difference',
    message: "Three weeks of aggressive execution. Your strength should be climbing while you lean out. If not, audit your protein and sleep.",
    missedYesterday: "Recovery matters more at aggressive pace. Miss a day, double down on recovery today.",
  },
  4: {
    title: 'Week 4: One Month Down',
    message: "Aggressive recomp for a month. You should see visible changes now. If the mirror doesn't show it, the lifts should.",
    missedYesterday: "A month of work. One slip doesn't define it—unless you let it become two.",
  },
  5: {
    title: 'Week 5: Mental Fortitude',
    message: "Aggressive pace tests your will mid-program. The slight deficit can wear on you. Stay locked in—the results are worth it.",
    missedYesterday: "Fatigue at aggressive pace is expected. Excuses are not. Execute.",
  },
  6: {
    title: 'Week 6: Halfway Dominant',
    message: "Six weeks of aggressive recomp. You're doing what most can't—building muscle in a deficit. Keep the pressure on.",
    missedYesterday: "Halfway through aggressive mode. This is where winners separate from quitters.",
  },
  7: {
    title: 'Week 7: Strength + Leanness',
    message: "The aggressive approach is paying off. You're getting stronger AND leaner. That's not supposed to happen—but here you are.",
    missedYesterday: "Aggressive mode demands consistency. Get back on the horse immediately.",
  },
  8: {
    title: 'Week 8: Push Through',
    message: "Week 8 at aggressive pace. Your body might be screaming. Your mind needs to be louder. Four weeks left.",
    missedYesterday: "Aggressive recomp is not for the faint-hearted. Prove you belong here.",
  },
  9: {
    title: 'Week 9: Final Push Begins',
    message: "Last quarter at aggressive pace. This is where the magic happens. Every session, every meal, every minute of sleep counts.",
    missedYesterday: "Three weeks left at aggressive. No more missed days. Period.",
  },
  10: {
    title: 'Week 10: Relentless',
    message: "Aggressive recomp demands relentless effort. You've given it for 10 weeks. Two more. Don't slow down now.",
    missedYesterday: "Two weeks left. Missing now would be criminal. Lock in.",
  },
  11: {
    title: 'Week 11: Almost Home',
    message: "Penultimate week of aggressive recomp. Your body has been reshaped. One more week to cement the transformation.",
    missedYesterday: "So close to finishing aggressive. Don't stumble at the finish line.",
  },
  12: {
    title: 'Week 12: Aggressive Victory',
    message: "Final week. You chose the hard path and you walked it. Compare your photos—aggressive recomp delivered. Finish strong.",
    missedYesterday: "Last days of aggressive recomp. Leave absolutely nothing behind.",
  },
};
