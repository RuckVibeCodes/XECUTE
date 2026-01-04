/**
 * Static restaurant menu data for common chains
 * Used for accurate nutrition info without API calls
 */

export interface MenuItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  notes?: string;
}

export const RESTAURANT_MENUS: Record<string, MenuItem[]> = {
  chipotle: [
    { name: 'Chicken Bowl (no rice)', calories: 470, protein: 54, carbs: 15, fat: 22 },
    { name: 'Chicken Bowl (white rice)', calories: 675, protein: 57, carbs: 60, fat: 24 },
    { name: 'Steak Bowl (no rice)', calories: 500, protein: 42, carbs: 14, fat: 30 },
    { name: 'Steak Salad', calories: 530, protein: 42, carbs: 14, fat: 30 },
    { name: 'Chicken Burrito (no cheese/sour cream)', calories: 680, protein: 52, carbs: 75, fat: 18 },
    { name: 'Carnitas Bowl (no rice)', calories: 485, protein: 43, carbs: 14, fat: 28 },
    { name: 'Sofritas Bowl (no rice)', calories: 400, protein: 18, carbs: 18, fat: 28 },
    { name: 'Double Chicken Bowl (no rice)', calories: 630, protein: 84, carbs: 15, fat: 26 },
  ],

  'chick-fil-a': [
    { name: 'Grilled Chicken Sandwich', calories: 390, protein: 37, carbs: 44, fat: 7 },
    { name: 'Grilled Chicken Sandwich (no bun)', calories: 150, protein: 32, carbs: 2, fat: 3 },
    { name: 'Grilled Nuggets (12-count)', calories: 200, protein: 38, carbs: 2, fat: 4 },
    { name: 'Grilled Nuggets (8-count)', calories: 130, protein: 25, carbs: 1, fat: 3 },
    { name: 'Spicy Southwest Salad (grilled)', calories: 450, protein: 40, carbs: 29, fat: 19 },
    { name: 'Grilled Chicken Cool Wrap', calories: 350, protein: 37, carbs: 29, fat: 13 },
    { name: 'Egg White Grill', calories: 290, protein: 26, carbs: 31, fat: 7 },
    { name: 'Market Salad (grilled, no toppings)', calories: 330, protein: 32, carbs: 14, fat: 15 },
    { name: 'Greek Yogurt Parfait', calories: 270, protein: 12, carbs: 45, fat: 5 },
  ],

  mcdonalds: [
    { name: 'McDouble (no bun)', calories: 230, protein: 19, carbs: 5, fat: 14 },
    { name: 'Grilled Chicken Sandwich', calories: 380, protein: 37, carbs: 44, fat: 7 },
    { name: 'Egg McMuffin', calories: 310, protein: 17, carbs: 30, fat: 13 },
    { name: 'Egg White Delight McMuffin', calories: 260, protein: 16, carbs: 29, fat: 8 },
    { name: 'Sausage McMuffin (no muffin)', calories: 290, protein: 12, carbs: 2, fat: 26 },
    { name: 'Southwest Grilled Chicken Salad', calories: 350, protein: 37, carbs: 20, fat: 11 },
    { name: 'Bacon Ranch Grilled Chicken Salad', calories: 320, protein: 42, carbs: 8, fat: 14 },
    { name: 'Fruit & Yogurt Parfait', calories: 150, protein: 4, carbs: 30, fat: 2 },
  ],

  subway: [
    { name: '6" Turkey Breast (no cheese)', calories: 270, protein: 20, carbs: 40, fat: 3 },
    { name: '6" Chicken Breast (no cheese)', calories: 280, protein: 24, carbs: 40, fat: 4 },
    { name: '6" Rotisserie Chicken (no cheese)', calories: 350, protein: 29, carbs: 41, fat: 10 },
    { name: '6" Veggie Delight', calories: 230, protein: 9, carbs: 40, fat: 3 },
    { name: 'Protein Bowl - Chicken', calories: 280, protein: 35, carbs: 18, fat: 8 },
    { name: 'Protein Bowl - Steak', calories: 320, protein: 32, carbs: 16, fat: 14 },
    { name: 'Chopped Salad - Chicken', calories: 200, protein: 28, carbs: 12, fat: 5 },
  ],

  starbucks: [
    { name: 'Egg Bites (Egg White & Red Pepper)', calories: 170, protein: 13, carbs: 11, fat: 8 },
    { name: 'Egg Bites (Bacon & Gruyere)', calories: 300, protein: 19, carbs: 9, fat: 20 },
    { name: 'Protein Box (Cheese & Fruit)', calories: 480, protein: 20, carbs: 45, fat: 26 },
    { name: 'Turkey Bacon Sandwich', calories: 230, protein: 17, carbs: 25, fat: 7 },
    { name: 'Spinach Feta Wrap', calories: 290, protein: 20, carbs: 34, fat: 8 },
    { name: 'Greek Yogurt with Berries', calories: 220, protein: 16, carbs: 34, fat: 3 },
    { name: 'Protein Cold Brew (Grande)', calories: 200, protein: 20, carbs: 23, fat: 0 },
  ],

  'taco-bell': [
    { name: 'Power Menu Bowl - Chicken', calories: 470, protein: 26, carbs: 50, fat: 18 },
    { name: 'Power Menu Bowl - Steak', calories: 500, protein: 26, carbs: 51, fat: 20 },
    { name: 'Chicken Soft Taco (Fresco)', calories: 140, protein: 10, carbs: 16, fat: 4 },
    { name: 'Grilled Steak Soft Taco', calories: 200, protein: 12, carbs: 18, fat: 8 },
    { name: 'Black Bean Crunchwrap Supreme', calories: 510, protein: 14, carbs: 68, fat: 19 },
    { name: 'Cantina Chicken Bowl', calories: 490, protein: 32, carbs: 44, fat: 19 },
  ],

  wendys: [
    { name: 'Grilled Chicken Wrap', calories: 270, protein: 23, carbs: 25, fat: 8 },
    { name: 'Grilled Chicken Sandwich', calories: 370, protein: 35, carbs: 40, fat: 8 },
    { name: 'Jr. Hamburger (no bun)', calories: 180, protein: 14, carbs: 3, fat: 12 },
    { name: 'Apple Pecan Salad (grilled)', calories: 440, protein: 32, carbs: 39, fat: 17 },
    { name: 'Power Mediterranean Salad (grilled)', calories: 480, protein: 43, carbs: 24, fat: 23 },
    { name: 'Chili (large)', calories: 250, protein: 23, carbs: 26, fat: 7 },
  ],

  'panera-bread': [
    { name: 'Mediterranean Veggie Sandwich', calories: 440, protein: 16, carbs: 65, fat: 13 },
    { name: 'Chicken & Wild Rice Soup (cup)', calories: 160, protein: 10, carbs: 17, fat: 5 },
    { name: 'Greek Salad with Chicken', calories: 430, protein: 32, carbs: 16, fat: 27 },
    { name: 'Mediterranean Bowl with Chicken', calories: 520, protein: 37, carbs: 47, fat: 21 },
    { name: 'Power Chicken Hummus Bowl', calories: 610, protein: 44, carbs: 54, fat: 23 },
    { name: 'Chipotle Chicken Avocado Melt', calories: 560, protein: 36, carbs: 59, fat: 20 },
  ],

  'five-guys': [
    { name: 'Little Hamburger (no bun)', calories: 330, protein: 21, carbs: 2, fat: 26 },
    { name: 'Hamburger (no bun)', calories: 520, protein: 35, carbs: 2, fat: 40 },
    { name: 'Little Bacon Burger (no bun)', calories: 420, protein: 25, carbs: 2, fat: 33 },
    { name: 'Veggie Sandwich', calories: 280, protein: 16, carbs: 36, fat: 15 },
  ],

  'panda-express': [
    { name: 'Grilled Teriyaki Chicken', calories: 275, protein: 36, carbs: 14, fat: 9 },
    { name: 'Broccoli Beef', calories: 150, protein: 9, carbs: 13, fat: 7 },
    { name: 'String Bean Chicken Breast', calories: 170, protein: 14, carbs: 13, fat: 7 },
    { name: 'Mushroom Chicken', calories: 180, protein: 13, carbs: 11, fat: 9 },
    { name: 'Super Greens', calories: 90, protein: 6, carbs: 10, fat: 3 },
    { name: 'Black Pepper Angus Steak', calories: 210, protein: 19, carbs: 12, fat: 10 },
  ],

  // Gas Stations
  '7-eleven': [
    { name: 'Beef Jerky (3 oz)', calories: 270, protein: 36, carbs: 9, fat: 6 },
    { name: 'Hard Boiled Eggs (2-pack)', calories: 140, protein: 12, carbs: 1, fat: 10 },
    { name: 'String Cheese (2-pack)', calories: 160, protein: 14, carbs: 2, fat: 10 },
    { name: 'Quest Protein Bar', calories: 200, protein: 21, carbs: 21, fat: 8, notes: 'High fiber, low net carbs' },
    { name: 'Greek Yogurt Cup', calories: 120, protein: 14, carbs: 12, fat: 2 },
    { name: 'Turkey & Cheese Snack Pack', calories: 180, protein: 16, carbs: 4, fat: 10 },
    { name: 'Almonds (1 oz bag)', calories: 170, protein: 6, carbs: 6, fat: 15 },
    { name: 'Premier Protein Shake', calories: 160, protein: 30, carbs: 5, fat: 3 },
  ],

  wawa: [
    { name: 'Turkey Shorti (wheat)', calories: 420, protein: 28, carbs: 48, fat: 12 },
    { name: 'Grilled Chicken Shorti', calories: 380, protein: 32, carbs: 44, fat: 8 },
    { name: 'Egg White Omelet (veggies)', calories: 180, protein: 16, carbs: 8, fat: 8 },
    { name: 'Protein Box (cheese, eggs, turkey)', calories: 350, protein: 28, carbs: 12, fat: 20 },
    { name: 'Greek Yogurt', calories: 140, protein: 15, carbs: 16, fat: 3 },
    { name: 'Hard Boiled Eggs (2-pack)', calories: 140, protein: 12, carbs: 1, fat: 10 },
    { name: 'Turkey Jerky (3 oz)', calories: 210, protein: 30, carbs: 15, fat: 3 },
  ],

  sheetz: [
    { name: 'Grilled Chicken Wrap', calories: 340, protein: 28, carbs: 30, fat: 12 },
    { name: 'Turkey Club Wrap', calories: 380, protein: 26, carbs: 32, fat: 16 },
    { name: 'Egg White Breakfast Bowl', calories: 220, protein: 18, carbs: 12, fat: 10 },
    { name: 'Protein Snack Pack', calories: 280, protein: 22, carbs: 8, fat: 18 },
    { name: 'String Cheese (2-pack)', calories: 160, protein: 14, carbs: 2, fat: 10 },
    { name: 'Beef Jerky (3 oz)', calories: 270, protein: 36, carbs: 9, fat: 6 },
  ],

  quiktrip: [
    { name: 'Beef Jerky (3 oz)', calories: 270, protein: 36, carbs: 9, fat: 6 },
    { name: 'Hard Boiled Eggs (2-pack)', calories: 140, protein: 12, carbs: 1, fat: 10 },
    { name: 'String Cheese (2-pack)', calories: 160, protein: 14, carbs: 2, fat: 10 },
    { name: 'Quest Protein Bar', calories: 200, protein: 21, carbs: 21, fat: 8, notes: 'High fiber, low net carbs' },
    { name: 'Premier Protein Shake', calories: 160, protein: 30, carbs: 5, fat: 3 },
    { name: 'Turkey & Cheese Roller', calories: 280, protein: 18, carbs: 24, fat: 12 },
    { name: 'Grilled Chicken Salad', calories: 320, protein: 28, carbs: 14, fat: 16 },
    { name: 'Greek Yogurt Cup', calories: 120, protein: 14, carbs: 12, fat: 2 },
    { name: 'Almonds (1 oz bag)', calories: 170, protein: 6, carbs: 6, fat: 15 },
    { name: 'Cheese & Meat Snack Pack', calories: 200, protein: 14, carbs: 4, fat: 14 },
  ],

  // Coffee shops
  dunkin: [
    { name: 'Egg White Veggie Wake-Up Wrap', calories: 180, protein: 11, carbs: 14, fat: 9 },
    { name: 'Power Breakfast Sandwich', calories: 450, protein: 26, carbs: 39, fat: 20 },
    { name: 'Egg White Bowl (veggie)', calories: 190, protein: 14, carbs: 9, fat: 10 },
    { name: 'Turkey Sausage Breakfast Sandwich', calories: 390, protein: 22, carbs: 32, fat: 19 },
    { name: 'Plain Bagel with Cream Cheese', calories: 440, protein: 12, carbs: 66, fat: 14 },
  ],

  // Casual dining (high protein options)
  'olive-garden': [
    { name: 'Herb-Grilled Salmon', calories: 460, protein: 55, carbs: 4, fat: 26 },
    { name: 'Grilled Chicken Margherita', calories: 560, protein: 52, carbs: 12, fat: 33 },
    { name: 'Chicken Giardino (lunch)', calories: 420, protein: 48, carbs: 18, fat: 18 },
    { name: 'Minestrone Soup', calories: 110, protein: 4, carbs: 18, fat: 1 },
    { name: 'House Salad (no dressing)', calories: 80, protein: 4, carbs: 12, fat: 2 },
  ],

  applebees: [
    { name: 'Blackened Cajun Salmon (550 cal)', calories: 550, protein: 48, carbs: 18, fat: 32 },
    { name: 'Grilled Chicken Breast', calories: 310, protein: 52, carbs: 3, fat: 9 },
    { name: 'Thai Shrimp Salad', calories: 390, protein: 26, carbs: 28, fat: 19 },
    { name: 'Pepper-Crusted Sirloin', calories: 340, protein: 44, carbs: 4, fat: 16 },
  ],

  chilis: [
    { name: 'Ancho Salmon', calories: 580, protein: 47, carbs: 23, fat: 32 },
    { name: '6 oz Sirloin', calories: 250, protein: 39, carbs: 2, fat: 9 },
    { name: 'Grilled Chicken Salad', calories: 430, protein: 46, carbs: 16, fat: 20 },
    { name: 'Chicken Fajitas (no tortillas)', calories: 360, protein: 47, carbs: 15, fat: 12 },
    { name: 'Southwest Chicken Soup (cup)', calories: 180, protein: 12, carbs: 22, fat: 5 },
  ],
};

