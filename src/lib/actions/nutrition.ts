'use server';

import { auth } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/db/supabase';
import { searchFoodsFlat, lookupBarcode, saveSearchHistory } from '@/lib/api/food-search';
import { getSuggestionsForMacroGaps, type MacroGapSuggestions } from '@/lib/api/nutrition-ai';
import {
  getRestaurantRecommendations,
  type RestaurantRecommendations,
} from '@/lib/api/restaurant-ai';
import type {
  DietaryPreferences,
  FoodLog,
  DailyNutrition,
  MealType,
  FoodSearchResult,
  NutritionProgress,
  DietType,
} from '@/lib/types';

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

async function getUserMacroTargets(userId: string): Promise<{
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}> {
  const supabase = createServerClient();

  // Get user's active program for macro targets
  const { data: program } = await supabase
    .from('programs')
    .select('template_snapshot')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();

  if (program?.template_snapshot?.macros) {
    return program.template_snapshot.macros;
  }

  // Default targets
  return {
    calories: 2000,
    protein: 150,
    carbs: 200,
    fat: 65,
  };
}

// =============================================
// DIETARY PREFERENCES
// =============================================

export async function getDietaryPreferences(): Promise<DietaryPreferences | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  const supabase = createServerClient();
  const { data } = await supabase
    .from('dietary_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (!data) return null;

  return {
    userId: data.user_id,
    dietType: data.diet_type as DietType,
    isDairyFree: data.is_dairy_free,
    isGlutenFree: data.is_gluten_free,
    isNutFree: data.is_nut_free,
    isSoyFree: data.is_soy_free,
    isEggFree: data.is_egg_free,
    isShellfishFree: data.is_shellfish_free,
    isLowSodium: data.is_low_sodium,
    isHalal: data.is_halal,
    isKosher: data.is_kosher,
    customRestrictions: data.custom_restrictions || [],
  };
}

