import { redirect } from 'next/navigation';
import { format, startOfWeek, addDays, isBefore, parseISO } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { AppHeader } from '@/components/layout/app-header';
import { MealPlanWeek } from '@/components/nutrition/meal-plan-week';
import { ShoppingList } from '@/components/nutrition/shopping-list';
import { GeneratePlanButton } from '@/components/nutrition/generate-plan-button';
import { MealPlanExport } from '@/components/nutrition/meal-plan-export';
import { getCurrentUser } from '@/lib/actions/auth';
import { getActiveMealPlan } from '@/lib/actions/meal-plans';
import { featureFlags } from '@/lib/feature-flags';

export default async function MealPlanPage() {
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

  // Get user's timezone
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);

  // Calculate the start of this week (Monday)
  const thisMonday = startOfWeek(zonedNow, { weekStartsOn: 1 });
  const thisWeekStart = format(thisMonday, 'yyyy-MM-dd');

  // Get active meal plan
  const activePlan = await getActiveMealPlan();

  // Check if we need to show a renewal prompt (plan is for a past week)
  const planNeedsRenewal = activePlan
    ? isBefore(addDays(parseISO(activePlan.plan.weekStartDate), 6), zonedNow)
    : false;

  // Group items by date
  const itemsByDate: Record<string, NonNullable<typeof activePlan>['items']> = {};
  if (activePlan) {
    for (const item of activePlan.items) {
      if (!itemsByDate[item.planDate]) {
        itemsByDate[item.planDate] = [];
      }
      itemsByDate[item.planDate].push(item);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-black pb-20">
      <AppHeader />

      <main className="mx-auto w-full max-w-md flex-1 space-y-6 px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Meal Plan</h1>
            {activePlan && (
              <p className="text-sm text-zinc-400">
                Week of {format(new Date(activePlan.plan.weekStartDate), 'MMM d')}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {activePlan && (
              <MealPlanExport
                plan={activePlan.plan}
                itemsByDate={itemsByDate}
                shoppingList={activePlan.shoppingList}
              />
            )}
            <GeneratePlanButton
              weekStartDate={thisWeekStart}
              hasExistingPlan={!!activePlan}
            />
          </div>
        </div>

        {/* Renewal Banner */}
        {planNeedsRenewal && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <p className="text-sm font-medium text-amber-400">
              Your meal plan has expired
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              Generate a new plan for this week to stay on track with your nutrition goals.
            </p>
          </div>
        )}

        {activePlan ? (
          <>
            {/* Weekly Plan */}
            <MealPlanWeek
              plan={activePlan.plan}
              itemsByDate={itemsByDate}
            />

            {/* Shopping List */}
            <ShoppingList
              planId={activePlan.plan.id}
              items={activePlan.shoppingList}
            />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 rounded-full bg-zinc-800 p-4">
              <svg
                className="h-8 w-8 text-zinc-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
            <h2 className="mb-2 text-lg font-medium text-white">No Meal Plan Yet</h2>
            <p className="mb-6 max-w-xs text-sm text-zinc-400">
              Generate an AI-powered meal plan tailored to your macro targets and dietary
              preferences.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
