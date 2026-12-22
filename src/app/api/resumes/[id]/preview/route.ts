import { getActionViewer } from '@/services/current-user';
import { getResumePreview } from '@/services/resume-service';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  const viewer = await getActionViewer();
  const result = viewer && await getResumePreview(viewer, (await params).id);
  if (!result || (!result.ok && result.error === 'not-found')) {
    return new Response('Not found', { status: 404, headers });
  }
  if (!result.ok) return new Response('Preview unavailable', { status: 500, headers });
  return new Response(result.data, {
    headers: { ...headers, 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline' },
  });
}
