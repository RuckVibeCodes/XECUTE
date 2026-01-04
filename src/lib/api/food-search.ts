/**
 * Food Search Orchestrator
 * Combines multiple data sources for food search:
 * 1. User's favorites (fastest)
 * 2. Recent searches (fast)
 * 3. Cached foods in DB (fast)
 * 4. Open Food Facts API (slower, but free)
 * 5. Spoonacular recipes (for meals/recipes)
 */

import { searchFoods as searchOFF, getProductByBarcode } from './open-food-facts';
import { searchRecipes } from './spoonacular';
import { createServerClient } from '@/lib/db/supabase';
import type { FoodSearchResult, FoodSource } from '@/lib/types';

interface SearchOptions {
  userId?: string;
  includeRecipes?: boolean;
  limit?: number;
}

interface SearchResults {
  favorites: FoodSearchResult[];
  recent: FoodSearchResult[];
  cached: FoodSearchResult[];
  openFoodFacts: FoodSearchResult[];
  recipes: FoodSearchResult[];
}

// Database food type from Supabase (used for type safety in queries)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
interface DbFood {
  id: string;
  name: string;
  brand: string | null;
  serving_size: number;
  serving_unit: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  image_url?: string | null;
}

/**
 * Search for foods across all sources
 * Returns results grouped by source for UI flexibility
 */
