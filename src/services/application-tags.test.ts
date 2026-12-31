import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { parseListParams } from '@/features/applications/list-params';
import type { Database } from '@/types/database';
import { listApplications } from './application-service';
import type { Viewer } from './current-user';
import { listTags } from './tag-service';

const remote = 'a1000000-0000-4000-8000-000000000001';
const hybrid = 'a1000000-0000-4000-8000-000000000003';

function fixture(rows: unknown[], range: string) {
  const requests: URL[] = [];
  const viewer: Viewer = {
    userId: '10000000-0000-4000-8000-000000000001',
    email: 'test@example.org',
    supabase: createClient<Database>('https://example.org', 'test', {
      auth: { persistSession: false },
      global: {
        fetch: async url => {
          requests.push(new URL(String(url)));
          return Response.json(rows, { headers: { 'Content-Range': range } });
        },
      },
    }),
  };
  return { requests, viewer };
}

describe('application tag queries', () => {
  it('combines filters before pagination and returns all badges on a matching attempt', async () => {
    const { requests, viewer } = fixture([{
      id: 'attempt', status: 'interview', company_name: 'Acme', role_title: 'Engineer',
      matched: [{ tag_id: remote }, { tag_id: hybrid }],
      application_tags: ['Remote', 'Hybrid', 'Freelance'].map(name => ({ tags: { name, category: null } })),
    }], '20-20/21');
    const result = await listApplications(viewer, parseListParams({
      q: 'Acme', status: 'interview', tag: [remote, hybrid], page: '2', sort: 'company',
    }));
    const query = requests[0].searchParams;
    expect(query.get('select')).toContain('matched:application_tags!inner(tag_id)');
    expect(query.get('matched.tag_id')).toBe(`in.(${remote},${hybrid})`);
    expect(query.get('user_id')).toBe('eq.' + viewer.userId);
    expect(query.get('status')).toBe('in.(interview)');
    expect(query.get('or')).toContain('Acme');
    expect(query.get('offset')).toBe('20');
    expect(query.get('order')).toContain('company_name.asc');
    expect(result).toMatchObject({ ok: true, data: {
      total: 21, pageCount: 2,
      rows: [{ tags: [{ name: 'Freelance' }, { name: 'Hybrid' }, { name: 'Remote' }] }],
    } });
  });

  it('keeps untagged applications eligible without a filter', async () => {
    const { viewer, requests } = fixture([], '*/0');
    const result = await listApplications(viewer, parseListParams({}));
    expect(requests[0].searchParams.get('select')).not.toContain('!inner');
    expect(result).toMatchObject({ ok: true, data: { total: 0, rows: [] } });
  });

  it('requests usage counts scoped to the viewer even for built-ins', async () => {
    const { viewer, requests } = fixture([{ id: remote, name: 'Remote', application_tags: [{ count: 3 }] }], '0-0/1');
    expect(await listTags(viewer)).toMatchObject([{ name: 'Remote', count: 3 }]);
    expect(requests[0].searchParams.get('application_tags.user_id')).toBe('eq.' + viewer.userId);
  });
});
