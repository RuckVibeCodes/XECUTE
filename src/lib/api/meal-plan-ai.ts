/**
 * Meal Plan AI - OpenAI-powered weekly meal planning
 * Generates personalized meal plans based on macro targets and preferences
 */

import OpenAI from 'openai';
import type { DietaryPreferences, MealType } from '@/lib/types';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface MealPlanMeal {
  name: string;
  description: string;
  mealType: MealType;
  prepTime: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  ingredients: string[];
  instructions: string[];
}

export interface DayPlan {
  day: string; // 'Monday', 'Tuesday', etc.
  meals: MealPlanMeal[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}

export interface WeeklyMealPlan {
  id: string;
  weekStartDate: string;
  days: DayPlan[];
  shoppingList: ShoppingListItem[];
  generatedAt: string;
}

export interface ShoppingListItem {
  name: string;
  quantity: string;
  category: 'produce' | 'protein' | 'dairy' | 'grains' | 'pantry' | 'frozen' | 'other';
  checked: boolean;
}

export interface MealSwap {
  original: MealPlanMeal;
  alternatives: MealPlanMeal[];
}

/**
 * Generate a weekly meal plan based on user targets and preferences
 */
export async function generateWeeklyMealPlan(options: {
  targets: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  preferences?: DietaryPreferences;
  mealsPerDay?: number;
  daysToGenerate?: number;
}): Promise<{ days: DayPlan[]; shoppingList: ShoppingListItem[] } | null> {
  // Generate 1 day for meal prep (same meals repeat all week)
  const { targets, preferences, mealsPerDay = 4, daysToGenerate = 1 } = options;

  // Build dietary restrictions string
  const restrictions: string[] = [];
  if (preferences) {
    if (preferences.dietType !== 'none') restrictions.push(preferences.dietType);
    if (preferences.isDairyFree) restrictions.push('dairy-free');
    if (preferences.isGlutenFree) restrictions.push('gluten-free');
    if (preferences.isNutFree) restrictions.push('nut-free');
    if (preferences.isSoyFree) restrictions.push('soy-free');
    if (preferences.isEggFree) restrictions.push('egg-free');
    if (preferences.isShellfishFree) restrictions.push('shellfish-free');
    if (preferences.isLowSodium) restrictions.push('low-sodium');
    if (preferences.isHalal) restrictions.push('halal');
    if (preferences.isKosher) restrictions.push('kosher');
    if (preferences.customRestrictions?.length) {
      restrictions.push(...preferences.customRestrictions);
    }
  }

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].slice(
    0,
    daysToGenerate
  );

  const prompt = buildMealPlanPrompt({
    targets,
    restrictions,
    mealsPerDay,
    days,
  });

