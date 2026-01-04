'use client';

import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, RefreshCw, Plus, Clock, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { completeMeal, copyMealToLog, getSwapAlternatives, swapMeal } from '@/lib/actions/meal-plans';
import { useToast } from '@/components/ui/toast-provider';
import { format } from 'date-fns';
import type { MealPlanItem } from '@/lib/types';
import type { MealPlanMeal } from '@/lib/api/meal-plan-ai';

interface MealPlanDayProps {
  date: string;
  items: MealPlanItem[];
  targets: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

export function MealPlanDay({ items }: MealPlanDayProps) {
  // Calculate daily totals
  const totals = items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.proteinG,
      carbs: acc.carbs + item.carbsG,
      fat: acc.fat + item.fatG,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-6 text-center">
        <p className="text-sm text-zinc-500">No meals planned for this day</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Daily Summary */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-400">Daily Total</span>
          <div className="flex gap-3">
            <span className="text-white">{Math.round(totals.calories)} cal</span>
            <span className="text-sky-400">{Math.round(totals.protein)}g P</span>
            <span className="text-amber-400">{Math.round(totals.carbs)}g C</span>
            <span className="text-pink-400">{Math.round(totals.fat)}g F</span>
          </div>
        </div>
      </div>

      {/* Meals */}
      {items.map((item) => (
        <MealCard key={item.id} item={item} />
      ))}
    </div>
  );
}

interface MealCardProps {
  item: MealPlanItem;
}

