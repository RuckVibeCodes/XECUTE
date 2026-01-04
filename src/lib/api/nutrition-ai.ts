/**
 * Nutrition AI - OpenAI-powered food suggestions
 * Uses GPT-4o-mini for cost-effective suggestions
 */

import OpenAI from 'openai';
import type { DietaryPreferences, NutritionProgress, MealType } from '@/lib/types';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface FoodSuggestion {
  name: string;
  description: string;
  portion: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  whyGood: string;
}

export interface MacroGapSuggestions {
  message: string;
  suggestions: FoodSuggestion[];
  priorityMacro: 'protein' | 'carbs' | 'fat' | 'calories';
}

/**
 * Get AI-powered food suggestions to fill macro gaps
 */
export async function getSuggestionsForMacroGaps(
  remaining: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  },
  options?: {
    timeOfDay?: 'morning' | 'afternoon' | 'evening';
    dietaryPreferences?: DietaryPreferences;
    mealType?: MealType;
  }
): Promise<MacroGapSuggestions> {
  // Determine priority macro (what they need most relative to their remaining)
  const priorityMacro = determinePriorityMacro(remaining);

  // Build dietary restrictions string
  const restrictions: string[] = [];
  if (options?.dietaryPreferences) {
    const prefs = options.dietaryPreferences;
    if (prefs.dietType !== 'none') restrictions.push(prefs.dietType);
    if (prefs.isDairyFree) restrictions.push('dairy-free');
    if (prefs.isGlutenFree) restrictions.push('gluten-free');
    if (prefs.isNutFree) restrictions.push('nut-free');
    if (prefs.isSoyFree) restrictions.push('soy-free');
    if (prefs.isEggFree) restrictions.push('egg-free');
    if (prefs.isShellfishFree) restrictions.push('shellfish-free');
    if (prefs.isLowSodium) restrictions.push('low-sodium');
    if (prefs.isHalal) restrictions.push('halal');
    if (prefs.isKosher) restrictions.push('kosher');
  }

  const prompt = buildSuggestionPrompt(remaining, priorityMacro, {
    restrictions,
    timeOfDay: options?.timeOfDay,
    mealType: options?.mealType,
  });

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a nutrition coach helping someone hit their daily macro targets.

CRITICAL RULES:
1. ONLY suggest QUICK, grab-and-go foods (under 5 min prep, ideally no prep)
2. Keep each suggestion under 250 calories unless they need 500+ cal
3. Use NORMAL portion sizes people actually eat (not "400g cottage cheese")
4. Focus on common foods: protein shakes, Greek yogurt cups, deli meat, eggs, cheese sticks, protein bars, nuts, etc.

Examples of GOOD suggestions:
- "Protein shake" (1 scoop, 120 cal, 25g protein)
- "Greek yogurt cup" (5.3oz Fage, 100 cal, 18g protein)
- "String cheese" (2 sticks, 160 cal, 14g protein)
- "Deli turkey slices" (4 oz, 120 cal, 24g protein)
- "Hard boiled eggs" (2 eggs, 140 cal, 12g protein)
- "Protein bar" (Quest/Rx, 200 cal, 20g protein)
- "Handful of almonds" (1 oz, 165 cal, 6g protein)

Examples of BAD suggestions (NEVER suggest these):
- "400 calories of cottage cheese" (way too much)
- "Chicken breast with rice and vegetables" (requires cooking)
- "Overnight oats with berries" (requires prep)

Always respond in valid JSON format.`,
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      max_tokens: 800,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    const parsed = JSON.parse(content) as {
      message: string;
      suggestions: FoodSuggestion[];
    };

    return {
      message: parsed.message,
      suggestions: parsed.suggestions.slice(0, 3), // Max 3 suggestions
      priorityMacro,
    };
  } catch (error) {
    console.error('Error getting AI suggestions:', error);
    // Return fallback suggestions
    return getFallbackSuggestions(remaining, priorityMacro);
  }
}

function determinePriorityMacro(
  remaining: { calories: number; protein: number; carbs: number; fat: number }
): 'protein' | 'carbs' | 'fat' | 'calories' {
  // Protein is usually the hardest to hit and most important for fitness
  // So we prioritize it if they need more than 20g
  if (remaining.protein > 20) return 'protein';

  // Otherwise, look at what they need most relative to typical needs
  const proteinPriority = remaining.protein / 50; // Assuming ~150g target
  const carbsPriority = remaining.carbs / 100; // Assuming ~200g target
  const fatPriority = remaining.fat / 30; // Assuming ~65g target

  if (proteinPriority >= carbsPriority && proteinPriority >= fatPriority) {
    return 'protein';
  }
  if (carbsPriority >= fatPriority) {
    return 'carbs';
  }
  return 'fat';
}

function buildSuggestionPrompt(
  remaining: { calories: number; protein: number; carbs: number; fat: number },
  priorityMacro: string,
  options: {
    restrictions: string[];
    timeOfDay?: string;
    mealType?: string;
  }
): string {
  let prompt = `I need to eat approximately:
- ${remaining.calories} more calories
- ${remaining.protein}g more protein
- ${remaining.carbs}g more carbs
- ${remaining.fat}g more fat

My priority is ${priorityMacro}.`;

  if (options.timeOfDay) {
    prompt += `\nIt's ${options.timeOfDay}.`;
  }

  if (options.mealType) {
    prompt += `\nThis is for ${options.mealType}.`;
  }

  if (options.restrictions.length > 0) {
    prompt += `\nDietary restrictions: ${options.restrictions.join(', ')}.`;
  }

  prompt += `

Suggest 3 QUICK, grab-and-go foods (no cooking required) with exact portions.
Keep each under 250 calories. Use realistic portion sizes.
Prioritize ${priorityMacro}.

Respond in this JSON format:
{
  "message": "A brief encouraging message about hitting their goals",
  "suggestions": [
    {
      "name": "Food name",
      "description": "Brief description",
      "portion": "Exact portion size",
      "calories": 0,
      "proteinG": 0,
      "carbsG": 0,
      "fatG": 0,
      "whyGood": "Why this helps hit their macro goals"
    }
  ]
}`;

  return prompt;
}

