import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { saveWithingsTokens } from '@/lib/actions/integrations';

export async function GET(request: NextRequest) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.redirect(new URL('/sign-in', request.url));
  }

  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error || !code) {
    return NextResponse.redirect(
      new URL('/settings?integration=withings&status=error', request.url)
    );
  }

  const result = await saveWithingsTokens(code);

  if (result.success) {
    return NextResponse.redirect(
      new URL('/settings?integration=withings&status=success', request.url)
    );
  } else {
    return NextResponse.redirect(
      new URL('/settings?integration=withings&status=error', request.url)
    );
  }
}
