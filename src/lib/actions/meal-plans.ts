'use server';

import { auth } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { createServerClient } from '@/lib/db/supabase';
import {
  generateWeeklyMealPlan,
  getMealSwapOptions,
  regenerateShoppingList,
  type DayPlan,
  type MealPlanMeal,
  type ShoppingListItem,
} from '@/lib/api/meal-plan-ai';
import { getDietaryPreferences } from './nutrition';
import type { MealPlan, MealPlanItem, MealPlanStatus } from '@/lib/types';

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

  const { data: program } = await supabase
    .from('programs')
    .select('template_snapshot')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();

  if (program?.template_snapshot?.macros) {
    return program.template_snapshot.macros;
  }

  return {
    calories: 2000,
    protein: 150,
    carbs: 200,
    fat: 65,
  };
}

// =============================================
// MEAL PLAN CRUD
// =============================================

/**
 * Get the user's active meal plan
 */
export async function getActiveMealPlan(): Promise<{
  plan: MealPlan;
  items: MealPlanItem[];
  shoppingList: ShoppingListItem[];
} | null> {
  const userId = await getInternalUserId();
  if (!userId) return null;

  const supabase = createServerClient();

  // Get active plan
  const { data: plan } = await supabase
    .from('meal_plans')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();

  if (!plan) return null;

  // Get plan items
  const { data: items } = await supabase
    .from('meal_plan_items')
    .select('*')
    .eq('meal_plan_id', plan.id)
    .order('plan_date', { ascending: true })
    .order('meal_type', { ascending: true });

  return {
    plan: {
      id: plan.id,
      userId: plan.user_id,
      weekStartDate: plan.week_start_date,
      status: plan.status as MealPlanStatus,
      targetCalories: plan.target_calories,
      targetProteinG: plan.target_protein_g,
      targetCarbsG: plan.target_carbs_g,
      targetFatG: plan.target_fat_g,
      shoppingList: plan.shopping_list || [],
      createdAt: plan.created_at,
    },
    items: (items || []).map((item) => ({
      id: item.id,
      mealPlanId: item.meal_plan_id,
      planDate: item.plan_date,
      mealType: item.meal_type,
      mealName: item.meal_name,
      mealDescription: item.meal_description,
      prepTime: item.prep_time,
      calories: item.calories,
      proteinG: item.protein_g,
      carbsG: item.carbs_g,
      fatG: item.fat_g,
      ingredients: item.ingredients || [],
      instructions: item.instructions || [],
      isSwapped: item.is_swapped,
      isCompleted: item.is_completed,
    })),
    shoppingList: plan.shopping_list || [],
  };
}

/**
 * Get all meal plans for the user
 */
export async function getMealPlanHistory(): Promise<MealPlan[]> {
  const userId = await getInternalUserId();
  if (!userId) return [];

  const supabase = createServerClient();

  const { data } = await supabase
    .from('meal_plans')
    .select('*')
    .eq('user_id', userId)
    .order('week_start_date', { ascending: false })
    .limit(10);

  return (data || []).map((plan) => ({
    id: plan.id,
    userId: plan.user_id,
    weekStartDate: plan.week_start_date,
    status: plan.status as MealPlanStatus,
    targetCalories: plan.target_calories,
    targetProteinG: plan.target_protein_g,
    targetCarbsG: plan.target_carbs_g,
    targetFatG: plan.target_fat_g,
    shoppingList: plan.shopping_list || [],
    createdAt: plan.created_at,
  }));
}

/**
 * Generate a new weekly meal plan using AI
 */
