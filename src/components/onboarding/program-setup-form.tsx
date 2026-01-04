'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format, addDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { DateWheelPicker, NumberWheelPicker } from '@/components/ui/wheel-picker';
import { createProgram } from '@/lib/actions/programs';
import { completeOnboarding, getUserProfile } from '@/lib/actions/users';
import { getWorkoutPreferences } from '@/lib/actions/workouts';
import { getActiveTemplates } from '@/lib/program-templates';
import { calculateMacros, calculateAgeFromBirthdate, GOAL_RATE_LABELS_BY_TYPE } from '@/lib/macros';
import { User, GoalRate, GoalType, CalculatedMacros, DaySchedule } from '@/lib/types';
import { Calendar, ChevronRight, Info, Pencil, Dumbbell, Moon, Footprints, Droplets } from 'lucide-react';

type MacroKey = 'calories' | 'protein' | 'carbs' | 'fat';
type DayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
type ScheduleType = 'lift' | 'rest' | 'cardio';

const DAY_LABELS: Record<DayKey, string> = {
  monday: 'M',
  tuesday: 'T',
  wednesday: 'W',
  thursday: 'Th',
  friday: 'F',
  saturday: 'Sa',
  sunday: 'Su',
};

const DAY_ORDER: DayKey[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const SCHEDULE_TYPES: ScheduleType[] = ['lift', 'rest', 'cardio'];

const SCHEDULE_TYPE_CONFIG: Record<ScheduleType, { icon: typeof Dumbbell; label: string; color: string; borderColor: string }> = {
  lift: { icon: Dumbbell, label: 'Lift', color: 'text-sky-400', borderColor: 'border-sky-500/50' },
  rest: { icon: Moon, label: 'Rest', color: 'text-zinc-500', borderColor: 'border-zinc-700' },
  cardio: { icon: Footprints, label: 'Cardio', color: 'text-green-400', borderColor: 'border-green-500/50' },
};

const DEFAULT_LABELS: Record<ScheduleType, string> = {
  lift: 'Lift',
  rest: 'Rest',
  cardio: 'Cardio',
};

// Generate a schedule based on lifting and cardio days
function generateScheduleFromPreferences(
  liftingDays: number,
  cardioDays: number
): Record<DayKey, DaySchedule> {
  const days: DayKey[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  // Define workout names based on split type
  const liftNames: Record<number, string[]> = {
    2: ['Full Body A', 'Full Body B'],
    3: ['Push', 'Pull', 'Legs'],
    4: ['Upper Body', 'Lower Body', 'Upper Body', 'Lower Body'],
    5: ['Push', 'Pull', 'Legs', 'Upper Body', 'Lower Body'],
  };

  const schedule: Record<DayKey, DaySchedule> = {} as Record<DayKey, DaySchedule>;
  const names = liftNames[liftingDays] || liftNames[4];

  // Distribute lifting days evenly throughout the week
  let liftAssigned = 0;
  let cardioAssigned = 0;

  // Pattern for different lifting day counts
  const liftDayIndices: Record<number, number[]> = {
    2: [0, 3],           // Monday, Thursday
    3: [0, 2, 4],        // Monday, Wednesday, Friday
    4: [0, 1, 3, 4],     // Monday, Tuesday, Thursday, Friday
    5: [0, 1, 2, 4, 5],  // Monday-Wednesday, Friday-Saturday
  };

  const liftIndices = liftDayIndices[liftingDays] || liftDayIndices[4];

  days.forEach((day, index) => {
    if (liftIndices.includes(index) && liftAssigned < liftingDays) {
      schedule[day] = {
        type: 'lift',
        label: names[liftAssigned] || 'Lift',
      };
      liftAssigned++;
    } else if (cardioAssigned < cardioDays && !liftIndices.includes(index)) {
      schedule[day] = {
        type: 'cardio',
        label: cardioAssigned === 0 ? 'LISS Cardio' : 'Walk',
      };
      cardioAssigned++;
    } else {
      schedule[day] = {
        type: 'rest',
        label: 'Rest',
      };
    }
  });

  return schedule;
}

export function ProgramSetupForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('fat-loss-12-week');
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  // Goal rate selection
  const [goalRate, setGoalRate] = useState<GoalRate>('standard');

  // Macro state
  const [calculatedMacros, setCalculatedMacros] = useState<CalculatedMacros | null>(null);
  const [customMacros, setCustomMacros] = useState<{
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  } | null>(null);
  const [isEditingMacros, setIsEditingMacros] = useState(false);
  const [editingMacro, setEditingMacro] = useState<MacroKey | null>(null);
  const [macroPickerOpen, setMacroPickerOpen] = useState(false);

  // Water goal state
  const [waterGoalOz, setWaterGoalOz] = useState(100);
  const [waterPickerOpen, setWaterPickerOpen] = useState(false);

  // Schedule state
  const [schedule, setSchedule] = useState<Record<DayKey, DaySchedule>>({
    monday: { type: 'lift', label: 'Upper Body' },
    tuesday: { type: 'lift', label: 'Lower Body' },
    wednesday: { type: 'rest', label: 'Active Recovery' },
    thursday: { type: 'lift', label: 'Push' },
    friday: { type: 'rest', label: 'Rest' },
    saturday: { type: 'lift', label: 'Pull' },
    sunday: { type: 'cardio', label: 'Walk + Steam' },
  });
  const [editingDay, setEditingDay] = useState<DayKey | null>(null);
  const [editingLabel, setEditingLabel] = useState('');

  const templates = getActiveTemplates();
  const template = templates.find((t) => t.id === selectedTemplate);

  // Min date is today
  const minDate = new Date();
  minDate.setHours(0, 0, 0, 0);

  // Fetch user profile and workout preferences on mount
  useEffect(() => {
    async function fetchData() {
      const [profile, workoutPrefs] = await Promise.all([
        getUserProfile(),
        getWorkoutPreferences(),
      ]);

      setUser(profile);
      if (profile?.goal_rate) {
        setGoalRate(profile.goal_rate);
      }
      if (profile?.water_goal_oz) {
        setWaterGoalOz(profile.water_goal_oz);
      }

      // Generate schedule from workout preferences (step 2)
      if (workoutPrefs) {
        const generatedSchedule = generateScheduleFromPreferences(
          workoutPrefs.liftingDaysPerWeek,
          workoutPrefs.cardioDaysPerWeek
        );
        setSchedule(generatedSchedule);
      }

      setIsLoading(false);
    }
    fetchData();
  }, []);

  // Get goal type from selected template
  const goalType: GoalType = template?.goal_type || 'cut';

  // Get goal rate labels based on goal type
  const goalRateLabels = GOAL_RATE_LABELS_BY_TYPE[goalType];

  // Calculate macros when user, goal rate, or template changes
  useEffect(() => {
    if (!user) return;

    // Need sex, weight, birthdate, activity_level for calculation
    if (
      user.sex &&
      user.sex !== 'prefer_not_to_say' &&
      user.current_weight_lbs &&
      user.birthdate &&
      user.activity_level
    ) {
      const age = calculateAgeFromBirthdate(user.birthdate);
      const macros = calculateMacros({
        sex: user.sex as 'male' | 'female',
        weight_lbs: user.current_weight_lbs,
        height_inches: user.height_inches || undefined,
        age,
        activity_level: user.activity_level,
        goal_rate: goalRate,
        goal_type: goalType,
        target_weight_lbs: user.target_weight_lbs || undefined,
      });
      setCalculatedMacros(macros);

      // Reset custom macros when goal rate changes (unless actively editing)
      if (!isEditingMacros) {
        setCustomMacros({
          calories: macros.calories,
          protein: macros.protein,
          carbs: macros.carbs,
          fat: macros.fat,
        });
      }
    }
  }, [user, goalRate, goalType, isEditingMacros]);

  // Get the macros to display (custom or calculated)
  const displayMacros = customMacros || (calculatedMacros ? {
    calories: calculatedMacros.calories,
    protein: calculatedMacros.protein,
    carbs: calculatedMacros.carbs,
    fat: calculatedMacros.fat,
  } : null);

  // Check if user has required data for macro calculation
  const canCalculateMacros = user &&
    user.sex &&
    user.sex !== 'prefer_not_to_say' &&
    user.current_weight_lbs &&
    user.birthdate &&
    user.activity_level;

  function handleEditMacro(macro: MacroKey) {
    setEditingMacro(macro);
    setMacroPickerOpen(true);
  }

  function handleMacroChange(value: number) {
    if (!editingMacro || !customMacros) return;
    setCustomMacros({
      ...customMacros,
      [editingMacro]: value,
    });
    setIsEditingMacros(true);
  }

  function resetMacros() {
    if (calculatedMacros) {
      setCustomMacros({
        calories: calculatedMacros.calories,
        protein: calculatedMacros.protein,
        carbs: calculatedMacros.carbs,
        fat: calculatedMacros.fat,
      });
      setIsEditingMacros(false);
    }
  }

  // Schedule helpers
  function cycleScheduleType(day: DayKey) {
    const currentType = schedule[day].type;
    const currentIndex = SCHEDULE_TYPES.indexOf(currentType);
    const nextIndex = (currentIndex + 1) % SCHEDULE_TYPES.length;
    const nextType = SCHEDULE_TYPES[nextIndex];

    setSchedule({
      ...schedule,
      [day]: {
        type: nextType,
        label: DEFAULT_LABELS[nextType],
      },
    });
  }

  function startEditingLabel(day: DayKey) {
    setEditingDay(day);
    setEditingLabel(schedule[day].label);
  }

  function saveLabel() {
    if (editingDay) {
      setSchedule({
        ...schedule,
        [editingDay]: {
          ...schedule[editingDay],
          label: editingLabel.trim() || DEFAULT_LABELS[schedule[editingDay].type],
        },
      });
      setEditingDay(null);
      setEditingLabel('');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Guard against double submission
    if (isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const dateString = format(startDate, 'yyyy-MM-dd');
      const program = await createProgram(selectedTemplate, dateString, {
        macros: displayMacros || undefined,
        goalRate,
        waterGoalOz,
        schedule,
      });

      console.log('[ProgramSetupForm] createProgram result:', program);

      if (program) {
        // Program selection is the final step - complete onboarding and go to today
        console.log('[ProgramSetupForm] Program created, completing onboarding...');
        const onboardingResult = await completeOnboarding();
        console.log('[ProgramSetupForm] completeOnboarding result:', onboardingResult);
        console.log('[ProgramSetupForm] Refreshing and navigating to /today...');
        // Refresh to ensure cache is cleared, then navigate
        router.refresh();
        // Use replace to prevent back navigation to onboarding
        router.replace('/today');
      } else {
        console.error('[ProgramSetupForm] Program creation returned null');
        setError('Failed to create program. Please try again.');
      }
    } catch (err) {
      console.error('[ProgramSetupForm] Error creating program:', err);
      setError('An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  // Macro picker config
  const macroPickerConfig: Record<MacroKey, { min: number; max: number; step: number; label: string; unit: string }> = {
    calories: { min: 1200, max: 4000, step: 25, label: 'Calories', unit: 'cal' },
    protein: { min: 100, max: 300, step: 5, label: 'Protein', unit: 'g' },
    carbs: { min: 0, max: 400, step: 5, label: 'Carbs', unit: 'g' },
    fat: { min: 30, max: 200, step: 5, label: 'Fat', unit: 'g' },
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-sky-500" />
      </div>
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Program Selection */}
        <div className="space-y-4 animate-fade-in-up stagger-1">
          <Label className="text-zinc-300">Select Program</Label>

          {templates.map((t, index) => (
            <Card
              key={t.id}
              className={`cursor-pointer card-interactive ${
                selectedTemplate === t.id
                  ? 'border-sky-500 bg-zinc-900'
                  : 'border-zinc-800 bg-zinc-950'
              } animate-fade-in-up stagger-${Math.min(index + 2, 8)}`}
              onClick={() => setSelectedTemplate(t.id)}
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-lg text-white">{t.name}</CardTitle>
                <CardDescription className="text-zinc-400">{t.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-zinc-500">
                  {t.duration_weeks} weeks
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Goal Rate Selection */}
        <div className="space-y-3 animate-fade-in-up stagger-5">
          <Label className="text-zinc-300">Goal Intensity</Label>
          <div className="grid grid-cols-2 gap-3">
            {(Object.keys(goalRateLabels) as GoalRate[]).map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setGoalRate(rate)}
                className={`rounded-lg border p-4 text-left card-interactive ${
                  goalRate === rate
                    ? 'border-sky-500 bg-zinc-900'
                    : 'border-zinc-800 bg-zinc-950'
                }`}
              >
                <p className="font-medium text-white">{goalRateLabels[rate].label}</p>
                <p className="mt-1 text-xs text-zinc-500">{goalRateLabels[rate].description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Personalized Macros */}
        {canCalculateMacros && displayMacros && (
          <div className="space-y-3 animate-fade-in-up stagger-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Label className="text-zinc-300">Your Targets</Label>
                <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-xs text-sky-400">
                  Personalized
                </span>
              </div>
              {isEditingMacros && (
                <button
                  type="button"
                  onClick={resetMacros}
                  className="text-xs text-zinc-500 hover:text-zinc-300"
                >
                  Reset to suggested
                </button>
              )}
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              {/* Main Calorie Target */}
              <button
                type="button"
                onClick={() => handleEditMacro('calories')}
                className="mb-4 flex w-full items-center justify-between rounded-lg bg-zinc-900/50 p-3 transition-colors hover:bg-zinc-900"
              >
                <div>
                  <p className="text-2xl font-bold text-white">{displayMacros.calories}</p>
                  <p className="text-sm text-zinc-500">calories per day</p>
                </div>
                <Pencil className="h-4 w-4 text-zinc-500" />
              </button>

              {/* Macro Grid */}
              <div className="grid grid-cols-3 gap-2">
                {(['protein', 'carbs', 'fat'] as const).map((macro) => (
                  <button
                    key={macro}
                    type="button"
                    onClick={() => handleEditMacro(macro)}
                    className="flex flex-col items-center rounded-lg bg-zinc-900/50 p-3 transition-colors hover:bg-zinc-900"
                  >
                    <p className="text-lg font-semibold text-white">{displayMacros[macro]}g</p>
                    <p className="text-xs capitalize text-zinc-500">{macro}</p>
                  </button>
                ))}
              </div>

              {/* Calculation Details */}
              {calculatedMacros && (
                <div className="mt-4 flex items-start gap-2 rounded-lg bg-zinc-900/30 p-3">
                  <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-zinc-500" />
                  <div className="text-xs text-zinc-500">
                    <p>
                      Based on your BMR ({calculatedMacros.bmr} cal) × activity level = {calculatedMacros.tdee} TDEE
                      {calculatedMacros.deficitPercentage > 0
                        ? `, minus ${calculatedMacros.deficitPercentage}% deficit.`
                        : calculatedMacros.deficitPercentage < 0
                        ? `, plus ${Math.abs(calculatedMacros.deficitPercentage)}% surplus.`
                        : ' at maintenance.'}
                    </p>
                    {calculatedMacros.heightEstimated && (
                      <p className="mt-1 text-amber-500/80">
                        Height estimated from weight. Add your height in profile for more accuracy.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Fallback if user data is incomplete */}
        {!canCalculateMacros && template && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 text-amber-500" />
              <div>
                <p className="font-medium text-white">Complete Your Profile</p>
                <p className="mt-1 text-sm text-zinc-400">
                  Add your birthday, activity level, and ensure sex is set to male or female
                  to get personalized macro targets.
                </p>
                <button
                  type="button"
                  onClick={() => router.push('/onboarding')}
                  className="mt-3 flex items-center gap-1 text-sm text-sky-400 hover:text-sky-300"
                >
                  Update profile
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Water Goal */}
        <div className="space-y-3 animate-fade-in-up stagger-7">
          <Label className="text-zinc-300">Daily Water Goal</Label>
          <button
            type="button"
            onClick={() => setWaterPickerOpen(true)}
            className="w-full flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-4 card-interactive"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/10">
                <Droplets className="h-5 w-5 text-sky-400" />
              </div>
              <div className="text-left">
                <p className="text-lg font-semibold text-white">{waterGoalOz} oz</p>
                <p className="text-xs text-zinc-500">daily target</p>
              </div>
            </div>
            <Pencil className="h-4 w-4 text-zinc-500" />
          </button>
        </div>

        {/* Training Schedule */}
        <div className="space-y-3 animate-fade-in-up stagger-8">
          <Label className="text-zinc-300">Your Training Schedule</Label>
          <p className="text-xs text-zinc-500">Tap to change type, tap the label to rename</p>

          <div className="grid grid-cols-7 gap-1">
            {DAY_ORDER.map((day) => {
              const daySchedule = schedule[day];
              const config = SCHEDULE_TYPE_CONFIG[daySchedule.type];
              const Icon = config.icon;
              const isEditing = editingDay === day;

              return (
                <div key={day} className="flex flex-col items-center gap-1">
                  {/* Day Label */}
                  <span className="text-xs font-medium text-zinc-400">{DAY_LABELS[day]}</span>

                  {/* Type Button */}
                  <button
                    type="button"
                    onClick={() => cycleScheduleType(day)}
                    className={`flex h-12 w-full items-center justify-center rounded-lg border transition-all ${config.borderColor} bg-zinc-950 hover:bg-zinc-900`}
                  >
                    <Icon className={`h-5 w-5 ${config.color}`} />
                  </button>

                  {/* Label (editable) */}
                  {isEditing ? (
                    <input
                      type="text"
                      value={editingLabel}
                      onChange={(e) => setEditingLabel(e.target.value)}
                      onBlur={saveLabel}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          saveLabel();
                        }
                      }}
                      className="w-full rounded border border-sky-500 bg-zinc-900 px-1 py-0.5 text-center text-[10px] text-white outline-none"
                      autoFocus
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEditingLabel(day)}
                      className="w-full truncate text-center text-[10px] text-zinc-500 hover:text-zinc-300"
                      title={daySchedule.label}
                    >
                      {daySchedule.label.length > 6
                        ? daySchedule.label.slice(0, 5) + '…'
                        : daySchedule.label}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex justify-center gap-4 pt-2">
            {SCHEDULE_TYPES.map((type) => {
              const config = SCHEDULE_TYPE_CONFIG[type];
              const Icon = config.icon;
              return (
                <div key={type} className="flex items-center gap-1.5">
                  <Icon className={`h-3.5 w-3.5 ${config.color}`} />
                  <span className="text-xs text-zinc-500">{config.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Start Date */}
        <div className="space-y-2 animate-fade-in-up stagger-8">
          <Label className="text-zinc-300">Start Date</Label>
          <div
            role="button"
            tabIndex={0}
            onClick={() => setDatePickerOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                setDatePickerOpen(true);
              }
            }}
            className="w-full flex items-center justify-between rounded-md border border-zinc-700 bg-zinc-900 px-3 py-3 text-white card-interactive cursor-pointer"
          >
            <span className="text-lg font-medium">
              {format(startDate, 'MMMM d, yyyy')}
            </span>
            <Calendar className="h-5 w-5 text-zinc-500" />
          </div>
          <p className="text-xs text-zinc-500">
            {template &&
              `Program ends: ${format(
                addDays(startDate, template.duration_weeks * 7 - 1),
                'MMMM d, yyyy'
              )}`}
          </p>
        </div>

        {/* Program Rules */}
        {template && (
          <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 animate-fade-in-up stagger-8">
            <h4 className="mb-2 font-medium text-white">Program Rules</h4>
            <ul className="space-y-1 text-sm text-zinc-400">
              {template.rules.map((rule, i) => (
                <li key={i}>• {rule}</li>
              ))}
            </ul>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-500/50 bg-red-500/10 p-3 text-center text-sm text-red-400 animate-fade-in-up">
            {error}
          </div>
        )}

        <Button
          type="submit"
          className="w-full bg-sky-500 text-white hover:bg-sky-600 btn-press animate-fade-in-up stagger-8"
          disabled={!selectedTemplate || isSubmitting}
        >
          {isSubmitting ? 'Creating Program...' : 'Start Program'}
        </Button>
      </form>

      {/* Date Picker */}
      <DateWheelPicker
        open={datePickerOpen}
        onOpenChange={setDatePickerOpen}
        title="Start Date"
        value={startDate}
        onChange={setStartDate}
        minDate={minDate}
      />

      {/* Macro Picker */}
      {editingMacro && customMacros && (
        <NumberWheelPicker
          open={macroPickerOpen}
          onOpenChange={(open) => {
            setMacroPickerOpen(open);
            if (!open) setEditingMacro(null);
          }}
          title={macroPickerConfig[editingMacro].label}
          value={customMacros[editingMacro]}
          onChange={handleMacroChange}
          min={macroPickerConfig[editingMacro].min}
          max={macroPickerConfig[editingMacro].max}
          step={macroPickerConfig[editingMacro].step}
          unit={macroPickerConfig[editingMacro].unit}
        />
      )}

      {/* Water Goal Picker */}
      <NumberWheelPicker
        open={waterPickerOpen}
        onOpenChange={setWaterPickerOpen}
        title="Daily Water Goal"
        value={waterGoalOz}
        onChange={setWaterGoalOz}
        min={32}
        max={200}
        step={8}
        unit="oz"
      />
    </>
  );
}
