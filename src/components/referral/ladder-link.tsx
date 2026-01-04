'use client';

import { ExternalLink } from 'lucide-react';
import { featureFlags, LADDER_REFERRAL_URL } from '@/lib/feature-flags';
import { openExternalLink } from '@/lib/native-bridge';

interface LadderLinkProps {
  variant?: 'footer' | 'button';
}

export function LadderLink({ variant = 'footer' }: LadderLinkProps) {
  if (!featureFlags.ladderReferral) return null;

  const handleClick = (e: React.MouseEvent) => {
    // Prevent default anchor behavior - we'll handle navigation
    e.preventDefault();

    // Track analytics event
    if (typeof window !== 'undefined' && (window as unknown as { gtag?: (event: string, name: string, params: Record<string, string>) => void }).gtag) {
      (window as unknown as { gtag: (event: string, name: string, params: Record<string, string>) => void }).gtag('event', 'ladder_referral_click', {
        source: variant,
      });
    }

    // Open in system browser (native) or new tab (web)
    openExternalLink(LADDER_REFERRAL_URL);
  };

  if (variant === 'button') {
    return (
      <a
        href={LADDER_REFERRAL_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className="flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800/50 px-4 py-3 text-sm text-zinc-300 card-interactive"
      >
        <ExternalLink className="h-4 w-4" />
        Open Ladder Workouts
      </a>
    );
  }

  // Footer variant (small, subtle)
  return (
    <div className="pt-4 text-center">
      <a
        href={LADDER_REFERRAL_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-400 tap-scale"
      >
        <ExternalLink className="h-3 w-3" />
        Open Ladder Workouts
      </a>
    </div>
  );
}
