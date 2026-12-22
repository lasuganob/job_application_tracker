import { WorkspacePage } from '@/components/layout/workspace-page';
import { CompanyForm } from '@/features/companies/company-form';
import { requireViewer } from '@/services/current-user';

export default async function NewCompanyPage() {
  await requireViewer();
  return (
    <WorkspacePage description="Keep details about a company before or while you apply. You can add a logo after saving." title="Add company">
      <CompanyForm mode="create" />
    </WorkspacePage>
  );
}
