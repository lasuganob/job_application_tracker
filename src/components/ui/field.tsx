import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

type FieldFrameProps = {
  id: string;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
};

function describedBy({ id, description, error }: FieldFrameProps) {
  const ids = [description ? `${id}-description` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(' ') : undefined;
}

function FieldFrame({ id, label, description, error, required, children }: FieldFrameProps & { children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required ? <span aria-hidden="true" className="required-mark"> *</span> : <span className="field-description"> (optional)</span>}
      </label>
      {description ? <p className="field-description m-0" id={`${id}-description`}>{description}</p> : null}
      {children}
      {error ? <p className="field-error m-0" id={`${id}-error`}>{error}</p> : null}
    </div>
  );
}

type InputFieldProps = FieldFrameProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>;

export function InputField({ id, label, description, error, required, ...props }: InputFieldProps) {
  const frame = { id, label, description, error, required };
  return (
    <FieldFrame {...frame}>
      <input {...props} aria-describedby={describedBy(frame)} aria-invalid={error ? true : undefined} id={id} required={required} />
    </FieldFrame>
  );
}

type TextareaFieldProps = FieldFrameProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'>;

export function TextareaField({ id, label, description, error, required, ...props }: TextareaFieldProps) {
  const frame = { id, label, description, error, required };
  return (
    <FieldFrame {...frame}>
      <textarea {...props} aria-describedby={describedBy(frame)} aria-invalid={error ? true : undefined} id={id} required={required} />
    </FieldFrame>
  );
}

type SelectFieldProps = FieldFrameProps & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> & {
  options: ReadonlyArray<{ value: string; label: string }>;
};

export function SelectField({ id, label, description, error, required, options, ...props }: SelectFieldProps) {
  const frame = { id, label, description, error, required };
  return (
    <FieldFrame {...frame}>
      <select {...props} aria-describedby={describedBy(frame)} aria-invalid={error ? true : undefined} id={id} required={required}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </FieldFrame>
  );
}
