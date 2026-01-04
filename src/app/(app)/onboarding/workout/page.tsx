import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { WorkoutPreferencesForm } from '@/components/workout/workout-preferences';
import { featureFlags } from '@/lib/feature-flags';
import { redirect } from 'next/navigation';

export default function WorkoutSetupPage() {
  // If workouts feature is disabled, skip to program selection
  if (!featureFlags.workouts) {
    redirect('/onboarding/program');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        {/* Back button */}
        <Link
          href="/onboarding"
          className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-white transition-colors tap-scale"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Profile
        </Link>

        <div className="text-center">
          <Image
            src="/images/fulllogo.png"
            alt="XECUTE"
            width={200}
            height={170}
            className="mx-auto h-auto w-48 mb-2"
            priority
          />
          <h1 className="text-2xl font-bold text-white">Training Setup</h1>
          <p className="mt-2 text-zinc-400">
            Tell us about your equipment and schedule.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <span className="h-2 w-8 rounded-full bg-zinc-700" />
            <span className="h-2 w-8 rounded-full bg-sky-500" />
            <span className="h-2 w-8 rounded-full bg-zinc-700" />
          </div>
        </div>

        <WorkoutPreferencesForm isOnboarding />
      </div>
    </div>
  );
}