export async function generateMealPlan(weekStartDate: string): Promise<{
  success: boolean;
  error?: string;
  planId?: string;
}> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Get user's macro targets
  const targets = await getUserMacroTargets(userId);

  // Get dietary preferences
  const preferences = await getDietaryPreferences();

  // Generate 1 day with AI (faster), then duplicate for week (meal prep friendly)
  const result = await generateWeeklyMealPlan({
    targets,
    preferences: preferences || undefined,
    mealsPerDay: 4,
    daysToGenerate: 1, // Generate just 1 day for speed
  });

  if (!result || !result.days.length) {
    return { success: false, error: 'Failed to generate meal plan. Please try again.' };
  }

  // Get the single generated day's meals (template for the week)
  const templateDay = result.days[0];

  // Archive any existing active plans
  await supabase
    .from('meal_plans')
    .update({ status: 'archived' })
    .eq('user_id', userId)
    .eq('status', 'active');

  // Create the meal plan
  const { data: plan, error: planError } = await supabase
    .from('meal_plans')
    .insert({
      user_id: userId,
      week_start_date: weekStartDate,
      status: 'active',
      target_calories: targets.calories,
      target_protein_g: targets.protein,
      target_carbs_g: targets.carbs,
      target_fat_g: targets.fat,
      shopping_list: result.shoppingList,
    })
    .select('id')
    .single();

  if (planError || !plan) {
    console.error('Error creating meal plan:', planError);
    return { success: false, error: 'Failed to save meal plan' };
  }

  // Calculate dates for each day - duplicate template across all 7 days
  const startDate = new Date(weekStartDate);

  // Insert meal plan items - same meals for all 7 days (meal prep friendly)
  const items: Array<{
    meal_plan_id: string;
    plan_date: string;
    meal_type: string;
    meal_name: string;
    meal_description: string;
    prep_time: string;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    ingredients: string[];
    instructions: string[];
  }> = [];

  // Duplicate the template day across all 7 days of the week
  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    const planDate = new Date(startDate);
    planDate.setDate(startDate.getDate() + dayIndex);
    const dateStr = planDate.toISOString().split('T')[0];

    // Use the template day's meals for each day
    for (const meal of templateDay.meals) {
      items.push({
        meal_plan_id: plan.id,
        plan_date: dateStr,
        meal_type: meal.mealType,
        meal_name: meal.name,
        meal_description: meal.description,
        prep_time: meal.prepTime,
        calories: meal.calories,
        protein_g: meal.proteinG,
        carbs_g: meal.carbsG,
        fat_g: meal.fatG,
        ingredients: meal.ingredients,
        instructions: meal.instructions,
      });
    }
  }

  const { error: itemsError } = await supabase.from('meal_plan_items').insert(items);

  if (itemsError) {
    console.error('Error inserting meal plan items:', itemsError);
    // Clean up the plan
    await supabase.from('meal_plans').delete().eq('id', plan.id);
    return { success: false, error: 'Failed to save meal plan items' };
  }

  revalidatePath('/nutrition/plan');
  return { success: true, planId: plan.id };
}

/**
 * Swap a meal with an alternative
 */
