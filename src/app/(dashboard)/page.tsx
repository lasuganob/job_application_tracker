import { WorkspacePage } from '@/components/layout/workspace-page';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ authError?: string }>;
}) {
  const { authError } = await searchParams;

  return (
    <WorkspacePage title="Dashboard">
      {authError === 'signout' && (
        <p className="form-message form-error" role="alert">
          We couldn’t sign you out. Please try again.
        </p>
      )}
    </WorkspacePage>
  );
}
