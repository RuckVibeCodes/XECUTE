'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Check, ShoppingCart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toggleShoppingItem } from '@/lib/actions/meal-plans';
import type { ShoppingListItem } from '@/lib/api/meal-plan-ai';

interface ShoppingListProps {
  planId: string;
  items: ShoppingListItem[];
}

const categoryOrder = ['produce', 'protein', 'dairy', 'grains', 'pantry', 'frozen', 'other'];

const categoryLabels: Record<string, string> = {
  produce: 'Produce',
  protein: 'Protein',
  dairy: 'Dairy',
  grains: 'Grains & Bread',
  pantry: 'Pantry',
  frozen: 'Frozen',
  other: 'Other',
};

export function ShoppingList({ planId, items }: ShoppingListProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Group items by category
  const itemsByCategory = new Map<string, Array<ShoppingListItem & { index: number }>>();
  items.forEach((item, index) => {
    const category = item.category || 'other';
    const existing = itemsByCategory.get(category) || [];
    existing.push({ ...item, index });
    itemsByCategory.set(category, existing);
  });

  // Sort categories
  const sortedCategories = Array.from(itemsByCategory.keys()).sort(
    (a, b) => categoryOrder.indexOf(a) - categoryOrder.indexOf(b)
  );

  const checkedCount = items.filter((i) => i.checked).length;
  const totalCount = items.length;

  async function handleToggle(index: number) {
    await toggleShoppingItem(planId, index);
  }

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-zinc-800/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500/10">
            <ShoppingCart className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-medium text-white">Shopping List</h3>
            <p className="text-xs text-zinc-500">
              {checkedCount} of {totalCount} items
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Progress */}
          <div className="w-16 h-1.5 bg-zinc-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-400 rounded-full transition-all"
              style={{ width: `${totalCount > 0 ? (checkedCount / totalCount) * 100 : 0}%` }}
            />
          </div>

          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-zinc-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-500" />
          )}
        </div>
      </button>

      {/* Content */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-4">
          {sortedCategories.map((category) => {
            const categoryItems = itemsByCategory.get(category) || [];

            return (
              <div key={category}>
                <h4 className="text-xs font-medium text-zinc-500 uppercase mb-2">
                  {categoryLabels[category]}
                </h4>
                <div className="space-y-1">
                  {categoryItems.map((item) => (
                    <ShoppingItem
                      key={item.index}
                      item={item}
                      onToggle={() => handleToggle(item.index)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface ShoppingItemProps {
  item: ShoppingListItem;
  onToggle: () => void;
}

function ShoppingItem({ item, onToggle }: ShoppingItemProps) {
  const [isToggling, setIsToggling] = useState(false);

  async function handleClick() {
    if (isToggling) return;
    setIsToggling(true);
    await onToggle();
    setIsToggling(false);
  }

  return (
    <button
      onClick={handleClick}
      disabled={isToggling}
      className="w-full flex items-center gap-3 rounded-lg p-2 hover:bg-zinc-800/50 transition-colors text-left"
    >
      <div
        className={cn(
          'shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors',
          item.checked
            ? 'bg-amber-500 border-amber-500'
            : 'border-zinc-600 hover:border-zinc-500'
        )}
      >
        {item.checked && <Check className="h-3 w-3 text-black" />}
      </div>

      <div className="flex-1 min-w-0">
        <span
          className={cn(
            'text-sm',
            item.checked ? 'text-zinc-500 line-through' : 'text-white'
          )}
        >
          {item.name}
        </span>
      </div>

      <span className="text-xs text-zinc-500 shrink-0">{item.quantity}</span>
    </button>
  );
}
