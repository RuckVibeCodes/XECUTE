'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dumbbell, Home, Building2, User, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { saveWorkoutPreferences } from '@/lib/actions/workouts';
import { featureFlags } from '@/lib/feature-flags';
import type { WorkoutPreferences } from '@/lib/types';

interface WorkoutPreferencesFormProps {
  initialPreferences?: Partial<WorkoutPreferences>;
  onComplete?: () => void;
  isOnboarding?: boolean;
}

const EQUIPMENT_OPTIONS = [
  {
    id: 'gym',
    label: 'Full Gym',
    description: 'Access to barbells, machines, cables',
    icon: Building2,
  },
  {
    id: 'home_basic',
    label: 'Home Basic',
    description: 'Dumbbells, resistance bands',
    icon: Home,
  },
  {
    id: 'home_full',
    label: 'Home Gym',
    description: 'Barbell, rack, bench, dumbbells',
    icon: Dumbbell,
  },
  {
    id: 'bodyweight',
    label: 'Bodyweight Only',
    description: 'No equipment needed',
    icon: User,
  },
];

const LIFTING_DAYS = [2, 3, 4, 5];
const CARDIO_DAYS = [0, 1, 2, 3];

export function WorkoutPreferencesForm({
  initialPreferences,
  onComplete,
  isOnboarding = false,
}: WorkoutPreferencesFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [equipment, setEquipment] = useState<string>(
    initialPreferences?.equipmentAvailable?.[0] || 'gym'
  );
  const [liftingDays, setLiftingDays] = useState<number>(
    initialPreferences?.liftingDaysPerWeek || 4
  );
  const [cardioDays, setCardioDays] = useState<number>(
    initialPreferences?.cardioDaysPerWeek || 2
  );
  const [mediaGender, setMediaGender] = useState<'male' | 'female'>(
    (initialPreferences?.mediaGender as 'male' | 'female') || 'male'
  );

  const handleSubmit = async () => {
    setIsSubmitting(true);

    try {
      // Save preferences
      const result = await saveWorkoutPreferences({
        liftingDaysPerWeek: liftingDays,
        cardioDaysPerWeek: cardioDays,
        equipmentAvailable: [equipment],
        preferredSplit: null,
        defaultRestCompound: 120,
        defaultRestIsolation: 60,
        audioCueType: 'beep',
        mediaGender,
      });

      if (!result.success) {
        console.error('Failed to save preferences:', result.error);
        setIsSubmitting(false);
        return;
      }

      // Skip pre-generating workouts during onboarding to speed up flow
      // Workouts will be generated on-demand when user visits the workout page

      if (onComplete) {
        onComplete();
      } else if (isOnboarding) {
        // Go to diet preferences if nutrition enabled, otherwise program selection
        if (featureFlags.nutrition) {
          router.push('/onboarding/diet');
        } else {
          router.push('/onboarding/program');
        }
      } else {
        router.push('/workout');
        router.refresh();
      }
    } catch (error) {
      console.error('Failed to save preferences:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Equipment Selection */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Where do you train?</h3>
          <p className="text-sm text-zinc-400">We&apos;ll customize exercises based on your equipment</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {EQUIPMENT_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = equipment === option.id;

            return (
              <button
                key={option.id}
                onClick={() => setEquipment(option.id)}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-all',
                  isSelected
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-zinc-700 bg-zinc-900/50 hover:border-zinc-600'
                )}
              >
                <Icon
                  className={cn(
                    'h-6 w-6',
                    isSelected ? 'text-sky-400' : 'text-zinc-400'
                  )}
                />
                <div>
                  <p className={cn('font-medium', isSelected ? 'text-white' : 'text-zinc-300')}>
                    {option.label}
                  </p>
                  <p className="text-xs text-zinc-500">{option.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lifting Days */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Lifting days per week</h3>
          <p className="text-sm text-zinc-400">How many days can you commit to strength training?</p>
        </div>

        <div className="flex gap-2">
          {LIFTING_DAYS.map((days) => (
            <button
              key={days}
              onClick={() => setLiftingDays(days)}
              className={cn(
                'flex-1 rounded-lg border py-3 text-center font-medium transition-all',
                liftingDays === days
                  ? 'border-sky-500 bg-sky-500/10 text-white'
                  : 'border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-300'
              )}
            >
              {days}
            </button>
          ))}
        </div>

        <p className="text-xs text-zinc-500">
          {liftingDays === 2 && 'Full body workouts, 2x per week'}
          {liftingDays === 3 && 'Full body or Push/Pull/Legs split'}
          {liftingDays === 4 && 'Upper/Lower split, recommended for most'}
          {liftingDays === 5 && 'Push/Pull/Legs + accessories'}
        </p>
      </div>

      {/* Cardio Days */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Cardio sessions per week</h3>
          <p className="text-sm text-zinc-400">Additional to your lifting days</p>
        </div>

        <div className="flex gap-2">
          {CARDIO_DAYS.map((days) => (
            <button
              key={days}
              onClick={() => setCardioDays(days)}
              className={cn(
                'flex-1 rounded-lg border py-3 text-center font-medium transition-all',
                cardioDays === days
                  ? 'border-sky-500 bg-sky-500/10 text-white'
                  : 'border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-300'
              )}
            >
              {days}
            </button>
          ))}
        </div>
      </div>

      {/* Media Gender Preference */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Exercise demonstrations</h3>
          <p className="text-sm text-zinc-400">Which model would you prefer in exercise videos?</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setMediaGender('male')}
            className={cn(
              'flex flex-1 items-center justify-center gap-2 rounded-lg border py-3 font-medium transition-all',
              mediaGender === 'male'
                ? 'border-sky-500 bg-sky-500/10 text-white'
                : 'border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-300'
            )}
          >
            <User className="h-4 w-4" />
            Male
          </button>
          <button
            onClick={() => setMediaGender('female')}
            className={cn(
              'flex flex-1 items-center justify-center gap-2 rounded-lg border py-3 font-medium transition-all',
              mediaGender === 'female'
                ? 'border-sky-500 bg-sky-500/10 text-white'
                : 'border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-300'
            )}
          >
            <Users className="h-4 w-4" />
            Female
          </button>
        </div>
      </div>

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={isSubmitting}
        className={cn(
          'w-full rounded-xl py-4 text-lg font-bold text-white transition-all',
          isSubmitting
            ? 'bg-zinc-700 cursor-not-allowed'
            : 'bg-sky-600 hover:bg-sky-500 tap-scale'
        )}
      >
        {isSubmitting
          ? 'Setting up...'
          : isOnboarding
          ? 'Continue'
          : 'Save Preferences'}
      </button>
    </div>
  );
}
