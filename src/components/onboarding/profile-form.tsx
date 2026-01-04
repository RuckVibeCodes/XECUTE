'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { WheelPicker, generateRange } from '@/components/ui/wheel-picker';
import { updateUserProfile } from '@/lib/actions/users';
import { ACTIVITY_LEVEL_LABELS, calculateAgeFromBirthdate } from '@/lib/macros';
import { ActivityLevel } from '@/lib/types';
import { ChevronRight, AlertCircle } from 'lucide-react';
import { featureFlags } from '@/lib/feature-flags';

const TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Phoenix', label: 'Arizona (MST)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii (HST)' },
];

// Generate weight options (80-350 lbs)
const WEIGHT_VALUES = generateRange(80, 350);
// Generate feet options (4-7)
const FEET_VALUES = generateRange(4, 7);
// Generate inches options (0-11)
const INCHES_VALUES = generateRange(0, 11);

// Month names for display
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

// Generate year options (current year - 80 to current year - 16)
const currentYear = new Date().getFullYear();
const YEAR_VALUES = generateRange(currentYear - 80, currentYear - 16).reverse();
// Generate day options (1-31)
const DAY_VALUES = generateRange(1, 31);

const ACTIVITY_LEVELS: { value: ActivityLevel; label: string; description: string }[] = [
  { value: 'sedentary', ...ACTIVITY_LEVEL_LABELS.sedentary },
  { value: 'light', ...ACTIVITY_LEVEL_LABELS.light },
  { value: 'moderate', ...ACTIVITY_LEVEL_LABELS.moderate },
  { value: 'high', ...ACTIVITY_LEVEL_LABELS.high },
];

