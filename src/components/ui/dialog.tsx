'use client';

import { useActionState, useEffect, useId, useRef, type ReactNode } from 'react';
import { Button, type ButtonVariant } from './button';
import { SubmitButton } from './submit-button';

/**
 * Modal dialog built on the native <dialog> element: showModal() makes the rest of the page inert
 * (focus stays inside), Escape closes it, and focus returns to the trigger on close.
 */
export function Dialog({
  triggerLabel,
  triggerVariant = 'secondary',
  title,
  description,
  children,
  dialogRef: externalRef,
}: {
  triggerLabel: string;
  triggerVariant?: ButtonVariant;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  dialogRef?: React.RefObject<HTMLDialogElement | null>;
}) {
  const internalRef = useRef<HTMLDialogElement>(null);
  const dialogRef = externalRef ?? internalRef;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  return (
    <>
      <Button ref={triggerRef} variant={triggerVariant} onClick={() => dialogRef.current?.showModal()}>
        {triggerLabel}
      </Button>
      <dialog
        aria-describedby={description ? descriptionId : undefined}
        aria-labelledby={titleId}
        className="dialog m-auto"
        onClose={() => triggerRef.current?.focus()}
        ref={dialogRef}
      >
        <h2 id={titleId}>{title}</h2>
        {description ? <div className="mt-2 text-muted-foreground" id={descriptionId}>{description}</div> : null}
        <div className="mt-4">{children}</div>
      </dialog>
    </>
  );
}

/** Closes the dialog that contains it. */
export function DialogCloseButton({ children }: { children: ReactNode }) {
  return <Button onClick={(event) => event.currentTarget.closest('dialog')?.close()}>{children}</Button>;
}

export type ConfirmActionState =
  | { status: 'idle' }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string };

export const idleConfirmState: ConfirmActionState = { status: 'idle' };

/**
 * Confirmation for a consequential action. The server action validates and performs the change;
 * the dialog stays open while pending, shows server errors inline, and closes only after success.
 */
export function ConfirmDialog({
  triggerLabel,
  triggerVariant = 'secondary',
  title,
  description,
  confirmLabel,
  pendingLabel,
  confirmVariant = 'primary',
  action,
  hiddenFields,
  onSuccess,
}: {
  triggerLabel: string;
  triggerVariant?: ButtonVariant;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  pendingLabel: string;
  confirmVariant?: ButtonVariant;
  action: (state: ConfirmActionState, formData: FormData) => Promise<ConfirmActionState>;
  hiddenFields: Record<string, string>;
  /** Called after the server confirms success, e.g. to show a message that outlives this dialog. */
  onSuccess?: (message: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction] = useActionState(action, idleConfirmState);

  useEffect(() => {
    if (state.status !== 'success') return;
    dialogRef.current?.close();
    onSuccess?.(state.message);
  }, [state, onSuccess]);

  return (
    <div>
      <Dialog
        description={description}
        dialogRef={dialogRef}
        title={title}
        triggerLabel={triggerLabel}
        triggerVariant={triggerVariant}
      >
        <form action={formAction} className="grid gap-3">
            {Object.entries(hiddenFields).map(([name, value]) => <input key={name} name={name} type="hidden" value={value} />)}
            {state.status === 'error' ? <p className="form-message form-error m-0" role="alert">{state.message}</p> : null}
            <div className="flex flex-wrap justify-end gap-2">
              <DialogCloseButton>Cancel</DialogCloseButton>
              <SubmitButton pendingLabel={pendingLabel} variant={confirmVariant}>{confirmLabel}</SubmitButton>
            </div>
          </form>
      </Dialog>
    </div>
  );
}