export async function searchAllFoods(
  query: string,
  options: SearchOptions = {}
): Promise<SearchResults> {
  const { userId, includeRecipes = false, limit = 10 } = options;
  const supabase = createServerClient();

  const results: SearchResults = {
    favorites: [],
    recent: [],
    cached: [],
    openFoodFacts: [],
    recipes: [],
  };

  // Run searches in parallel for speed
  const promises: Promise<void>[] = [];

  // 1. Search user's favorites
  if (userId) {
    promises.push(
      (async () => {
        const { data: favorites } = await supabase
          .from('favorite_foods')
          .select(`
            id,
            default_servings,
            food_id,
            custom_food_id
          `)
          .eq('user_id', userId)
          .limit(limit);

        if (favorites && favorites.length > 0) {
          // Fetch the actual food data
          const foodIds = favorites.map((f) => f.food_id).filter(Boolean);
          const customFoodIds = favorites.map((f) => f.custom_food_id).filter(Boolean);

          const [{ data: foods }, { data: customFoods }] = await Promise.all([
            foodIds.length > 0
              ? supabase.from('foods').select('*').in('id', foodIds)
              : { data: [] },
            customFoodIds.length > 0
              ? supabase.from('custom_foods').select('*').in('id', customFoodIds)
              : { data: [] },
          ]);

          const foodMap = new Map((foods || []).map((f) => [f.id, f]));
          const customFoodMap = new Map((customFoods || []).map((f) => [f.id, f]));

          const mappedFavorites: FoodSearchResult[] = [];
          for (const fav of favorites) {
            const food = fav.food_id
              ? foodMap.get(fav.food_id)
              : fav.custom_food_id
                ? customFoodMap.get(fav.custom_food_id)
                : null;

            if (!food || !food.name.toLowerCase().includes(query.toLowerCase())) {
              continue;
            }

            mappedFavorites.push({
              id: food.id,
              name: food.name,
              brand: food.brand || null,
              servingSize: food.serving_size,
              servingUnit: food.serving_unit,
              calories: food.calories,
              proteinG: food.protein_g,
              carbsG: food.carbs_g,
              fatG: food.fat_g,
              source: 'favorite',
              imageUrl: food.image_url || null,
            });
          }
          results.favorites = mappedFavorites;
        }
      })()
    );

    // 2. Search recent foods
    promises.push(
      (async () => {
        const { data: recent } = await supabase
          .from('food_search_history')
          .select('search_query, selected_food_id, selected_custom_food_id')
          .eq('user_id', userId)
          .ilike('search_query', `%${query}%`)
          .order('last_searched_at', { ascending: false })
          .limit(limit);

        if (recent && recent.length > 0) {
          const foodIds = recent.map((r) => r.selected_food_id).filter(Boolean);
          const customFoodIds = recent.map((r) => r.selected_custom_food_id).filter(Boolean);

          const [{ data: foods }, { data: customFoods }] = await Promise.all([
            foodIds.length > 0
              ? supabase.from('foods').select('*').in('id', foodIds)
              : { data: [] },
            customFoodIds.length > 0
              ? supabase.from('custom_foods').select('*').in('id', customFoodIds)
              : { data: [] },
          ]);

          const foodMap = new Map((foods || []).map((f) => [f.id, f]));
          const customFoodMap = new Map((customFoods || []).map((f) => [f.id, f]));

          const mappedRecent: FoodSearchResult[] = [];
          for (const r of recent) {
            const food = r.selected_food_id
              ? foodMap.get(r.selected_food_id)
              : r.selected_custom_food_id
                ? customFoodMap.get(r.selected_custom_food_id)
                : null;

            if (!food) continue;

            mappedRecent.push({
              id: food.id,
              name: food.name,
              brand: food.brand || null,
              servingSize: food.serving_size,
              servingUnit: food.serving_unit,
              calories: food.calories,
              proteinG: food.protein_g,
              carbsG: food.carbs_g,
              fatG: food.fat_g,
              source: 'recent',
              imageUrl: food.image_url || null,
            });
          }
          results.recent = mappedRecent;
        }
      })()
    );
  }

  // 3. Search cached foods in database
  promises.push(
    (async () => {
      const { data: cached } = await supabase
        .from('foods')
        .select('id, name, brand, serving_size, serving_unit, calories, protein_g, carbs_g, fat_g, image_url, source')
        .or(`name.ilike.%${query}%,brand.ilike.%${query}%`)
        .limit(limit);

      if (cached) {
        results.cached = cached.map((food) => ({
          id: food.id,
          name: food.name,
          brand: food.brand,
          servingSize: food.serving_size,
          servingUnit: food.serving_unit,
          calories: food.calories,
          proteinG: food.protein_g,
          carbsG: food.carbs_g,
          fatG: food.fat_g,
          source: food.source as FoodSource,
          imageUrl: food.image_url,
        }));
      }
    })()
  );

  // 4. Search Open Food Facts (only if query is long enough)
  if (query.length >= 2) {
    promises.push(
      (async () => {
        try {
          const { foods } = await searchOFF(query, 1, limit);
          results.openFoodFacts = foods.map((food) => ({
            id: food.id,
            name: food.name,
            brand: food.brand,
            servingSize: food.servingSize,
            servingUnit: food.servingUnit,
            calories: food.calories,
            proteinG: food.proteinG,
            carbsG: food.carbsG,
            fatG: food.fatG,
            source: 'open_food_facts' as FoodSource,
            imageUrl: food.imageUrl,
          }));
        } catch (error) {
          console.error('Open Food Facts search error:', error);
        }
      })()
    );
  }

  // 5. Search Spoonacular recipes (optional)
  if (includeRecipes && query.length >= 3) {
    promises.push(
      (async () => {
        try {
          const recipes = await searchRecipes(query, { number: limit });
          results.recipes = recipes.map((recipe) => ({
            id: recipe.id,
            name: recipe.name,
            brand: null,
            servingSize: recipe.servings,
            servingUnit: 'serving',
            calories: recipe.calories,
            proteinG: recipe.proteinG,
            carbsG: recipe.carbsG,
            fatG: recipe.fatG,
            source: 'custom' as FoodSource, // Recipes are treated as custom for now
            imageUrl: recipe.imageUrl,
          }));
        } catch (error) {
          console.error('Spoonacular search error:', error);
        }
      })()
    );
  }

  await Promise.all(promises);

  return results;
}

/**
 * Get flattened, deduplicated search results
 * Prioritizes: favorites > recent > cached > API results
 */
