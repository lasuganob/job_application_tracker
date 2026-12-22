import { createClient } from '@supabase/supabase-js';
import { expect, it, vi } from 'vitest';
import { getActionViewer } from '@/services/current-user';
import type { Database } from '@/types/database';
import { GET } from './route';

vi.mock('@/services/current-user', () => ({ getActionViewer: vi.fn() }));

const id = '12345678-1234-4234-8234-123456789abc';
const request = (resumeId = id) => GET(new Request('https://example.test'), {
  params: Promise.resolve({ id: resumeId }),
});

function session(overrides = {}, bytes = '%PDF-1.7') {
  const row = {
    id, user_id: 'owner', deleted_at: null, content_type: 'application/pdf',
    storage_path: `owner/${id}.pdf`, ...overrides,
  };
  const fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.pathname === '/rest/v1/resumes') {
      const match = Object.entries(row).every(([key, value]) =>
        key === 'storage_path' || url.searchParams.get(key) === (value === null ? 'is.null' : `eq.${value}`));
      return Response.json(match ? [{ storage_path: row.storage_path }] : []);
    }
    expect(url.pathname).toBe(`/storage/v1/object/resumes/${row.storage_path}`);
    return new Response(bytes);
  });
  const supabase = createClient<Database>('https://example.test', 'test-key', { global: { fetch } });
  vi.mocked(getActionViewer).mockResolvedValue({ userId: 'owner', email: 'a@example.test', supabase });
  return fetch;
}

it('returns the active PDF inline without caching', async () => {
  session();
  const response = await request();
  expect(response.status).toBe(200);
  expect(response.headers.get('Content-Type')).toBe('application/pdf');
  expect(response.headers.get('Content-Disposition')).toBe('inline');
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await response.text()).toBe('%PDF-1.7');
});

it('rejects signed-out and malformed requests before querying storage', async () => {
  vi.mocked(getActionViewer).mockResolvedValue(null);
  expect((await request()).status).toBe(404);
  const fetch = session();
  expect((await request('invalid')).status).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
});

it.each([
  { user_id: 'other' },
  { deleted_at: '2026-12-22' },
  { content_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  { id: 'another-id' },
])('does not download an ineligible record %o', async (row) => {
  const fetch = session(row);
  expect((await request()).status).toBe(404);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('does not serve unrelated bytes as a PDF', async () => {
  session({}, 'invalid file');
  expect((await request()).status).toBe(500);
});
