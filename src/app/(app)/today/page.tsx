import { redirect } from 'next/navigation';
import { format, subDays, differenceInDays } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { parseLocalDate } from '@/lib/utils';
import { AppHeader } from '@/components/layout/app-header';
import { CoachingMessage } from '@/components/daily-checkin/coaching-message';
import { BnnList } from '@/components/daily-checkin/bnn-list';
import { DailyScore } from '@/components/daily-checkin/daily-score';
import { WeekTrend } from '@/components/daily-checkin/week-trend';
import { NoteInput } from '@/components/daily-checkin/note-input';
import { DateSwitcher } from '@/components/daily-checkin/date-switcher';
import { StreakDisplay } from '@/components/daily-checkin/streak-display';
import { WaterTracker } from '@/components/daily-checkin/water-tracker';
import { LadderLink } from '@/components/referral/ladder-link';
import { getCurrentUser } from '@/lib/actions/auth';
import { getProgramWithBnns } from '@/lib/actions/programs';
import { getOrCreateCheckin, getWeekCheckins } from '@/lib/actions/checkins';
import { getCoachingMessage } from '@/lib/actions/insights';
import { getStreak } from '@/lib/actions/streaks';
import { getNutritionProgress } from '@/lib/actions/nutrition';
import { featureFlags } from '@/lib/feature-flags';
import { ProgramTemplate, CheckinItemWithBnn } from '@/lib/types';

interface TodayPageProps {
  searchParams: Promise<{ date?: string }>;
}

export default async function TodayPage({ searchParams }: TodayPageProps) {
  const params = await searchParams;
  const user = await getCurrentUser();

  if (!user) {
    redirect('/sign-in');
  }

  if (!user.onboarding_completed) {
    redirect('/onboarding');
  }

  const programData = await getProgramWithBnns();

  if (!programData) {
    redirect('/onboarding/program');
  }

  const { program } = programData;
  const template = program.template_snapshot as ProgramTemplate;

  // Calculate current date in user's timezone
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const today = format(zonedNow, 'yyyy-MM-dd');
  const yesterday = format(subDays(zonedNow, 1), 'yyyy-MM-dd');

  // Allow viewing today or yesterday only
  const viewDate = params.date === 'yesterday' ? yesterday : today;
  const isViewingToday = viewDate === today;
  const isEditable = viewDate === today || viewDate === yesterday;

  // Calculate week number
  const startDate = parseLocalDate(program.start_date);
  const daysSinceStart = differenceInDays(zonedNow, startDate);
  const weekNumber = Math.min(Math.max(Math.floor(daysSinceStart / 7) + 1, 1), 12);

  // Get data
  const [checkin, weekCheckins, coaching, streak, nutritionProgress] = await Promise.all([
    getOrCreateCheckin(viewDate),
    getWeekCheckins(today),
    getCoachingMessage(),
    getStreak(),
    featureFlags.nutrition ? getNutritionProgress(viewDate) : null,
  ]);

  if (!checkin) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-400">Error loading check-in</p>
      </div>
    );
  }

  return (
    <>
      <AppHeader weekNumber={weekNumber} totalWeeks={template.duration_weeks} />

      <main className="mx-auto max-w-md space-y-6 p-4">
        {/* Date Switcher */}
        <DateSwitcher isToday={isViewingToday} />

        {/* Streak Display */}
        {isViewingToday && <StreakDisplay streak={streak} />}

        {/* Coaching Message */}
        {coaching && isViewingToday && (
          <CoachingMessage title={coaching.title} message={coaching.message} />
        )}

        {/* BNN List */}
        <BnnList
          items={checkin.items as CheckinItemWithBnn[]}
          templateSnapshot={template}
          disabled={!isEditable}
          nutritionProgress={nutritionProgress}
        />

        {/* Water Tracker */}
        <WaterTracker
          checkinId={checkin.id}
          initialOunces={checkin.water_oz || 0}
          goalOunces={64}
          disabled={!isEditable}
        />

        {/* Score and Trend */}
        <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
          <DailyScore score={checkin.daily_score} />
          <WeekTrend checkins={weekCheckins} today={today} />
        </div>

        {/* Note Input */}
        <NoteInput
          checkinId={checkin.id}
          initialNote={checkin.note}
          disabled={!isEditable}
        />

        {!isEditable && (
          <p className="text-center text-sm text-zinc-500">
            This day is view-only. You can only edit today and yesterday.
          </p>
        )}

        {/* Ladder Referral Link */}
        <LadderLink variant="footer" />
      </main>
    </>
  );
}