export async function searchFoodsFlat(
  query: string,
  options: SearchOptions = {}
): Promise<FoodSearchResult[]> {
  const results = await searchAllFoods(query, options);

  // Combine and deduplicate by name
  const seen = new Set<string>();
  const combined: FoodSearchResult[] = [];

  const addUnique = (foods: FoodSearchResult[]) => {
    for (const food of foods) {
      const key = food.name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(food);
      }
    }
  };

  // Add in priority order
  addUnique(results.favorites);
  addUnique(results.recent);
  addUnique(results.cached);
  addUnique(results.openFoodFacts);
  addUnique(results.recipes);

  return combined.slice(0, options.limit || 20);
}

/**
 * Lookup food by barcode
 * Checks cache first, then Open Food Facts
 */
export async function lookupBarcode(barcode: string): Promise<FoodSearchResult | null> {
  const supabase = createServerClient();

  // Check cache first
  const { data: cached } = await supabase
    .from('foods')
    .select('id, name, brand, serving_size, serving_unit, calories, protein_g, carbs_g, fat_g, image_url, source')
    .eq('barcode', barcode)
    .single();

  if (cached) {
    return {
      id: cached.id,
      name: cached.name,
      brand: cached.brand,
      servingSize: cached.serving_size,
      servingUnit: cached.serving_unit,
      calories: cached.calories,
      proteinG: cached.protein_g,
      carbsG: cached.carbs_g,
      fatG: cached.fat_g,
      source: cached.source as FoodSource,
      imageUrl: cached.image_url,
    };
  }

  // Fetch from Open Food Facts
  const offFood = await getProductByBarcode(barcode);
  if (!offFood) return null;

  // Cache the result for future lookups
  const { data: inserted } = await supabase
    .from('foods')
    .insert({
      open_food_facts_id: offFood.id,
      name: offFood.name,
      brand: offFood.brand,
      barcode: offFood.barcode,
      serving_size: offFood.servingSize,
      serving_unit: offFood.servingUnit,
      calories: offFood.calories,
      protein_g: offFood.proteinG,
      carbs_g: offFood.carbsG,
      fat_g: offFood.fatG,
      fiber_g: offFood.fiberG,
      sugar_g: offFood.sugarG,
      sodium_mg: offFood.sodiumMg,
      image_url: offFood.imageUrl,
      food_category: offFood.category,
      is_vegetarian: offFood.isVegetarian,
      is_vegan: offFood.isVegan,
      is_gluten_free: offFood.isGlutenFree,
      source: 'open_food_facts',
    })
    .select('id')
    .single();

  return {
    id: inserted?.id || offFood.id,
    name: offFood.name,
    brand: offFood.brand,
    servingSize: offFood.servingSize,
    servingUnit: offFood.servingUnit,
    calories: offFood.calories,
    proteinG: offFood.proteinG,
    carbsG: offFood.carbsG,
    fatG: offFood.fatG,
    source: 'open_food_facts',
    imageUrl: offFood.imageUrl,
  };
}

/**
 * Save a search to history for better future suggestions
 */
export async function saveSearchHistory(
  userId: string,
  query: string,
  selectedFoodId?: string,
  isCustomFood: boolean = false
): Promise<void> {
  const supabase = createServerClient();

  await supabase
    .from('food_search_history')
    .upsert(
      {
        user_id: userId,
        search_query: query.toLowerCase(),
        selected_food_id: isCustomFood ? null : selectedFoodId,
        selected_custom_food_id: isCustomFood ? selectedFoodId : null,
        search_count: 1,
        last_searched_at: new Date().toISOString(),
      },
      {
        onConflict: 'user_id,search_query',
        ignoreDuplicates: false,
      }
    )
    .then(async ({ error }) => {
      if (!error) {
        // Increment search count
        await supabase.rpc('increment_search_count', {
          p_user_id: userId,
          p_query: query.toLowerCase(),
        });
      }
    });
}
