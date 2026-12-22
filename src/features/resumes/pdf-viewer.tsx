'use client';

import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/TextLayer.css';
import { Button } from '@/components/ui/button';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

const loading = <p className="m-auto p-4 text-center" role="status">Loading PDF…</p>;

export default function PdfViewer({ id }: { id: string }) {
  const [attempt, setAttempt] = useState(0);
  return <Preview key={attempt} id={id} retry={() => setAttempt(attempt + 1)} />;
}

function Preview({ id, retry }: { id: string; retry: () => void }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<ArrayBuffer>();
  const [failed, setFailed] = useState(false);
  const [width, setWidth] = useState(0);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const response = await fetch(`/api/resumes/${id}/preview`, { signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Preview unavailable');
        const bytes = await response.arrayBuffer();
        if (!signal.aborted) setFile(bytes);
      } catch {
        if (!signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    const container = viewport.current;
    if (!container || failed) return;
    const observer = new ResizeObserver(([entry]) => {
      // A temporarily hidden viewer must not unmount and reload the document.
      const measured = Math.floor(entry.contentRect.width);
      if (measured > 0) setWidth(measured);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [failed]);

  function goTo(number: number) {
    const container = viewport.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`[data-sheet="${number}"]`);
    if (!target) return;
    const offset = target.getBoundingClientRect().top - container.getBoundingClientRect().top;
    container.scrollTo({ top: container.scrollTop + offset - 8 });
    setPage(number);
  }

  function updatePage() {
    const container = viewport.current;
    if (!container) return;
    const readingLine = container.getBoundingClientRect().top + 16;
    const sheets = container.querySelectorAll<HTMLElement>('[data-sheet]');
    for (const sheet of sheets) {
      if (sheet.getBoundingClientRect().bottom >= readingLine) {
        setPage(Number(sheet.dataset.sheet));
        return;
      }
    }
  }

  if (failed) {
    return (
      <div className="m-auto p-4 text-center">
        <p role="alert">This PDF could not be displayed. Try again or download the file.</p>
        <Button icon="reset" onClick={retry}>Retry</Button>
      </div>
    );
  }

  const fail = () => setFailed(true);
  const pageWidth = Math.round(width * zoom / 100);
  return (
    <>
      {count > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 border-b border-border p-2 text-sm tabular-nums">
          <div className="flex items-center gap-2">
            <Button aria-label="Previous page" disabled={page === 1} onClick={() => goTo(page - 1)}><ChevronLeft size={16} /></Button>
            <span aria-live="polite">Page {page} of {count}</span>
            <Button aria-label="Next page" disabled={page === count} onClick={() => goTo(page + 1)}><ChevronRight size={16} /></Button>
          </div>
          <div className="flex items-center gap-2">
            <Button aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}><Minus size={16} /></Button>
            <span aria-live="polite">{zoom}%</span>
            <Button aria-label="Zoom in" disabled={zoom >= 200} onClick={() => setZoom(zoom + 25)}><Plus size={16} /></Button>
          </div>
        </div>
      )}
      <div ref={viewport} role="region" aria-label="PDF pages" tabIndex={0} onScroll={updatePage}
        style={{ scrollbarGutter: 'stable' }}
        className="min-h-0 flex-1 overflow-auto overscroll-contain bg-muted p-2 [container-type:size]">
        {file && pageWidth ? (
          <Document file={file} suspense={false} loading={loading} onLoadSuccess={({ numPages }) => setCount(numPages)}
            onLoadError={fail} onSourceError={fail} onPassword={fail}>
            {Array.from({ length: count }, (_, index) => (
              <div key={index} data-sheet={index + 1} className="mx-auto mb-2 last:min-h-[100cqh]" style={{ width: pageWidth }}>
                <Page pageNumber={index + 1} width={pageWidth} devicePixelRatio={Math.min(window.devicePixelRatio, 2, 3000 / pageWidth)} loading={loading} renderAnnotationLayer={false}
                  onLoadError={fail} onRenderError={fail} />
              </div>
            ))}
          </Document>
        ) : loading}
      </div>
    </>
  );
}
