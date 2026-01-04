'use client';

import { useState, useEffect } from 'react';
import { Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { generateMealPlan } from '@/lib/actions/meal-plans';
import { useToast } from '@/components/ui/toast-provider';
import { useRouter } from 'next/navigation';

interface GeneratePlanButtonProps {
  weekStartDate: string;
  hasExistingPlan: boolean;
}

const LOADING_MESSAGES = [
  'Planning your meals...',
  'Balancing macros...',
  'Adding variety...',
  'Creating recipes...',
  'Building shopping list...',
  'Almost there...',
];

export function GeneratePlanButton({ weekStartDate, hasExistingPlan }: GeneratePlanButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingIndex, setLoadingIndex] = useState(0);
  const { showToast } = useToast();
  const router = useRouter();

  // Cycle through loading messages
  useEffect(() => {
    if (!isGenerating) {
      setLoadingIndex(0);
      return;
    }

    const interval = setInterval(() => {
      setLoadingIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [isGenerating]);

  async function handleGenerate() {
    if (isGenerating) return;

    setIsGenerating(true);

    try {
      const result = await generateMealPlan(weekStartDate);

      if (result.success) {
        showToast('Meal plan generated!');
        router.refresh();
      } else {
        showToast(result.error || 'Failed to generate plan');
      }
    } catch (error) {
      console.error('Error generating meal plan:', error);
      showToast('Failed to generate plan. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <button
      onClick={handleGenerate}
      disabled={isGenerating}
      className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-70"
    >
      {isGenerating ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="min-w-[140px] text-left">{LOADING_MESSAGES[loadingIndex]}</span>
        </>
      ) : hasExistingPlan ? (
        <>
          <RefreshCw className="h-4 w-4" />
          <span>Regenerate</span>
        </>
      ) : (
        <>
          <Sparkles className="h-4 w-4" />
          <span>Generate Plan</span>
        </>
      )}
    </button>
  );
}
