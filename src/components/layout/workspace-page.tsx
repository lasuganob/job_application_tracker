import type { ReactNode } from 'react';

export function WorkspacePage({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="page-wrap dashboard-main">
      <div className="page-heading">
        <h1>{title}</h1>
      </div>
      {children}
    </main>
  );
}
