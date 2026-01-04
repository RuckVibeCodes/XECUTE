import { redirect } from 'next/navigation';
import { differenceInDays } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { parseLocalDate } from '@/lib/utils';
import { AppHeader } from '@/components/layout/app-header';
import { getCurrentUser } from '@/lib/actions/auth';
import { getProgramWithBnns } from '@/lib/actions/programs';
import { getWeeklySummary } from '@/lib/actions/insights';
import { getLateWorkoutInsight } from '@/lib/scoring';
import { ProgramTemplate, DaySchedule } from '@/lib/types';
import { Dumbbell, Moon, Footprints } from 'lucide-react';

type DayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

const DAY_ORDER: DayKey[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_LABELS: Record<DayKey, string> = {
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
  sunday: 'Sun',
};

const SCHEDULE_TYPE_CONFIG: Record<'lift' | 'rest' | 'cardio', { icon: typeof Dumbbell; color: string; borderColor: string }> = {
  lift: { icon: Dumbbell, color: 'text-sky-400', borderColor: 'border-sky-500/30' },
  rest: { icon: Moon, color: 'text-zinc-500', borderColor: 'border-zinc-700' },
  cardio: { icon: Footprints, color: 'text-green-400', borderColor: 'border-green-500/30' },
};

export default async function WeekPage() {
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

  // Calculate week number
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const startDate = parseLocalDate(program.start_date);
  const daysSinceStart = differenceInDays(zonedNow, startDate);
  const weekNumber = Math.min(Math.max(Math.floor(daysSinceStart / 7) + 1, 1), 12);

  const summary = await getWeeklySummary(weekNumber);

  if (!summary) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-400">Error loading weekly summary</p>
      </div>
    );
  }

  const lateInsight = getLateWorkoutInsight(summary.late_workout_count);

  const getScoreColor = (score: number) => {
    // Steel blue for high scores, slate for medium, red for low
    if (score >= 80) return 'text-sky-400';
    if (score >= 60) return 'text-slate-300';
    return 'text-red-400';
  };

  return (
    <>
      <AppHeader weekNumber={weekNumber} totalWeeks={template.duration_weeks} />

      <main className="mx-auto max-w-md space-y-6 p-4">
        <div className="text-center">
          <h2 className="text-xl font-bold text-white">Week {weekNumber} Summary</h2>
          <p className="text-sm text-zinc-400">
            {summary.start_date} — {summary.end_date}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4 text-center">
            <p className="text-sm text-zinc-500">Execution</p>
            <p className={`text-3xl font-bold ${getScoreColor(summary.execution_percentage)}`}>
              {summary.execution_percentage}%
            </p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4 text-center">
            <p className="text-sm text-zinc-500">Avg Score</p>
            <p className={`text-3xl font-bold ${getScoreColor(summary.average_score)}`}>
              {summary.average_score}
            </p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4 text-center">
            <p className="text-sm text-zinc-500">Workouts</p>
            <p className="text-3xl font-bold text-white">{summary.workout_count}</p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4 text-center">
            <p className="text-sm text-zinc-500">Protein Days</p>
            <p className="text-3xl font-bold text-white">{summary.protein_hit_days}</p>
          </div>
        </div>

        {/* Weekly Schedule */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Your Schedule
          </h3>
          <div className="grid grid-cols-7 gap-1">
            {DAY_ORDER.map((day) => {
              const daySchedule = template.schedule[day] as DaySchedule;
              const config = SCHEDULE_TYPE_CONFIG[daySchedule.type];
              const Icon = config.icon;

              return (
                <div
                  key={day}
                  className={`flex flex-col items-center gap-1 rounded-lg border ${config.borderColor} bg-zinc-900/30 p-2`}
                >
                  <span className="text-[10px] text-zinc-500">{DAY_LABELS[day]}</span>
                  <Icon className={`h-4 w-4 ${config.color}`} />
                  <span className="text-[9px] text-zinc-400 truncate w-full text-center" title={daySchedule.label}>
                    {daySchedule.label.length > 5 ? daySchedule.label.slice(0, 4) + '…' : daySchedule.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Late Workouts */}
        {summary.late_workout_count > 0 && (
          <div className="rounded-lg border border-yellow-800/50 bg-yellow-900/10 p-4">
            <p className="text-sm text-yellow-400">
              {summary.late_workout_count} late workout
              {summary.late_workout_count > 1 ? 's' : ''} this week
            </p>
          </div>
        )}

        {/* Insights */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Insights
          </h3>
          <div className="space-y-2">
            {summary.execution_percentage >= 85 ? (
              <div className="rounded-lg border border-sky-800/50 bg-sky-900/10 p-4">
                <p className="text-sm text-sky-400">
                  Strong execution week. Keep this momentum going.
                </p>
              </div>
            ) : summary.execution_percentage >= 60 ? (
              <div className="rounded-lg border border-yellow-800/50 bg-yellow-900/10 p-4">
                <p className="text-sm text-yellow-400">
                  Decent week but room for improvement. Focus on the non-negotiables.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-red-800/50 bg-red-900/10 p-4">
                <p className="text-sm text-red-400">
                  Tough week. Reset and recommit. One day at a time.
                </p>
              </div>
            )}

            {lateInsight && (
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
                <p className="text-sm text-zinc-400">{lateInsight}</p>
              </div>
            )}
          </div>
        </div>

        {/* Days Completed */}
        <div className="text-center text-sm text-zinc-500">
          {summary.days_completed} of 7 days logged
        </div>
      </main>
    </>
  );
}
