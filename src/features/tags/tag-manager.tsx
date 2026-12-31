'use client';

import { useActionState, useEffect, useId, useRef, useState } from 'react';
import { ConfirmDialog, Dialog, DialogCloseButton, idleConfirmState } from '@/components/ui/dialog';
import { InputField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { changeTag } from './actions';
import { TagBadge } from './tag-badges';
import { tagColors, type CatalogTag } from './validation';

type Feedback = (message: string) => void;

function TagEditor({ tag, onSuccess }: { tag?: CatalogTag; onSuccess: Feedback }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [name, setName] = useState(tag?.name ?? '');
  const [color, setColor] = useState(tag?.color ?? 'blue');
  const [state, action] = useActionState(changeTag, idleConfirmState);
  const [showError, setShowError] = useState(false);
  const title = tag ? 'Edit tag' : 'Create tag';

  useEffect(() => {
    if (state.status === 'success') {
      dialog.current?.close();
      onSuccess(state.message);
    }
    if (state.status === 'error') dialog.current?.querySelector<HTMLElement>('[role=alert]')?.focus();
  }, [state, onSuccess]);

  return (
    <Dialog icon={tag ? 'edit' : 'add'} triggerLabel={tag ? 'Edit' : title}
      triggerAccessibleLabel={tag ? `Edit ${tag.name}` : title} triggerVariant={tag ? 'secondary' : 'primary'}
      title={title} dialogRef={dialog} onOpenChange={open => {
        if (open) {
          setName(tag?.name ?? '');
          setColor(tag?.color ?? 'blue');
          setShowError(false);
        }
      }}>
      <form action={action} className="grid gap-4" onSubmit={() => setShowError(true)}>
        <input type="hidden" name="operation" value={tag ? 'edit' : 'create'} />
        {tag && <input type="hidden" name="id" value={tag.id} />}
        <InputField id={id} type="text" label="Tag name" name="name" required description="Up to 30 characters."
          value={name} onChange={event => setName(event.target.value)} />
        <fieldset>
          <legend className="font-semibold">Color</legend>
          <div className="flex flex-wrap gap-x-4">
            {Object.keys(tagColors).map(key => (
              <label key={key} className="flex min-h-11 cursor-pointer items-center gap-2">
                <input type="radio" name="color" value={key} checked={color === key} onChange={() => setColor(key)} />
                <TagBadge tag={{ color: key, name: key[0].toUpperCase() + key.slice(1) }} />
              </label>
            ))}
          </div>
        </fieldset>
        {showError && state.status === 'error' && <p className="form-message form-error" role="alert" tabIndex={-1}>{state.message}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <DialogCloseButton>Cancel</DialogCloseButton>
          <SubmitButton icon="save" pendingLabel="Saving…">{tag ? 'Save changes' : title}</SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}

export function TagManager({ tags }: { tags: CatalogTag[] }) {
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const visible = tags.filter(tag => tag.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <section className="surface grid gap-5 p-4 sm:p-6" aria-labelledby="tags-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="tags-heading">Tags</h2>
          <p className="text-sm text-muted-foreground">Organize and filter applications. Only you can see your custom tags.</p>
        </div>
        <TagEditor onSuccess={setNotice} />
      </div>
      {notice && <p className="form-message form-success" role="status">{notice}</p>}
      <div className="field max-w-md">
        <label htmlFor="tag-search">Search tags</label>
        <input type="search" id="tag-search" value={search} onChange={event => setSearch(event.target.value)} />
      </div>
      {!visible.length && <p role="status">No tags match your search.</p>}
      {['Custom', 'Built-in'].map(group => {
        const items = visible.filter(tag => (tag.category === null) === (group === 'Custom'));
        if (!items.length && search.trim()) return null;
        return (
          <section key={group} className="min-w-0">
            <h3 className="mb-2 font-semibold">{group} tags</h3>
            {!items.length && <p className="text-muted-foreground">Create your first tag to use it on applications.</p>}
            <ul className="divide-y divide-border">
              {items.map(tag => {
                const usage = `${tag.count} application${tag.count === 1 ? '' : 's'}`;
                return (
                  <li className="flex flex-wrap items-center gap-3 py-3" key={tag.id}>
                    <div className="min-w-0 flex-1 basis-40">
                      <TagBadge tag={tag} />
                      {tag.category && <span className="ml-2 text-sm text-muted-foreground">{tag.category}</span>}
                    </div>
                    <span className="text-sm text-muted-foreground">{usage}</span>
                    {!tag.category && (
                      <div className="flex flex-wrap gap-2">
                        <TagEditor tag={tag} onSuccess={setNotice} />
                        <ConfirmDialog icon="delete" triggerLabel="Delete" triggerAccessibleLabel={`Delete ${tag.name}`}
                          title={`Delete “${tag.name}”?`} description={`This removes the tag from ${usage}, including archived attempts. The applications will be kept.`}
                          action={async (state, form) => {
                            const result = await changeTag(state, form);
                            if (result.status === 'success') setNotice(result.message);
                            return result;
                          }}
                          hiddenFields={{ operation: 'delete', id: tag.id }}
                          confirmVariant="destructive" confirmLabel="Delete tag" pendingLabel="Deleting…" />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
