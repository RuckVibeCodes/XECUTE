'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { X, Search, Plus, Minus, Loader2, Check, Camera } from 'lucide-react';
import { cn } from '@/lib/utils';
import { searchFoods, logFood, scanBarcode } from '@/lib/actions/nutrition';
import { BarcodeScanner } from './barcode-scanner';
import type { MealType, FoodSearchResult } from '@/lib/types';

// Common foods for quick selection (using 'custom' source type for compatibility)
const COMMON_FOODS: FoodSearchResult[] = [
  {
    id: 'common-eggs',
    name: 'Eggs',
    brand: null,
    servingSize: 1,
    servingUnit: 'large egg',
    calories: 72,
    proteinG: 6,
    carbsG: 0.4,
    fatG: 5,
    source: 'custom',
    imageUrl: null,
  },
  {
    id: 'common-chicken-breast',
    name: 'Chicken Breast',
    brand: 'Grilled',
    servingSize: 4,
    servingUnit: 'oz',
    calories: 187,
    proteinG: 35,
    carbsG: 0,
    fatG: 4,
    source: 'custom',
    imageUrl: null,
  },
  {
    id: 'common-rice',
    name: 'White Rice',
    brand: 'Cooked',
    servingSize: 1,
    servingUnit: 'cup',
    calories: 206,
    proteinG: 4,
    carbsG: 45,
    fatG: 0.4,
    source: 'custom',
    imageUrl: null,
  },
  {
    id: 'common-banana',
    name: 'Banana',
    brand: null,
    servingSize: 1,
    servingUnit: 'medium',
    calories: 105,
    proteinG: 1,
    carbsG: 27,
    fatG: 0.4,
    source: 'custom',
    imageUrl: null,
  },
  {
    id: 'common-oatmeal',
    name: 'Oatmeal',
    brand: 'Cooked',
    servingSize: 1,
    servingUnit: 'cup',
    calories: 158,
    proteinG: 6,
    carbsG: 27,
    fatG: 3,
    source: 'custom',
    imageUrl: null,
  },
  {
    id: 'common-greek-yogurt',
    name: 'Greek Yogurt',
    brand: 'Plain, nonfat',
    servingSize: 170,
    servingUnit: 'g',
    calories: 100,
    proteinG: 17,
    carbsG: 6,
    fatG: 0,
    source: 'custom',
    imageUrl: null,
  },
  {
    id: 'common-protein-shake',
    name: 'Protein Shake',
    brand: 'Whey powder',
    servingSize: 1,
    servingUnit: 'scoop',
    calories: 120,
    proteinG: 25,
    carbsG: 3,
    fatG: 1,
    source: 'custom',
    imageUrl: null,
  },
  {
    id: 'common-almonds',
    name: 'Almonds',
    brand: null,
    servingSize: 1,
    servingUnit: 'oz (23 nuts)',
    calories: 164,
    proteinG: 6,
    carbsG: 6,
    fatG: 14,
    source: 'custom',
    imageUrl: null,
  },
];

interface AddFoodModalProps {
  mealType: MealType;
  date: string;
  onClose: () => void;
}

