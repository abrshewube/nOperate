import { useEffect, useMemo, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { apiClient } from '../../services/apiClient.js';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

/**
 * Paginated PDF viewer with prev/next.
 * Uses ArrayBuffer for proxy loads — react-pdf accepts ArrayBuffer or { url }, not raw Uint8Array.
 */
export function PdfBlockViewer({ url, fileName, authToken }) {
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loadError, setLoadError] = useState(false);
  const [pdfBuffer, setPdfBuffer] = useState(null);
  const [fetchingBytes, setFetchingBytes] = useState(false);
  const [pageWidth, setPageWidth] = useState(320);
  const viewportRef = useRef(null);

  useEffect(() => {
    setPageNumber(1);
    setNumPages(null);
    setLoadError(false);
  }, [url, authToken]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) {
        // Padding inside scroll area (px-2) + small margin for canvas shadow
        setPageWidth(Math.min(900, Math.max(200, w - 16)));
      }
    };

    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!url || !authToken) {
      setPdfBuffer(null);
      setFetchingBytes(false);
      return;
    }

    const ac = new AbortController();
    setPdfBuffer(null);
    setFetchingBytes(true);
    setLoadError(false);

    const base = apiClient.defaults.baseURL || '';
    const proxyUrl = `${base}/training/pdf-proxy?url=${encodeURIComponent(url)}`;

    (async () => {
      try {
        const res = await fetch(proxyUrl, {
          headers: { Authorization: `Bearer ${authToken}` },
          signal: ac.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const ab = await res.arrayBuffer();
        if (ab.byteLength === 0) throw new Error('Empty PDF');
        setPdfBuffer(ab);
      } catch (e) {
        if (e.name === 'AbortError') return;
        setLoadError(true);
      } finally {
        setFetchingBytes(false);
      }
    })();

    return () => ac.abort();
  }, [url, authToken]);

  /** react-pdf: string URL, ArrayBuffer, or { data | url | range } — not Uint8Array alone */
  const fileForDocument = useMemo(() => {
    if (authToken) return pdfBuffer;
    return url;
  }, [authToken, pdfBuffer, url]);

  if (!url) return null;

  const waitingForProxyBytes = Boolean(authToken) && !loadError && (fetchingBytes || !pdfBuffer);
  const showIframeFallback = loadError;

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-stone-200/90 bg-gradient-to-b from-stone-50 to-white shadow-inner">
      <div className="flex flex-col gap-3 border-b border-stone-200/80 bg-white/90 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <p className="min-w-0 truncate text-sm font-medium text-stone-800">{fileName || 'PDF document'}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
            disabled={pageNumber <= 1 || !numPages || showIframeFallback || waitingForProxyBytes}
            className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-sm font-semibold text-stone-800 shadow-sm transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <span className="min-w-[8rem] text-center text-sm tabular-nums text-stone-600">
            Page {numPages ? pageNumber : '…'} / {numPages ?? '…'}
          </span>
          <button
            type="button"
            onClick={() => setPageNumber((p) => (numPages ? Math.min(numPages, p + 1) : p))}
            disabled={!numPages || pageNumber >= numPages || showIframeFallback || waitingForProxyBytes}
            className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-sm font-semibold text-stone-800 shadow-sm transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-amber-300/70 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-100"
          >
            Open in tab
          </a>
        </div>
      </div>
      <div
        ref={viewportRef}
        className="flex w-full min-w-0 justify-center overflow-x-auto bg-stone-100/60 px-1 py-3 sm:px-2 sm:py-4"
      >
        {showIframeFallback ? (
          <div className="w-full min-w-0 max-w-full space-y-3 px-1">
            <p className="text-center text-sm text-stone-600">
              Inline preview failed. Showing embedded view — use &quot;Open in tab&quot; for the full
              browser PDF viewer.
            </p>
            <iframe
              title={fileName || 'PDF'}
              src={url}
              className="h-[min(80vh,720px)] w-full min-w-0 rounded-xl border border-stone-200 bg-white"
            />
          </div>
        ) : waitingForProxyBytes ? (
          <div className="flex min-h-[200px] items-center justify-center text-sm text-stone-500">
            Loading PDF…
          </div>
        ) : (
          <div className="flex max-w-full justify-center [&_.react-pdf__Page]:max-w-full [&_canvas]:!h-auto [&_canvas]:!max-w-full">
            <Document
              key={authToken ? `bytes-${url}` : `url-${url}`}
              file={fileForDocument}
              loading={
                <div className="flex min-h-[200px] items-center justify-center text-sm text-stone-500">
                  Loading PDF…
                </div>
              }
              onLoadSuccess={({ numPages: n }) => {
                setNumPages(n);
                setPageNumber(1);
                setLoadError(false);
              }}
              onLoadError={() => setLoadError(true)}
            >
              <Page
                pageNumber={pageNumber}
                width={pageWidth}
                className="max-w-full shadow-lg"
                renderTextLayer
                renderAnnotationLayer
              />
            </Document>
          </div>
        )}
      </div>
    </div>
  );
}
