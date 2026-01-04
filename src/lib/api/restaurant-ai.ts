/**
 * Restaurant AI - OpenAI-powered restaurant recommendations
 * Uses static menu data when available, OpenAI inference for unknown restaurants
 */

import OpenAI from 'openai';
import { RESTAURANT_MENUS, matchRestaurant, getRestaurantDisplayName } from './restaurant-data';
import type { DietaryPreferences } from '@/lib/types';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface RestaurantSuggestion {
  itemName: string;
  reason: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  isEstimate: boolean;
}

export interface RestaurantRecommendations {
  restaurantName: string;
  suggestions: RestaurantSuggestion[];
  note: string | null;
  hasMenuData: boolean;
}

export interface NutritionGoals {
  remainingCalories: number;
  remainingProtein: number;
  remainingCarbs: number;
  remainingFat: number;
  targetCalories: number;
  targetProtein: number;
  restrictions: string[];
}

/**
 * Get AI-powered restaurant recommendations based on user's goals
 */
export async function getRestaurantRecommendations(
  restaurantName: string,
  goals: NutritionGoals,
  options?: { dietaryPreferences?: DietaryPreferences }
): Promise<RestaurantRecommendations> {
  // Check for cached menu data
  const restaurantKey = matchRestaurant(restaurantName);
  const menuData = restaurantKey ? RESTAURANT_MENUS[restaurantKey] : null;
  const displayName = restaurantKey
    ? getRestaurantDisplayName(restaurantKey)
    : restaurantName;

  // Build restrictions list
  const restrictions: string[] = [...goals.restrictions];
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

  const systemPrompt = buildSystemPrompt(goals, restrictions, menuData, displayName);
  const userPrompt = buildUserPrompt(goals, menuData, restaurantName);

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.5,
      max_tokens: 600,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    const parsed = JSON.parse(content) as {
      suggestions: Array<{
        itemName: string;
        reason: string;
        calories: number;
        protein: number;
        carbs: number;
        fat: number;
      }>;
      note?: string;
    };

    return {
      restaurantName: displayName,
      suggestions: parsed.suggestions.slice(0, 3).map((s) => ({
        ...s,
        isEstimate: !menuData,
      })),
      note: parsed.note || null,
      hasMenuData: !!menuData,
    };
  } catch (error) {
    console.error('Error getting restaurant recommendations:', error);
    // Return fallback if we have menu data
    if (menuData) {
      return getFallbackFromMenuData(displayName, menuData, goals);
    }
    throw error;
  }
}

function buildSystemPrompt(
  goals: NutritionGoals,
  restrictions: string[],
  menuData: typeof RESTAURANT_MENUS[string] | null,
  restaurantName: string
): string {
  const priorityContext = goals.remainingProtein > 20
    ? 'Prioritize HIGH PROTEIN options to help hit their protein target.'
    : 'Focus on balanced options that fit within their remaining calories.';

  let menuContext = '';
  if (menuData) {
    menuContext = `
MENU DATA (accurate nutrition from ${restaurantName}):
${JSON.stringify(menuData, null, 2)}

You MUST choose from the items listed above. Use the EXACT names and nutrition values provided.`;
  } else {
    menuContext = `
Restaurant: ${restaurantName}
You do not have verified menu data. Use your knowledge of this restaurant's menu to recommend items.
Mark all nutrition values as estimates.`;
  }

  return `You are a nutrition coach helping someone make a smart meal choice at ${restaurantName}.

USER'S CURRENT GOALS:
- Remaining calories today: ${goals.remainingCalories}
- Remaining protein: ${goals.remainingProtein}g
- Remaining carbs: ${goals.remainingCarbs}g
- Remaining fat: ${goals.remainingFat}g
- Daily protein target: ${goals.targetProtein}g
${restrictions.length > 0 ? `- Dietary restrictions: ${restrictions.join(', ')}` : ''}

${priorityContext}

${menuContext}

CRITICAL RULES:
1. Return 1-3 best options that fit their remaining macros
2. ${menuData ? 'Use EXACT nutrition from the menu data above' : 'Estimate nutrition based on typical restaurant portions'}
3. Keep each suggestion within their remaining calorie budget
4. Prioritize PROTEIN - this is a fitness app, users want to hit protein targets
5. For each item, explain in ONE sentence why it's a good choice
6. Avoid fried options when grilled is available
7. Suggest modifications that reduce calories (no bun, no rice, etc.) when helpful

Always respond in this exact JSON format:
{
  "suggestions": [
    {
      "itemName": "Exact item name (with modifications)",
      "reason": "One sentence explaining why this is a good choice",
      "calories": 0,
      "protein": 0,
      "carbs": 0,
      "fat": 0
    }
  ],
  "note": "Optional brief note about the restaurant or tips"
}`;
}

function buildUserPrompt(
  goals: NutritionGoals,
  menuData: typeof RESTAURANT_MENUS[string] | null,
  restaurantName: string
): string {
  if (menuData) {
    return `Based on the ${restaurantName} menu data provided, recommend the best 1-3 options that will help me hit my protein target while staying within my calorie budget. I need ${goals.remainingProtein}g more protein and have ${goals.remainingCalories} calories remaining.`;
  }

  return `I'm at ${restaurantName} and need a meal that fits my macros. I need ${goals.remainingProtein}g more protein and have ${goals.remainingCalories} calories remaining. What should I order?`;
}

/**
 * Fallback: Pick best items from menu data without AI
 */
function getFallbackFromMenuData(
  restaurantName: string,
  menuData: typeof RESTAURANT_MENUS[string],
  goals: NutritionGoals
): RestaurantRecommendations {
  // Sort by protein-to-calorie ratio
  const sorted = [...menuData].sort((a, b) => {
    const ratioA = a.protein / a.calories;
    const ratioB = b.protein / b.calories;
    return ratioB - ratioA;
  });

  // Filter to items within calorie budget and take top 3
  const suggestions = sorted
    .filter((item) => item.calories <= goals.remainingCalories + 100)
    .slice(0, 3)
    .map((item) => ({
      itemName: item.name,
      reason: `${item.protein}g protein with only ${item.calories} calories`,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      isEstimate: false,
    }));

  return {
    restaurantName,
    suggestions,
    note: 'Sorted by protein-to-calorie ratio',
    hasMenuData: true,
  };
}
