// Feature flags for Phase 2 add-ons
// These are read from environment variables and can be toggled without code changes

export const featureFlags = {
  proofMode: process.env.NEXT_PUBLIC_PROOF_MODE_ENABLED === 'true',
  withings: process.env.NEXT_PUBLIC_WITHINGS_ENABLED === 'true',
  terra: process.env.NEXT_PUBLIC_TERRA_ENABLED === 'true',
  ladderReferral: process.env.NEXT_PUBLIC_LADDER_REFERRAL_ENABLED === 'true',
  workouts: process.env.NEXT_PUBLIC_WORKOUTS_ENABLED === 'true',
  nutrition: process.env.NEXT_PUBLIC_NUTRITION_ENABLED === 'true',
  coachX: process.env.NEXT_PUBLIC_COACH_X_ENABLED === 'true',
} as const;

// Ladder referral URL
export const LADDER_REFERRAL_URL =
  'https://www.joinladder.com/referral?utm_source=ios_app&utm_medium=referral&utm_term=fdecbb7e-c40a-41e7-bbda-d3bf142e3dbe&utm_campaign=share&utm_content=referral_lp&promoCode=resetguestpass30';
