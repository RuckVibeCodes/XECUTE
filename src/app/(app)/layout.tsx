import { redirect } from 'next/navigation';
import { syncUser } from '@/lib/actions/auth';
import { BottomNav } from '@/components/layout/bottom-nav';

export const dynamic = 'force-dynamic';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Sync user on first load
  const user = await syncUser();

  if (!user) {
    redirect('/sign-in');
  }

  // Check if onboarding is needed
  if (!user.onboarding_completed) {
    // Allow access to onboarding routes
    return (
      <div className="min-h-screen bg-black text-white">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pb-20">
      {children}
      <BottomNav />
    </div>
  );
}