export async function swapMeal(
  itemId: string,
  newMeal: MealPlanMeal
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Verify ownership
  const { data: item } = await supabase
    .from('meal_plan_items')
    .select('meal_plan_id')
    .eq('id', itemId)
    .single();

  if (!item) {
    return { success: false, error: 'Meal not found' };
  }

  // Verify plan ownership
  const { data: plan } = await supabase
    .from('meal_plans')
    .select('user_id')
    .eq('id', item.meal_plan_id)
    .single();

  if (!plan || plan.user_id !== userId) {
    return { success: false, error: 'Meal not found' };
  }

  // Update the item
  const { error } = await supabase
    .from('meal_plan_items')
    .update({
      meal_name: newMeal.name,
      meal_description: newMeal.description,
      prep_time: newMeal.prepTime,
      calories: newMeal.calories,
      protein_g: newMeal.proteinG,
      carbs_g: newMeal.carbsG,
      fat_g: newMeal.fatG,
      ingredients: newMeal.ingredients,
      instructions: newMeal.instructions,
      is_swapped: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', itemId);

  if (error) {
    console.error('Error swapping meal:', error);
    return { success: false, error: error.message };
  }

  // Regenerate shopping list
  const activePlan = await getActiveMealPlan();
  if (activePlan) {
    const dayPlans: DayPlan[] = [];
    const itemsByDate: Record<string, MealPlanItem[]> = {};

    for (const planItem of activePlan.items) {
      if (!itemsByDate[planItem.planDate]) {
        itemsByDate[planItem.planDate] = [];
      }
      itemsByDate[planItem.planDate].push(planItem);
    }

    for (const date of Object.keys(itemsByDate)) {
      const dateItems = itemsByDate[date];
      dayPlans.push({
        day: new Date(date).toLocaleDateString('en-US', { weekday: 'long' }),
        meals: dateItems.map((i) => ({
          name: i.mealName,
          description: i.mealDescription || '',
          mealType: i.mealType as MealPlanMeal['mealType'],
          prepTime: i.prepTime || '',
          calories: i.calories,
          proteinG: i.proteinG,
          carbsG: i.carbsG,
          fatG: i.fatG,
          ingredients: i.ingredients,
          instructions: i.instructions,
        })),
        totalCalories: dateItems.reduce((sum, i) => sum + i.calories, 0),
        totalProtein: dateItems.reduce((sum, i) => sum + i.proteinG, 0),
        totalCarbs: dateItems.reduce((sum, i) => sum + i.carbsG, 0),
        totalFat: dateItems.reduce((sum, i) => sum + i.fatG, 0),
      });
    }

    const newShoppingList = await regenerateShoppingList(dayPlans);
    if (newShoppingList.length > 0) {
      await supabase
        .from('meal_plans')
        .update({ shopping_list: newShoppingList })
        .eq('id', activePlan.plan.id);
    }
  }

  revalidatePath('/nutrition/plan');
  return { success: true };
}

/**
 * Get swap alternatives for a meal
 */
export async function getSwapAlternatives(itemId: string): Promise<MealPlanMeal[]> {
  const userId = await getInternalUserId();
  if (!userId) return [];

  const supabase = createServerClient();

  // Get the item
  const { data: item } = await supabase
    .from('meal_plan_items')
    .select('*, meal_plans!inner(user_id, target_calories, target_protein_g, target_carbs_g, target_fat_g)')
    .eq('id', itemId)
    .single();

  if (!item || (item.meal_plans as { user_id: string }).user_id !== userId) {
    return [];
  }

  const targets = {
    calories: (item.meal_plans as { target_calories: number }).target_calories,
    protein: (item.meal_plans as { target_protein_g: number }).target_protein_g,
    carbs: (item.meal_plans as { target_carbs_g: number }).target_carbs_g,
    fat: (item.meal_plans as { target_fat_g: number }).target_fat_g,
  };

  const currentMeal: MealPlanMeal = {
    name: item.meal_name,
    description: item.meal_description || '',
    mealType: item.meal_type,
    prepTime: item.prep_time || '',
    calories: item.calories,
    proteinG: item.protein_g,
    carbsG: item.carbs_g,
    fatG: item.fat_g,
    ingredients: item.ingredients || [],
    instructions: item.instructions || [],
  };

  const preferences = await getDietaryPreferences();
  return getMealSwapOptions(currentMeal, targets, preferences || undefined);
}

/**
 * Mark a meal as completed
 */
export async function completeMeal(itemId: string): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  const { error } = await supabase
    .from('meal_plan_items')
    .update({
      is_completed: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', itemId);

  if (error) {
    console.error('Error completing meal:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/nutrition/plan');
  return { success: true };
}

/**
 * Update shopping list item (toggle checked)
 */
export async function toggleShoppingItem(
  planId: string,
  itemIndex: number
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Get current shopping list
  const { data: plan } = await supabase
    .from('meal_plans')
    .select('shopping_list')
    .eq('id', planId)
    .eq('user_id', userId)
    .single();

  if (!plan || !plan.shopping_list) {
    return { success: false, error: 'Plan not found' };
  }

  const shoppingList = plan.shopping_list as ShoppingListItem[];
  if (itemIndex < 0 || itemIndex >= shoppingList.length) {
    return { success: false, error: 'Invalid item index' };
  }

  shoppingList[itemIndex].checked = !shoppingList[itemIndex].checked;

  const { error } = await supabase
    .from('meal_plans')
    .update({ shopping_list: shoppingList })
    .eq('id', planId);

  if (error) {
    console.error('Error updating shopping list:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/nutrition/plan');
  return { success: true };
}

/**
 * Copy a planned meal to today's food log
 */
export async function copyMealToLog(
  itemId: string,
  logDate: string
): Promise<{ success: boolean; error?: string }> {
  const userId = await getInternalUserId();
  if (!userId) return { success: false, error: 'Not authenticated' };

  const supabase = createServerClient();

  // Get the meal item
  const { data: item } = await supabase
    .from('meal_plan_items')
    .select('*, meal_plans!inner(user_id)')
    .eq('id', itemId)
    .single();

  if (!item || (item.meal_plans as { user_id: string }).user_id !== userId) {
    return { success: false, error: 'Meal not found' };
  }

  // Import logFood to add it
  const { logFood } = await import('./nutrition');

  const result = await logFood({
    logDate,
    mealType: item.meal_type,
    foodName: item.meal_name,
    servings: 1,
    servingSize: 1,
    servingUnit: 'serving',
    calories: item.calories,
    proteinG: item.protein_g,
    carbsG: item.carbs_g,
    fatG: item.fat_g,
    isQuickEntry: true,
  });

  return result;
}
