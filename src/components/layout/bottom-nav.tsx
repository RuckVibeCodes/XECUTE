'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Dumbbell, UtensilsCrossed, Calendar, Trophy, Target, MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { featureFlags } from '@/lib/feature-flags';
import type { LucideIcon } from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  Icon: LucideIcon;
}

const baseNavItems: NavItem[] = [
  { href: '/today', label: 'Today', Icon: Home },
  { href: '/week', label: 'Week', Icon: Calendar },
  { href: '/program', label: 'Program', Icon: Target },
];

export function BottomNav() {
  const pathname = usePathname() ?? '/today';

  // Build nav items based on feature flags
  const navItems = [...baseNavItems];

  if (featureFlags.workouts) {
    // Insert Workout after Today
    navItems.splice(1, 0, { href: '/workout', label: 'Workout', Icon: Dumbbell });
  }

  if (featureFlags.nutrition) {
    // Insert Nutrition after Workout (or after Today if no workout)
    const insertIndex = navItems.findIndex((item) => item.href === '/workout');
    navItems.splice(insertIndex + 1, 0, { href: '/nutrition', label: 'Nutrition', Icon: UtensilsCrossed });
  }

  if (featureFlags.proofMode) {
    // Insert Proof before Program
    const programIndex = navItems.findIndex((item) => item.href === '/program');
    navItems.splice(programIndex, 0, { href: '/proof', label: 'Proof', Icon: Trophy });
  }

  if (featureFlags.coachX) {
    // Insert Coach X after Nutrition (or after Workout if no nutrition)
    const nutritionIndex = navItems.findIndex((item) => item.href === '/nutrition');
    const insertIndex = nutritionIndex !== -1 ? nutritionIndex + 1 : navItems.findIndex((item) => item.href === '/workout') + 1;
    navItems.splice(insertIndex, 0, { href: '/coach', label: 'Coach', Icon: MessageCircle });
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-zinc-800 bg-black/95 backdrop-blur supports-[backdrop-filter]:bg-black/80">
      <div className="mx-auto flex h-16 max-w-md items-center justify-around px-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-1 px-3 py-2 text-xs transition-all duration-150 tap-scale',
                isActive
                  ? 'text-sky-400 glow-accent'
                  : 'text-zinc-500 hover:text-zinc-400'
              )}
            >
              <item.Icon className={cn('h-5 w-5 transition-transform duration-150', isActive && 'scale-110')} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
