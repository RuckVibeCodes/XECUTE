import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';
import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { CalendarDays, Sparkles, ChevronRight } from 'lucide-react';
import { AppHeader } from '@/components/layout/app-header';
import { MacroProgress } from '@/components/nutrition/macro-progress';
import { MealSection } from '@/components/nutrition/meal-section';
import { SuggestionsPanel } from '@/components/nutrition/suggestions-panel';
import { OrderInsteadButton } from '@/components/nutrition/order-instead-button';
import { getCurrentUser } from '@/lib/actions/auth';
import { getNutritionProgress, getFoodLogsByDate, getAISuggestions } from '@/lib/actions/nutrition';
import { getActiveMealPlan } from '@/lib/actions/meal-plans';
import { featureFlags } from '@/lib/feature-flags';
import type { MealType } from '@/lib/types';

export default async function NutritionPage() {
  // Check feature flag
  if (!featureFlags.nutrition) {
    redirect('/');
  }

  const user = await getCurrentUser();

  if (!user) {
    redirect('/sign-in');
  }

  if (!user.onboarding_completed) {
    redirect('/onboarding');
  }

  // Get today's date in user's timezone
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const today = format(zonedNow, 'yyyy-MM-dd');
  const displayDate = format(zonedNow, 'EEEE, MMM d');

  // Get today's nutrition data (AI suggestions loaded separately via Suspense)
  const [progress, logs, activePlan] = await Promise.all([
    getNutritionProgress(today),
    getFoodLogsByDate(today),
    getActiveMealPlan(),
  ]);

  // Group logs by meal type
  const mealTypes: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
  const logsByMeal = mealTypes.reduce(
    (acc, meal) => ({
      ...acc,
      [meal]: logs.filter((log) => log.mealType === meal),
    }),
    {} as Record<MealType, typeof logs>
  );

  return (
    <div className="flex min-h-screen flex-col bg-black pb-20">
      <AppHeader />

      <main className="mx-auto w-full max-w-md flex-1 space-y-6 px-4 py-6">
        {/* Date Header */}
        <div>
          <h1 className="text-xl font-bold text-white">Nutrition</h1>
          <p className="text-sm text-zinc-400">{displayDate}</p>
        </div>

        {/* Meal Plan Banner - Prominent CTA */}
        <Link
          href="/nutrition/plan"
          className="group flex items-center justify-between rounded-xl border border-sky-500/30 bg-gradient-to-r from-sky-500/10 to-cyan-500/10 p-4 transition-all hover:border-sky-500/50 hover:from-sky-500/15 hover:to-cyan-500/15"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-sky-500/20 p-2">
              <CalendarDays className="h-5 w-5 text-sky-400" />
            </div>
            <div>
              <p className="font-medium text-white">
                {activePlan ? 'Your Meal Plan' : 'Get Your Meal Plan'}
              </p>
              <p className="text-xs text-zinc-400">
                {activePlan
                  ? `Week of ${format(new Date(activePlan.plan.weekStartDate), 'MMM d')} • Tap to view`
                  : 'AI-generated meals tailored to your macros'}
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-sky-400 transition-transform group-hover:translate-x-0.5" />
        </Link>

        {/* Order This Instead */}
        <OrderInsteadButton date={today} />

        {/* Macro Progress */}
        {progress && <MacroProgress progress={progress} />}

        {/* Smart Suggestions - loaded asynchronously */}
        <Suspense fallback={<SuggestionsLoading />}>
          <SuggestionsWrapper date={today} />
        </Suspense>

        {/* Meals */}
        <div className="space-y-4">
          {mealTypes.map((mealType) => (
            <MealSection
              key={mealType}
              mealType={mealType}
              logs={logsByMeal[mealType]}
              date={today}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

// Loading skeleton for suggestions with animated shimmer
function SuggestionsLoading() {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 overflow-hidden relative">
      {/* Animated shimmer overlay */}
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />

      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
          <Sparkles className="h-4 w-4 text-purple-400 animate-pulse" />
        </div>
        <div className="text-left">
          <h3 className="text-sm font-medium text-white">Smart Suggestions</h3>
          <p className="text-xs text-zinc-500">Analyzing your macros...</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <div className="h-1.5 w-1.5 rounded-full bg-purple-400 animate-ping" />
          Finding foods to hit your targets
        </div>

        {/* Skeleton cards */}
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-3"
              style={{ animationDelay: `${i * 150}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 bg-zinc-700/50 rounded animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
                  <div className="h-3 w-24 bg-zinc-800/50 rounded animate-pulse" style={{ animationDelay: `${i * 150}ms` }} />
                  <div className="flex gap-3">
                    <div className="h-3 w-12 bg-sky-500/20 rounded animate-pulse" />
                    <div className="h-3 w-12 bg-amber-500/20 rounded animate-pulse" />
                    <div className="h-3 w-12 bg-pink-500/20 rounded animate-pulse" />
                  </div>
                </div>
                <div className="h-8 w-8 bg-zinc-800 rounded-lg animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Async component to fetch suggestions
async function SuggestionsWrapper({ date }: { date: string }) {
  const suggestions = await getAISuggestions(date);
  return <SuggestionsPanel suggestions={suggestions} date={date} />;
}
