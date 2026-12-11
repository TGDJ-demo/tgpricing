import React, { useEffect, useRef, useState } from 'react';
import { CurrencyOption, WatermarkSettings } from '../types';
import { CURRENCIES, FX_RATE_DATE } from '../data/defaults';
import { Stamp, FolderOpen, RotateCcw, DollarSign } from 'lucide-react';
import { Tooltip } from './Tooltip';
import { TestGridLogo } from './TestGridLogo';

interface NavbarProps {
  watermarkSettings: WatermarkSettings;
  onOpenWatermarkModal: () => void;
  onOpenHistoryModal: () => void;
  selectedCurrency: string;
  onCurrencyChange: (code: string) => void;
  onResetQuote: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  watermarkSettings,
  onOpenWatermarkModal,
  onOpenHistoryModal,
  selectedCurrency,
  onCurrencyChange,
  onResetQuote,
}) => {
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const currencyMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!currencyOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!currencyMenuRef.current?.contains(event.target as Node)) setCurrencyOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setCurrencyOpen(false); currencyMenuRef.current?.querySelector<HTMLButtonElement>('[aria-haspopup]')?.focus(); }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [currencyOpen]);
  const currency = CURRENCIES.find((item) => item.code === selectedCurrency) || CURRENCIES[0];
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 text-slate-900 shadow-[0_2px_10px_rgba(15,23,42,.04)] backdrop-blur">
      <div className="cpq-navbar mx-auto flex min-h-[88px] max-w-[1760px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 xl:px-7">
        {/* Brand Logo */}
        <div className="flex shrink-0 items-center gap-3">
          <TestGridLogo className="tg-header-full" /><TestGridLogo markOnly className="tg-header-mark" />
          <span className="hidden h-5 w-px bg-slate-200 sm:inline-block" />
          <span className="hidden text-sm font-medium text-slate-500 sm:inline-block">Proposal Studio</span>
        </div>

        {/* Action Controls */}
        <div className="cpq-navbar-actions flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
          {/* Currency Selector */}
          <Tooltip content={`Select quote currency. Converted from USD at indicative reference rates dated ${FX_RATE_DATE}.`} position="bottom">
            <div className="cpq-control relative flex items-center rounded-lg px-2.5 py-1.5" ref={currencyMenuRef}>
              <DollarSign className="mr-1 hidden h-3.5 w-3.5 text-indigo-600 sm:block" />
              <button type="button" aria-controls="quote-currency-options" aria-haspopup="listbox" aria-expanded={currencyOpen} aria-label={`Currency: ${currency.code}`} onClick={() => setCurrencyOpen((open) => !open)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-transparent px-1 py-0.5 text-xs font-bold text-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-indigo-400">
                {currency.code} ({currency.symbol})
                <span aria-hidden="true" className={`ml-0.5 text-[10px] text-slate-500 transition-transform duration-200 ${currencyOpen ? 'rotate-180' : ''}`}>▾</span>
              </button>
              <div id="quote-currency-options" role="listbox" onKeyDown={(event: React.KeyboardEvent<HTMLDivElement>) => {
                const options = Array.from<HTMLButtonElement>(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'));
                const current = options.indexOf(document.activeElement as HTMLButtonElement);
                const next = event.key === 'ArrowDown' ? (current + 1) % options.length : event.key === 'ArrowUp' ? (current - 1 + options.length) % options.length : event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : -1;
                if (next >= 0) { event.preventDefault(); options[next]?.focus(); }
              }} aria-label="Quote currency" aria-hidden={!currencyOpen} className={`cpq-currency-menu ${currencyOpen ? 'is-open' : ''}`}>
                {CURRENCIES.map((c: CurrencyOption) => (
                  <button key={c.code} type="button" role="option" aria-selected={selectedCurrency === c.code} tabIndex={currencyOpen ? 0 : -1} onClick={() => { onCurrencyChange(c.code); setCurrencyOpen(false); currencyMenuRef.current?.querySelector<HTMLButtonElement>('[aria-haspopup]')?.focus(); }} className={`cpq-currency-option ${selectedCurrency === c.code ? 'is-selected' : ''}`}>
                    <span>{c.code}</span><span className="text-slate-500">{c.symbol}</span>
                  </button>
                ))}
              </div>
            </div>
          </Tooltip>

          {/* Watermark Modal Button */}
          <Tooltip content="Configure background watermark text, color, opacity, or custom logo overlay" position="bottom">
            <button
              type="button"
              aria-label="Watermark Config"
              onClick={onOpenWatermarkModal}
                className={`cpq-secondary-button px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition shadow-sm ${
                watermarkSettings.enabled
                  ? 'bg-gradient-to-r from-teal-50 via-violet-50 to-violet-50 border-violet-300 text-violet-950 hover:border-violet-400'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Stamp className="w-3.5 h-3.5 text-violet-600" />
              <span className="hidden lg:inline">Watermark Config</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  watermarkSettings.enabled ? 'bg-violet-500' : 'bg-slate-400'
                }`}
              ></span>
            </button>
          </Tooltip>

          {/* Quote Library Button */}
          <Tooltip content="Load saved proposal drafts, client quotes, or pre-built industry templates" position="bottom">
            <button
              type="button"
              aria-label="Templates & History"
              onClick={onOpenHistoryModal}
              className="cpq-secondary-button px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
            >
              <FolderOpen className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden lg:inline">Templates & History</span>
            </button>
          </Tooltip>

          {/* Reset Quote */}
          <Tooltip content="Reset proposal form to default baseline values" position="bottom">
            <button
              type="button"
              aria-label="Reset quote"
              onClick={() => {
                if (confirm('Reset proposal to default baseline values? Unsaved changes will be cleared.')) {
                  onResetQuote();
                }
              }}
              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition border border-transparent hover:border-red-200"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      </div>
    </header>
  );
};
