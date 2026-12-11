import { useModalFocus } from './useModalFocus';
import { useEffect, useMemo, useState } from 'react';
import { Download, FileText, Printer, X } from 'lucide-react';
import { exportEditableWord } from '../utils/wordExport';
import { QuoteData } from '../types';
import { buildPdfPreview, PdfDensity, PdfPreviewResult } from '../utils/pdfPreview';

interface PdfPreviewModalProps {
  quote: QuoteData;
  type: 'quote' | 'order' | null;
  onClose: () => void;
}

export function PdfPreviewModal({ quote, type, onClose }: PdfPreviewModalProps) {
  const [density, setDensity] = useState<PdfDensity>('balanced');
  const [pdfUrl, setPdfUrl] = useState('');
  const [wordError, setWordError] = useState('');

  useEffect(() => {
    if (!type) return;
    setDensity('balanced');
  }, [type]);

  const generated = useMemo(() => {
    if (!type) return { result: null, error: null };
    try {
      const result = buildPdfPreview(quote, type, density);
      return { result, error: null };
    } catch (previewError) {
      return { result: null, error: previewError instanceof Error ? previewError.message : 'PDF preview generation failed.' };
    }
  }, [quote, type, density]);

  useEffect(() => {
    if (!generated.result) {
      setPdfUrl('');
      return;
    }
    const objectUrl = URL.createObjectURL(generated.result.blob);
    setPdfUrl(objectUrl);
    return () => {
      // Let an in-flight PDF viewer finish loading before releasing its source URL.
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
    };
  }, [generated]);

  const modalRef = useModalFocus(Boolean(type), onClose);
  if (!type) return null;

  const download = () => {
    if (!generated.result?.blob) return;
    const previewUrl = URL.createObjectURL(generated.result.blob);
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = generated.result.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(previewUrl), 60_000);
  };

  const print = () => {
    if (!generated.result) return;
    const printUrl = URL.createObjectURL(generated.result.blob);
    window.open(printUrl, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(printUrl), 60_000);
  };

  const title = type === 'order' ? 'Sales order' : 'Quote';
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} PDF preview`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex h-[min(94vh,960px)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/60 bg-white shadow-2xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-indigo-50/70 to-violet-50/60 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-5 w-5 shrink-0 text-indigo-700" />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-900">{title} PDF preview</h2>
              <p className="text-[11px] text-slate-500">A polished document, ready to share. Use Word for further editing.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              Spacing
              <select
                aria-label="PDF spacing"
                value={density}
                onChange={(event) => setDensity(event.target.value as PdfDensity)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-300/40"
              >
                <option value="compact">Tight</option>
                <option value="balanced">Balanced</option>
                <option value="roomy">More space</option>
              </select>
            </label>
            <button
              type="button"
              onClick={print}
              disabled={!generated.result}
              className="cpq-secondary-button inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Printer className="h-4 w-4" /> Print
            </button>
            <button
              type="button"
              onClick={download}
              disabled={!generated.result?.blob}
              title="Download the quote or sales order PDF"
              className="cpq-primary-button inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" /> Download PDF
            </button>
            <button type="button" onClick={() => { setWordError(''); exportEditableWord(quote, type).catch(() => setWordError('Word export failed. Please try again.')); }} className="cpq-secondary-button"><FileText className="h-4 w-4" /> Editable Word</button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF preview"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {wordError && <p role="alert" className="px-4 py-2 text-sm text-red-700">{wordError}</p>}
        {generated.error ? (
          <div role="alert" className="m-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {generated.error}
          </div>
        ) : generated.result && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 text-xs sm:px-6">
            <span className={generated.result.fitsOnePage ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
              {generated.result.fitsOnePage
                ? `Ready to download · one page`
                : `Ready to download · ${generated.result.pageCount} pages`}
            </span>
            {generated.result.warnings.length > 0 && (
              <span className="text-slate-600">{generated.result.warnings.join(' ')}</span>
            )}
          </div>
        )}

        {generated.result && pdfUrl && <iframe key={pdfUrl} title={`${title} PDF document preview`} src={`${pdfUrl}#view=FitH`} className="min-h-0 w-full flex-1 border-0 bg-slate-100" />}
        {!generated.result && !generated.error && (
          <div className="flex min-h-0 flex-1 items-center justify-center bg-slate-50 text-sm text-slate-500">
            Preparing the document preview…
          </div>
        )}
      </div>
    </div>
  );
}
