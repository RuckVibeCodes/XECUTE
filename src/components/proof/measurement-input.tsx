'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Scale, Ruler } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NumberWheelPicker } from '@/components/ui/wheel-picker';
import { logMeasurement } from '@/lib/actions/measurements';
import { useToast } from '@/components/ui/toast-provider';

interface MeasurementInputProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialWeight?: number | null;
  initialWaist?: number | null;
}

export function MeasurementInput({
  open,
  onOpenChange,
  initialWeight,
  initialWaist,
}: MeasurementInputProps) {
  const { showToast } = useToast();
  const [weight, setWeight] = useState<number | null>(initialWeight ?? null);
  const [waist, setWaist] = useState<number | null>(initialWaist ?? null);
  const [weightPickerOpen, setWeightPickerOpen] = useState(false);
  const [waistPickerOpen, setWaistPickerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      setWeight(initialWeight ?? null);
      setWaist(initialWaist ?? null);
    }
  }, [open, initialWeight, initialWaist]);

  const handleSave = async () => {
    if (weight === null && waist === null) {
      showToast('Please enter at least one measurement');
      return;
    }

    setIsSaving(true);
    try {
      const success = await logMeasurement(weight, waist);
      if (success) {
        showToast('Progress logged!');
        onOpenChange(false);
      } else {
        showToast('Failed to save measurements');
      }
    } catch (error) {
      console.error('Error saving measurements:', error);
      showToast('Failed to save measurements');
    } finally {
      setIsSaving(false);
    }
  };

  if (!mounted || !open) return null;

  const content = (
    <div className="fixed inset-0 z-[9999]">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80"
        onClick={() => onOpenChange(false)}
      />

      {/* Bottom Sheet */}
      <div className="fixed inset-x-0 bottom-0 z-[10000] bg-zinc-900 border-t border-zinc-800 rounded-t-xl p-6 animate-in slide-in-from-bottom duration-300">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">Log Progress</h2>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-sm opacity-70 hover:opacity-100"
          >
            <X className="h-5 w-5 text-white" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Weight Input */}
          <button
            onClick={() => setWeightPickerOpen(true)}
            className="w-full flex items-center justify-between rounded-lg border border-zinc-700 bg-zinc-800/50 p-4 text-left card-interactive"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/10">
                <Scale className="h-5 w-5 text-sky-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Weight</p>
                <p className="text-xs text-zinc-500">Track your weight</p>
              </div>
            </div>
            <span className="text-lg font-semibold text-white">
              {weight !== null ? `${weight} lbs` : '—'}
            </span>
          </button>

          {/* Waist Input */}
          <button
            onClick={() => setWaistPickerOpen(true)}
            className="w-full flex items-center justify-between rounded-lg border border-zinc-700 bg-zinc-800/50 p-4 text-left card-interactive"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
                <Ruler className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Waist</p>
                <p className="text-xs text-zinc-500">Measure at navel</p>
              </div>
            </div>
            <span className="text-lg font-semibold text-white">
              {waist !== null ? `${waist}"` : '—'}
            </span>
          </button>
        </div>

        <div className="flex gap-3 mt-6 pb-4">
          <Button
            variant="outline"
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800 btn-press"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="flex-1 bg-sky-500 text-white hover:bg-sky-600 btn-press"
            onClick={handleSave}
            disabled={isSaving || (weight === null && waist === null)}
          >
            {isSaving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>

      {/* Weight Picker */}
      <NumberWheelPicker
        open={weightPickerOpen}
        onOpenChange={setWeightPickerOpen}
        title="Weight"
        value={weight ?? 180}
        onChange={(v) => setWeight(v)}
        min={80}
        max={400}
        step={1}
        unit="lbs"
      />

      {/* Waist Picker */}
      <NumberWheelPicker
        open={waistPickerOpen}
        onOpenChange={setWaistPickerOpen}
        title="Waist Measurement"
        value={waist ?? 34}
        onChange={(v) => setWaist(v)}
        min={20}
        max={60}
        step={0.5}
        unit="inches"
      />
    </div>
  );

  return createPortal(content, document.body);
}
