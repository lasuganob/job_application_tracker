import { ButtonLink } from '@/components/ui/button';

export default function WorkspaceNotFound() {
  return (
    <main className="page-wrap dashboard-main">
      <div className="state-card surface">
        <h1 className="text-2xl">Not found</h1>
        <p>This item does not exist, or you do not have access to it.</p>
        <ButtonLink icon="applications" href="/applications" variant="primary">Go to applications</ButtonLink>
      </div>
    </main>
  );
}
