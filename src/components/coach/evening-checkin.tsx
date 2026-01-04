'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Moon, Loader2 } from 'lucide-react';
import { submitCheckin } from '@/lib/actions/coach';
import { cn } from '@/lib/utils';
import type { CheckinResponse } from '@/lib/api/coach-x';

const RESPONSE_OPTIONS: Array<{
  value: CheckinResponse;
  label: string;
  emoji: string;
  color: string;
}> = [
  { value: 'great', label: 'Great', emoji: '💪', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' },
  { value: 'okay', label: 'Okay', emoji: '👌', color: 'border-amber-500/50 bg-amber-500/10 text-amber-400' },
  { value: 'struggled', label: 'Struggled', emoji: '😤', color: 'border-red-500/50 bg-red-500/10 text-red-400' },
];

export function EveningCheckin() {
  const router = useRouter();
  const [selectedResponse, setSelectedResponse] = useState<CheckinResponse | null>(null);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [coachResponse, setCoachResponse] = useState<string | null>(null);
  const [showNotes, setShowNotes] = useState(false);

  const handleSubmit = async () => {
    if (!selectedResponse || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const result = await submitCheckin({
        checkinType: 'daily_evening',
        response: selectedResponse,
        notes: notes.trim() || undefined,
      });

      if (result.success && result.coachResponse) {
        setCoachResponse(result.coachResponse);
      }

      router.refresh();
    } catch (error) {
      console.error('Error submitting check-in:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // After submission, show coach response
  if (coachResponse) {
    return (
      <div className="rounded-xl border border-violet-500/30 bg-gradient-to-r from-violet-500/5 to-purple-500/5 p-4">
        <div className="flex items-center gap-3 mb-3">
          <Image
            src="/images/coach-x-avatar.png"
            alt="Coach X"
            width={32}
            height={32}
            className="h-8 w-8 rounded-full"
          />
          <span className="text-sm font-medium text-violet-400">Coach X</span>
        </div>
        <p className="text-sm text-zinc-300 leading-relaxed">{coachResponse}</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="flex items-center gap-2 mb-4">
        <div className="rounded-lg bg-violet-500/20 p-1.5">
          <Moon className="h-4 w-4 text-violet-400" />
        </div>
        <div>
          <p className="font-medium text-white">How&apos;d today go?</p>
          <p className="text-xs text-zinc-500">Evening check-in</p>
        </div>
      </div>

      {/* Response Options */}
      <div className="flex gap-2 mb-4">
        {RESPONSE_OPTIONS.map((option) => (
          <button
            key={option.value}
            onClick={() => setSelectedResponse(option.value)}
            className={cn(
              'flex-1 flex flex-col items-center gap-1 rounded-lg border p-3 transition-all',
              selectedResponse === option.value
                ? option.color
                : 'border-zinc-700 bg-zinc-800/50 text-zinc-400 hover:border-zinc-600'
            )}
          >
            <span className="text-lg">{option.emoji}</span>
            <span className="text-xs font-medium">{option.label}</span>
          </button>
        ))}
      </div>

      {/* Notes Toggle & Input */}
      {selectedResponse && (
        <div className="space-y-3">
          {!showNotes ? (
            <button
              onClick={() => setShowNotes(true)}
              className="text-xs text-zinc-500 hover:text-zinc-400 transition-colors"
            >
              + Add a note (optional)
            </button>
          ) : (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What went well? What was hard?"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-sm text-white placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none resize-none"
              rows={2}
            />
          )}

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-violet-600 py-2.5 font-medium text-white hover:bg-violet-500 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Checking in...
              </>
            ) : (
              'Check In'
            )}
          </button>
        </div>
      )}
    </div>
  );
}
