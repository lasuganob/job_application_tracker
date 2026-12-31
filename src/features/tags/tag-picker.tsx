'use client';

import { useId, useState } from 'react';
import { X } from 'lucide-react';
import { TagBadge } from './tag-badges';
import type { Tag } from './validation';

type PickerProps = {
  tags: Tag[];
  initial: string[];
  onSelection?: (ids: string[]) => void;
};

export function TagPicker({ tags, initial, onSelection }: PickerProps) {
  const [ids, setIds] = useState(initial);
  const [query, setQuery] = useState('');
  const searchId = useId();
  const visible = tags.filter(tag => tag.name.toLowerCase().includes(query.trim().toLowerCase()));
  const groups = [...new Set(visible.map(tag => tag.category ?? 'Custom'))];
  const selected = ids.map(id => tags.find(tag => tag.id === id));
  const filtering = !onSelection;

  function change(next: string[]) {
    setIds(next);
    onSelection?.(next);
  }

  return (
    <div className="grid min-w-0 gap-1">
      {!filtering && <input type="hidden" name="tagsPresent" value="yes" />}
      {ids.map(id => <input type="hidden" name="tag" value={id} key={id} />)}
      <details className="min-w-0">
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">
          Tags {filtering ? '· Match any selected tag' : '(optional)'} {ids.length > 0 && `(${ids.length})`}
        </summary>
        <div className="grid gap-2 border border-border p-3">
          <div className="field">
            <label htmlFor={searchId}>Search tags</label>
            <input id={searchId} type="search" value={query}
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
          </div>
          <div className="max-h-64 overflow-y-auto p-1">
            {!visible.length && <p role="status">No matching tags.</p>}
            {groups.map(group => (
              <fieldset key={group} className="mb-2 min-w-0">
                <legend className="text-sm font-semibold text-muted-foreground">{group}</legend>
                <div className="flex flex-wrap gap-x-4">
                  {visible.filter(tag => (tag.category ?? 'Custom') === group).map(tag => (
                    <label key={tag.id} className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2">
                      <input className="size-4 shrink-0" type="checkbox" checked={ids.includes(tag.id)}
                        onChange={e => change(e.target.checked ? [...ids, tag.id] : ids.filter(id => id !== tag.id))} />
                      <TagBadge tag={tag} />
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </div>
      </details>
      {selected.includes(undefined) && <p className="form-message form-warning" role="status">A selected tag is unavailable. Remove it and {filtering ? 'apply filters again' : 'save again'}.</p>}
      {ids.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {selected.map((tag, index) => (
            <button type="button" key={ids[index]} className="flex min-h-11 min-w-0 items-center gap-1 hover:bg-muted"
              aria-label={`Remove ${tag?.name ?? 'unavailable tag'}`}
              onClick={() => change(ids.filter(id => id !== ids[index]))}>
              <TagBadge tag={tag ?? { name: 'Unavailable', color: 'slate' }} />
              <X className="size-4 shrink-0" aria-hidden="true" />
            </button>
          ))}
          <button type="button" className="min-h-11 text-sm text-primary underline" onClick={() => change([])}>Clear tags</button>
        </div>
      )}
    </div>
  );
}
