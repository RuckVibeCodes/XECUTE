/**
 * Open Food Facts API Client
 * Free, open-source food database with 3M+ products
 * No API key required
 * https://world.openfoodfacts.org/data
 */

const OFF_BASE_URL = 'https://world.openfoodfacts.org';

/**
 * Keyword expansion map for better search results
 * Maps common search terms to related food items
 */
const SEARCH_EXPANSIONS: Record<string, string[]> = {
  // Beef cuts
  steak: ['ribeye', 'sirloin', 'filet', 't-bone', 'strip steak', 'flank', 'beef'],
  beef: ['steak', 'ground beef', 'ribeye', 'sirloin', 'roast beef', 'brisket'],

  // Chicken
  chicken: ['chicken breast', 'chicken thigh', 'rotisserie', 'grilled chicken'],

  // Fish
  fish: ['salmon', 'tuna', 'tilapia', 'cod', 'halibut', 'trout'],
  salmon: ['atlantic salmon', 'smoked salmon', 'sockeye'],
  tuna: ['ahi tuna', 'yellowfin', 'albacore', 'canned tuna'],

  // Dairy
  milk: ['whole milk', 'skim milk', '2% milk', 'oat milk', 'almond milk'],
  yogurt: ['greek yogurt', 'skyr', 'low fat yogurt', 'plain yogurt'],
  cheese: ['cheddar', 'mozzarella', 'parmesan', 'swiss', 'cottage cheese'],

  // Grains
  rice: ['white rice', 'brown rice', 'jasmine', 'basmati', 'wild rice'],
  bread: ['whole wheat', 'sourdough', 'white bread', 'multigrain'],
  pasta: ['spaghetti', 'penne', 'linguine', 'whole wheat pasta'],
  oats: ['oatmeal', 'rolled oats', 'steel cut', 'instant oatmeal'],

  // Protein sources
  protein: ['whey protein', 'protein powder', 'protein bar', 'protein shake'],
  eggs: ['egg', 'egg whites', 'whole eggs', 'hard boiled'],

  // Nuts
  nuts: ['almonds', 'cashews', 'peanuts', 'walnuts', 'mixed nuts'],
  almonds: ['almond butter', 'raw almonds', 'roasted almonds'],
  peanut: ['peanut butter', 'peanuts', 'dry roasted peanuts'],

  // Vegetables
  potato: ['sweet potato', 'russet', 'red potato', 'mashed potato'],

  // Common items
  bar: ['protein bar', 'granola bar', 'energy bar', 'kind bar', 'rxbar'],
  shake: ['protein shake', 'meal replacement', 'smoothie'],
};

/**
 * Get expanded search terms for a query
 * Returns the original query plus any related terms
 */
function getExpandedSearchTerms(query: string): string[] {
  const normalizedQuery = query.toLowerCase().trim();
  const terms = [normalizedQuery];

  // Check if the query matches any expansion keys
  for (const [key, expansions] of Object.entries(SEARCH_EXPANSIONS)) {
    if (normalizedQuery === key || normalizedQuery.includes(key)) {
      // Add up to 3 expanded terms to avoid too many API calls
      terms.push(...expansions.slice(0, 3));
      break;
    }
  }

  return Array.from(new Set(terms)); // Remove duplicates
}

// Raw API response types
interface OFFNutriments {
  'energy-kcal_100g'?: number;
  'energy-kcal_serving'?: number;
  proteins_100g?: number;
  proteins_serving?: number;
  carbohydrates_100g?: number;
  carbohydrates_serving?: number;
  fat_100g?: number;
  fat_serving?: number;
  fiber_100g?: number;
  fiber_serving?: number;
  sugars_100g?: number;
  sugars_serving?: number;
  sodium_100g?: number;
  sodium_serving?: number;
  salt_100g?: number;
}

interface OFFProduct {
  code: string;
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  serving_size?: string;
  serving_quantity?: number;
  nutriments?: OFFNutriments;
  image_url?: string;
  image_front_url?: string;
  image_front_small_url?: string;
  categories?: string;
  categories_tags?: string[];
  ingredients_analysis_tags?: string[]; // 'en:vegetarian', 'en:vegan', etc.
  labels_tags?: string[]; // 'en:gluten-free', etc.
}

interface OFFSearchResponse {
  count: number;
  page: number;
  page_size: number;
  products: OFFProduct[];
}

interface OFFProductResponse {
  status: number;
  status_verbose: string;
  product?: OFFProduct;
}

// Normalized response for our app
export interface OpenFoodFactsFood {
  id: string; // barcode
  name: string;
  brand: string | null;
  barcode: string;
  servingSize: number;
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
  imageUrl: string | null;
  category: string | null;
  isVegetarian: boolean | null;
  isVegan: boolean | null;
  isGlutenFree: boolean | null;
}

