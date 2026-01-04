'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Check, Loader2, AlertCircle } from 'lucide-react';
import { logFood } from '@/lib/actions/nutrition';
import { cn } from '@/lib/utils';
import type { MealType } from '@/lib/types';
import type { RestaurantSuggestion } from '@/lib/api/restaurant-ai';

interface RestaurantSuggestionCardProps {
  suggestion: RestaurantSuggestion;
  restaurantName: string;
  date: string;
  mealType: MealType;
  onAdded?: () => void;
}

export function RestaurantSuggestionCard({
  suggestion,
  restaurantName,
  date,
  mealType,
  onAdded,
}: RestaurantSuggestionCardProps) {
  const router = useRouter();
  const [isAdding, setIsAdding] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  const handleAdd = async () => {
    if (isAdding || isAdded) return;

    setIsAdding(true);
    try {
      const result = await logFood({
        logDate: date,
        mealType,
        foodName: suggestion.itemName,
        foodBrand: restaurantName,
        servings: 1,
        servingSize: 1,
        servingUnit: 'meal',
        calories: suggestion.calories,
        proteinG: suggestion.protein,
        carbsG: suggestion.carbs,
        fatG: suggestion.fat,
        isQuickEntry: true,
      });

      if (result.success) {
        setIsAdded(true);
        router.refresh();
        onAdded?.();
      }
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-white truncate">{suggestion.itemName}</h4>
            {suggestion.isEstimate && (
              <span className="shrink-0 flex items-center gap-1 text-[10px] text-amber-500/80">
                <AlertCircle className="h-3 w-3" />
                Est.
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-500 line-clamp-2">{suggestion.reason}</p>

          {/* Macros */}
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            <span className="text-zinc-400">{suggestion.calories} cal</span>
            <span className="text-sky-400">{suggestion.protein}g P</span>
            <span className="text-amber-400">{suggestion.carbs}g C</span>
            <span className="text-pink-400">{suggestion.fat}g F</span>
          </div>
        </div>

        {/* Add Button */}
        <button
          onClick={handleAdd}
          disabled={isAdding || isAdded}
          className={cn(
            'shrink-0 flex h-10 w-10 items-center justify-center rounded-lg transition-all',
            isAdded
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
          )}
        >
          {isAdding ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : isAdded ? (
            <Check className="h-5 w-5" />
          ) : (
            <Plus className="h-5 w-5" />
          )}
        </button>
      </div>
    </div>
  );
}
