'use client';

import { useState } from 'react';
import { DaySchedule } from '@/lib/types';
import { updateProgramSchedule, updateProgramWaterGoal, updateProgramStepGoal } from '@/lib/actions/programs';
import { NumberWheelPicker } from '@/components/ui/wheel-picker';
import { useToast } from '@/components/ui/toast-provider';
import { Dumbbell, Moon, Footprints, Droplets, Pencil, Check, Activity } from 'lucide-react';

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

interface ScheduleEditorProps {
  initialSchedule: Record<DayKey, DaySchedule>;
  initialWaterGoal: number;
  initialStepGoal?: number;
}

export function ScheduleEditor({ initialSchedule, initialWaterGoal, initialStepGoal = 10000 }: ScheduleEditorProps) {
  const { showToast } = useToast();
  const [schedule, setSchedule] = useState<Record<DayKey, DaySchedule>>(initialSchedule);
  const [waterGoalOz, setWaterGoalOz] = useState(initialWaterGoal);
  const [stepGoal, setStepGoal] = useState(initialStepGoal);
  const [waterPickerOpen, setWaterPickerOpen] = useState(false);
  const [stepPickerOpen, setStepPickerOpen] = useState(false);
  const [editingDay, setEditingDay] = useState<DayKey | null>(null);
  const [editingLabel, setEditingLabel] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [hasScheduleChanges, setHasScheduleChanges] = useState(false);
  const [hasWaterChanges, setHasWaterChanges] = useState(false);
  const [hasStepChanges, setHasStepChanges] = useState(false);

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
    setHasScheduleChanges(true);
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
      setHasScheduleChanges(true);
    }
  }

  function handleWaterChange(value: number) {
    setWaterGoalOz(value);
    setHasWaterChanges(value !== initialWaterGoal);
  }

  function handleStepChange(value: number) {
    setStepGoal(value);
    setHasStepChanges(value !== initialStepGoal);
  }

  async function saveSchedule() {
    setIsSaving(true);
    try {
      const success = await updateProgramSchedule(schedule);
      if (success) {
        showToast('Schedule updated');
        setHasScheduleChanges(false);
      } else {
        showToast('Failed to update schedule');
      }
    } catch (error) {
      console.error('Error saving schedule:', error);
      showToast('Failed to update schedule');
    } finally {
      setIsSaving(false);
    }
  }

  async function saveWaterGoal() {
    setIsSaving(true);
    try {
      const success = await updateProgramWaterGoal(waterGoalOz);
      if (success) {
        showToast('Water goal updated');
        setHasWaterChanges(false);
      } else {
        showToast('Failed to update water goal');
      }
    } catch (error) {
      console.error('Error saving water goal:', error);
      showToast('Failed to update water goal');
    } finally {
      setIsSaving(false);
    }
  }

  async function saveStepGoal() {
    setIsSaving(true);
    try {
      const success = await updateProgramStepGoal(stepGoal);
      if (success) {
        showToast('Step goal updated');
        setHasStepChanges(false);
      } else {
        showToast('Failed to update step goal');
      }
    } catch (error) {
      console.error('Error saving step goal:', error);
      showToast('Failed to update step goal');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      {/* Daily Targets */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Daily Targets
        </h3>

        {/* Water Goal */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/10">
                <Droplets className="h-5 w-5 text-sky-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Water Goal</p>
                <p className="text-xs text-zinc-500">{waterGoalOz} oz daily</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {hasWaterChanges && (
                <button
                  onClick={saveWaterGoal}
                  disabled={isSaving}
                  className="rounded-lg bg-sky-500 p-2 text-white hover:bg-sky-600 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={() => setWaterPickerOpen(true)}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Step Goal */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                <Activity className="h-5 w-5 text-green-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Step Goal</p>
                <p className="text-xs text-zinc-500">{stepGoal.toLocaleString()} steps daily</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {hasStepChanges && (
                <button
                  onClick={saveStepGoal}
                  disabled={isSaving}
                  className="rounded-lg bg-sky-500 p-2 text-white hover:bg-sky-600 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={() => setStepPickerOpen(true)}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Training Schedule */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Training Schedule
          </h3>
          {hasScheduleChanges && (
            <button
              onClick={saveSchedule}
              disabled={isSaving}
              className="flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-600 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Save
            </button>
          )}
        </div>
        <p className="text-xs text-zinc-500">Tap icon to change type, tap label to rename</p>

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

      {/* Water Goal Picker */}
      <NumberWheelPicker
        open={waterPickerOpen}
        onOpenChange={setWaterPickerOpen}
        title="Daily Water Goal"
        value={waterGoalOz}
        onChange={handleWaterChange}
        min={32}
        max={200}
        step={8}
        unit="oz"
      />

      {/* Step Goal Picker */}
      <NumberWheelPicker
        open={stepPickerOpen}
        onOpenChange={setStepPickerOpen}
        title="Daily Step Goal"
        value={stepGoal}
        onChange={handleStepChange}
        min={2000}
        max={20000}
        step={500}
        unit="steps"
      />
    </>
  );
}
