import { redirect } from 'next/navigation';
import { format, differenceInDays, addDays, isBefore, startOfDay } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { parseLocalDate } from '@/lib/utils';
import { AppHeader } from '@/components/layout/app-header';
import { LadderLink } from '@/components/referral/ladder-link';
import { ProgramComplete } from '@/components/program/program-complete';
import { getCurrentUser } from '@/lib/actions/auth';
import { getProgramWithBnns, getProgramStats } from '@/lib/actions/programs';
import { ProgramTemplate } from '@/lib/types';

const DAY_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default async function ProgramPage() {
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

  // Calculate week number and check if program is complete
  const now = new Date();
  const zonedNow = toZonedTime(now, user.timezone);
  const startDate = parseLocalDate(program.start_date);
  const endDate = addDays(startDate, template.duration_weeks * 7 - 1);
  const daysSinceStart = differenceInDays(zonedNow, startDate);
  const weekNumber = Math.min(Math.max(Math.floor(daysSinceStart / 7) + 1, 1), template.duration_weeks);

  // Check if program is complete (past end date)
  const isProgramComplete = isBefore(startOfDay(endDate), startOfDay(zonedNow));

  // Fetch stats if program is complete
  let stats = null;
  if (isProgramComplete) {
    stats = await getProgramStats(program.id);
  }

  // Show completion screen if program is done
  if (isProgramComplete && stats) {
    return (
      <>
        <AppHeader weekNumber={template.duration_weeks} totalWeeks={template.duration_weeks} />
        <main className="mx-auto max-w-md p-4 pb-24">
          <ProgramComplete
            programId={program.id}
            programName={template.name}
            cycleNumber={program.cycle_number}
            stats={stats}
          />
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader weekNumber={weekNumber} totalWeeks={template.duration_weeks} />

      <main className="mx-auto max-w-md space-y-6 p-4 pb-24">
        {/* Program Info */}
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white">{template.name}</h2>
            {program.cycle_number > 1 && (
              <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400">
                Cycle {program.cycle_number}
              </span>
            )}
          </div>
          <p className="text-sm text-zinc-400">{template.description}</p>
          <div className="mt-2 flex gap-4 text-sm text-zinc-500">
            <span>Started: {format(startDate, 'MMM d, yyyy')}</span>
            <span>Ends: {format(endDate, 'MMM d, yyyy')}</span>
          </div>
        </div>

        {/* Macros */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
              Daily Targets
            </h3>
            <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-xs text-sky-400">
              Personalized
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-3 text-center">
              <p className="text-lg font-bold text-white">{template.macros.calories}</p>
              <p className="text-xs text-zinc-500">Calories</p>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-3 text-center">
              <p className="text-lg font-bold text-white">{template.macros.protein}g</p>
              <p className="text-xs text-zinc-500">Protein</p>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-3 text-center">
              <p className="text-lg font-bold text-white">{template.macros.carbs}g</p>
              <p className="text-xs text-zinc-500">Carbs</p>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-3 text-center">
              <p className="text-lg font-bold text-white">{template.macros.fat}g</p>
              <p className="text-xs text-zinc-500">Fat</p>
            </div>
          </div>
        </div>

        {/* Weekly Schedule */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Weekly Schedule
          </h3>
          <div className="grid grid-cols-7 gap-1">
            {DAY_ORDER.map((day, i) => {
              const schedule = template.schedule[day];
              const isLift = schedule.type === 'lift';
              const isCardio = schedule.type === 'cardio';

              return (
                <div
                  key={day}
                  className={`rounded-lg border p-2 text-center ${
                    isLift
                      ? 'border-sky-800/50 bg-sky-900/20'
                      : isCardio
                      ? 'border-slate-600/50 bg-slate-800/20'
                      : 'border-zinc-800 bg-zinc-900/20'
                  }`}
                >
                  <p className="text-xs font-medium text-zinc-400">{DAY_LABELS[i]}</p>
                  <p
                    className={`mt-1 text-xs ${
                      isLift
                        ? 'text-sky-400'
                        : isCardio
                        ? 'text-slate-300'
                        : 'text-zinc-500'
                    }`}
                  >
                    {schedule.type === 'rest' ? 'Rest' : schedule.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rules */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Program Rules
          </h3>
          <ul className="space-y-2 text-sm text-zinc-400">
            {template.rules.map((rule, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-zinc-600">•</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 12-Week Timeline */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            {template.duration_weeks}-Week Timeline
          </h3>
          <div className="space-y-2">
            {Object.entries(template.weeklyGuidance).map(([week, guidance]) => {
              const weekNum = parseInt(week);
              const isCurrent = weekNum === weekNumber;
              const isPast = weekNum < weekNumber;

              return (
                <div
                  key={week}
                  className={`rounded-lg border p-3 ${
                    isCurrent
                      ? 'border-sky-500/50 bg-zinc-800'
                      : isPast
                      ? 'border-zinc-800 bg-zinc-900/20 opacity-60'
                      : 'border-zinc-800 bg-zinc-900/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-sm font-medium ${
                        isCurrent ? 'text-white' : 'text-zinc-400'
                      }`}
                    >
                      Week {week}: {guidance.title}
                    </span>
                    {isCurrent && (
                      <span className="rounded-full bg-sky-500 px-2 py-0.5 text-xs font-medium text-white">
                        Current
                      </span>
                    )}
                  </div>
                  {isCurrent && (
                    <p className="mt-1 text-sm text-zinc-400">{guidance.message}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Ladder Workouts Link */}
        <LadderLink variant="button" />
      </main>
    </>
  );
}