  try {
    console.log('[MealPlanAI] Starting meal plan generation...');
    const startTime = Date.now();

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a meal planning expert and nutritionist. You create practical, delicious meal plans that hit specific macro targets.
Focus on:
- Simple recipes with common ingredients (max 8 ingredients per recipe)
- Meal prep friendly options
- Variety throughout the week
- Accurate calorie and macro estimates
- Keep instructions concise (max 5 steps per recipe)
Always respond in valid JSON format.`,
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      max_tokens: 2500, // Reduced since we only generate 1 day
    });

    const elapsed = Date.now() - startTime;
    console.log(`[MealPlanAI] OpenAI response received in ${elapsed}ms`);

    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.error('[MealPlanAI] No content in OpenAI response');
      throw new Error('No response from OpenAI');
    }

    const parsed = JSON.parse(content) as {
      days: DayPlan[];
      shoppingList: ShoppingListItem[];
    };

    if (!parsed.days || parsed.days.length === 0) {
      console.error('[MealPlanAI] Invalid response structure - no days found');
      throw new Error('Invalid meal plan structure');
    }

    console.log(`[MealPlanAI] Successfully parsed ${parsed.days.length} days of meals`);

    // Ensure shopping list items have checked = false
    const shoppingList = (parsed.shoppingList || []).map((item) => ({
      ...item,
      checked: false,
    }));

    return {
      days: parsed.days,
      shoppingList,
    };
  } catch (error) {
    console.error('[MealPlanAI] Error generating meal plan:', error);
    return null;
  }
}

/**
 * Get alternative meals for a swap
 */
export async function getMealSwapOptions(
  meal: MealPlanMeal,
  targets: { calories: number; protein: number; carbs: number; fat: number },
  preferences?: DietaryPreferences
): Promise<MealPlanMeal[]> {
  const restrictions: string[] = [];
  if (preferences) {
    if (preferences.dietType !== 'none') restrictions.push(preferences.dietType);
    if (preferences.isDairyFree) restrictions.push('dairy-free');
    if (preferences.isGlutenFree) restrictions.push('gluten-free');
    if (preferences.isNutFree) restrictions.push('nut-free');
  }

  const prompt = `I need 3 alternative meal options to replace:
"${meal.name}" (${meal.mealType})
- Current macros: ${meal.calories} cal, ${meal.proteinG}g protein, ${meal.carbsG}g carbs, ${meal.fatG}g fat

Target similar macros for this meal:
- Calories: ~${meal.calories}
- Protein: ~${meal.proteinG}g
- Carbs: ~${meal.carbsG}g
- Fat: ~${meal.fatG}g

${restrictions.length > 0 ? `Dietary restrictions: ${restrictions.join(', ')}` : ''}

Provide 3 different alternatives with similar nutrition. Vary the protein sources and cuisines.

Respond in JSON format:
{
  "alternatives": [
    {
      "name": "Meal name",
      "description": "Brief description",
      "mealType": "${meal.mealType}",
      "prepTime": "X minutes",
      "calories": 0,
      "proteinG": 0,
      "carbsG": 0,
      "fatG": 0,
      "ingredients": ["ingredient 1", "ingredient 2"],
      "instructions": ["step 1", "step 2"]
    }
  ]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You are a meal planning expert. Provide practical meal alternatives with accurate nutrition info. Always respond in valid JSON format.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.8,
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return [];

    const parsed = JSON.parse(content) as { alternatives: MealPlanMeal[] };
    return parsed.alternatives || [];
  } catch (error) {
    console.error('Error getting meal swaps:', error);
    return [];
  }
}

/**
 * Regenerate shopping list from current meal plan
 */
export async function regenerateShoppingList(
  days: DayPlan[]
): Promise<ShoppingListItem[]> {
  // Collect all ingredients
  const allIngredients: string[] = [];
  for (const day of days) {
    for (const meal of day.meals) {
      allIngredients.push(...meal.ingredients);
    }
  }

  const prompt = `Consolidate this ingredient list into a shopping list with quantities and categories.
Combine similar items (e.g., "1 chicken breast" + "2 chicken breasts" = "3 chicken breasts").

Ingredients:
${allIngredients.join('\n')}

Categories: produce, protein, dairy, grains, pantry, frozen, other

Respond in JSON format:
{
  "shoppingList": [
    {
      "name": "Item name",
      "quantity": "Amount needed",
      "category": "category"
    }
  ]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that organizes shopping lists. Always respond in valid JSON format.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return [];

    const parsed = JSON.parse(content) as { shoppingList: ShoppingListItem[] };
    return (parsed.shoppingList || []).map((item) => ({ ...item, checked: false }));
  } catch (error) {
    console.error('Error regenerating shopping list:', error);
    return [];
  }
}

function buildMealPlanPrompt(options: {
  targets: { calories: number; protein: number; carbs: number; fat: number };
  restrictions: string[];
  mealsPerDay: number;
  days: string[]; // kept for API compatibility
}): string {
  const { targets, restrictions, mealsPerDay } = options;

  const mealDistribution = getMealDistribution(targets, mealsPerDay);

  // We generate 1 day that will be repeated for meal prep convenience
  let prompt = `Create a SINGLE day meal plan for meal prep (same meals repeated all week).

Daily targets: ${targets.calories} cal, ${targets.protein}g protein, ${targets.carbs}g carbs, ${targets.fat}g fat

Meals per day: ${mealsPerDay} (${Object.entries(mealDistribution).map(([m, c]) => `${m}: ~${c} cal`).join(', ')})

FOCUS ON MEAL PREP:
- Choose recipes that batch cook well and store for 5-7 days
- Prefer proteins that reheat well (chicken, ground beef, eggs)
- Include grains/starches that hold up (rice, potatoes, pasta)
`;

  if (restrictions.length > 0) {
    prompt += `\nRestrictions: ${restrictions.join(', ')}`;
  }

  prompt += `

IMPORTANT: Keep responses concise!
- Max 5 ingredients per meal
- Max 3 instruction steps per meal
- Short descriptions (under 15 words)
- Only generate ONE day (Monday) - we'll repeat it for the week

JSON format:
{
  "days": [
    {
      "day": "Monday",
      "meals": [
        {
          "name": "Meal name",
          "description": "Brief description",
          "mealType": "breakfast|lunch|dinner|snack",
          "prepTime": "X min",
          "calories": 0,
          "proteinG": 0,
          "carbsG": 0,
          "fatG": 0,
          "ingredients": ["ingredient 1", "ingredient 2"],
          "instructions": ["Step 1", "Step 2"]
        }
      ],
      "totalCalories": 0,
      "totalProtein": 0,
      "totalCarbs": 0,
      "totalFat": 0
    }
  ],
  "shoppingList": [
    {"name": "Item", "quantity": "amount", "category": "grains|protein|produce|dairy|pantry|frozen|other"}
  ]
}`;

  return prompt;
}

function getMealDistribution(
  targets: { calories: number },
  mealsPerDay: number
): Record<string, number> {
  const { calories } = targets;

  if (mealsPerDay === 3) {
    return {
      breakfast: Math.round(calories * 0.25),
      lunch: Math.round(calories * 0.35),
      dinner: Math.round(calories * 0.4),
    };
  }

  if (mealsPerDay === 4) {
    return {
      breakfast: Math.round(calories * 0.2),
      lunch: Math.round(calories * 0.3),
      dinner: Math.round(calories * 0.35),
      snack: Math.round(calories * 0.15),
    };
  }

  if (mealsPerDay === 5) {
    return {
      breakfast: Math.round(calories * 0.2),
      'morning snack': Math.round(calories * 0.1),
      lunch: Math.round(calories * 0.25),
      'afternoon snack': Math.round(calories * 0.1),
      dinner: Math.round(calories * 0.35),
    };
  }

  // Default: even distribution
  const perMeal = Math.round(calories / mealsPerDay);
  return { meal: perMeal };
}