/**
 * Match user input to restaurant key
 * Uses fuzzy matching for common variations
 */
export function matchRestaurant(input: string): string | null {
  const normalized = input.toLowerCase().trim();

  // Direct matches first
  if (RESTAURANT_MENUS[normalized]) {
    return normalized;
  }

  // Fuzzy matching for common variations
  const matchers: [RegExp, string][] = [
    [/chipotle/i, 'chipotle'],
    [/chick[-\s]?fil[-\s]?a|chickfila|chik[-\s]?fil[-\s]?a/i, 'chick-fil-a'],
    [/mc\s?donald'?s?|mickey\s?d'?s?/i, 'mcdonalds'],
    [/subway/i, 'subway'],
    [/starbucks|sbux/i, 'starbucks'],
    [/taco\s?bell/i, 'taco-bell'],
    [/wendy'?s/i, 'wendys'],
    [/panera/i, 'panera-bread'],
    [/five\s?guys|5\s?guys/i, 'five-guys'],
    [/panda\s?express/i, 'panda-express'],
    [/7[-\s]?eleven|seven[-\s]?eleven/i, '7-eleven'],
    [/wawa/i, 'wawa'],
    [/sheetz/i, 'sheetz'],
    [/dunkin'?|dunkin\s?donuts/i, 'dunkin'],
    [/quik\s?trip|qt\b/i, 'quiktrip'],
    [/olive\s?garden/i, 'olive-garden'],
    [/applebee'?s?/i, 'applebees'],
    [/chili'?s/i, 'chilis'],
  ];

  for (const [pattern, key] of matchers) {
    if (pattern.test(normalized)) {
      return key;
    }
  }

  return null;
}

/**
 * Get display name for restaurant key
 */
export function getRestaurantDisplayName(key: string): string {
  const displayNames: Record<string, string> = {
    chipotle: 'Chipotle',
    'chick-fil-a': 'Chick-fil-A',
    mcdonalds: "McDonald's",
    subway: 'Subway',
    starbucks: 'Starbucks',
    'taco-bell': 'Taco Bell',
    wendys: "Wendy's",
    'panera-bread': 'Panera Bread',
    'five-guys': 'Five Guys',
    'panda-express': 'Panda Express',
    '7-eleven': '7-Eleven',
    wawa: 'Wawa',
    sheetz: 'Sheetz',
    quiktrip: 'QuikTrip',
    dunkin: "Dunkin'",
    'olive-garden': 'Olive Garden',
    applebees: "Applebee's",
    chilis: "Chili's",
  };

  return displayNames[key] || key;
}
