'use client';

import { useState } from 'react';
import { PartnerView, NudgeType } from '@/lib/types';
import { sendPartnerNudge } from '@/lib/actions/partners';
import { Flame, Trophy, Check, Loader2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import Image from 'next/image';

interface PartnerViewClientProps {
  data: PartnerView;
  inviteCode: string;
}

const NUDGE_OPTIONS: { type: NudgeType; emoji: string; label: string }[] = [
  { type: 'encouragement', emoji: '💪', label: 'You got this!' },
  { type: 'check_in', emoji: '👋', label: 'Checking in' },
  { type: 'celebration', emoji: '🎉', label: 'Amazing work!' },
];

export function PartnerViewClient({ data, inviteCode }: PartnerViewClientProps) {
  const [sending, setSending] = useState<NudgeType | null>(null);
  const [sent, setSent] = useState<NudgeType | null>(null);

  const handleSendNudge = async (type: NudgeType) => {
    setSending(type);
    try {
      await sendPartnerNudge(inviteCode, type);
      setSent(type);
      setTimeout(() => setSent(null), 3000);
    } catch (error) {
      console.error('Error sending nudge:', error);
    } finally {
      setSending(null);
    }
  };

  // Calculate if today is a qualifying day (≥80%)
  const todayQualifies = (data.todayScore ?? 0) >= 80;

  // Get score color
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 50) return 'text-yellow-400';
    if (score > 0) return 'text-orange-400';
    return 'text-zinc-600';
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-black/95">
        <div className="mx-auto flex h-14 max-w-md items-center justify-center px-4">
          <Image
            src="/images/header-logo.png"
            alt="XECUTE"
            width={120}
            height={28}
            className="h-7 w-auto"
          />
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-6 p-4">
        {/* User Info */}
        <div className="text-center">
          <h1 className="text-xl font-bold text-white">
            {data.userName}&apos;s Progress
          </h1>
          <p className="text-sm text-zinc-500">
            Updated {format(parseISO(data.lastUpdated), 'MMM d, h:mm a')}
          </p>
        </div>

        {/* Today's Score */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="text-center">
            <p className="text-sm text-zinc-500 uppercase tracking-wide">
              Today&apos;s Score
            </p>
            <p
              className={`mt-2 text-6xl font-bold ${
                data.todayScore !== null
                  ? getScoreColor(data.todayScore)
                  : 'text-zinc-600'
              }`}
            >
              {data.todayScore !== null ? `${data.todayScore}%` : '—'}
            </p>
            {data.todayScore !== null && (
              <p className="mt-2 text-sm text-zinc-400">
                {todayQualifies ? '✓ Qualifying day' : 'Below 80% threshold'}
              </p>
            )}
          </div>
        </div>

        {/* Streak */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500/10">
                <Flame
                  className={`h-5 w-5 ${
                    data.currentStreak > 0
                      ? 'text-orange-400 animate-pulse'
                      : 'text-zinc-600'
                  }`}
                />
              </div>
              <div>
                <p className="text-sm text-zinc-500">Current Streak</p>
                <p className="text-2xl font-bold text-white">
                  {data.currentStreak} day{data.currentStreak !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            {data.currentStreak >= 7 && (
              <Trophy className="h-6 w-6 text-yellow-400" />
            )}
          </div>
        </div>

        {/* Weekly Heatmap */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            This Week
          </h3>
          <div className="grid grid-cols-7 gap-1">
            {data.weeklyScores.map((day) => (
              <div key={day.date} className="flex flex-col items-center gap-1">
                <span className="text-[10px] text-zinc-500">
                  {format(parseISO(day.date), 'EEE')}
                </span>
                <div
                  className={`flex h-10 w-full items-center justify-center rounded-lg border ${
                    day.score >= 80
                      ? 'border-green-500/30 bg-green-900/20'
                      : day.score > 0
                      ? 'border-yellow-500/30 bg-yellow-900/20'
                      : 'border-zinc-800 bg-zinc-900/30'
                  }`}
                >
                  <span
                    className={`text-xs font-medium ${getScoreColor(day.score)}`}
                  >
                    {day.score > 0 ? day.score : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Send Encouragement */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            Send Encouragement
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {NUDGE_OPTIONS.map((option) => {
              const isSending = sending === option.type;
              const wasSent = sent === option.type;

              return (
                <button
                  key={option.type}
                  onClick={() => handleSendNudge(option.type)}
                  disabled={isSending || wasSent}
                  className={`flex flex-col items-center gap-1 rounded-lg border p-3 tap-scale ${
                    wasSent
                      ? 'border-green-500/50 bg-green-900/20'
                      : 'border-zinc-700 bg-zinc-900/30 card-interactive'
                  }`}
                >
                  {isSending ? (
                    <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
                  ) : wasSent ? (
                    <Check className="h-6 w-6 text-green-400" />
                  ) : (
                    <span className="text-2xl">{option.emoji}</span>
                  )}
                  <span className="text-xs text-zinc-400">
                    {wasSent ? 'Sent!' : option.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-8 text-center">
          <p className="text-xs text-zinc-600">
            Powered by XECUTE · Accountability Made Simple
          </p>
        </div>
      </main>
    </div>
  );
}
