'use client';

import Image from 'next/image';
import Link from 'next/link';
import { UserButton } from '@clerk/nextjs';
import { Settings } from 'lucide-react';

interface AppHeaderProps {
  weekNumber?: number;
  totalWeeks?: number;
}

export function AppHeader({ weekNumber, totalWeeks = 12 }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800 bg-black/95 backdrop-blur supports-[backdrop-filter]:bg-black/80">
      <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
        <Image
          src="/images/header-logo.png"
          alt="XECUTE"
          width={240}
          height={56}
          className="h-14 w-auto"
          priority
        />
        <div className="flex items-center gap-3">
          {weekNumber && (
            <span className="text-sm text-zinc-400">
              Week {weekNumber} of {totalWeeks}
            </span>
          )}
          <Link
            href="/settings"
            className="rounded-lg p-1.5 text-sky-400 hover:bg-zinc-800 hover:text-sky-300 transition-colors tap-scale"
          >
            <Settings className="h-5 w-5" />
          </Link>
          <UserButton
            appearance={{
              elements: {
                avatarBox: 'w-8 h-8',
              },
            }}
          />
        </div>
      </div>
    </header>
  );
}
