import { WorkspacePage } from '@/components/layout/workspace-page';
import { ErrorState } from '@/components/ui/states';
import { ChangePasswordForm, ProfileForm } from '@/features/profile/account-forms';
import { AvatarForm } from '@/features/profile/avatar-form';
import { ProfileAvatar } from '@/features/profile/profile-avatar';
import { initialsFor, getViewerProfile, requireViewer } from '@/services/current-user';
import { getViewerAvatarUrl } from '@/services/profile-service';

export default async function ProfilePage() {
  const viewer = await requireViewer();
  const profile = await getViewerProfile();
  const photoUrl = await getViewerAvatarUrl();
  const timezones = Intl.supportedValuesOf('timeZone');
  if (!timezones.includes('UTC')) timezones.push('UTC');

  return (
    <WorkspacePage description="Your photo, name, timezone, and password." title="Profile">
      <div className="grid max-w-2xl gap-5">
        <section aria-labelledby="profile-heading" className="surface grid gap-4 p-5">
          <div className="flex items-center gap-3">
            <ProfileAvatar initials={initialsFor(profile.fullName, viewer.email)} size="lg" url={photoUrl} />
            <h2 className="m-0 text-xl" id="profile-heading">Profile</h2>
          </div>
          {profile.loadFailed ? (
            <ErrorState description="Your profile couldn’t be loaded, so it can’t be edited right now. Please refresh the page." title="Profile unavailable" />
          ) : (
            <>
              <AvatarForm hasPhoto={profile.avatarPath !== null} />
              <div className="border-t border-border pt-4">
                <ProfileForm email={viewer.email} fullName={profile.fullName ?? ''} timezone={profile.timezone} timezones={timezones} />
              </div>
            </>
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
