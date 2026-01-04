'use client';

import { useState } from 'react';
import { Sparkles, ChevronDown, ChevronUp, Plus, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { logFood } from '@/lib/actions/nutrition';
import { useToast } from '@/components/ui/toast-provider';
import type { FoodSuggestion, MacroGapSuggestions } from '@/lib/api/nutrition-ai';
import type { MealType } from '@/lib/types';

interface SuggestionsPanelProps {
  suggestions: MacroGapSuggestions | null;
  date: string;
  onFoodLogged?: () => void;
}

export function SuggestionsPanel({ suggestions, date, onFoodLogged }: SuggestionsPanelProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [addingIndex, setAddingIndex] = useState<number | null>(null);
  const { showToast } = useToast();

  if (!suggestions || suggestions.suggestions.length === 0) {
    return null;
  }

  async function handleAddSuggestion(suggestion: FoodSuggestion, index: number) {
    setAddingIndex(index);

    try {
      // Determine meal type based on time of day
      const hour = new Date().getHours();
      let mealType: MealType;
      if (hour < 11) {
        mealType = 'breakfast';
      } else if (hour < 15) {
        mealType = 'lunch';
      } else if (hour < 20) {
        mealType = 'dinner';
      } else {
        mealType = 'snack';
      }

      const result = await logFood({
        logDate: date,
        mealType,
        foodName: suggestion.name,
        servings: 1,
        servingSize: 1,
        servingUnit: suggestion.portion,
        calories: suggestion.calories,
        proteinG: suggestion.proteinG,
        carbsG: suggestion.carbsG,
        fatG: suggestion.fatG,
        isQuickEntry: true,
      });

      if (result.success) {
        showToast(`Added ${suggestion.name}`);
        onFoodLogged?.();
      } else {
        showToast('Failed to add food');
      }
    } catch (error) {
      console.error('Error adding suggestion:', error);
      showToast('Failed to add food');
    } finally {
      setAddingIndex(null);
    }
  }

  const priorityLabel = {
    protein: 'protein',
    carbs: 'carbs',
    fat: 'healthy fats',
    calories: 'calories',
  }[suggestions.priorityMacro];

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-zinc-800/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
            <Sparkles className="h-4 w-4 text-purple-400" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-medium text-white">Smart Suggestions</h3>
            <p className="text-xs text-zinc-500">Focus on {priorityLabel}</p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-4 w-4 text-zinc-500" />
        ) : (
          <ChevronDown className="h-4 w-4 text-zinc-500" />
        )}
      </button>

      {/* Content */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-3">
          {/* Message */}
          <p className="text-sm text-zinc-400">{suggestions.message}</p>

          {/* Suggestion Cards */}
          <div className="space-y-2">
            {suggestions.suggestions.map((suggestion, index) => (
              <SuggestionCard
                key={index}
                suggestion={suggestion}
                isAdding={addingIndex === index}
                onAdd={() => handleAddSuggestion(suggestion, index)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface SuggestionCardProps {
  suggestion: FoodSuggestion;
  isAdding: boolean;
  onAdd: () => void;
}

function SuggestionCard({ suggestion, isAdding, onAdd }: SuggestionCardProps) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-medium text-white truncate">
              {suggestion.name}
            </h4>
            <span className="text-xs text-zinc-500 shrink-0">
              {suggestion.portion}
            </span>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">
            {suggestion.description}
          </p>

          {/* Macros */}
          <div className="flex items-center gap-3 mt-2">
            <MacroPill label="P" value={suggestion.proteinG} color="text-sky-400" />
            <MacroPill label="C" value={suggestion.carbsG} color="text-amber-400" />
            <MacroPill label="F" value={suggestion.fatG} color="text-pink-400" />
            <span className="text-xs text-zinc-500">{suggestion.calories} cal</span>
          </div>

          {/* Why Good */}
          <p className="text-xs text-zinc-400 mt-2 italic">
            &ldquo;{suggestion.whyGood}&rdquo;
          </p>
        </div>

        {/* Add Button */}
        <button
          onClick={onAdd}
          disabled={isAdding}
          className={cn(
            'shrink-0 p-2 rounded-lg transition-colors',
            isAdding
              ? 'bg-zinc-800 text-zinc-500'
              : 'bg-sky-500/10 text-sky-400 hover:bg-sky-500/20'
          )}
        >
          {isAdding ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}

function MacroPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <span className={cn('text-xs font-medium', color)}>
      {label}: {Math.round(value)}g
    </span>
  );
}
