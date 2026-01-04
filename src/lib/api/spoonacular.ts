/**
 * Spoonacular API Client
 * Recipe and meal planning API with 150 requests/day on free tier
 * https://spoonacular.com/food-api/docs
 */

const SPOONACULAR_BASE_URL = 'https://api.spoonacular.com';

function getApiKey(): string {
  const apiKey = process.env.SPOONACULAR_API_KEY;
  if (!apiKey) {
    throw new Error('SPOONACULAR_API_KEY not configured');
  }
  return apiKey;
}

// =============================================
// TYPES
// =============================================

interface SpoonacularNutrient {
  name: string;
  amount: number;
  unit: string;
  percentOfDailyNeeds: number;
}

interface SpoonacularIngredient {
  id: number;
  name: string;
  amount: number;
  unit: string;
}

interface SpoonacularRecipe {
  id: number;
  title: string;
  image?: string;
  imageType?: string;
  servings: number;
  readyInMinutes: number;
  sourceUrl?: string;
  nutrition?: {
    nutrients: SpoonacularNutrient[];
  };
  analyzedInstructions?: {
    name: string;
    steps: {
      number: number;
      step: string;
      ingredients: { id: number; name: string }[];
    }[];
  }[];
  extendedIngredients?: SpoonacularIngredient[];
  diets?: string[]; // 'vegetarian', 'vegan', 'gluten free', etc.
  dishTypes?: string[];
  cuisines?: string[];
}

interface SpoonacularSearchResult {
  id: number;
  title: string;
  image?: string;
  imageType?: string;
  nutrition?: {
    nutrients: SpoonacularNutrient[];
  };
}

interface SpoonacularMealPlanDay {
  meals: {
    id: number;
    title: string;
    imageType: string;
    readyInMinutes: number;
    servings: number;
  }[];
  nutrients: {
    calories: number;
    protein: number;
    fat: number;
    carbohydrates: number;
  };
}

// =============================================
// NORMALIZED TYPES FOR OUR APP
// =============================================

export interface SpoonacularFood {
  id: string;
  name: string;
  servings: number;
  readyInMinutes: number;
  imageUrl: string | null;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  instructions: string[];
  ingredients: { name: string; amount: number; unit: string }[];
  diets: string[];
  dishTypes: string[];
}

export interface MealPlanMeal {
  id: string;
  name: string;
  mealType: 'breakfast' | 'lunch' | 'dinner';
  servings: number;
  readyInMinutes: number;
  imageUrl: string | null;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface GeneratedMealPlan {
  meals: MealPlanMeal[];
  dailyNutrients: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
}

// =============================================
// HELPER FUNCTIONS
// =============================================

function extractNutrient(nutrients: SpoonacularNutrient[], name: string): number {
  const nutrient = nutrients.find((n) => n.name.toLowerCase() === name.toLowerCase());
  return nutrient?.amount ?? 0;
}

function normalizeRecipe(recipe: SpoonacularRecipe): SpoonacularFood {
  const nutrients = recipe.nutrition?.nutrients || [];

  // Extract instructions from analyzed instructions
  const instructions: string[] = [];
  recipe.analyzedInstructions?.forEach((instruction) => {
    instruction.steps.forEach((step) => {
      instructions.push(step.step);
    });
  });

  return {
    id: `sp_${recipe.id}`,
    name: recipe.title,
    servings: recipe.servings,
    readyInMinutes: recipe.readyInMinutes,
    imageUrl: recipe.image || null,
    calories: extractNutrient(nutrients, 'calories'),
    proteinG: extractNutrient(nutrients, 'protein'),
    carbsG: extractNutrient(nutrients, 'carbohydrates'),
    fatG: extractNutrient(nutrients, 'fat'),
    fiberG: extractNutrient(nutrients, 'fiber') || null,
    instructions,
    ingredients:
      recipe.extendedIngredients?.map((ing) => ({
        name: ing.name,
        amount: ing.amount,
        unit: ing.unit,
      })) || [],
    diets: recipe.diets || [],
    dishTypes: recipe.dishTypes || [],
  };
}

// =============================================
// API FUNCTIONS
// =============================================

/**
 * Search for recipes by query
 */
export async function searchRecipes(
  query: string,
  options?: {
    diet?: string; // 'vegetarian', 'vegan', 'gluten free', 'ketogenic', etc.
    intolerances?: string[]; // 'dairy', 'egg', 'gluten', 'peanut', etc.
    type?: string; // 'main course', 'side dish', 'dessert', 'snack', 'breakfast'
    maxReadyTime?: number;
    minProtein?: number;
    maxCalories?: number;
    number?: number;
  }
): Promise<SpoonacularFood[]> {
  const params = new URLSearchParams({
    apiKey: getApiKey(),
    query,
    addRecipeNutrition: 'true',
    number: (options?.number || 10).toString(),
  });

  if (options?.diet) params.append('diet', options.diet);
  if (options?.intolerances) params.append('intolerances', options.intolerances.join(','));
  if (options?.type) params.append('type', options.type);
  if (options?.maxReadyTime) params.append('maxReadyTime', options.maxReadyTime.toString());
  if (options?.minProtein) params.append('minProtein', options.minProtein.toString());
  if (options?.maxCalories) params.append('maxCalories', options.maxCalories.toString());

  const response = await fetch(`${SPOONACULAR_BASE_URL}/recipes/complexSearch?${params}`, {
    next: { revalidate: 3600 }, // Cache for 1 hour
  });

  if (!response.ok) {
    throw new Error(`Spoonacular API error: ${response.status}`);
  }

  const data: { results: SpoonacularSearchResult[] } = await response.json();

  // Convert search results to full recipes (they already have nutrition from addRecipeNutrition)
  return data.results.map((result) => ({
    id: `sp_${result.id}`,
    name: result.title,
    servings: 1,
    readyInMinutes: 30,
    imageUrl: result.image || null,
    calories: extractNutrient(result.nutrition?.nutrients || [], 'calories'),
    proteinG: extractNutrient(result.nutrition?.nutrients || [], 'protein'),
    carbsG: extractNutrient(result.nutrition?.nutrients || [], 'carbohydrates'),
    fatG: extractNutrient(result.nutrition?.nutrients || [], 'fat'),
    fiberG: extractNutrient(result.nutrition?.nutrients || [], 'fiber') || null,
    instructions: [],
    ingredients: [],
    diets: [],
    dishTypes: [],
  }));
}

/**
 * Get full recipe details by ID
 */
export async function getRecipeById(recipeId: number): Promise<SpoonacularFood | null> {
  const params = new URLSearchParams({
    apiKey: getApiKey(),
    includeNutrition: 'true',
  });

  const response = await fetch(
    `${SPOONACULAR_BASE_URL}/recipes/${recipeId}/information?${params}`,
    {
      next: { revalidate: 86400 }, // Cache for 24 hours
    }
  );

  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`Spoonacular API error: ${response.status}`);
  }

  const recipe: SpoonacularRecipe = await response.json();
  return normalizeRecipe(recipe);
}

