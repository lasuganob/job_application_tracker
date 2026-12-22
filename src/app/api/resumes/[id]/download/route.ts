import { NextResponse, type NextRequest } from 'next/server';
import { getActionViewer } from '@/services/current-user';
import { createResumeDownloadUrl } from '@/services/resume-service';

/**
 * Redirects to a 60-second signed download link for the signed-in user's own resume. Missing,
 * deleted, malformed, and other users' resumes all get the same 404, so nothing is revealed.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getActionViewer();
  if (!viewer) return new NextResponse('Not found', { status: 404 });

  const result = await createResumeDownloadUrl(viewer, id);
  if (!result.ok) {
    return result.error === 'not-found'
      ? new NextResponse('Not found', { status: 404 })
      : new NextResponse('The download link could not be created. Please try again.', { status: 500 });
  }

  const response = NextResponse.redirect(result.data.url, 302);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
