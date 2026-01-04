import { redirect } from 'next/navigation';
import { differenceInDays } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { parseLocalDate } from '@/lib/utils';
import { AppHeader } from '@/components/layout/app-header';
import { getCurrentUser } from '@/lib/actions/auth';
import { getProgramWithBnns, getProgramHistory } from '@/lib/actions/programs';
import { getPhotoSessions, getWeeklyPhotoSchedule, getAllPhotoSessionsAcrossCycles } from '@/lib/actions/photos';
import { getProgressStats } from '@/lib/actions/measurements';
import { featureFlags } from '@/lib/feature-flags';
import { ProgramTemplate } from '@/lib/types';
import { PhotoTimeline } from '@/components/proof/photo-timeline';
import { PhotoCapture } from '@/components/proof/photo-capture';
import { ProofModeToggle } from '@/components/proof/proof-mode-toggle';
import { ProgressStatsCard } from '@/components/proof/progress-stats';

export default async function ProofPage() {
  // Check feature flag
  if (!featureFlags.proofMode) {
    redirect('/today');
  }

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

  // Get photo data for current cycle
  const [sessions, schedule, allCycleData, programHistory, progressStats] = await Promise.all([
    getPhotoSessions(),
    getWeeklyPhotoSchedule(),
    getAllPhotoSessionsAcrossCycles(),
    getProgramHistory(),
    getProgressStats(),
  ]);

  // Filter sessions that have at least one photo (front or side)
  const sessionsWithPhotos = sessions.filter(s =>
    s.photos.some(p => p.view === 'front' || p.view === 'side')
  );

  // Filter cross-cycle sessions with photos
  const crossCycleSessionsWithPhotos = allCycleData.sessions.filter(s =>
    s.photos.some(p => p.view === 'front' || p.view === 'side')
  );

  // Check if user has multiple cycles
  const hasMultipleCycles = programHistory.length > 1;
  const currentCycleNumber = program.cycle_number;

  return (
    <>
      <AppHeader weekNumber={weekNumber} totalWeeks={template.duration_weeks} />

      <main className="mx-auto max-w-md space-y-6 p-4 pb-24">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Proof Mode</h2>
            <p className="text-sm text-zinc-400">
              Weekly progress photos. Your visual accountability.
            </p>
          </div>
          {currentCycleNumber > 1 && (
            <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400">
              Cycle {currentCycleNumber}
            </span>
          )}
        </div>

        {/* Progress Stats */}
        <ProgressStatsCard
          stats={progressStats}
          currentWeight={user.current_weight_lbs}
        />

        {/* Photo Capture - Current Week */}
        <PhotoCapture
          currentWeek={schedule.currentWeek}
          sessions={sessions}
        />

        {/* Before/After Comparison - Available anytime with 2+ sessions */}
        {(sessionsWithPhotos.length >= 2 || crossCycleSessionsWithPhotos.length >= 2) && (
          <ProofModeToggle
            currentCycleSessions={sessionsWithPhotos}
            allCycleSessions={crossCycleSessionsWithPhotos}
            cycles={allCycleData.cycles}
            hasMultipleCycles={hasMultipleCycles}
          />
        )}

        {/* Timeline Grid */}
        <PhotoTimeline
          sessions={sessions}
          schedule={schedule.weeks}
          currentWeek={schedule.currentWeek}
        />

        {/* Instructions */}
        {sessions.length === 0 && (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
            <h3 className="text-sm font-medium text-white">How it works</h3>
            <ul className="mt-2 space-y-1 text-sm text-zinc-400">
              <li>• Take 3 photos each week: front, side, back</li>
              <li>• Same lighting and pose each time</li>
              <li>• Photos are private and stored securely</li>
              <li>• Compare any two weeks anytime</li>
            </ul>
          </div>
        )}
      </main>
    </>
  );
}