/**
 * Generate a daily meal plan based on target nutrients
 */
export async function generateDailyMealPlan(options: {
  targetCalories: number;
  diet?: string;
  exclude?: string; // Comma-separated ingredients to exclude
}): Promise<GeneratedMealPlan> {
  const params = new URLSearchParams({
    apiKey: getApiKey(),
    timeFrame: 'day',
    targetCalories: options.targetCalories.toString(),
  });

  if (options.diet) params.append('diet', options.diet);
  if (options.exclude) params.append('exclude', options.exclude);

  const response = await fetch(`${SPOONACULAR_BASE_URL}/mealplanner/generate?${params}`, {
    next: { revalidate: 0 }, // Don't cache - each generation should be fresh
  });

  if (!response.ok) {
    throw new Error(`Spoonacular API error: ${response.status}`);
  }

  const data: SpoonacularMealPlanDay = await response.json();

  const mealTypes: ('breakfast' | 'lunch' | 'dinner')[] = ['breakfast', 'lunch', 'dinner'];

  return {
    meals: data.meals.map((meal, index) => ({
      id: `sp_${meal.id}`,
      name: meal.title,
      mealType: mealTypes[index] || 'dinner',
      servings: meal.servings,
      readyInMinutes: meal.readyInMinutes,
      imageUrl: meal.imageType
        ? `https://spoonacular.com/recipeImages/${meal.id}-312x231.${meal.imageType}`
        : null,
      // Individual meal nutrients not provided in this endpoint
      // Would need to fetch each recipe for detailed nutrition
      calories: Math.round(data.nutrients.calories / 3),
      proteinG: Math.round(data.nutrients.protein / 3),
      carbsG: Math.round(data.nutrients.carbohydrates / 3),
      fatG: Math.round(data.nutrients.fat / 3),
    })),
    dailyNutrients: {
      calories: data.nutrients.calories,
      proteinG: data.nutrients.protein,
      carbsG: data.nutrients.carbohydrates,
      fatG: data.nutrients.fat,
    },
  };
}

/**
 * Generate a weekly meal plan
 */
