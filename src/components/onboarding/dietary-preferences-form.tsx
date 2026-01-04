'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { saveDietaryPreferences } from '@/lib/actions/nutrition';
import type { DietType } from '@/lib/types';

const DIET_TYPES: { value: DietType; label: string; description: string }[] = [
  { value: 'none', label: 'No Restrictions', description: 'I eat everything' },
  { value: 'vegetarian', label: 'Vegetarian', description: 'No meat or fish' },
  { value: 'vegan', label: 'Vegan', description: 'No animal products' },
  { value: 'pescatarian', label: 'Pescatarian', description: 'Fish but no meat' },
  { value: 'keto', label: 'Keto', description: 'Low carb, high fat' },
  { value: 'paleo', label: 'Paleo', description: 'Whole foods, no grains' },
];

const ALLERGIES = [
  { key: 'isDairyFree', label: 'Dairy-Free' },
  { key: 'isGlutenFree', label: 'Gluten-Free' },
  { key: 'isNutFree', label: 'Nut-Free' },
  { key: 'isSoyFree', label: 'Soy-Free' },
  { key: 'isEggFree', label: 'Egg-Free' },
  { key: 'isShellfishFree', label: 'Shellfish-Free' },
] as const;

const OTHER_PREFERENCES = [
  { key: 'isLowSodium', label: 'Low Sodium' },
  { key: 'isHalal', label: 'Halal' },
  { key: 'isKosher', label: 'Kosher' },
] as const;

export function DietaryPreferencesForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [dietType, setDietType] = useState<DietType>('none');
  const [allergies, setAllergies] = useState<Record<string, boolean>>({});
  const [other, setOther] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);

    try {
      await saveDietaryPreferences({
        dietType,
        isDairyFree: allergies.isDairyFree || false,
        isGlutenFree: allergies.isGlutenFree || false,
        isNutFree: allergies.isNutFree || false,
        isSoyFree: allergies.isSoyFree || false,
        isEggFree: allergies.isEggFree || false,
        isShellfishFree: allergies.isShellfishFree || false,
        isLowSodium: other.isLowSodium || false,
        isHalal: other.isHalal || false,
        isKosher: other.isKosher || false,
        customRestrictions: notes ? [notes] : [],
      });

      router.push('/onboarding/program');
    } catch (error) {
      console.error('Error saving preferences:', error);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSkip() {
    router.push('/onboarding/program');
  }

  function toggleAllergy(key: string) {
    setAllergies((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleOther(key: string) {
    setOther((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Diet Type */}
      <div>
        <h3 className="text-sm font-medium text-zinc-400 mb-3">Diet Type</h3>
        <div className="grid grid-cols-2 gap-2">
          {DIET_TYPES.map((diet) => (
            <button
              key={diet.value}
              type="button"
              onClick={() => setDietType(diet.value)}
              className={cn(
                'rounded-lg border p-3 text-left transition-all',
                dietType === diet.value
                  ? 'border-sky-500 bg-sky-500/10'
                  : 'border-zinc-800 bg-zinc-900/30 hover:border-zinc-700'
              )}
            >
              <span
                className={cn(
                  'text-sm font-medium',
                  dietType === diet.value ? 'text-sky-400' : 'text-white'
                )}
              >
                {diet.label}
              </span>
              <p className="text-xs text-zinc-500 mt-0.5">{diet.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Allergies */}
      <div>
        <h3 className="text-sm font-medium text-zinc-400 mb-3">Allergies & Intolerances</h3>
        <div className="flex flex-wrap gap-2">
          {ALLERGIES.map((allergy) => (
            <button
              key={allergy.key}
              type="button"
              onClick={() => toggleAllergy(allergy.key)}
              className={cn(
                'rounded-full border px-4 py-2 text-sm transition-all',
                allergies[allergy.key]
                  ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                  : 'border-zinc-800 text-zinc-400 hover:border-zinc-700'
              )}
            >
              {allergy.label}
            </button>
          ))}
        </div>
      </div>

      {/* Other Preferences */}
      <div>
        <h3 className="text-sm font-medium text-zinc-400 mb-3">Other Preferences</h3>
        <div className="flex flex-wrap gap-2">
          {OTHER_PREFERENCES.map((pref) => (
            <button
              key={pref.key}
              type="button"
              onClick={() => toggleOther(pref.key)}
              className={cn(
                'rounded-full border px-4 py-2 text-sm transition-all',
                other[pref.key]
                  ? 'border-purple-500 bg-purple-500/10 text-purple-400'
                  : 'border-zinc-800 text-zinc-400 hover:border-zinc-700'
              )}
            >
              {pref.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notes / Additional Preferences */}
      <div>
        <h3 className="text-sm font-medium text-zinc-400 mb-3">Additional Notes</h3>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any other preferences? e.g., &quot;I don't like seafood&quot;, &quot;No spicy food&quot;, &quot;Prefer quick meals&quot;..."
          className="w-full rounded-lg border border-zinc-800 bg-zinc-900/30 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-zinc-700 focus:outline-none resize-none"
          rows={3}
        />
      </div>

      {/* Actions */}
      <div className="space-y-3 pt-4">
        <button
          type="submit"
          disabled={isLoading}
          className="tap-scale w-full rounded-lg bg-sky-500 py-3 font-semibold text-white transition-colors hover:bg-sky-600 disabled:opacity-50"
        >
          {isLoading ? (
            <Loader2 className="mx-auto h-5 w-5 animate-spin" />
          ) : (
            'Save & Continue'
          )}
        </button>

        <button
          type="button"
          onClick={handleSkip}
          className="w-full text-sm text-zinc-500 hover:text-zinc-300 transition-colors py-2"
        >
          Skip for now
        </button>
      </div>
    </form>
  );
}
