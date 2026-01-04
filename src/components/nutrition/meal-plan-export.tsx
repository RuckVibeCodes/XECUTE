'use client';

import { useState } from 'react';
import { format, addDays, parseISO } from 'date-fns';
import { Download, Share2, X, Loader2, Check } from 'lucide-react';
import type { MealPlan, MealPlanItem } from '@/lib/types';
import type { ShoppingListItem } from '@/lib/api/meal-plan-ai';

interface MealPlanExportProps {
  plan: MealPlan;
  itemsByDate: Record<string, MealPlanItem[]>;
  shoppingList: ShoppingListItem[];
}

export function MealPlanExport({ plan, itemsByDate, shoppingList }: MealPlanExportProps) {
  const [showModal, setShowModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const weekStart = parseISO(plan.weekStartDate);
  const weekEnd = addDays(weekStart, 6);

  const generatePrintableHTML = () => {
    // Get unique meals (since all days have the same meals for meal prep)
    const firstDayStr = format(weekStart, 'yyyy-MM-dd');
    const meals = itemsByDate[firstDayStr] || [];

    // Group shopping list by category
    const groupedShopping: Record<string, ShoppingListItem[]> = {};
    for (const item of shoppingList) {
      if (!groupedShopping[item.category]) {
        groupedShopping[item.category] = [];
      }
      groupedShopping[item.category].push(item);
    }

    const categoryLabels: Record<string, string> = {
      produce: 'Produce',
      protein: 'Protein',
      dairy: 'Dairy',
      grains: 'Grains',
      pantry: 'Pantry',
      frozen: 'Frozen',
      other: 'Other',
    };

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Meal Plan - Week of ${format(weekStart, 'MMM d, yyyy')}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      padding: 24px;
      max-width: 800px;
      margin: 0 auto;
      color: #1a1a1a;
      line-height: 1.5;
    }
    h1 { font-size: 24px; margin-bottom: 4px; }
    h2 { font-size: 18px; margin: 24px 0 12px; border-bottom: 2px solid #0ea5e9; padding-bottom: 4px; }
    h3 { font-size: 14px; margin: 16px 0 8px; color: #666; text-transform: uppercase; }
    .subtitle { color: #666; margin-bottom: 24px; }
    .targets {
      display: flex;
      gap: 16px;
      margin-bottom: 24px;
      padding: 12px;
      background: #f5f5f5;
      border-radius: 8px;
    }
    .target { text-align: center; }
    .target-value { font-size: 20px; font-weight: bold; color: #0ea5e9; }
    .target-label { font-size: 12px; color: #666; }
    .meal {
      margin-bottom: 16px;
      padding: 12px;
      border: 1px solid #e5e5e5;
      border-radius: 8px;
    }
    .meal-header { display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px; }
    .meal-type { font-size: 10px; text-transform: uppercase; color: #666; letter-spacing: 0.5px; }
    .meal-name { font-weight: 600; margin-top: 2px; }
    .meal-macros { font-size: 12px; color: #666; }
    .meal-macros span { margin-right: 8px; }
    .ingredients { margin-top: 8px; }
    .ingredients h4 { font-size: 11px; color: #666; margin-bottom: 4px; }
    .ingredients ul { padding-left: 16px; font-size: 13px; }
    .instructions { margin-top: 8px; }
    .instructions h4 { font-size: 11px; color: #666; margin-bottom: 4px; }
    .instructions ol { padding-left: 16px; font-size: 13px; }
    .shopping-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
    .shopping-category h4 { font-size: 12px; font-weight: 600; margin-bottom: 8px; color: #0ea5e9; }
    .shopping-category ul { list-style: none; font-size: 13px; }
    .shopping-category li { padding: 4px 0; display: flex; gap: 8px; }
    .shopping-category li::before { content: "\\2610"; }
    .item-qty { color: #666; }
    @media print {
      body { padding: 0; }
      .meal { break-inside: avoid; }
      .shopping-category { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <h1>Weekly Meal Plan</h1>
  <p class="subtitle">${format(weekStart, 'MMMM d')} - ${format(weekEnd, 'MMMM d, yyyy')}</p>

  <div class="targets">
    <div class="target">
      <div class="target-value">${plan.targetCalories}</div>
      <div class="target-label">Calories/day</div>
    </div>
    <div class="target">
      <div class="target-value">${plan.targetProteinG}g</div>
      <div class="target-label">Protein</div>
    </div>
    <div class="target">
      <div class="target-value">${plan.targetCarbsG}g</div>
      <div class="target-label">Carbs</div>
    </div>
    <div class="target">
      <div class="target-value">${plan.targetFatG}g</div>
      <div class="target-label">Fat</div>
    </div>
  </div>

  <h2>Daily Meals</h2>
  <p style="font-size: 13px; color: #666; margin-bottom: 16px;">
    Same meals each day for easy meal prep. Prep on Sunday, eat all week!
  </p>

  ${meals
    .map(
      (meal) => `
    <div class="meal">
      <div class="meal-header">
        <div>
          <div class="meal-type">${meal.mealType}</div>
          <div class="meal-name">${meal.mealName}</div>
        </div>
        <div class="meal-macros">
          <span>${meal.calories} cal</span>
          <span>${meal.proteinG}g P</span>
          <span>${meal.carbsG}g C</span>
          <span>${meal.fatG}g F</span>
        </div>
      </div>
      ${meal.mealDescription ? `<p style="font-size: 13px; color: #666;">${meal.mealDescription}</p>` : ''}
      ${
        meal.ingredients.length > 0
          ? `
        <div class="ingredients">
          <h4>Ingredients</h4>
          <ul>${meal.ingredients.map((i) => `<li>${i}</li>`).join('')}</ul>
        </div>
      `
          : ''
      }
      ${
        meal.instructions.length > 0
          ? `
        <div class="instructions">
          <h4>Instructions</h4>
          <ol>${meal.instructions.map((s) => `<li>${s}</li>`).join('')}</ol>
        </div>
      `
          : ''
      }
    </div>
  `
    )
    .join('')}

  <h2>Shopping List</h2>
  <div class="shopping-grid">
    ${Object.entries(groupedShopping)
      .map(
        ([category, items]) => `
      <div class="shopping-category">
        <h4>${categoryLabels[category] || category}</h4>
        <ul>
          ${items.map((item) => `<li><span class="item-qty">${item.quantity}</span> ${item.name}</li>`).join('')}
        </ul>
      </div>
    `
      )
      .join('')}
  </div>

  <p style="margin-top: 32px; font-size: 11px; color: #999; text-align: center;">
    Generated by XECUTE
  </p>
</body>
</html>
    `;
  };

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const html = generatePrintableHTML();
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);

      // Create a new window and trigger print
      const printWindow = window.open(url, '_blank');
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
        };
      }

      URL.revokeObjectURL(url);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleShare = async () => {
    const html = generatePrintableHTML();
    const blob = new Blob([html], { type: 'text/html' });

    if (navigator.share && navigator.canShare({ files: [new File([blob], 'meal-plan.html', { type: 'text/html' })] })) {
      try {
        await navigator.share({
          title: `Meal Plan - Week of ${format(weekStart, 'MMM d')}`,
          files: [new File([blob], 'meal-plan.html', { type: 'text/html' })],
        });
      } catch {
        // User cancelled or share failed, try clipboard
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  const handleCopyLink = () => {
    // Create a simplified text version for sharing
    const firstDayStr = format(weekStart, 'yyyy-MM-dd');
    const meals = itemsByDate[firstDayStr] || [];

    const text = `
XECUTE Meal Plan
Week of ${format(weekStart, 'MMMM d, yyyy')}

Daily Targets: ${plan.targetCalories} cal | ${plan.targetProteinG}g protein | ${plan.targetCarbsG}g carbs | ${plan.targetFatG}g fat

DAILY MEALS:
${meals.map((m) => `- ${m.mealType.toUpperCase()}: ${m.mealName} (${m.calories} cal, ${m.proteinG}g P)`).join('\n')}

SHOPPING LIST:
${shoppingList.map((item) => `[ ] ${item.quantity} ${item.name}`).join('\n')}
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-700 transition-colors"
      >
        <Download className="h-4 w-4" />
        Export
      </button>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Export Meal Plan</h3>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-zinc-400 mb-6">
              Download your meal plan to print or share with others.
            </p>

            <div className="space-y-3">
              <button
                onClick={handleDownload}
                disabled={isGenerating}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-3 text-sm font-medium text-white hover:bg-sky-600 transition-colors disabled:opacity-50"
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Print / Save as PDF
              </button>

              <button
                onClick={handleShare}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-3 text-sm font-medium text-white hover:bg-zinc-700 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-green-400" />
                    Copied to clipboard!
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" />
                    Share as Text
                  </>
                )}
              </button>
            </div>

            <p className="mt-4 text-xs text-zinc-500 text-center">
              Tip: Use &quot;Print / Save as PDF&quot; to create a PDF file
            </p>
          </div>
        </div>
      )}
    </>
  );
}
