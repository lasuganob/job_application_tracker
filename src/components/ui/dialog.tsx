'use client';

import { useActionState, useEffect, useId, useRef, type ReactNode } from 'react';
import { Button, type ButtonIconName, type ButtonVariant } from './button';
import { SubmitButton } from './submit-button';

/**
 * Modal dialog built on the native <dialog> element: showModal() makes the rest of the page inert
 * (focus stays inside), Escape closes it, and focus returns to the trigger on close.
 */
export function Dialog({
  icon,
  triggerLabel,
  triggerAccessibleLabel,
  triggerVariant = 'secondary',
  title,
  description,
  children,
  dialogRef: externalRef,
  large = false,
  headerActions,
  onOpenChange,
}: {
  icon: ButtonIconName;
  triggerLabel: string;
  /** A fuller name for screen readers when several triggers share the same visible label. Must start with the visible label. */
  triggerAccessibleLabel?: string;
  triggerVariant?: ButtonVariant;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  large?: boolean;
  headerActions?: ReactNode;
  onOpenChange?: (open: boolean) => void;
  dialogRef?: React.RefObject<HTMLDialogElement | null>;
}) {
  const internalRef = useRef<HTMLDialogElement>(null);
  const dialogRef = externalRef ?? internalRef;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  return (
    <>
      <Button icon={icon} aria-label={triggerAccessibleLabel} ref={triggerRef} variant={triggerVariant} onClick={() => {
        dialogRef.current?.showModal();
        onOpenChange?.(true);
      }}>
        {triggerLabel}
      </Button>
      <dialog
        aria-describedby={description ? descriptionId : undefined}
        aria-labelledby={titleId}
        className={large
          ? "dialog m-auto h-dvh max-h-dvh! w-full! max-w-full p-0! open:flex open:flex-col md:h-[85dvh] md:w-[85vw]!"
          : "dialog m-auto"}
        onClose={() => {
          onOpenChange?.(false);
          triggerRef.current?.focus({ preventScroll: true });
        }}
        ref={dialogRef}
      >
        {headerActions ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
            <h2 className="min-w-0 flex-auto truncate" id={titleId} title={title}>{title}</h2>
            {headerActions}
          </div>
        ) : <h2 id={titleId}>{title}</h2>}
        {description ? <div className="mt-2 text-muted-foreground" id={descriptionId}>{description}</div> : null}
        <div className={large ? "flex min-h-0 flex-1 flex-col" : "mt-4"}>{children}</div>
      </dialog>
    </>
  );
}

/** Closes the dialog that contains it. */
export function DialogCloseButton({ children }: { children: ReactNode }) {
  return <Button icon="close" onClick={(event) => event.currentTarget.closest('dialog')?.close()}>{children}</Button>;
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
  icon,
  triggerLabel,
  triggerAccessibleLabel,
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
  icon: ButtonIconName;
  triggerLabel: string;
  triggerAccessibleLabel?: string;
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
        icon={icon}
        description={description}
        dialogRef={dialogRef}
        title={title}
        triggerAccessibleLabel={triggerAccessibleLabel}
        triggerLabel={triggerLabel}
        triggerVariant={triggerVariant}
      >
        <form action={formAction} className="grid gap-3">
            {Object.entries(hiddenFields).map(([name, value]) => <input key={name} name={name} type="hidden" value={value} />)}
            {state.status === 'error' ? <p className="form-message form-error m-0" role="alert">{state.message}</p> : null}
            <div className="flex flex-wrap justify-end gap-2">
              <DialogCloseButton>Cancel</DialogCloseButton>
              <SubmitButton icon={icon} pendingLabel={pendingLabel} variant={confirmVariant}>{confirmLabel}</SubmitButton>
            </div>
          </form>
      </Dialog>
    </div>
  );
}