export async function generateWeeklyMealPlan(options: {
  targetCalories: number;
  diet?: string;
  exclude?: string;
}): Promise<{ [day: string]: GeneratedMealPlan }> {
  const params = new URLSearchParams({
    apiKey: getApiKey(),
    timeFrame: 'week',
    targetCalories: options.targetCalories.toString(),
  });

  if (options.diet) params.append('diet', options.diet);
  if (options.exclude) params.append('exclude', options.exclude);

  const response = await fetch(`${SPOONACULAR_BASE_URL}/mealplanner/generate?${params}`, {
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    throw new Error(`Spoonacular API error: ${response.status}`);
  }

  const data: { week: { [day: string]: SpoonacularMealPlanDay } } = await response.json();

  const result: { [day: string]: GeneratedMealPlan } = {};
  const mealTypes: ('breakfast' | 'lunch' | 'dinner')[] = ['breakfast', 'lunch', 'dinner'];

  for (const [day, dayData] of Object.entries(data.week)) {
    result[day] = {
      meals: dayData.meals.map((meal, index) => ({
        id: `sp_${meal.id}`,
        name: meal.title,
        mealType: mealTypes[index] || 'dinner',
        servings: meal.servings,
        readyInMinutes: meal.readyInMinutes,
        imageUrl: meal.imageType
          ? `https://spoonacular.com/recipeImages/${meal.id}-312x231.${meal.imageType}`
          : null,
        calories: Math.round(dayData.nutrients.calories / 3),
        proteinG: Math.round(dayData.nutrients.protein / 3),
        carbsG: Math.round(dayData.nutrients.carbohydrates / 3),
        fatG: Math.round(dayData.nutrients.fat / 3),
      })),
      dailyNutrients: {
        calories: dayData.nutrients.calories,
        proteinG: dayData.nutrients.protein,
        carbsG: dayData.nutrients.carbohydrates,
        fatG: dayData.nutrients.fat,
      },
    };
  }

  return result;
}

/**
 * Find recipes that fit remaining macro goals
 * Great for "what should I eat to hit my protein?" suggestions
 */
export async function findRecipesByNutrients(options: {
  minProtein?: number;
  maxProtein?: number;
  minCarbs?: number;
  maxCarbs?: number;
  minFat?: number;
  maxFat?: number;
  minCalories?: number;
  maxCalories?: number;
  number?: number;
}): Promise<SpoonacularFood[]> {
  const params = new URLSearchParams({
    apiKey: getApiKey(),
    number: (options.number || 5).toString(),
  });

  if (options.minProtein) params.append('minProtein', options.minProtein.toString());
  if (options.maxProtein) params.append('maxProtein', options.maxProtein.toString());
  if (options.minCarbs) params.append('minCarbs', options.minCarbs.toString());
  if (options.maxCarbs) params.append('maxCarbs', options.maxCarbs.toString());
  if (options.minFat) params.append('minFat', options.minFat.toString());
  if (options.maxFat) params.append('maxFat', options.maxFat.toString());
  if (options.minCalories) params.append('minCalories', options.minCalories.toString());
  if (options.maxCalories) params.append('maxCalories', options.maxCalories.toString());

  const response = await fetch(`${SPOONACULAR_BASE_URL}/recipes/findByNutrients?${params}`, {
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(`Spoonacular API error: ${response.status}`);
  }

  const data: {
    id: number;
    title: string;
    image: string;
    calories: number;
    protein: string;
    carbs: string;
    fat: string;
  }[] = await response.json();

  return data.map((item) => ({
    id: `sp_${item.id}`,
    name: item.title,
    servings: 1,
    readyInMinutes: 30,
    imageUrl: item.image || null,
    calories: item.calories,
    proteinG: parseFloat(item.protein) || 0,
    carbsG: parseFloat(item.carbs) || 0,
    fatG: parseFloat(item.fat) || 0,
    fiberG: null,
    instructions: [],
    ingredients: [],
    diets: [],
    dishTypes: [],
  }));
}

/**
 * Get random recipes matching diet requirements
 * Good for inspiration/discovery
 */
export async function getRandomRecipes(options?: {
  tags?: string; // Comma-separated: 'vegetarian,dessert'
  number?: number;
}): Promise<SpoonacularFood[]> {
  const params = new URLSearchParams({
    apiKey: getApiKey(),
    number: (options?.number || 5).toString(),
    includeNutrition: 'true',
  });

  if (options?.tags) params.append('tags', options.tags);

  const response = await fetch(`${SPOONACULAR_BASE_URL}/recipes/random?${params}`, {
    next: { revalidate: 0 }, // Don't cache random
  });

  if (!response.ok) {
    throw new Error(`Spoonacular API error: ${response.status}`);
  }

  const data: { recipes: SpoonacularRecipe[] } = await response.json();
  return data.recipes.map(normalizeRecipe);
}

// =============================================
// DIET MAPPINGS
// =============================================

/**
 * Map our diet types to Spoonacular diet strings
 */
export function mapDietToSpoonacular(
  dietType: string,
  restrictions: {
    isDairyFree?: boolean;
    isGlutenFree?: boolean;
    isNutFree?: boolean;
    isSoyFree?: boolean;
    isEggFree?: boolean;
    isShellfishFree?: boolean;
  }
): { diet?: string; intolerances: string[] } {
  const intolerances: string[] = [];

  if (restrictions.isDairyFree) intolerances.push('dairy');
  if (restrictions.isGlutenFree) intolerances.push('gluten');
  if (restrictions.isNutFree) intolerances.push('peanut', 'tree nut');
  if (restrictions.isSoyFree) intolerances.push('soy');
  if (restrictions.isEggFree) intolerances.push('egg');
  if (restrictions.isShellfishFree) intolerances.push('shellfish');

  const dietMap: Record<string, string> = {
    vegetarian: 'vegetarian',
    vegan: 'vegan',
    pescatarian: 'pescatarian',
    keto: 'ketogenic',
    paleo: 'paleo',
  };

  return {
    diet: dietMap[dietType],
    intolerances,
  };
}