export function ProfileForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sex, setSex] = useState<string>('');
  const [weight, setWeight] = useState<number>(180);
  const [targetWeight, setTargetWeight] = useState<number | null>(null);
  const [heightFeet, setHeightFeet] = useState<number>(5);
  const [heightInches, setHeightInches] = useState<number>(10);
  const [heightSet, setHeightSet] = useState(false);
  // Birthdate state (month 0-11, day 1-31, year)
  const [birthMonth, setBirthMonth] = useState<number>(0);
  const [birthDay, setBirthDay] = useState<number>(1);
  const [birthYear, setBirthYear] = useState<number>(1990);
  const [birthdateSet, setBirthdateSet] = useState(false);
  const [activityLevel, setActivityLevel] = useState<string>('');
  const [timezone, setTimezone] = useState<string>('America/New_York');

  // Picker states
  const [weightPickerOpen, setWeightPickerOpen] = useState(false);
  const [targetWeightPickerOpen, setTargetWeightPickerOpen] = useState(false);
  const [heightPickerOpen, setHeightPickerOpen] = useState(false);
  const [birthdatePickerOpen, setBirthdatePickerOpen] = useState(false);

  // Temp values for pickers
  const [tempWeight, setTempWeight] = useState<number>(180);
  const [tempTargetWeight, setTempTargetWeight] = useState<number>(170);
  const [tempHeightFeet, setTempHeightFeet] = useState<number>(5);
  const [tempHeightInches, setTempHeightInches] = useState<number>(10);
  const [tempBirthMonth, setTempBirthMonth] = useState<number>(0);
  const [tempBirthDay, setTempBirthDay] = useState<number>(1);
  const [tempBirthYear, setTempBirthYear] = useState<number>(1990);

  // Compute birthdate string and age
  const birthdate = birthdateSet
    ? `${birthYear}-${String(birthMonth + 1).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`
    : null;
  const age = birthdate ? calculateAgeFromBirthdate(birthdate) : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const totalInches = heightSet
        ? heightFeet * 12 + heightInches
        : undefined;

      await updateUserProfile({
        sex: sex as 'male' | 'female' | 'prefer_not_to_say',
        current_weight_lbs: weight,
        target_weight_lbs: targetWeight || undefined,
        height_inches: totalInches,
        birthdate: birthdate || undefined,
        activity_level: activityLevel as ActivityLevel,
        timezone,
      });

      // Determine next step based on feature flags
      if (featureFlags.workouts) {
        router.push('/onboarding/workout');
      } else if (featureFlags.nutrition) {
        router.push('/onboarding/diet');
      } else {
        router.push('/onboarding/program');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setIsSubmitting(false);
    }
  }

  // Track if form was attempted to show validation messages
  const [showValidation, setShowValidation] = useState(false);

  // Require sex (male/female for macro calculation), weight, birthdate, and activity level
  const sexValid = sex === 'male' || sex === 'female';
  const isValid = sexValid && weight > 0 && birthdateSet && activityLevel;

  // Get missing fields for validation message
  const getMissingFields = () => {
    const missing: string[] = [];
    if (!sexValid) missing.push('Sex');
    if (!birthdateSet) missing.push('Birthday');
    if (!activityLevel) missing.push('Activity Level');
    return missing;
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    if (!isValid) {
      e.preventDefault();
      setShowValidation(true);
      return;
    }
    handleSubmit(e);
  };

  return (
    <>
      <form onSubmit={handleFormSubmit} className="space-y-6">
        <div className="space-y-4">
          {/* Sex Selection */}
          <div className="space-y-2 animate-fade-in-up stagger-1">
            <Label className={`${showValidation && !sexValid ? 'text-amber-500' : 'text-zinc-300'}`}>
              Sex *
            </Label>
            <RadioGroup value={sex} onValueChange={(v) => { setSex(v); setShowValidation(false); }} className="flex gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="male" id="male" />
                <Label htmlFor="male" className="text-white cursor-pointer">
                  Male
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="female" id="female" />
                <Label htmlFor="female" className="text-white cursor-pointer">
                  Female
                </Label>
              </div>
            </RadioGroup>
            <p className="text-xs text-zinc-500">Required for accurate macro calculation</p>
          </div>

          {/* Birthdate Picker Button */}
          <div className="space-y-2 animate-fade-in-up stagger-2">
            <Label className={`${showValidation && !birthdateSet ? 'text-amber-500' : 'text-zinc-300'}`}>
              Birthday *
            </Label>
            <button
              type="button"
              onClick={() => {
                setTempBirthMonth(birthMonth);
                setTempBirthDay(birthDay);
                setTempBirthYear(birthYear);
                setBirthdatePickerOpen(true);
              }}
              className="w-full flex items-center justify-between rounded-md border border-zinc-700 bg-zinc-900 px-3 py-3 text-white card-interactive"
            >
              <span className={birthdateSet ? 'text-lg font-medium' : 'text-zinc-500'}>
                {birthdateSet
                  ? `${MONTHS[birthMonth]} ${birthDay}, ${birthYear} (${age} years old)`
                  : 'Tap to set'}
              </span>
              <ChevronRight className="h-5 w-5 text-zinc-500" />
            </button>
          </div>

          {/* Weight Picker Button */}
          <div className="space-y-2 animate-fade-in-up stagger-3">
            <Label className="text-zinc-300">Current Weight *</Label>
            <button
              type="button"
              onClick={() => {
                setTempWeight(weight);
                setWeightPickerOpen(true);
              }}
              className="w-full flex items-center justify-between rounded-md border border-zinc-700 bg-zinc-900 px-3 py-3 text-white card-interactive"
            >
              <span className="text-lg font-medium">{weight} lbs</span>
              <ChevronRight className="h-5 w-5 text-zinc-500" />
            </button>
          </div>

          {/* Target Weight Picker Button */}
          <div className="space-y-2 animate-fade-in-up stagger-4">
            <Label className="text-zinc-300">Target Weight — optional</Label>
            <button
              type="button"
              onClick={() => {
                setTempTargetWeight(targetWeight || 170);
                setTargetWeightPickerOpen(true);
              }}
              className="w-full flex items-center justify-between rounded-md border border-zinc-700 bg-zinc-900 px-3 py-3 text-white card-interactive"
            >
              <span className={targetWeight ? 'text-lg font-medium' : 'text-zinc-500'}>
                {targetWeight ? `${targetWeight} lbs` : 'Tap to set'}
              </span>
              <ChevronRight className="h-5 w-5 text-zinc-500" />
            </button>
          </div>

          {/* Height Picker Button */}
          <div className="space-y-2 animate-fade-in-up stagger-5">
            <Label className="text-zinc-300">Height — recommended</Label>
            <button
              type="button"
              onClick={() => {
                setTempHeightFeet(heightFeet);
                setTempHeightInches(heightInches);
                setHeightPickerOpen(true);
              }}
              className="w-full flex items-center justify-between rounded-md border border-zinc-700 bg-zinc-900 px-3 py-3 text-white card-interactive"
            >
              <span className={heightSet ? 'text-lg font-medium' : 'text-zinc-500'}>
                {heightSet ? `${heightFeet}'${heightInches}"` : 'Tap to set (improves accuracy)'}
              </span>
              <ChevronRight className="h-5 w-5 text-zinc-500" />
            </button>
            {!heightSet && (
              <div className="flex items-start gap-2 text-xs text-amber-500/80">
                <AlertCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                <span>Without height, macro calculations will be estimated</span>
              </div>
            )}
          </div>

          {/* Activity Level */}
          <div className="space-y-3 animate-fade-in-up stagger-6">
            <Label className={`${showValidation && !activityLevel ? 'text-amber-500' : 'text-zinc-300'}`}>
              Activity Level *
            </Label>
            <RadioGroup
              value={activityLevel}
              onValueChange={(v) => { setActivityLevel(v); setShowValidation(false); }}
              className="space-y-2"
            >
              {ACTIVITY_LEVELS.map((level) => (
                <div
                  key={level.value}
                  className={`flex items-start space-x-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                    activityLevel === level.value
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800'
                  }`}
                  onClick={() => setActivityLevel(level.value)}
                >
                  <RadioGroupItem value={level.value} id={level.value} className="mt-0.5" />
                  <div className="flex-1">
                    <Label htmlFor={level.value} className="text-white cursor-pointer font-medium">
                      {level.label}
                    </Label>
                    <p className="text-xs text-zinc-400 mt-0.5">{level.description}</p>
                  </div>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Timezone */}
          <div className="space-y-2 animate-fade-in-up stagger-7">
            <Label htmlFor="timezone" className="text-zinc-300">
              Timezone
            </Label>
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger className="bg-zinc-900 border-zinc-700 text-white">
                <SelectValue placeholder="Select timezone" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-700">
                {TIMEZONES.map((tz) => (
                  <SelectItem
                    key={tz.value}
                    value={tz.value}
                    className="text-white hover:bg-zinc-800"
                  >
                    {tz.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Validation error message */}
        {showValidation && !isValid && (
          <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 flex items-start gap-2 animate-fade-in-up">
            <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-amber-400">
              <p className="font-medium">Please complete the following:</p>
              <ul className="mt-1 list-disc list-inside text-amber-400/80">
                {getMissingFields().map((field) => (
                  <li key={field}>{field}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <Button
          type="submit"
          className="w-full bg-sky-500 text-white hover:bg-sky-600 btn-press animate-fade-in-up stagger-8"
        >
          {isSubmitting ? 'Saving...' : 'Continue'}
        </Button>
      </form>

      {/* Birthdate Picker Modal */}
      <WheelPicker
        open={birthdatePickerOpen}
        onOpenChange={setBirthdatePickerOpen}
        title="Birthday"
        columns={[
          {
            values: MONTHS,
            value: MONTHS[tempBirthMonth],
            onChange: (v) => setTempBirthMonth(MONTHS.indexOf(v as string)),
          },
          {
            values: DAY_VALUES,
            value: tempBirthDay,
            onChange: (v) => setTempBirthDay(v as number),
          },
          {
            values: YEAR_VALUES,
            value: tempBirthYear,
            onChange: (v) => setTempBirthYear(v as number),
          },
        ]}
        onConfirm={() => {
          setBirthMonth(tempBirthMonth);
          setBirthDay(tempBirthDay);
          setBirthYear(tempBirthYear);
          setBirthdateSet(true);
          setShowValidation(false);
        }}
      />

      {/* Weight Picker Modal */}
      <WheelPicker
        open={weightPickerOpen}
        onOpenChange={setWeightPickerOpen}
        title="Current Weight"
        columns={[
          {
            values: WEIGHT_VALUES,
            value: tempWeight,
            onChange: (v) => setTempWeight(v as number),
            label: 'lbs',
          },
        ]}
        onConfirm={() => setWeight(tempWeight)}
      />

      {/* Target Weight Picker Modal */}
      <WheelPicker
        open={targetWeightPickerOpen}
        onOpenChange={setTargetWeightPickerOpen}
        title="Target Weight"
        columns={[
          {
            values: WEIGHT_VALUES,
            value: tempTargetWeight,
            onChange: (v) => setTempTargetWeight(v as number),
            label: 'lbs',
          },
        ]}
        onConfirm={() => setTargetWeight(tempTargetWeight)}
      />

      {/* Height Picker Modal */}
      <WheelPicker
        open={heightPickerOpen}
        onOpenChange={setHeightPickerOpen}
        title="Height"
        columns={[
          {
            values: FEET_VALUES,
            value: tempHeightFeet,
            onChange: (v) => setTempHeightFeet(v as number),
            label: 'ft',
          },
          {
            values: INCHES_VALUES,
            value: tempHeightInches,
            onChange: (v) => setTempHeightInches(v as number),
            label: 'in',
          },
        ]}
        onConfirm={() => {
          setHeightFeet(tempHeightFeet);
          setHeightInches(tempHeightInches);
          setHeightSet(true);
        }}
      />
    </>
  );
}
