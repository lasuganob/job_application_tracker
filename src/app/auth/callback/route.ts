import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

function safeDestination(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
  const destination = new URL(value, 'https://app.invalid');
  return `${destination.pathname}${destination.search}${destination.hash}`;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL(safeDestination(request.nextUrl.searchParams.get('next')), request.url));
      }
    } catch {
      return NextResponse.redirect(new URL('/sign-in?message=callback-error', request.url));
    }
  }

  return NextResponse.redirect(new URL('/sign-in?message=callback-error', request.url));
}
