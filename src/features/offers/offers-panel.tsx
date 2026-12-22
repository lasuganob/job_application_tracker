'use client';

import { useActionState, useCallback, useEffect, useRef, useState } from 'react';
import { Dialog, DialogCloseButton } from '@/components/ui/dialog';
import { InputField, SelectField, TextareaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { timeZoneLabel } from '@/lib/utils/dates';
import { saveOfferAction, type OfferFormState } from './actions';
import { compensationPeriodLabels, compensationPeriods, OFFER_LIMITS } from './validation';

export type OfferFormValues = {
  salaryAmount: string;
  currency: string;
  compensationPeriod: string;
  bonusAmount: string;
  benefits: string;
  offeredAt: string;
  expiresAt: string;
  notes: string;
};

export type OfferView = {
  id: string;
  /** Preformatted on the server; "Not provided" when missing, never 0. */
  salary: string;
  bonus: string;
  offered: string;
  expires: string;
  expiresInFuture: boolean;
  decided: string | null;
  benefits: string | null;
  notes: string | null;
  formValues: OfferFormValues;
};

const emptyValues: OfferFormValues = {
  salaryAmount: '', currency: '', compensationPeriod: '', bonusAmount: '', benefits: '', offeredAt: '', expiresAt: '', notes: '',
};
const idleState: OfferFormState = { status: 'idle' };

function OfferDialog({
  applicationId,
  offerId,
  initial,
  timeZone,
  triggerLabel,
  onSaved,
}: {
  applicationId: string;
  offerId?: string;
  initial?: OfferFormValues;
  timeZone: string;
  triggerLabel: string;
  onSaved: (message: string) => void;
}) {
  const [state, formAction] = useActionState(saveOfferAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);
  const values = { ...emptyValues, ...initial, ...(state.status === 'error' ? state.values : {}) };
  const id = (name: string) => `${offerId ?? 'new'}-offer-${name}`;
  const tzNote = `Time in ${timeZoneLabel(timeZone)}.`;

  useEffect(() => {
    if (state.status === 'success' && state.message) {
      formRef.current?.closest('dialog')?.close();
      onSaved(state.message);
    } else if (state.status === 'error') {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-feedback]')?.focus();
    }
  }, [state, onSaved]);

  return (
    <Dialog icon={offerId ? 'edit' : 'offer'} title={offerId ? 'Edit offer' : 'Record offer'} triggerLabel={triggerLabel} triggerVariant={offerId ? 'secondary' : 'primary'}>
      <form action={formAction} className="grid gap-4" key={state.successId ?? 0} noValidate ref={formRef}>
        <input name="applicationId" type="hidden" value={applicationId} />
        {offerId ? <input name="offerId" type="hidden" value={offerId} /> : null}
        {state.formError ? <p className="form-message form-error m-0" data-form-feedback role="alert" tabIndex={-1}>{state.formError}</p> : null}
        <p className="m-0 text-sm text-muted-foreground">Leave anything you don’t know blank. Amounts are stored exactly as entered; currencies are never converted.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField defaultValue={values.salaryAmount} error={state.fieldErrors?.salaryAmount} id={id('salary')} inputMode="decimal" label="Salary amount" name="salaryAmount" />
          <InputField autoCapitalize="characters" defaultValue={values.currency} description="3-letter code, such as PHP or USD." error={state.fieldErrors?.currency} id={id('currency')} label="Currency" maxLength={3} name="currency" />
          <SelectField
            defaultValue={values.compensationPeriod}
            error={state.fieldErrors?.compensationPeriod}
            id={id('period')}
            label="Pay period"
            name="compensationPeriod"
            options={[{ value: '', label: 'Not specified' }, ...compensationPeriods.map((period) => ({ value: period, label: compensationPeriodLabels[period] }))]}
          />
          <InputField defaultValue={values.bonusAmount} error={state.fieldErrors?.bonusAmount} id={id('bonus')} inputMode="decimal" label="Bonus amount" name="bonusAmount" />
          <InputField defaultValue={values.offeredAt} description={tzNote} error={state.fieldErrors?.offeredAt} id={id('offered')} label="Offer received" name="offeredAt" type="datetime-local" />
          <InputField defaultValue={values.expiresAt} description={tzNote} error={state.fieldErrors?.expiresAt} id={id('expires')} label="Offer expires" name="expiresAt" type="datetime-local" />
        </div>
        <TextareaField defaultValue={values.benefits} error={state.fieldErrors?.benefits} id={id('benefits')} label="Benefits" maxLength={OFFER_LIMITS.benefits} name="benefits" />
        <TextareaField defaultValue={values.notes} error={state.fieldErrors?.notes} id={id('notes')} label="Notes" maxLength={OFFER_LIMITS.notes} name="notes" />
        <div className="flex flex-wrap justify-end gap-2">
          <DialogCloseButton>Cancel</DialogCloseButton>
          <SubmitButton icon={offerId ? 'save' : 'offer'} pendingLabel="Saving…">{offerId ? 'Save offer' : 'Record offer'}</SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}

export function OffersPanel({ applicationId, offers, timeZone }: { applicationId: string; offers: OfferView[]; timeZone: string }) {
  const [notice, setNotice] = useState<string | null>(null);
  const onSaved = useCallback((message: string) => setNotice(message), []);

  return (
    <div className="grid gap-4">
      <p aria-live="polite" className={notice ? 'form-message form-success m-0' : 'sr-only'} role="status">{notice ?? ''}</p>
      {offers.length === 0 ? (
        <p className="m-0 text-muted-foreground">No offers recorded for this application.</p>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0">
          {offers.map((offer) => (
            <li className="grid gap-2 border-t border-border pt-3" key={offer.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="m-0 text-base">{offer.salary}</h3>
                  {offer.expiresInFuture ? (
                    <p className="form-message form-warning m-0 mt-1 inline-block font-semibold">Expires {offer.expires}</p>
                  ) : null}
                </div>
                <OfferDialog applicationId={applicationId} initial={offer.formValues} offerId={offer.id} onSaved={onSaved} timeZone={timeZone} triggerLabel="Edit" />
              </div>
              <dl className="m-0 grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-4">
                <dt className="text-muted-foreground">Bonus</dt><dd className="m-0">{offer.bonus}</dd>
                <dt className="text-muted-foreground">Received</dt><dd className="m-0">{offer.offered}</dd>
                {!offer.expiresInFuture ? <><dt className="text-muted-foreground">Expires</dt><dd className="m-0">{offer.expires}</dd></> : null}
                {offer.decided ? <><dt className="text-muted-foreground">Decided</dt><dd className="m-0">{offer.decided}</dd></> : null}
                <dt className="text-muted-foreground">Benefits</dt><dd className="m-0 whitespace-pre-wrap wrap-anywhere">{offer.benefits ?? 'Not provided'}</dd>
                {offer.notes ? <><dt className="text-muted-foreground">Notes</dt><dd className="m-0 whitespace-pre-wrap wrap-anywhere">{offer.notes}</dd></> : null}
              </dl>
            </li>
          ))}
        </ul>
      )}
      <div>
        <OfferDialog applicationId={applicationId} onSaved={onSaved} timeZone={timeZone} triggerLabel="Record offer" />
      </div>
    </div>
  );
}
