'use client';

import { useState } from 'react';
import { Plus, Coffee, Sun, Moon, Cookie, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AddFoodModal } from './add-food-modal';
import { deleteFoodLog } from '@/lib/actions/nutrition';
import type { FoodLog, MealType } from '@/lib/types';

interface MealSectionProps {
  mealType: MealType;
  logs: FoodLog[];
  date: string;
}

const mealConfig: Record<
  MealType,
  { label: string; icon: typeof Coffee; color: string; bgColor: string }
> = {
  breakfast: {
    label: 'Breakfast',
    icon: Coffee,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/20',
  },
  lunch: {
    label: 'Lunch',
    icon: Sun,
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/20',
  },
  dinner: {
    label: 'Dinner',
    icon: Moon,
    color: 'text-indigo-400',
    bgColor: 'bg-indigo-500/20',
  },
  snack: {
    label: 'Snacks',
    icon: Cookie,
    color: 'text-green-400',
    bgColor: 'bg-green-500/20',
  },
};

export function MealSection({ mealType, logs, date }: MealSectionProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const config = mealConfig[mealType];
  const Icon = config.icon;

  // Calculate totals for this meal
  const totals = logs.reduce(
    (acc, log) => ({
      calories: acc.calories + log.calories,
      protein: acc.protein + log.proteinG,
      carbs: acc.carbs + log.carbsG,
      fat: acc.fat + log.fatG,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const handleDelete = async (logId: string) => {
    setDeletingId(logId);
    try {
      await deleteFoodLog(logId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className={cn('rounded-lg p-2', config.bgColor)}>
              <Icon className={cn('h-4 w-4', config.color)} />
            </div>
            <div>
              <h3 className="font-medium text-white">{config.label}</h3>
              {logs.length > 0 && (
                <p className="text-xs text-zinc-500">
                  {Math.round(totals.calories)} cal • {Math.round(totals.protein)}g protein
                </p>
              )}
            </div>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className={cn(
              'flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'
            )}
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>

        {/* Food Items */}
        {logs.length === 0 ? (
          <button
            onClick={() => setShowAddModal(true)}
            className="w-full px-4 py-6 text-center text-sm text-zinc-500 hover:bg-zinc-800/50 transition-colors"
          >
            Tap to add food
          </button>
        ) : (
          <div className="divide-y divide-zinc-800/50">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between px-4 py-3 hover:bg-zinc-800/30 transition-colors group"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {log.foodName}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {log.servings !== 1 && `${log.servings} × `}
                    {log.servingSize}
                    {log.servingUnit}
                    {log.foodBrand && ` • ${log.foodBrand}`}
                  </p>
                </div>

                <div className="flex items-center gap-3 ml-3">
                  <div className="text-right">
                    <p className="text-sm font-medium text-white">
                      {Math.round(log.calories)}
                    </p>
                    <p className="text-xs text-zinc-500">cal</p>
                  </div>

                  <button
                    onClick={() => handleDelete(log.id)}
                    disabled={deletingId === log.id}
                    className={cn(
                      'p-1.5 rounded-lg transition-all',
                      'opacity-0 group-hover:opacity-100',
                      'text-zinc-500 hover:text-red-400 hover:bg-red-500/10',
                      deletingId === log.id && 'opacity-50'
                    )}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Food Modal */}
      {showAddModal && (
        <AddFoodModal
          mealType={mealType}
          date={date}
          onClose={() => setShowAddModal(false)}
        />
      )}
    </>
  );
}
