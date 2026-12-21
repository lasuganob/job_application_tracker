import { WorkspacePage } from '@/components/layout/workspace-page';
import { ErrorState } from '@/components/ui/states';
import { ChangePasswordForm, ProfileForm } from '@/features/profile/account-forms';
import { initialsFor, getViewerProfile, requireViewer } from '@/services/current-user';

export default async function ProfilePage() {
  const viewer = await requireViewer();
  const profile = await getViewerProfile();
  const timezones = Intl.supportedValuesOf('timeZone');
  if (!timezones.includes('UTC')) timezones.push('UTC');

  return (
    <WorkspacePage description="Your name, timezone, and password." title="Profile">
      <div className="grid max-w-2xl gap-5">
        <section aria-labelledby="profile-heading" className="surface grid gap-4 p-5">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary text-lg font-semibold text-secondary-foreground">
              {initialsFor(profile.fullName, viewer.email)}
            </span>
            <h2 className="m-0 text-xl" id="profile-heading">Profile</h2>
          </div>
          {profile.loadFailed ? (
            <ErrorState description="Your profile couldn’t be loaded, so it can’t be edited right now. Please refresh the page." title="Profile unavailable" />
          ) : (
            <ProfileForm email={viewer.email} fullName={profile.fullName ?? ''} timezone={profile.timezone} timezones={timezones} />
          )}
        </section>
        <section aria-labelledby="password-heading" className="surface grid gap-4 p-5">
          <h2 className="m-0 text-xl" id="password-heading">Change password</h2>
          <ChangePasswordForm />
        </section>
      </div>
    </WorkspacePage>
  );
}
