'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { resetUserProgram } from '@/lib/actions/programs';
import { AlertTriangle } from 'lucide-react';

export function ResetProgramButton() {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  async function handleReset() {
    console.log('[ResetProgramButton] handleReset called');
    setIsResetting(true);
    try {
      console.log('[ResetProgramButton] Calling resetUserProgram...');
      const result = await resetUserProgram();
      console.log('[ResetProgramButton] Result:', result);
      if (result.success) {
        console.log('[ResetProgramButton] Success! Navigating to /onboarding');
        router.push('/onboarding');
        router.refresh();
      } else {
        console.error('[ResetProgramButton] Reset failed:', result.error);
        setIsConfirming(false);
      }
    } catch (error) {
      console.error('[ResetProgramButton] Reset error:', error);
      setIsConfirming(false);
    } finally {
      setIsResetting(false);
    }
  }

  if (isConfirming) {
    return (
      <div className="rounded-lg border border-red-800/50 bg-red-900/10 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-400">Reset Program?</p>
            <p className="mt-1 text-sm text-zinc-400">
              This will delete all your check-ins, photos, and program data. You will restart onboarding from scratch.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1 border-zinc-700 btn-press"
            onClick={() => setIsConfirming(false)}
            disabled={isResetting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            className="flex-1 bg-red-600 hover:bg-red-700 text-white btn-press"
            onClick={handleReset}
            disabled={isResetting}
          >
            {isResetting ? 'Resetting...' : 'Yes, Reset'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => setIsConfirming(true)}
      className="w-full rounded-lg border border-zinc-800 bg-zinc-900/30 p-4 text-left card-interactive"
    >
      <p className="text-sm font-medium text-red-400">Reset Program</p>
      <p className="mt-1 text-xs text-zinc-500">
        Delete all data and restart from onboarding
      </p>
    </button>
  );
}
