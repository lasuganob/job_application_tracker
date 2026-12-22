'use client';

import { useActionState, useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/dialog';
import { InputField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { removeCompanyLogoAction, uploadCompanyLogoAction, type LogoFormState } from './actions';
import { LOGO_MAX_BYTES } from './validation';

const idleState: LogoFormState = { status: 'idle' };

/**
 * Logo upload and removal, kept outside the company details form so a validation error on the
 * details never discards a chosen file (and the other way round).
 */
export function CompanyLogoForm({ companyId, companyName, hasLogo }: { companyId: string; companyName: string; hasLogo: boolean }) {
  const [state, formAction] = useActionState(uploadCompanyLogoAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const [removedNotice, setRemovedNotice] = useState<string | null>(null);
  // Checked here so a very large file never reaches the server action; the server validates again.
  const [sizeError, setSizeError] = useState<string | null>(null);
  // The Remove button disappears once there is no logo, so move focus to the confirmation instead.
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
          const input = event.currentTarget.elements.namedItem('logo');
          const file = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
          if (file && file.size > LOGO_MAX_BYTES) {
            event.preventDefault();
            setSizeError('Choose an image that is 1 MB or smaller.');
            return;
          }
          setSizeError(null);
        }} ref={formRef}>
        <input name="id" type="hidden" value={companyId} />
        {state.formError ? (
          <p className="form-message form-error m-0" data-form-feedback role="alert" tabIndex={-1}>{state.formError}</p>
        ) : null}
        <InputField
          accept="image/png,image/jpeg,image/webp"
          description="PNG, JPEG, or WebP, up to 1 MB."
          error={sizeError ?? state.fieldError}
          id="company-logo"
          label={hasLogo ? 'Replace logo' : 'Logo'}
          name="logo"
          type="file"
        />
        <div className="flex flex-wrap gap-2">
          <SubmitButton icon="upload" pendingLabel="Uploading…" variant="secondary">{hasLogo ? 'Upload new logo' : 'Upload logo'}</SubmitButton>
        </div>
      </form>
      {/* Kept mounted (only hidden) so the dialog can report success after the logo is gone. */}
      <div hidden={!hasLogo}>
        <ConfirmDialog
          icon="delete"
          action={removeCompanyLogoAction}
          confirmLabel="Remove logo"
          confirmVariant="destructive"
          description={<p className="m-0">The logo file is deleted. {companyName} will show its initials instead.</p>}
          hiddenFields={{ id: companyId }}
          onSuccess={onRemoved}
          pendingLabel="Removing…"
          title="Remove the logo?"
          triggerLabel="Remove logo"
        />
      </div>
    </div>
  );
}
