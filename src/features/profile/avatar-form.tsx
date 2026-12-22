'use client';

import { useActionState, useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/dialog';
import { InputField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { IMAGE_ACCEPT } from '@/lib/utils/file-upload';
import { removeAvatarAction, uploadAvatarAction, type AvatarFormState } from './actions';
import { AVATAR_MAX_BYTES, AVATAR_SIZE_MESSAGE } from './validation';

const idleState: AvatarFormState = { status: 'idle' };

/**
 * Photo upload and removal, kept outside the profile details form so a validation error on the
 * details never discards a chosen file (and the other way round). Uploading assigns the photo.
 */
export function AvatarForm({ hasPhoto }: { hasPhoto: boolean }) {
  const [state, formAction] = useActionState(uploadAvatarAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const [removedNotice, setRemovedNotice] = useState<string | null>(null);
  // Checked here so a very large file never reaches the server action; the server validates again.
  const [sizeError, setSizeError] = useState<string | null>(null);
  // The Remove button disappears once there is no photo, so move focus to the confirmation instead.
  const onRemoved = useCallback((message: string) => {
    setRemovedNotice(message);
    requestAnimationFrame(() => noticeRef.current?.focus());
  }, []);

  useEffect(() => {
    if (state.status !== 'error' && !sizeError) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-feedback]')?.focus();
  }, [state, sizeError]);

  // A removal after an upload shows the removal; a new upload clears it on submit.
  const notice = sizeError ? null : removedNotice ?? (state.status === 'success' ? state.message : null);

  return (
    <div className="grid gap-3">
      <p aria-live="polite" className={notice ? 'form-message form-success m-0' : 'sr-only'} ref={noticeRef} role="status" tabIndex={-1}>{notice ?? ''}</p>
      <form action={formAction} className="grid gap-3" noValidate onSubmit={(event) => {
          setRemovedNotice(null);
          const input = event.currentTarget.elements.namedItem('photo');
          const file = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
          if (file && file.size > AVATAR_MAX_BYTES) {
            event.preventDefault();
            setSizeError(AVATAR_SIZE_MESSAGE);
            return;
          }
          setSizeError(null);
        }} ref={formRef}>
        {state.formError ? (
          <p className="form-message form-error m-0" data-form-feedback role="alert" tabIndex={-1}>{state.formError}</p>
        ) : null}
        <InputField
          accept={IMAGE_ACCEPT}
          description="PNG, JPEG, or WebP, up to 2 MB. Shown in the sidebar."
          error={sizeError ?? state.fieldError}
          id="profile-photo"
          label={hasPhoto ? 'Replace photo' : 'Photo'}
          name="photo"
          type="file"
        />
        <div className="flex flex-wrap gap-2">
          <SubmitButton icon="upload" pendingLabel="Uploading…" variant="secondary">{hasPhoto ? 'Upload new photo' : 'Upload photo'}</SubmitButton>
        </div>
      </form>
      {/* Kept mounted (only hidden) so the dialog can report success after the photo is gone. */}
      <div hidden={!hasPhoto}>
        <ConfirmDialog
          icon="delete"
          action={removeAvatarAction}
          confirmLabel="Remove photo"
          confirmVariant="destructive"
          description={<p className="m-0">The photo file is deleted. Your initials will be shown instead.</p>}
          hiddenFields={{}}
          onSuccess={onRemoved}
          pendingLabel="Removing…"
          title="Remove your photo?"
          triggerLabel="Remove photo"
        />
      </div>
    </div>
  );
}
