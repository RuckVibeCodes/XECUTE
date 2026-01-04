'use client';

import { useState } from 'react';
import { format, addDays, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MealPlanDay } from './meal-plan-day';
import { cn } from '@/lib/utils';
import type { MealPlan, MealPlanItem } from '@/lib/types';

interface MealPlanWeekProps {
  plan: MealPlan;
  itemsByDate: Record<string, MealPlanItem[]>;
}

export function MealPlanWeek({ plan, itemsByDate }: MealPlanWeekProps) {
  const weekStart = parseISO(plan.weekStartDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const selectedDate = days[selectedDayIndex];
  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
  const selectedItems = itemsByDate[selectedDateStr] || [];

  return (
    <div className="space-y-4">
      {/* Day Selector */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setSelectedDayIndex(Math.max(0, selectedDayIndex - 1))}
          disabled={selectedDayIndex === 0}
          className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-1 gap-1 overflow-x-auto pb-1">
          {days.map((day, index) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const dayItems = itemsByDate[dateStr] || [];
            const isSelected = index === selectedDayIndex;
            const isComplete = dayItems.length > 0 && dayItems.every((i) => i.isCompleted);

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDayIndex(index)}
                className={cn(
                  'flex min-w-[48px] flex-col items-center rounded-lg px-3 py-2 transition-colors',
                  isSelected
                    ? 'bg-sky-500/20 text-sky-400'
                    : 'text-zinc-400 hover:bg-zinc-800',
                  isComplete && !isSelected && 'text-green-400'
                )}
              >
                <span className="text-[10px] uppercase">{format(day, 'EEE')}</span>
                <span className="text-sm font-medium">{format(day, 'd')}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setSelectedDayIndex(Math.min(6, selectedDayIndex + 1))}
          disabled={selectedDayIndex === 6}
          className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Selected Day */}
      <div>
        <h2 className="mb-3 text-lg font-medium text-white">
          {format(selectedDate, 'EEEE, MMM d')}
        </h2>
        <MealPlanDay
          date={selectedDateStr}
          items={selectedItems}
          targets={{
            calories: plan.targetCalories,
            protein: plan.targetProteinG,
            carbs: plan.targetCarbsG,
            fat: plan.targetFatG,
          }}
        />
      </div>
    </div>
  );
}
