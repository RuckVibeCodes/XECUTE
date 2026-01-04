import Image from 'next/image';
import { ProfileForm } from '@/components/onboarding/profile-form';
import { featureFlags } from '@/lib/feature-flags';

export default function OnboardingPage() {
  const showWorkoutStep = featureFlags.workouts;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <Image
            src="/images/fulllogo.png"
            alt="XECUTE"
            width={200}
            height={170}
            className="mx-auto h-auto w-48 mb-2"
            priority
          />
          <h1 className="text-2xl font-bold text-white">Welcome</h1>
          <p className="mt-2 text-zinc-400">
            Let&apos;s set up your profile to get started.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <span className="h-2 w-8 rounded-full bg-sky-500" />
            <span className="h-2 w-8 rounded-full bg-zinc-700" />
            {showWorkoutStep && <span className="h-2 w-8 rounded-full bg-zinc-700" />}
          </div>
        </div>

        <ProfileForm />
      </div>
    </div>
  );
}