function getFallbackSuggestions(
  remaining: { calories: number; protein: number; carbs: number; fat: number },
  priorityMacro: 'protein' | 'carbs' | 'fat' | 'calories'
): MacroGapSuggestions {
  // Quick, grab-and-go fallback options
  const proteinOptions: FoodSuggestion[] = [
    {
      name: 'Protein Shake',
      description: 'Quick, no-prep protein boost',
      portion: '1 scoop with water',
      calories: 120,
      proteinG: 25,
      carbsG: 3,
      fatG: 1,
      whyGood: 'Fastest way to get 25g protein',
    },
    {
      name: 'Greek Yogurt Cup',
      description: 'Fage or similar single-serve',
      portion: '5.3 oz cup',
      calories: 100,
      proteinG: 18,
      carbsG: 6,
      fatG: 0,
      whyGood: 'Grab-and-go protein snack',
    },
    {
      name: 'String Cheese',
      description: 'Easy portable protein',
      portion: '2 sticks',
      calories: 160,
      proteinG: 14,
      carbsG: 2,
      fatG: 10,
      whyGood: 'No prep, keeps you full',
    },
    {
      name: 'Deli Turkey',
      description: 'Sliced from the deli',
      portion: '4 oz',
      calories: 120,
      proteinG: 24,
      carbsG: 2,
      fatG: 1,
      whyGood: 'Lean protein, no cooking',
    },
    {
      name: 'Hard Boiled Eggs',
      description: 'Pre-made from store',
      portion: '2 eggs',
      calories: 140,
      proteinG: 12,
      carbsG: 1,
      fatG: 10,
      whyGood: 'Complete protein, satiating',
    },
  ];

  // Pick 3 options based on how much protein they need
  const suggestions: FoodSuggestion[] = [];
  let proteinNeeded = remaining.protein;

  for (const option of proteinOptions) {
    if (suggestions.length >= 3) break;
    if (proteinNeeded > 0) {
      suggestions.push(option);
      proteinNeeded -= option.proteinG;
    }
  }

  return {
    message: `${remaining.protein}g protein to go! Here are some quick options:`,
    suggestions,
    priorityMacro,
  };
}

/**
 * Get a quick motivational message based on current progress
 */
export async function getNutritionCoachingMessage(
  progress: NutritionProgress
): Promise<string> {
  const proteinPercent = progress.protein.percentage;
  const caloriePercent = progress.calories.percentage;

  // Simple rule-based messages (no AI needed for these)
  if (proteinPercent >= 100) {
    return "You've hit your protein target! Great job staying on track.";
  }

  if (proteinPercent >= 80) {
    return `Almost there! Just ${progress.protein.target - progress.protein.current}g of protein to go.`;
  }

  if (proteinPercent < 50 && caloriePercent > 60) {
    return "Focus on protein-rich foods for your remaining meals to hit your target.";
  }

  if (proteinPercent < 30 && caloriePercent < 30) {
    return "You've got plenty of room for a protein-packed meal!";
  }

  return `${progress.protein.target - progress.protein.current}g protein remaining. You've got this!`;
}
