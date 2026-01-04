import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { saveTerraConnection } from '@/lib/actions/integrations';

export async function GET(request: NextRequest) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.redirect(new URL('/sign-in', request.url));
  }

  const searchParams = request.nextUrl.searchParams;
  const terraUserId = searchParams.get('user_id');
  const provider = searchParams.get('resource') || 'unknown';
  const error = searchParams.get('error');

  if (error || !terraUserId) {
    return NextResponse.redirect(
      new URL('/settings?integration=terra&status=error', request.url)
    );
  }

  const result = await saveTerraConnection(terraUserId, provider);

  if (result.success) {
    return NextResponse.redirect(
      new URL('/settings?integration=terra&status=success', request.url)
    );
  } else {
    return NextResponse.redirect(
      new URL('/settings?integration=terra&status=error', request.url)
    );
  }
}
