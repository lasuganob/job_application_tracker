'use client';

import { ButtonIcon } from '@/components/ui/button';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Dialog, DialogCloseButton } from '@/components/ui/dialog';

const PdfViewer = dynamic(() => import('./pdf-viewer'), {
  ssr: false,
  loading: () => <p className="m-auto" role="status">Loading viewer…</p>,
});

export function ResumePreviewDialog({ id, fileName }: { id: string; fileName: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = overflow; };
  }, [open]);

  return (
    <Dialog
      large
      icon="preview"
      triggerLabel="Preview"
      triggerAccessibleLabel={`Preview ${fileName}`}
      title={fileName}
      onOpenChange={setOpen}
      headerActions={
        <>
          <a className="secondary-button gap-2" href={`/api/resumes/${id}/download`}><ButtonIcon name="download" />Download</a>
          <DialogCloseButton>Close</DialogCloseButton>
        </>
      }
    >
      {open && <PdfViewer key={id} id={id} />}
    </Dialog>
  );
}