function MealCard({ item }: MealCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const [swapOptions, setSwapOptions] = useState<MealPlanMeal[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingState, setLoadingState] = useState<'idle' | 'finding' | 'swapping'>('idle');
  const { showToast } = useToast();

  const mealTypeLabels: Record<string, string> = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner',
    snack: 'Snack',
  };

  async function handleComplete() {
    setIsLoading(true);
    try {
      const result = await completeMeal(item.id);
      if (result.success) {
        showToast('Meal completed!');
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCopyToLog() {
    setIsLoading(true);
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const result = await copyMealToLog(item.id, today);
      if (result.success) {
        showToast('Added to today\'s log');
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleShowSwaps() {
    if (swapOptions.length > 0) {
      setIsSwapping(!isSwapping);
      return;
    }

    setIsLoading(true);
    setLoadingState('finding');
    try {
      const alternatives = await getSwapAlternatives(item.id);
      setSwapOptions(alternatives);
      setIsSwapping(true);
    } finally {
      setIsLoading(false);
      setLoadingState('idle');
    }
  }

  async function handleSwap(newMeal: MealPlanMeal) {
    setIsLoading(true);
    setLoadingState('swapping');
    try {
      const result = await swapMeal(item.id, newMeal);
      if (result.success) {
        showToast('Meal swapped!');
        setIsSwapping(false);
        setSwapOptions([]);
      }
    } finally {
      setIsLoading(false);
      setLoadingState('idle');
    }
  }

  return (
    <div
      className={cn(
        'rounded-xl border bg-zinc-900/30 overflow-hidden transition-colors',
        item.isCompleted ? 'border-green-500/30' : 'border-zinc-800'
      )}
    >
      {/* Header */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs text-zinc-500 uppercase">
                {mealTypeLabels[item.mealType]}
              </span>
              {item.isSwapped && (
                <span className="text-[10px] text-purple-400 bg-purple-400/10 px-1.5 py-0.5 rounded">
                  Swapped
                </span>
              )}
            </div>
            <h3
              className={cn(
                'text-sm font-medium',
                item.isCompleted ? 'text-zinc-400 line-through' : 'text-white'
              )}
            >
              {item.mealName}
            </h3>
            {item.mealDescription && (
              <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">
                {item.mealDescription}
              </p>
            )}
          </div>

          {/* Complete Button */}
          <button
            onClick={handleComplete}
            disabled={item.isCompleted || isLoading}
            className={cn(
              'shrink-0 rounded-full p-2 transition-colors',
              item.isCompleted
                ? 'bg-green-500/20 text-green-400'
                : 'bg-zinc-800 text-zinc-400 hover:text-white'
            )}
          >
            <Check className="h-4 w-4" />
          </button>
        </div>

        {/* Macros */}
        <div className="flex items-center gap-3 mt-3">
          <span className="text-xs text-zinc-400">{item.calories} cal</span>
          <span className="text-xs text-sky-400">{item.proteinG}g P</span>
          <span className="text-xs text-amber-400">{item.carbsG}g C</span>
          <span className="text-xs text-pink-400">{item.fatG}g F</span>
          {item.prepTime && (
            <>
              <span className="text-zinc-700">·</span>
              <span className="text-xs text-zinc-500 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {item.prepTime}
              </span>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-zinc-800">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-3 w-3" />
                Hide details
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" />
                View details
              </>
            )}
          </button>

          <span className="text-zinc-700">·</span>

          <button
            onClick={handleShowSwaps}
            disabled={isLoading}
            className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <RefreshCw className={cn('h-3 w-3', isLoading && 'animate-spin')} />
            Swap
          </button>

          <span className="text-zinc-700">·</span>

          <button
            onClick={handleCopyToLog}
            disabled={isLoading}
            className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            {isLoading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Plus className="h-3 w-3" />
            )}
            Log today
          </button>
        </div>
      </div>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-zinc-800 pt-3">
          {/* Ingredients */}
          {item.ingredients.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-zinc-400 mb-2">Ingredients</h4>
              <ul className="space-y-1">
                {item.ingredients.map((ingredient, i) => (
                  <li key={i} className="text-xs text-zinc-300 flex items-start gap-2">
                    <span className="text-zinc-600">•</span>
                    {ingredient}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Instructions */}
          {item.instructions.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-zinc-400 mb-2">Instructions</h4>
              <ol className="space-y-2">
                {item.instructions.map((step, i) => (
                  <li key={i} className="text-xs text-zinc-300 flex items-start gap-2">
                    <span className="text-sky-400 font-medium">{i + 1}.</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      {/* Loading State for Finding Alternatives */}
      {loadingState === 'finding' && (
        <div className="px-4 pb-4 border-t border-zinc-800 pt-3">
          <div className="flex flex-col items-center justify-center py-6 gap-3">
            <div className="relative">
              <RefreshCw className="h-8 w-8 text-purple-400 animate-spin" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-white">Finding alternatives...</p>
              <p className="text-xs text-zinc-500 mt-1">This may take 20-30 seconds</p>
            </div>
          </div>
        </div>
      )}

      {/* Swap Options */}
      {isSwapping && swapOptions.length > 0 && loadingState !== 'finding' && (
        <div className="px-4 pb-4 space-y-2 border-t border-zinc-800 pt-3 relative">
          {/* Loading overlay when swapping */}
          {loadingState === 'swapping' && (
            <div className="absolute inset-0 bg-zinc-900/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 rounded-b-xl">
              <Loader2 className="h-8 w-8 text-purple-400 animate-spin" />
              <p className="text-sm font-medium text-white mt-3">Updating meal plan...</p>
              <p className="text-xs text-zinc-500 mt-1">Regenerating shopping list</p>
            </div>
          )}
          <h4 className="text-xs font-medium text-zinc-400 mb-2">Swap with:</h4>
          {swapOptions.map((option, i) => (
            <button
              key={i}
              onClick={() => handleSwap(option)}
              disabled={isLoading}
              className="w-full text-left rounded-lg border border-zinc-700 bg-zinc-800/50 p-3 hover:border-purple-500/50 transition-colors disabled:opacity-50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h5 className="text-sm font-medium text-white truncate">{option.name}</h5>
                  <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">
                    {option.description}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-zinc-400">{option.calories} cal</span>
                    <span className="text-xs text-sky-400">{option.proteinG}g P</span>
                  </div>
                </div>
                <RefreshCw className="h-4 w-4 text-purple-400 shrink-0" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