export function AddFoodModal({ mealType, date, onClose }: AddFoodModalProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<FoodSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedFood, setSelectedFood] = useState<FoodSearchResult | null>(null);
  const [servings, setServings] = useState(1);
  const [isLogging, setIsLogging] = useState(false);

  // Quick add state
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickCalories, setQuickCalories] = useState('');
  const [quickProtein, setQuickProtein] = useState('');
  const [quickCarbs, setQuickCarbs] = useState('');
  const [quickFat, setQuickFat] = useState('');

  // Debounced search
  const performSearch = useCallback(async (query: string) => {
    if (query.length < 2) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const foods = await searchFoods(query);
      setResults(foods);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, performSearch]);

  const handleSelectFood = (food: FoodSearchResult) => {
    setSelectedFood(food);
    setServings(1);
  };

  const handleLogFood = async () => {
    if (!selectedFood) return;

    setIsLogging(true);
    try {
      const result = await logFood({
        logDate: date,
        mealType,
        foodId: selectedFood.source !== 'custom' ? selectedFood.id : undefined,
        customFoodId: selectedFood.source === 'custom' ? selectedFood.id : undefined,
        foodName: selectedFood.name,
        foodBrand: selectedFood.brand || undefined,
        servings,
        servingSize: selectedFood.servingSize,
        servingUnit: selectedFood.servingUnit,
        calories: selectedFood.calories,
        proteinG: selectedFood.proteinG,
        carbsG: selectedFood.carbsG,
        fatG: selectedFood.fatG,
      });

      if (result.success) {
        router.refresh();
        onClose();
      }
    } finally {
      setIsLogging(false);
    }
  };

  const handleQuickAdd = async () => {
    if (!quickName || !quickCalories) return;

    setIsLogging(true);
    try {
      const result = await logFood({
        logDate: date,
        mealType,
        foodName: quickName,
        servings: 1,
        servingSize: 1,
        servingUnit: 'serving',
        calories: parseFloat(quickCalories) || 0,
        proteinG: parseFloat(quickProtein) || 0,
        carbsG: parseFloat(quickCarbs) || 0,
        fatG: parseFloat(quickFat) || 0,
        isQuickEntry: true,
      });

      if (result.success) {
        router.refresh();
        onClose();
      }
    } finally {
      setIsLogging(false);
    }
  };

  const handleBarcodeScan = async (barcode: string) => {
    setShowScanner(false);
    setIsSearching(true);
    try {
      const food = await scanBarcode(barcode);
      if (food) {
        handleSelectFood(food);
      } else {
        alert('Product not found. Try searching by name.');
      }
    } catch (error) {
      console.error('Barcode scan error:', error);
      alert('Error scanning barcode. Try searching by name.');
    } finally {
      setIsSearching(false);
    }
  };

  // Barcode scanner view
  if (showScanner) {
    return (
      <BarcodeScanner
        onScan={handleBarcodeScan}
        onClose={() => setShowScanner(false)}
      />
    );
  }

  // Selected food detail view
  if (selectedFood) {
    const totalCalories = Math.round(selectedFood.calories * servings);
    const totalProtein = Math.round(selectedFood.proteinG * servings);
    const totalCarbs = Math.round(selectedFood.carbsG * servings);
    const totalFat = Math.round(selectedFood.fatG * servings);

    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center">
        <div className="w-full max-w-md rounded-t-2xl bg-zinc-900 sm:rounded-2xl max-h-[85vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-800 p-4 shrink-0">
            <button
              onClick={() => setSelectedFood(null)}
              className="text-sm text-sky-400 hover:text-sky-300"
            >
              Back
            </button>
            <h2 className="text-lg font-bold text-white">Add Food</h2>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Food Details */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div>
              <h3 className="text-lg font-medium text-white">{selectedFood.name}</h3>
              {selectedFood.brand && (
                <p className="text-sm text-zinc-400">{selectedFood.brand}</p>
              )}
            </div>

            {/* Serving Size Selector */}
            <div className="rounded-lg border border-zinc-800 p-4">
              <p className="text-sm text-zinc-400 mb-2">Serving size</p>
              <div className="flex items-center justify-between">
                <span className="text-white">
                  {selectedFood.servingSize} {selectedFood.servingUnit}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setServings(Math.max(0.5, servings - 0.5))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-white hover:bg-zinc-700"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-12 text-center text-lg font-medium text-white">
                    {servings}
                  </span>
                  <button
                    onClick={() => setServings(servings + 0.5)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-white hover:bg-zinc-700"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Nutrition Summary */}
            <div className="grid grid-cols-4 gap-2">
              <div className="rounded-lg bg-zinc-800/50 p-3 text-center">
                <p className="text-lg font-bold text-white">{totalCalories}</p>
                <p className="text-xs text-zinc-500">cal</p>
              </div>
              <div className="rounded-lg bg-zinc-800/50 p-3 text-center">
                <p className="text-lg font-bold text-sky-400">{totalProtein}g</p>
                <p className="text-xs text-zinc-500">protein</p>
              </div>
              <div className="rounded-lg bg-zinc-800/50 p-3 text-center">
                <p className="text-lg font-bold text-green-400">{totalCarbs}g</p>
                <p className="text-xs text-zinc-500">carbs</p>
              </div>
              <div className="rounded-lg bg-zinc-800/50 p-3 text-center">
                <p className="text-lg font-bold text-purple-400">{totalFat}g</p>
                <p className="text-xs text-zinc-500">fat</p>
              </div>
            </div>
          </div>

          {/* Add Button */}
          <div className="border-t border-zinc-800 p-4 shrink-0">
            <button
              onClick={handleLogFood}
              disabled={isLogging}
              className={cn(
                'flex w-full items-center justify-center gap-2 rounded-xl py-3 font-medium transition-all',
                'bg-sky-600 text-white hover:bg-sky-500'
              )}
            >
              {isLogging ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Add to {mealType}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Quick add view
  if (showQuickAdd) {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center">
        <div className="w-full max-w-md rounded-t-2xl bg-zinc-900 sm:rounded-2xl max-h-[85vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-800 p-4 shrink-0">
            <button
              onClick={() => setShowQuickAdd(false)}
              className="text-sm text-sky-400 hover:text-sky-300"
            >
              Back
            </button>
            <h2 className="text-lg font-bold text-white">Quick Add</h2>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Quick Add Form */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Food name</label>
              <input
                type="text"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder="e.g., Protein shake"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Calories *</label>
                <input
                  type="number"
                  value={quickCalories}
                  onChange={(e) => setQuickCalories(e.target.value)}
                  placeholder="200"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Protein (g)</label>
                <input
                  type="number"
                  value={quickProtein}
                  onChange={(e) => setQuickProtein(e.target.value)}
                  placeholder="25"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Carbs (g)</label>
                <input
                  type="number"
                  value={quickCarbs}
                  onChange={(e) => setQuickCarbs(e.target.value)}
                  placeholder="10"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Fat (g)</label>
                <input
                  type="number"
                  value={quickFat}
                  onChange={(e) => setQuickFat(e.target.value)}
                  placeholder="5"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-white placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Add Button */}
          <div className="border-t border-zinc-800 p-4 shrink-0">
            <button
              onClick={handleQuickAdd}
              disabled={isLogging || !quickName || !quickCalories}
              className={cn(
                'flex w-full items-center justify-center gap-2 rounded-xl py-3 font-medium transition-all',
                quickName && quickCalories
                  ? 'bg-sky-600 text-white hover:bg-sky-500'
                  : 'bg-zinc-800 text-zinc-500'
              )}
            >
              {isLogging ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Add to {mealType}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Search view
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-md rounded-t-2xl bg-zinc-900 sm:rounded-2xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 p-4 shrink-0">
          <h2 className="text-lg font-bold text-white">Add Food</h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-zinc-800 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search foods..."
              autoFocus
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 py-2 pl-10 pr-12 text-white placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-zinc-500" />
            )}
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => setShowScanner(true)}
              className="flex items-center gap-2 rounded-lg bg-zinc-800 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-700"
            >
              <Camera className="h-4 w-4" />
              Scan barcode
            </button>
            <button
              onClick={() => setShowQuickAdd(true)}
              className="flex items-center gap-2 rounded-lg bg-zinc-800 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-700"
            >
              <Plus className="h-4 w-4" />
              Quick add
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {searchQuery.length < 2 ? (
            // Show common foods when not searching
            <div className="p-4">
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-3">
                Common Foods
              </p>
              <div className="grid grid-cols-2 gap-2">
                {COMMON_FOODS.map((food) => (
                  <button
                    key={food.id}
                    onClick={() => handleSelectFood(food)}
                    className="flex flex-col items-start rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 text-left hover:bg-zinc-800/50 transition-colors"
                  >
                    <p className="font-medium text-white text-sm">{food.name}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {food.servingSize} {food.servingUnit}
                    </p>
                    <div className="flex gap-2 mt-2 text-xs">
                      <span className="text-zinc-400">{Math.round(food.calories)} cal</span>
                      <span className="text-sky-400">{Math.round(food.proteinG)}g P</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              {isSearching ? 'Searching...' : 'No foods found'}
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/50">
              {results.map((food) => (
                <button
                  key={food.id}
                  onClick={() => handleSelectFood(food)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-zinc-800/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">{food.name}</p>
                    <p className="text-sm text-zinc-500">
                      {food.servingSize}
                      {food.servingUnit}
                      {food.brand && ` • ${food.brand}`}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-medium text-white">
                      {Math.round(food.calories)} cal
                    </p>
                    <p className="text-xs text-zinc-500">
                      {Math.round(food.proteinG)}g protein
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
