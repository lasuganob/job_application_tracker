import { notFound } from 'next/navigation';
import { WorkspacePage } from '@/components/layout/workspace-page';
import { CompanyForm } from '@/features/companies/company-form';
import { CompanyLogoForm } from '@/features/companies/company-logo-form';
import { getCompany } from '@/services/company-service';
import { requireViewer } from '@/services/current-user';

export default async function EditCompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireViewer();
  const result = await getCompany(viewer, id);
  if (!result.ok) {
    if (result.error === 'not-found') notFound();
    throw new Error('Company could not be loaded.');
  }

  const company = result.data;
  return (
    <WorkspacePage description="Update this company’s details. The logo is saved separately." title={`Edit ${company.name}`}>
      <div className="grid gap-5">
        <CompanyForm
          applicationCount={company.applications.length}
          id={company.id}
          initial={{
            name: company.name,
            websiteUrl: company.websiteUrl ?? '',
            linkedinUrl: company.linkedinUrl ?? '',
            industry: company.industry ?? '',
            location: company.location ?? '',
            summary: company.summary ?? '',
          }}
          mode="edit"
        />
        <section aria-labelledby="logo-heading" className="surface grid max-w-2xl gap-3 p-5">
          <h2 className="m-0 text-xl" id="logo-heading">Logo</h2>
          <CompanyLogoForm companyId={company.id} companyName={company.name} hasLogo={company.hasLogo} />
        </section>
      </div>
    </WorkspacePage>
  );
}
