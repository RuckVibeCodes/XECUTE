import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { DietaryPreferencesForm } from '@/components/onboarding/dietary-preferences-form';
import { featureFlags } from '@/lib/feature-flags';

export default function DietOnboardingPage() {
  // Only show this page if nutrition feature is enabled
  if (!featureFlags.nutrition) {
    redirect('/onboarding/program');
  }

  const showWorkoutStep = featureFlags.workouts;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        {/* Back button */}
        <Link
          href={showWorkoutStep ? '/onboarding/workout' : '/onboarding'}
          className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-white transition-colors tap-scale"
        >
          <ChevronLeft className="h-4 w-4" />
          {showWorkoutStep ? 'Back to Training Setup' : 'Back to Profile'}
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
          <h1 className="text-2xl font-bold text-white">Dietary Preferences</h1>
          <p className="mt-2 text-zinc-400">
            Tell us about your diet so we can personalize your meal plans.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <span className="h-2 w-8 rounded-full bg-zinc-700" />
            {showWorkoutStep && <span className="h-2 w-8 rounded-full bg-zinc-700" />}
            <span className="h-2 w-8 rounded-full bg-sky-500" />
            <span className="h-2 w-8 rounded-full bg-zinc-700" />
          </div>
        </div>

        <DietaryPreferencesForm />
      </div>
    </div>
  );
}
