import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';

export default async function RootPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  // Authenticated users go to today page (handled by (app) layout)
  redirect('/today');
}