/**
 * Parse serving size string to number and unit
 * Examples: "100g", "1 cup (240ml)", "30 g"
 */
function parseServingSize(servingStr?: string, quantity?: number): { size: number; unit: string } {
  if (quantity && quantity > 0) {
    return { size: quantity, unit: 'g' };
  }

  if (!servingStr) {
    return { size: 100, unit: 'g' };
  }

  // Try to extract number and unit
  const match = servingStr.match(/(\d+(?:\.\d+)?)\s*(g|ml|oz|cup|tbsp|tsp)?/i);
  if (match) {
    return {
      size: parseFloat(match[1]),
      unit: match[2]?.toLowerCase() || 'g',
    };
  }

  return { size: 100, unit: 'g' };
}

/**
 * Check ingredient analysis tags for diet compatibility
 */
function checkDietTags(tags?: string[]): {
  isVegetarian: boolean | null;
  isVegan: boolean | null;
} {
  if (!tags || tags.length === 0) {
    return { isVegetarian: null, isVegan: null };
  }

  return {
    isVegetarian: tags.includes('en:vegetarian') ? true : tags.includes('en:non-vegetarian') ? false : null,
    isVegan: tags.includes('en:vegan') ? true : tags.includes('en:non-vegan') ? false : null,
  };
}

/**
 * Check labels for gluten-free status
 */
function checkGlutenFree(labels?: string[]): boolean | null {
  if (!labels || labels.length === 0) return null;
  return labels.some((l) => l.includes('gluten-free')) ? true : null;
}

/**
 * Normalize OFF product to our format
 */
function normalizeProduct(product: OFFProduct): OpenFoodFactsFood | null {
  const name = product.product_name_en || product.product_name;
  if (!name) return null;

  const nutriments = product.nutriments || {};
  const { size: servingSize, unit: servingUnit } = parseServingSize(
    product.serving_size,
    product.serving_quantity
  );

  // Prefer per-100g values for consistency
  const calories = nutriments['energy-kcal_100g'] ?? 0;
  const protein = nutriments.proteins_100g ?? 0;
  const carbs = nutriments.carbohydrates_100g ?? 0;
  const fat = nutriments.fat_100g ?? 0;
  const fiber = nutriments.fiber_100g ?? null;
  const sugar = nutriments.sugars_100g ?? null;

  // Sodium: OFF stores in grams per 100g, convert to mg
  // Or use salt and convert (salt = sodium * 2.5)
  let sodiumMg: number | null = null;
  if (nutriments.sodium_100g !== undefined) {
    sodiumMg = nutriments.sodium_100g * 1000;
  } else if (nutriments.salt_100g !== undefined) {
    sodiumMg = (nutriments.salt_100g / 2.5) * 1000;
  }

  const dietInfo = checkDietTags(product.ingredients_analysis_tags);

  return {
    id: product.code,
    name,
    brand: product.brands || null,
    barcode: product.code,
    servingSize,
    servingUnit,
    calories,
    proteinG: protein,
    carbsG: carbs,
    fatG: fat,
    fiberG: fiber,
    sugarG: sugar,
    sodiumMg,
    imageUrl: product.image_front_small_url || product.image_front_url || product.image_url || null,
    category: product.categories?.split(',')[0]?.trim() || null,
    isVegetarian: dietInfo.isVegetarian,
    isVegan: dietInfo.isVegan,
    isGlutenFree: checkGlutenFree(product.labels_tags),
  };
}

/**
 * Perform a single OFF API search
 */
async function searchOFFAPI(
  query: string,
  page: number,
  pageSize: number
): Promise<OFFSearchResponse> {
  const params = new URLSearchParams({
    search_terms: query,
    search_simple: '1',
    action: 'process',
    json: '1',
    page: page.toString(),
    page_size: Math.min(pageSize, 100).toString(),
    fields: [
      'code',
      'product_name',
      'product_name_en',
      'brands',
      'serving_size',
      'serving_quantity',
      'nutriments',
      'image_front_small_url',
      'image_front_url',
      'categories',
      'ingredients_analysis_tags',
      'labels_tags',
    ].join(','),
  });

  const response = await fetch(`${OFF_BASE_URL}/cgi/search.pl?${params}`, {
    headers: {
      'User-Agent': 'XECUTE Fitness App - https://xecute.app',
    },
    next: { revalidate: 3600 }, // Cache for 1 hour
  });

  if (!response.ok) {
    throw new Error(`Open Food Facts API error: ${response.status}`);
  }

  return response.json();
}

/**
 * Search for foods by name with keyword expansion
 * @param query Search query
 * @param page Page number (1-indexed)
 * @param pageSize Results per page (max 100)
 */