export async function saveDietaryPreferences(
  preferences: Omit<DietaryPreferences, 'userId'>
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();
  const { error } = await supabase
    .from('dietary_preferences')
    .upsert({
      user_id: userId,
      diet_type: preferences.dietType,
      is_dairy_free: preferences.isDairyFree,
      is_gluten_free: preferences.isGlutenFree,
      is_nut_free: preferences.isNutFree,
      is_soy_free: preferences.isSoyFree,
      is_egg_free: preferences.isEggFree,
      is_shellfish_free: preferences.isShellfishFree,
      is_low_sodium: preferences.isLowSodium,
      is_halal: preferences.isHalal,
      is_kosher: preferences.isKosher,
      custom_restrictions: preferences.customRestrictions,
      updated_at: new Date().toISOString(),
    });

  if (error) {
    console.error('Error saving dietary preferences:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/nutrition');
  return { success: true };
}

// =============================================
// FOOD SEARCH
// =============================================

export async function searchFoods(
  query: string,
  includeRecipes: boolean = false
): Promise<FoodSearchResult[]> {
  const userId = await getInternalUserId();

  return searchFoodsFlat(query, {
    userId: userId || undefined,
    includeRecipes,
    limit: 20,
  });
}

export async function scanBarcode(barcode: string): Promise<FoodSearchResult | null> {
  return lookupBarcode(barcode);
}

// =============================================
// FOOD LOGGING
// =============================================

export async function logFood(data: {
  logDate: string;
  mealType: MealType;
  foodId?: string;
  customFoodId?: string;
  foodName: string;
  foodBrand?: string;
  servings: number;
  servingSize: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  isQuickEntry?: boolean;
}): Promise<{ success: boolean; error?: string; logId?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Get user's macro targets
  const targets = await getUserMacroTargets(userId);

  // Ensure daily nutrition summary exists
  await supabase.rpc('get_or_create_daily_nutrition', {
    p_user_id: userId,
    p_date: data.logDate,
    p_target_calories: targets.calories,
    p_target_protein: targets.protein,
    p_target_carbs: targets.carbs,
    p_target_fat: targets.fat,
  });

  // Insert food log
  const { data: log, error } = await supabase
    .from('food_logs')
    .insert({
      user_id: userId,
      log_date: data.logDate,
      meal_type: data.mealType,
      food_id: data.foodId || null,
      custom_food_id: data.customFoodId || null,
      food_name: data.foodName,
      food_brand: data.foodBrand || null,
      servings: data.servings,
      serving_size: data.servingSize,
      serving_unit: data.servingUnit,
      calories: data.calories * data.servings,
      protein_g: data.proteinG * data.servings,
      carbs_g: data.carbsG * data.servings,
      fat_g: data.fatG * data.servings,
      fiber_g: data.fiberG ? data.fiberG * data.servings : null,
      is_quick_entry: data.isQuickEntry || false,
    })
    .select('id')
    .single();

  if (error) {
    console.error('Error logging food:', error);
    return { success: false, error: error.message };
  }

  // Save to search history if not quick entry
  if (!data.isQuickEntry && data.foodId) {
    await saveSearchHistory(userId, data.foodName, data.foodId, !!data.customFoodId);
  }

  // Check if protein target was hit and auto-complete the BNN
  // This happens asynchronously to not slow down the UI
  checkAndCompleteProteinBnn(data.logDate).catch((err) => {
    console.error('Error auto-completing protein BNN:', err);
  });

  revalidatePath('/nutrition');
  revalidatePath('/today'); // Also refresh the today page to update BNN status
  return { success: true, logId: log.id };
}

export async function updateFoodLog(
  logId: string,
  updates: {
    servings?: number;
    mealType?: MealType;
  }
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Get original log to recalculate nutrition
  const { data: original } = await supabase
    .from('food_logs')
    .select('*')
    .eq('id', logId)
    .eq('user_id', userId)
    .single();

  if (!original) {
    return { success: false, error: 'Food log not found' };
  }

  const updateData: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (updates.mealType) {
    updateData.meal_type = updates.mealType;
  }

  if (updates.servings !== undefined) {
    // Recalculate nutrition based on per-serving values
    const perServing = {
      calories: original.calories / original.servings,
      protein: original.protein_g / original.servings,
      carbs: original.carbs_g / original.servings,
      fat: original.fat_g / original.servings,
      fiber: original.fiber_g ? original.fiber_g / original.servings : null,
    };

    updateData.servings = updates.servings;
    updateData.calories = perServing.calories * updates.servings;
    updateData.protein_g = perServing.protein * updates.servings;
    updateData.carbs_g = perServing.carbs * updates.servings;
    updateData.fat_g = perServing.fat * updates.servings;
    if (perServing.fiber !== null) {
      updateData.fiber_g = perServing.fiber * updates.servings;
    }
  }

  const { error } = await supabase
    .from('food_logs')
    .update(updateData)
    .eq('id', logId)
    .eq('user_id', userId);

  if (error) {
    console.error('Error updating food log:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/nutrition');
  return { success: true };
}

export async function deleteFoodLog(logId: string): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();
  const { error } = await supabase
    .from('food_logs')
    .delete()
    .eq('id', logId)
    .eq('user_id', userId);

  if (error) {
    console.error('Error deleting food log:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/nutrition');
  return { success: true };
}

// =============================================
// DAILY NUTRITION
// =============================================

export async function getDailyNutrition(date: string): Promise<DailyNutrition | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  const supabase = createServerClient();
  const { data } = await supabase
    .from('daily_nutrition')
    .select('*')
    .eq('user_id', userId)
    .eq('summary_date', date)
    .single();

  if (!data) return null;

  return {
    id: data.id,
    userId: data.user_id,
    summaryDate: data.summary_date,
    totalCalories: data.total_calories,
    totalProteinG: data.total_protein_g,
    totalCarbsG: data.total_carbs_g,
    totalFatG: data.total_fat_g,
    totalFiberG: data.total_fiber_g || 0,
    targetCalories: data.target_calories,
    targetProteinG: data.target_protein_g,
    targetCarbsG: data.target_carbs_g,
    targetFatG: data.target_fat_g,
    proteinTargetHit: data.protein_target_hit,
    caloriesWithinRange: data.calories_within_range,
    notes: data.notes,
  };
}

export async function getNutritionProgress(date: string): Promise<NutritionProgress | null> {
  const daily = await getDailyNutrition(date);

  if (!daily) {
    // Return with targets but 0 progress
    const userId = await getInternalUserId();
    if (!userId) return null;

    const targets = await getUserMacroTargets(userId);
    return {
      calories: { current: 0, target: targets.calories, percentage: 0 },
      protein: { current: 0, target: targets.protein, percentage: 0 },
      carbs: { current: 0, target: targets.carbs, percentage: 0 },
      fat: { current: 0, target: targets.fat, percentage: 0 },
    };
  }

  return {
    calories: {
      current: Math.round(daily.totalCalories),
      target: daily.targetCalories,
      percentage: Math.min(100, Math.round((daily.totalCalories / daily.targetCalories) * 100)),
    },
    protein: {
      current: Math.round(daily.totalProteinG),
      target: daily.targetProteinG,
      percentage: Math.min(100, Math.round((daily.totalProteinG / daily.targetProteinG) * 100)),
    },
    carbs: {
      current: Math.round(daily.totalCarbsG),
      target: daily.targetCarbsG,
      percentage: Math.min(100, Math.round((daily.totalCarbsG / daily.targetCarbsG) * 100)),
    },
    fat: {
      current: Math.round(daily.totalFatG),
      target: daily.targetFatG,
      percentage: Math.min(100, Math.round((daily.totalFatG / daily.targetFatG) * 100)),
    },
  };
}

export async function getFoodLogsByDate(date: string): Promise<FoodLog[]> {
  const userId = await getInternalUserId();
  if (!userId) return [];

  const supabase = createServerClient();
  const { data } = await supabase
    .from('food_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .order('created_at', { ascending: true });

  if (!data) return [];

  return data.map((log) => ({
    id: log.id,
    userId: log.user_id,
    logDate: log.log_date,
    mealType: log.meal_type as MealType,
    foodId: log.food_id,
    customFoodId: log.custom_food_id,
    foodName: log.food_name,
    foodBrand: log.food_brand,
    servings: log.servings,
    servingSize: log.serving_size,
    servingUnit: log.serving_unit,
    calories: log.calories,
    proteinG: log.protein_g,
    carbsG: log.carbs_g,
    fatG: log.fat_g,
    fiberG: log.fiber_g,
    isQuickEntry: log.is_quick_entry,
    createdAt: log.created_at,
  }));
}

export async function getFoodLogsByMeal(
  date: string,
  mealType: MealType
): Promise<FoodLog[]> {
  const logs = await getFoodLogsByDate(date);
  return logs.filter((log) => log.mealType === mealType);
}

// =============================================
// FAVORITES
// =============================================

export async function addFavoriteFood(
  foodId: string,
  isCustomFood: boolean = false,
  defaultServings: number = 1
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();
  const { error } = await supabase.from('favorite_foods').insert({
    user_id: userId,
    food_id: isCustomFood ? null : foodId,
    custom_food_id: isCustomFood ? foodId : null,
    default_servings: defaultServings,
  });

  if (error) {
    // Might be duplicate - ignore
    if (error.code !== '23505') {
      console.error('Error adding favorite:', error);
      return { success: false, error: error.message };
    }
  }

  revalidatePath('/nutrition');
  return { success: true };
}

export async function removeFavoriteFood(
  foodId: string,
  isCustomFood: boolean = false
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  const query = supabase
    .from('favorite_foods')
    .delete()
    .eq('user_id', userId);

  if (isCustomFood) {
    query.eq('custom_food_id', foodId);
  } else {
    query.eq('food_id', foodId);
  }

  const { error } = await query;

  if (error) {
    console.error('Error removing favorite:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/nutrition');
  return { success: true };
}

// =============================================
// CUSTOM FOODS
// =============================================

export async function createCustomFood(food: {
  name: string;
  brand?: string;
  servingSize: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  sugarG?: number;
  sodiumMg?: number;
}): Promise<{ success: boolean; error?: string; foodId?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();
  const { data, error } = await supabase
    .from('custom_foods')
    .insert({
      user_id: userId,
      name: food.name,
      brand: food.brand || null,
      serving_size: food.servingSize,
      serving_unit: food.servingUnit,
      calories: food.calories,
      protein_g: food.proteinG,
      carbs_g: food.carbsG,
      fat_g: food.fatG,
      fiber_g: food.fiberG || null,
      sugar_g: food.sugarG || null,
      sodium_mg: food.sodiumMg || null,
    })
    .select('id')
    .single();

  if (error) {
    console.error('Error creating custom food:', error);
    return { success: false, error: error.message };
  }

  return { success: true, foodId: data.id };
}

// =============================================
// BNN INTEGRATION
// =============================================

/**
 * Check if protein target was hit and auto-complete the BNN if so
 * This is called automatically when food is logged
 */
export async function checkAndCompleteProteinBnn(date: string): Promise<boolean> {
  const userId = await getInternalUserId();
  if (!userId) return false;

  const daily = await getDailyNutrition(date);
  if (!daily || !daily.proteinTargetHit) return false;

  const supabase = createServerClient();

  // Find the active program
  const { data: program } = await supabase
    .from('programs')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();

  if (!program) return false;

  // Find the "Protein Target Hit" BNN definition
  const { data: proteinBnn } = await supabase
    .from('bnn_definitions')
    .select('id')
    .eq('program_id', program.id)
    .ilike('name', '%protein%')
    .single();

  if (!proteinBnn) return false;

  // Find today's checkin
  const { data: checkin } = await supabase
    .from('daily_checkins')
    .select('id')
    .eq('program_id', program.id)
    .eq('checkin_date', date)
    .single();

  if (!checkin) return false;

  // Update the checkin item
  const { error } = await supabase
    .from('checkin_items')
    .update({
      completed: true,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('checkin_id', checkin.id)
    .eq('bnn_definition_id', proteinBnn.id)
    .eq('completed', false);

  if (error) {
    console.error('Error auto-completing protein BNN:', error);
    return false;
  }

  revalidatePath('/');
  return true;
}

// =============================================
// AI SUGGESTIONS
// =============================================

/**
 * Get AI-powered restaurant suggestions for "Order This Instead"
 */
export async function getRestaurantSuggestions(
  restaurantName: string,
  date: string
): Promise<RestaurantRecommendations | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  // Get current nutrition progress
  const daily = await getDailyNutrition(date);
  const targets = await getUserMacroTargets(userId);

  // Calculate remaining macros
  const remainingCalories = Math.max(0, targets.calories - (daily?.totalCalories || 0));
  const remainingProtein = Math.max(0, targets.protein - (daily?.totalProteinG || 0));
  const remainingCarbs = Math.max(0, targets.carbs - (daily?.totalCarbsG || 0));
  const remainingFat = Math.max(0, targets.fat - (daily?.totalFatG || 0));

  // Get dietary preferences
  const preferences = await getDietaryPreferences();

  // Build restrictions list
  const restrictions: string[] = [];
  if (preferences) {
    if (preferences.dietType !== 'none') restrictions.push(preferences.dietType);
    if (preferences.customRestrictions) {
      restrictions.push(...preferences.customRestrictions);
    }
  }

  try {
    const recommendations = await getRestaurantRecommendations(restaurantName, {
      remainingCalories,
      remainingProtein,
      remainingCarbs,
      remainingFat,
      targetCalories: targets.calories,
      targetProtein: targets.protein,
      restrictions,
    }, {
      dietaryPreferences: preferences || undefined,
    });

    return recommendations;
  } catch (error) {
    console.error('Error getting restaurant suggestions:', error);
    return null;
  }
}

/**
 * Get AI-powered food suggestions to fill remaining macro gaps
 */
export async function getAISuggestions(
  date: string,
  mealType?: MealType
): Promise<MacroGapSuggestions | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  // Get current nutrition progress
  const daily = await getDailyNutrition(date);
  const targets = await getUserMacroTargets(userId);

  // Calculate remaining macros
  const remaining = {
    calories: Math.max(0, targets.calories - (daily?.totalCalories || 0)),
    protein: Math.max(0, targets.protein - (daily?.totalProteinG || 0)),
    carbs: Math.max(0, targets.carbs - (daily?.totalCarbsG || 0)),
    fat: Math.max(0, targets.fat - (daily?.totalFatG || 0)),
  };

  // Don't suggest if they've hit all targets
  if (remaining.calories < 50 && remaining.protein < 5) {
    return {
      message: "You've hit your targets for today! Great job!",
      suggestions: [],
      priorityMacro: 'protein',
    };
  }

  // Get time of day for context
  const hour = new Date().getHours();
  let timeOfDay: 'morning' | 'afternoon' | 'evening';
  if (hour < 12) {
    timeOfDay = 'morning';
  } else if (hour < 17) {
    timeOfDay = 'afternoon';
  } else {
    timeOfDay = 'evening';
  }

  // Get user dietary preferences
  const preferences = await getDietaryPreferences();

  try {
    const suggestions = await getSuggestionsForMacroGaps(remaining, {
      timeOfDay,
      dietaryPreferences: preferences || undefined,
      mealType,
    });

    return suggestions;
  } catch (error) {
    console.error('Error getting AI suggestions:', error);
    return null;
  }
}
