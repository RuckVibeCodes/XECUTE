import { redirect } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { MessageCircle, Settings, TrendingUp, Calendar, ChevronRight } from 'lucide-react';
import { AppHeader } from '@/components/layout/app-header';
import { EveningCheckin } from '@/components/coach/evening-checkin';
import { RecentCheckins } from '@/components/coach/recent-checkins';
import { WeeklySummary } from '@/components/coach/weekly-summary';
import { getCurrentUser } from '@/lib/actions/auth';
import { getTodayCheckins, getRecentCheckins, getWeeklySummary } from '@/lib/actions/coach';

export default async function CoachPage() {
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
  const displayDate = format(zonedNow, 'EEEE, MMM d');
  const currentHour = zonedNow.getHours();

  // Load check-in data
  const [todayCheckins, recentCheckins] = await Promise.all([
    getTodayCheckins(),
    getRecentCheckins(7),
  ]);

  // Show weekly summary on Sundays
  const isSunday = zonedNow.getDay() === 0;
  const weeklySummary = isSunday ? await getWeeklySummary() : null;

  // Determine if evening check-in should be shown (after 5pm, before midnight)
  const showEveningCheckin = currentHour >= 17 && !todayCheckins?.evening;

  return (
    <div className="flex min-h-screen flex-col bg-black pb-20">
      <AppHeader />

      <main className="mx-auto w-full max-w-md flex-1 space-y-6 px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Coach X</h1>
            <p className="text-sm text-zinc-400">{displayDate}</p>
          </div>
          <Link
            href="/coach/settings"
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
          >
            <Settings className="h-5 w-5" />
          </Link>
        </div>

        {/* Ask Coach X - Primary CTA */}
        <Link
          href="/coach/chat"
          className="group flex items-center justify-between rounded-xl border border-violet-500/30 bg-gradient-to-r from-violet-500/10 to-purple-500/10 p-4 transition-all hover:border-violet-500/50 hover:from-violet-500/15 hover:to-purple-500/15"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-violet-500/20 p-2">
              <MessageCircle className="h-5 w-5 text-violet-400" />
            </div>
            <div>
              <p className="font-medium text-white">Ask Coach X</p>
              <p className="text-xs text-zinc-400">
                Get answers about fitness, nutrition, or life
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-violet-400 transition-transform group-hover:translate-x-0.5" />
        </Link>

        {/* Weekly Summary (Sundays) */}
        {weeklySummary && (
          <WeeklySummary summary={weeklySummary} />
        )}

        {/* Evening Check-in */}
        {showEveningCheckin && (
          <EveningCheckin />
        )}

        {/* Already Checked In Today */}
        {todayCheckins?.evening && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 text-emerald-400">
              <div className="h-2 w-2 rounded-full bg-emerald-400" />
              <p className="text-sm font-medium">Checked in today</p>
            </div>
            {todayCheckins.evening.coachResponse && (
              <p className="mt-2 text-sm text-zinc-400">
                {todayCheckins.evening.coachResponse}
              </p>
            )}
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 text-zinc-500">
              <Calendar className="h-4 w-4" />
              <span className="text-xs">Check-in Streak</span>
            </div>
            <p className="mt-1 text-2xl font-bold text-white">
              {calculateStreak(recentCheckins)}
              <span className="text-sm font-normal text-zinc-500"> days</span>
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <div className="flex items-center gap-2 text-zinc-500">
              <TrendingUp className="h-4 w-4" />
              <span className="text-xs">This Week</span>
            </div>
            <p className="mt-1 text-2xl font-bold text-white">
              {recentCheckins.filter(c => c.response === 'great').length}
              <span className="text-sm font-normal text-zinc-500"> great days</span>
            </p>
          </div>
        </div>

        {/* Recent Check-ins */}
        <div>
          <h2 className="mb-3 text-sm font-medium text-zinc-400">Recent Check-ins</h2>
          <RecentCheckins checkins={recentCheckins} />
        </div>
      </main>
    </div>
  );
}

function calculateStreak(
  checkins: Array<{ date: string; response?: string }>
): number {
  if (checkins.length === 0) return 0;

  const today = new Date().toISOString().split('T')[0];
  let streak = 0;
  let checkDate = today;

  for (const checkin of checkins) {
    if (!checkin.response) continue;

    const diff = dateDiffInDays(checkin.date, checkDate);
    if (diff === 0 || diff === 1) {
      streak++;
      checkDate = checkin.date;
    } else {
      break;
    }
  }

  return streak;
}

function dateDiffInDays(date1: string, date2: string): number {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  return Math.floor((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
}