export async function searchFoods(
  query: string,
  page: number = 1,
  pageSize: number = 24
): Promise<{ foods: OpenFoodFactsFood[]; total: number; hasMore: boolean }> {
  // Get expanded search terms for broader results
  const searchTerms = getExpandedSearchTerms(query);

  // For the first page, search multiple terms in parallel
  // For subsequent pages, only search the original query
  if (page === 1 && searchTerms.length > 1) {
    // Search all terms in parallel (limit each to get variety)
    const perTermLimit = Math.ceil(pageSize / searchTerms.length);
    const searchPromises = searchTerms.map((term) =>
      searchOFFAPI(term, 1, perTermLimit).catch(() => ({ products: [], count: 0, page: 1, page_size: perTermLimit }))
    );

    const results = await Promise.all(searchPromises);

    // Combine and deduplicate results by barcode
    const seen = new Set<string>();
    const allFoods: OpenFoodFactsFood[] = [];
    let totalCount = 0;

    for (const data of results) {
      totalCount += data.count;
      for (const product of data.products) {
        if (!seen.has(product.code)) {
          seen.add(product.code);
          const normalized = normalizeProduct(product);
          if (normalized) {
            allFoods.push(normalized);
          }
        }
      }
    }

    return {
      foods: allFoods.slice(0, pageSize),
      total: totalCount,
      hasMore: allFoods.length >= pageSize,
    };
  }

  // Standard single-term search
  const data = await searchOFFAPI(query, page, pageSize);

  const foods = data.products
    .map(normalizeProduct)
    .filter((f): f is OpenFoodFactsFood => f !== null);

  return {
    foods,
    total: data.count,
    hasMore: page * pageSize < data.count,
  };
}

/**
 * Get a single product by barcode
 */
export async function getProductByBarcode(barcode: string): Promise<OpenFoodFactsFood | null> {
  const response = await fetch(`${OFF_BASE_URL}/api/v2/product/${barcode}.json`, {
    headers: {
      'User-Agent': 'XECUTE Fitness App - https://xecute.app',
    },
    next: { revalidate: 86400 }, // Cache for 24 hours
  });

  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`Open Food Facts API error: ${response.status}`);
  }

  const data: OFFProductResponse = await response.json();

  if (data.status !== 1 || !data.product) {
    return null;
  }

  return normalizeProduct(data.product);
}

/**
 * Get products by category
 * Example categories: 'breads', 'cereals', 'dairy', 'meats', 'snacks'
 */
export async function getProductsByCategory(
  category: string,
  page: number = 1,
  pageSize: number = 24
): Promise<{ foods: OpenFoodFactsFood[]; total: number; hasMore: boolean }> {
  const params = new URLSearchParams({
    json: '1',
    page: page.toString(),
    page_size: Math.min(pageSize, 100).toString(),
    fields: [
      'code',
      'product_name',
      'product_name_en',
      'brands',
      'serving_size',
      'serving_quantity',
      'nutriments',
      'image_front_small_url',
      'categories',
      'ingredients_analysis_tags',
      'labels_tags',
    ].join(','),
  });

  const response = await fetch(
    `${OFF_BASE_URL}/category/${encodeURIComponent(category)}.json?${params}`,
    {
      headers: {
        'User-Agent': 'XECUTE Fitness App - https://xecute.app',
      },
      next: { revalidate: 3600 },
    }
  );

  if (!response.ok) {
    throw new Error(`Open Food Facts API error: ${response.status}`);
  }

  const data: OFFSearchResponse = await response.json();

  const foods = data.products
    .map(normalizeProduct)
    .filter((f): f is OpenFoodFactsFood => f !== null);

  return {
    foods,
    total: data.count,
    hasMore: page * pageSize < data.count,
  };
}

/**
 * Popular food categories for browsing
 */
export const FOOD_CATEGORIES = [
  { id: 'meats', name: 'Meat & Poultry', emoji: '🥩' },
  { id: 'fish', name: 'Fish & Seafood', emoji: '🐟' },
  { id: 'dairy', name: 'Dairy & Eggs', emoji: '🥛' },
  { id: 'breads', name: 'Breads & Bakery', emoji: '🍞' },
  { id: 'cereals', name: 'Cereals & Grains', emoji: '🥣' },
  { id: 'fruits', name: 'Fruits', emoji: '🍎' },
  { id: 'vegetables', name: 'Vegetables', emoji: '🥦' },
  { id: 'snacks', name: 'Snacks', emoji: '🍿' },
  { id: 'beverages', name: 'Beverages', emoji: '🥤' },
  { id: 'prepared-foods', name: 'Prepared Foods', emoji: '🍱' },
] as const;
